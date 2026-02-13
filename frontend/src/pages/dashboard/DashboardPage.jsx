import "./dashboard.css";
import "../farm/farmpage.css";
import "../robot/robotpage.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bug,
  Thermometer,
  Droplets,
  TestTubes,
  Leaf,
  Sun,
  Clock3 as ClockIcon,
  Zap,
  Eye,
  ArrowRight,
  Plus,
  Settings,
} from "lucide-react";
import MetricCards from "./MetricCards.jsx";
import RiskChart from "./RiskChart.jsx";
import FarmRight from "../farm/FarmRight.jsx";
import LogTable from "./LogTable.jsx";
import {
  createFarm,
  fetchFarm,
  fetchFarms,
  fetchReportsByFarm,
  fetchSectors,
  fetchFarmLogs,
  fetchRobotsByFarm,
  fetchRobotLogs,
  fetchSectorPhotos,
  robotActionPause,
  robotActionReturn,
  updateRobot,
} from "../../lib/dataApi";
import useTabPager from "../../components/common/useTabPager";
import RobotModal from "../robot/RobotModal";
import { buildSectorEnvMap, normalizeNpk, normalizeNpkObj, rowLabelFromNumber } from "../../lib/farmUtils";




function formatSig(value, digits) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "-";
  return num.toPrecision(digits);
}

function formatInt(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "-";
  return String(Math.round(num));
}

function formatNpkRatioTwo(value) {
  const n = value?.N ?? value?.n ?? 0;
  const p = value?.P ?? value?.p ?? 0;
  const k = value?.K ?? value?.k ?? 0;
  const fmt = (v) => {
    const num = Number(v);
    const safe = Number.isFinite(num) ? Math.round(num) : 0;
    const clamped = Math.max(0, Math.min(99, safe));
    return String(clamped).padStart(2, "0");
  };
  return `${fmt(n)}:${fmt(p)}:${fmt(k)}`;
}

function formatLogDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 16).replace("T", " ");
}

function pickLatestByType(items, limit = 10) {
  const buckets = new Map();
  items.forEach((item) => {
    const key = item.sourceType || "기타";
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(item);
  });
  const sliced = [];
  buckets.forEach((list) => {
    list.sort((a, b) => b.ts - a.ts);
    sliced.push(...list.slice(0, limit));
  });
  return sliced.sort((a, b) => b.ts - a.ts);
}

function unitOf(metricKey) {
  switch (metricKey) {
    case "severity": return "%";
    case "temp": return "\xb0C";
    case "humid": return "%";
    case "npk": return "%";
    case "ph": return "pH";
    case "light": return "\xb5mol";
    default: return "";
  }
}

function bandColorByDeviation(deviationRatio) {
  if (deviationRatio <= 0) return "cellGreen";
  if (deviationRatio <= 0.25) return "cellLightGreen";
  if (deviationRatio <= 0.5) return "cellPink";
  return "cellRed";
}

function deviationFromRange(value, min, max) {
  if (!Number.isFinite(value)) return null;
  const mid = (min + max) / 2;
  const half = (max - min) / 2;
  if (half <= 0) return null;
  const distFromMid = Math.abs(value - mid);
  if (distFromMid <= half) return 0;
  return (distFromMid - half) / half;
}

function deviationFromTarget(value, target) {
  if (!Number.isFinite(value) || !Number.isFinite(target) || target === 0) return null;
  return Math.abs(value - target) / Math.abs(target);
}

function colorByMetric(metricKey, v) {
  if (v === null || v === undefined) return "cellGray";

  if (metricKey === "humid") {
    const dev = deviationFromRange(Number(v), 60, 70);
    return dev === null ? "cellGray" : bandColorByDeviation(dev);
  }

  if (metricKey === "temp") {
    const dev = deviationFromRange(Number(v), 20, 25);
    return dev === null ? "cellGray" : bandColorByDeviation(dev);
  }

  if (metricKey === "ph") {
    const dev = deviationFromRange(Number(v), 7, 8);
    return dev === null ? "cellGray" : bandColorByDeviation(dev);
  }

  if (metricKey === "light") {
    const dev = deviationFromRange(Number(v), 600, 700);
    return dev === null ? "cellGray" : bandColorByDeviation(dev);
  }

  if (metricKey === "npk") {
    const obj = typeof v === "object" ? v : null;
    const nDev = deviationFromTarget(obj?.n, 28.3);
    const pDev = deviationFromTarget(obj?.p, 7.5);
    const kDev = deviationFromTarget(obj?.k, 64.2);
    const devs = [nDev, pDev, kDev].filter((d) => d !== null);
    if (!devs.length) return "cellGray";
    const maxDev = Math.max(...devs);
    if (maxDev <= 0) return "cellGreen";
    if (maxDev <= 0.1) return "cellLightGreen";
    if (maxDev <= 0.2) return "cellPink";
    return "cellRed";
  }

  if (metricKey === "severity") {
    if (!Number.isFinite(v)) return "cellGray";
    if (v >= 70) return "cellRed";
    if (v >= 40) return "cellPink";
    if (v >= 15) return "cellLightGreen";
    return "cellGreen";
  }

  return "cellGray";
}

function getFarmMetricValue(env, metricKey) {
  if (!env) return null;
  switch (metricKey) {
    case "severity": return env.severity ?? env.pest;
    case "temp": return env.totalTemperature ?? env.temperature;
    case "humid": return env.totalHumidity ?? env.humidity;
    case "npk": return normalizeNpk(env.NPK ?? env.npk ?? env.soilNpk);
    case "ph": return env.pH ?? env.ph ?? env.soilPh;
    case "light": return env.illumination ?? env.light;
    default: return null;
  }
}

function getFarmNpkDisplay(env) {
  const npkValue = env?.NPK ?? env?.npk ?? env?.soilNpk;
  return formatNpkRatioTwo(npkValue);
}

function aggregateEnvFromFarms(farms) {
  const average = (nums) => {
    const values = nums.filter((v) => Number.isFinite(v));
    if (!values.length) return null;
    return values.reduce((a, b) => a + b, 0) / values.length;
  };
  const severity = average(farms.map((f) => Number(f.environment?.severity ?? f.environment?.pest)));
  const temp = average(farms.map((f) => Number(f.environment?.totalTemperature ?? f.environment?.temperature)));
  const humid = average(farms.map((f) => Number(f.environment?.totalHumidity ?? f.environment?.humidity)));
  const ph = average(farms.map((f) => Number(f.environment?.pH ?? f.environment?.ph ?? f.environment?.soilPh)));
  const light = average(farms.map((f) => Number(f.environment?.illumination ?? f.environment?.light)));

  const npkObjs = farms
    .map((f) => normalizeNpkObj(f.environment?.NPK ?? f.environment?.npk ?? f.environment?.soilNpk))
    .filter(Boolean);
  const avgN = average(npkObjs.map((o) => o.n));
  const avgP = average(npkObjs.map((o) => o.p));
  const avgK = average(npkObjs.map((o) => o.k));
  const npk = avgN !== null || avgP !== null || avgK !== null ? { n: avgN ?? 0, p: avgP ?? 0, k: avgK ?? 0 } : null;

  return { severity, temp, humid, ph, light, npk };
}

  function AllFarmStatusPanel({
    farms,
    metricKey,
    metricOptions,
    onMetricChange,
    focusedFarmId,
    onFocusFarm,
    onOpenFarm,
  }) {
  const unit = unitOf(metricKey);
  const metricIcons = {
    severity: Bug,
    temp: Thermometer,
    humid: Droplets,
    npk: TestTubes,
    ph: Leaf,
    light: Sun,
  };

  return (
    <div
      className="panel sectorPanel farmStatusPanel"
      onClick={(e) => {
        const target = e.target;
        if (!(target instanceof Element)) return;
        if (target.closest(".farmStatusItem")) return;
        if (target.closest(".sectorMetricIconBtn")) return;
        onFocusFarm?.(null);
      }}
    >
      <div className="panelHeader">
        <div className="panelTitle">{"\ub18d\uc7a5 \ubcc4 \uc0c1\ud0dc"}</div>
        {metricOptions?.length ? (
          <div className="sectorMetricIconRow">
            {metricOptions.map((m) => {
              const Icon = metricIcons[m.key];
              return (
                <button
                  key={m.key}
                  type="button"
                  className={`sectorMetricIconBtn metric-${m.key} ${m.key === metricKey ? "active" : ""}`}
                  title={m.label}
                  onClick={() => onMetricChange?.(m.key)}
                >
                  {Icon ? <Icon size={16} /> : "?"}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {farms.length === 0 ? (
        <div className="sectorEmpty">{"\ub18d\uc7a5 \ub370\uc774\ud130\uac00 \uc5c6\uc2b5\ub2c8\ub2e4."}</div>
      ) : (
          <div
            className="farmStatusList"
            onClick={(e) => {
              const target = e.target;
              if (target instanceof Element && target.closest(".farmStatusItem")) return;
              onFocusFarm?.(null);
            }}
          >
            {farms.map((farm) => {
              const env = farm.environment || {};
              const metricValue = getFarmMetricValue(env, metricKey);
              const valueForColor =
                metricKey === "npk"
                  ? normalizeNpkObj(env.NPK ?? env.npk ?? env.soilNpk)
                  : metricValue;
              const hasMetric = metricKey === "npk"
                ? valueForColor !== null && valueForColor !== undefined
                : Number.isFinite(Number(metricValue));
              const displayValue = hasMetric
                ? (metricKey === "npk" ? getFarmNpkDisplay(env) : formatSig(metricValue, 4))
                : "-";
              const isActive = focusedFarmId === farm.id;
              const isDimmed = Boolean(focusedFarmId) && !isActive;
              const cellClass = isDimmed ? "cellGray" : colorByMetric(metricKey, valueForColor);
              const abnormalLogCountRaw =
                farm.abnormalLogCount ?? farm.abnormal_count ?? farm.abnormalCount ?? farm.abnormal_count_total ?? 0;
              const abnormalLogCount = Math.max(0, Number(abnormalLogCountRaw) || 0);
              const badgeText = abnormalLogCount > 99 ? "99+" : String(abnormalLogCount);
              return (
                <button
                  key={farm.id}
                  type="button"
                  className={`farmStatusItem ${cellClass} ${isActive ? "active" : ""}`}
                  onClick={() => {
                    if (isActive) {
                      onOpenFarm?.(farm.id);
                      return;
                    }
                    onFocusFarm?.(farm.id);
                  }}
                  title={farm.name || `Farm ${farm.id}`}
                >
                  <span
                    className={`farmStatusBadge ${abnormalLogCount > 0 ? "isAbnormal" : "isNormal"}`}
                    aria-label={abnormalLogCount > 0 ? `비정상 로그 ${badgeText}개` : "비정상 로그 없음"}
                  >
                    {abnormalLogCount > 0 ? badgeText : ""}
                  </span>
                  <div className="farmStatusName">{farm.name || `Farm ${farm.id}`}</div>
                  <div className={`farmStatusValue ${colorByMetric(metricKey, valueForColor)}`}>
                    {displayValue}{hasMetric ? unit : ""}
                  </div>
                </button>
              );
          })}
        </div>
      )}
    </div>
  );
}

function shortenFarmName(name) {
  const safeName = String(name || "").trim();
  if (!safeName) return "Farm";
  const parts = safeName.split(/\s+/).filter(Boolean);
  const initials = parts
    .map((part) => {
      const match = part.match(/[A-Za-z0-9]/);
      return match ? match[0] : "";
    })
    .filter(Boolean)
    .join("");
  return (initials || safeName.slice(0, 1)).toUpperCase();
}

function reportDateKey(report) {
  const dateValue = report?.createdAt || report?.create_time || report?.createTime || report?.label || "";
  if (!dateValue) return "";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

function reportRiskValue(report) {
  const raw = report?.risk_level ?? report?.risk ?? report?.value ?? "";
  const numeric = Number(String(raw).replace("%", "").trim());
  return Number.isFinite(numeric) ? numeric : null;
}

function toRiskLevel(value) {
  if (!Number.isFinite(value)) return 1;
  if (value >= 80) return 5;
  if (value >= 60) return 4;
  if (value >= 40) return 3;
  if (value >= 20) return 2;
  return 1;
}

function buildMetricItems(env) {
  return [
    { key: "temp", label: "온도", value: formatSig(env.temp, 3), unit: "\xb0C", Icon: Thermometer, iconColor: "#ef4444", iconBg: "#fef2f2" },
    { key: "hum", label: "습도", value: formatSig(env.humid, 3), unit: "%", Icon: Droplets, iconColor: "#3b82f6", iconBg: "#eff6ff" },
    { key: "ph", label: "산도", value: formatSig(env.ph, 3), unit: "pH", Icon: Leaf, iconColor: "#22c55e", iconBg: "#ecfdf3" },
    { key: "lux", label: "조도", value: formatInt(env.light), unit: "\xb5mol", Icon: Sun, iconColor: "#f59e0b", iconBg: "#fff7ed" },
    { key: "npk", label: "NPK", value: formatNpkRatioTwo(env.npk), unit: "%", Icon: TestTubes, iconColor: "#f59e0b", iconBg: "#fff7ed" },
  ];
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [farms, setFarms] = useState([]);
  const [selectedFarmId, setSelectedFarmId] = useState(null);
  const [metricKey, setMetricKey] = useState("severity");
  const sectorPanelRef = useRef(null);
  const [selectedSector, setSelectedSector] = useState(null);
  const [sectorEnvMap, setSectorEnvMap] = useState({});
  const [reportData, setReportData] = useState([]);
  const [metrics, setMetrics] = useState([]);
  const [logs, setLogs] = useState([]);
  const [allFarmFocusId, setAllFarmFocusId] = useState(null);

  const [allRobots, setAllRobots] = useState([]);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [galleryPreview, setGalleryPreview] = useState({
    count: 0,
    photoUrl: "",
    farmId: null,
    sectorId: null,
  });
  const [modal, setModal] = useState(null);
  const [farmFilter, setFarmFilter] = useState("ALL");
  const [onlyInWork, setOnlyInWork] = useState(false);
  const [stopFilter, setStopFilter] = useState("ALL");
  const [returnFilter, setReturnFilter] = useState("ALL");
  const [modeFilter, setModeFilter] = useState("ALL");
  const [selectedIds, setSelectedIds] = useState([]);
  const [addFarmOpen, setAddFarmOpen] = useState(false);
  const [addFarmForm, setAddFarmForm] = useState({
    name: "",
    address: "",
    row: "3",
    column: "3",
    floors: "1",
  });
  const [savingFarm, setSavingFarm] = useState(false);
  const isAllSelected = selectedFarmId === "ALL";

  const metricOptions = useMemo(
    () => [
      { key: "severity", label: "병해충" },
      { key: "temp", label: "온도" },
      { key: "humid", label: "습도" },
      { key: "npk", label: "NPK" },
      { key: "ph", label: "산도" },
      { key: "light", label: "조도" },
    ],
    []
  );

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const list = await fetchFarms();
        const normalized = list.map((f) => ({
          id: f.farmId || f.id,
          name: f.name || f.address || `Farm ${f.farmId || f.id}`,
          environment: f.environment || {},
          row: f.row ?? 0,
          column: f.column ?? 0,
        }));
        if (!mounted) return;
        setFarms(normalized);
        setSelectedFarmId("ALL");

        const robotChunks = await Promise.all(
          normalized.map(async (f) => {
            const res = await fetchRobotsByFarm(f.id);
            const robots = res?.robots || [];
            return robots.map((r) => ({
              id: r.robotId || r.id,
              name: r.name || r.SN || `Robot ${r.robotId || r.id}`,
              farmId: f.id,
              farmName: f.name,
              status: r.status || "IDLE",
              mode: r.mode || "Auto",
            }));
          })
        );
        if (mounted) setAllRobots(robotChunks.flat());
      } catch {
        if (mounted) {
          setFarms([]);
          setAllRobots([]);
        }
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    setSelectedSector(null);
  }, [selectedFarmId]);

  useEffect(() => {
    const handleOutsideSectorClick = (event) => {
      const panel = sectorPanelRef.current;
      if (!panel) return;
      if (!panel.contains(event.target)) {
        setSelectedSector(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideSectorClick);
    return () => document.removeEventListener("mousedown", handleOutsideSectorClick);
  }, []);


  useEffect(() => {
    if (!selectedFarmId) return;
    let mounted = true;
    const buildSectorNameMap = (sectors) => {
      const map = new Map();
      sectors.forEach((s) => {
        const id = s.sectorId || s.id;
        const rowLabel = rowLabelFromNumber(s.row);
        const col = s.col ?? s.column;
        const label = rowLabel && col ? `${rowLabel}-${col}` : s.name || `Sector ${id}`;
        if (id) map.set(id, label);
      });
      return map;
    };
    const loadAllReports = async () => {
      try {
        if (farms.length === 0) {
          if (mounted) setReportData([]);
          return;
        }
        const chunks = await Promise.all(
          farms.map(async (f) => {
            try {
              return await fetchReportsByFarm(f.id);
            } catch {
              return null;
            }
          })
        );
        const map = new Map();
        chunks.forEach((res, idx) => {
          const list = res?.reports || [];
          const farm = farms[idx];
          list.forEach((r) => {
            const key = reportDateKey(r);
            if (!key) return;
            const value = reportRiskValue(r);
            if (value === null) return;
            const mapKey = `${farm.id}|${key}`;
            const current = map.get(mapKey);
            const mergedValue = current ? Math.max(Number(current.value) || 0, value) : value;
            map.set(mapKey, {
              label: farm.name,
              farmId: farm.id,
              farmName: farm.name,
              createdAt: key,
              value: mergedValue,
              threeLineSummary: r.three_line_summary, // Store three_line_summary
            });
          });
        });
        const list = Array.from(map.values()).sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        if (mounted) {
          setReportData(list);
        }
      } catch {
        if (mounted) setReportData([]);
      }
    };
    if (selectedFarmId === "ALL") {
      setSectorEnvMap({});
      loadAllReports();
      const loadAllLogs = async () => {
        try {
          if (farms.length === 0) {
            if (mounted) setLogs([]);
            return;
          }
          const chunks = await Promise.all(
            farms.map(async (farm) => {
              const [sectorRes, farmLogsRes, robotsRes, reportsRes] = await Promise.all([
                fetchSectors(farm.id),
                fetchFarmLogs(farm.id),
                fetchRobotsByFarm(farm.id),
                fetchReportsByFarm(farm.id),
              ]);
              const sectors = sectorRes?.sectors || [];
              const sectorNameMap = buildSectorNameMap(sectors);
              const farmLogs = farmLogsRes?.logs || [];
              const farmItems = farmLogs.map((l) => {
                const createdAt = l.createdAt || l.create_time || l.created_at;
                const ts = new Date(createdAt || 0).getTime();
                return {
                  id: `farm-${farm.id}-${l.logId || l.id || Math.random()}`,
                  title: l.title || "농장 로그",
                  sourceType: "농장",
                  sourceName: farm.name,
                  category: l.type || l.category || "농장",
                  status: l.isAbnormal ? "ABNORMAL" : "NORMAL",
                  sector: l.sectorId ? sectorNameMap.get(l.sectorId) || "전체" : "전체",
                  date: formatLogDate(createdAt),
                  ts,
                };
              });
              const robots = robotsRes?.robots || [];
              const robotLogChunks = await Promise.all(
                robots.map(async (r) => {
                  try {
                    const res = await fetchRobotLogs(r.robotId || r.id);
                    const logs = res?.logs || [];
                    return logs.map((l) => {
                      const createdAt = l.createdAt || l.create_time || l.created_at;
                      const ts = new Date(createdAt || 0).getTime();
                      return {
                        id: `robot-${r.robotId || r.id}-${l.logId || l.id || Math.random()}`,
                        title: l.title || "로봇 로그",
                        sourceType: "로봇",
                        sourceName: r.name || r.SN || `Robot ${r.robotId || r.id}`,
                        category: l.type || l.category || "로봇",
                        status: l.isAbnormal ? "ABNORMAL" : "NORMAL",
                        sector: "전체",
                        date: formatLogDate(createdAt),
                        ts,
                      };
                    });
                  } catch {
                    return [];
                  }
                })
              );
              const reportLogs = (reportsRes?.reports || []).map((r) => {
                const createdAt = r.createdAt || r.create_time || r.createTime;
                const ts = new Date(createdAt || 0).getTime();
                return {
                  id: `report-${farm.id}-${r.reportId || r.id || Math.random()}`,
                  title: `${farm.name} 리포트`,
                  sourceType: "리포트",
                  sourceName: farm.name,
                  category: "리포트",
                  status: "NORMAL",
                  sector: "전체",
                  date: formatLogDate(createdAt),
                  ts,
                };
              });
              return [...farmItems, ...robotLogChunks.flat(), ...reportLogs];
            })
          );
          const combined = chunks
            .flat()
            .filter((item) => Number.isFinite(item.ts));
          const limited = pickLatestByType(combined, 10);
          if (mounted) setLogs(limited);
        } catch {
          if (mounted) setLogs([]);
        }
      };
      loadAllLogs();
      return () => {
        mounted = false;
      };
    }
    const load = async () => {
      try {
        const sectorRes = await fetchSectors(selectedFarmId);
        const sectors = sectorRes?.sectors || [];
        const map = buildSectorEnvMap(sectors);
        if (!mounted) return;
        setSectorEnvMap(map);

        const sectorNameMap = buildSectorNameMap(sectors);
        const farm = farms.find((f) => f.id === selectedFarmId);
        const logsRes = await fetchFarmLogs(selectedFarmId);
        const farmLogs = logsRes?.logs || [];
        const farmLogItems = farmLogs.map((l) => {
          const createdAt = l.createdAt || l.create_time || l.created_at;
          const ts = new Date(createdAt || 0).getTime();
          return {
            id: `farm-${l.logId || l.id || Math.random()}`,
            title: l.title || "농장 로그",
            sourceType: "농장",
            sourceName: farm?.name || "농장",
            category: l.type || l.category || "농장",
            status: l.isAbnormal ? "ABNORMAL" : "NORMAL",
            sector: l.sectorId ? sectorNameMap.get(l.sectorId) || "전체" : "전체",
            date: formatLogDate(createdAt),
            ts,
          };
        });

        const robotRes = await fetchRobotsByFarm(selectedFarmId);
        const robots = robotRes?.robots || [];
        const robotLogChunks = await Promise.all(
          robots.map(async (r) => {
            try {
              const res = await fetchRobotLogs(r.robotId || r.id);
              const logs = res?.logs || [];
              return logs.map((l) => {
                const createdAt = l.createdAt || l.create_time || l.created_at;
                const ts = new Date(createdAt || 0).getTime();
                return {
                  id: `robot-${r.robotId || r.id}-${l.logId || l.id || Math.random()}`,
                  title: l.title || "로봇 로그",
                  sourceType: "로봇",
                  sourceName: r.name || r.SN || `Robot ${r.robotId || r.id}`,
                  category: l.type || l.category || "로봇",
                  status: l.isAbnormal ? "ABNORMAL" : "NORMAL",
                  sector: "전체",
                  date: formatLogDate(createdAt),
                  ts,
                };
              });
            } catch {
              return [];
            }
          })
        );
        const reportsRes = await fetchReportsByFarm(selectedFarmId);
        const list = reportsRes?.reports || [];
        const reportLogItems = list.map((r) => {
          const createdAt = r.createdAt || r.create_time || r.createTime;
          const ts = new Date(createdAt || 0).getTime();
          return {
            id: `report-${r.reportId || r.id || Math.random()}`,
            title: `${farm?.name || "농장"} 리포트`,
            sourceType: "리포트",
            sourceName: farm?.name || "농장",
            category: "리포트",
            status: "NORMAL",
            sector: "전체",
            date: formatLogDate(createdAt),
            ts,
          };
        });
        const combinedLogs = [...farmLogItems, ...robotLogChunks.flat(), ...reportLogItems]
          .filter((item) => Number.isFinite(item.ts));
        setLogs(pickLatestByType(combinedLogs, 10));

        const parsed = list
          .map((r) => {
            const dateValue = reportDateKey(r);
            const rawCreatedAt = r.createdAt || r.create_time || r.createTime || r.created_at || r.label || "";
            const value = r.risk_level; // Use risk_level
            const threeLineSummary = r.three_line_summary; // Use three_line_summary
            return {
              label: dateValue || "",
              value,
              // Keep the raw created time so Day mode can paginate by report (not just by date).
              // RiskChart will derive YYYY-MM-DD for grouping separately.
              createdAt: rawCreatedAt || dateValue || "",
              summary: r.summary_report || r.summary || r.content || "", // Use summary_report
              threeLineSummary: threeLineSummary || "", // Store three_line_summary
            };
          })
          .sort((a, b) => {
            const da = new Date(a.createdAt || a.label).getTime();
            const db = new Date(b.createdAt || b.label).getTime();
            return db - da;
          });
        setReportData(parsed);

      } catch {
        if (mounted) {
          setSectorEnvMap({});
          setReportData([]);
          setLogs([]);

        }
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [selectedFarmId, farms]);

  useEffect(() => {
    if (!selectedFarmId) return;
    let mounted = true;
    const loadGallery = async () => {
      try {
        if (selectedFarmId === "ALL") {
          const targetFarms = farms.filter((f) => f.id && f.id !== "ALL");
          const sectorLists = await Promise.all(
            targetFarms.map(async (farm) => {
              const res = await fetchSectors(farm.id);
              const sectors = res?.sectors || [];
              return sectors.map((s) => ({ ...s, _farmId: farm.id }));
            })
          );
          const sectors = sectorLists.flat();
          const photoLists = await Promise.all(
            sectors.map(async (s) => {
              const sectorId = s.sectorId || s.id;
              const photosRes = await fetchSectorPhotos(sectorId);
              const photos = photosRes?.photos || [];
              return photos.map((p) => ({ ...p, _sectorId: sectorId, _farmId: s._farmId }));
            })
          );
          const allPhotos = photoLists.flat();
          const totalCount = allPhotos.length;
          const sorted = allPhotos.sort((a, b) => {
            const da = new Date(a.time_stamp || a.created_at || a.createdAt || 0).getTime();
            const db = new Date(b.time_stamp || b.created_at || b.createdAt || 0).getTime();
            return db - da;
          });
          const latestUnchecked = sorted.find((p) => p && p.is_checked === false) || null;
          const latest = latestUnchecked || sorted[0] || null;
          if (mounted) {
            const previewUrl =
              latest?.originUrl ||
              latest?.origin_url ||
              latest?.segUrl ||
              latest?.seg_url ||
              latest?.imageUrl ||
              latest?.image_url ||
              latest?.url ||
              "";
            setGalleryPreview({
              count: totalCount,
              photoUrl: previewUrl,
              farmId: latest?._farmId || null,
              sectorId: latest?._sectorId || null,
            });
          }
          return;
        }

        const sectorsRes = await fetchSectors(selectedFarmId);
        const sectors = sectorsRes?.sectors || [];
        const photoLists = await Promise.all(
          sectors.map(async (s) => {
            const sectorId = s.sectorId || s.id;
            const photosRes = await fetchSectorPhotos(sectorId);
            const photos = photosRes?.photos || [];
            return photos.map((p) => ({ ...p, _sectorId: sectorId, _farmId: selectedFarmId }));
          })
        );
        const allPhotos = photoLists.flat();
        const uncheckedCount = allPhotos.filter((p) => p && p.is_checked === false).length;
        const sorted = allPhotos.sort((a, b) => {
          const da = new Date(a.time_stamp || a.created_at || a.createdAt || 0).getTime();
          const db = new Date(b.time_stamp || b.created_at || b.createdAt || 0).getTime();
          return db - da;
        });
        const unchecked = sorted.filter((p) => p && p.is_checked === false);
        const latest = unchecked[0] || sorted[0] || null;
        if (mounted) {
          const previewUrl =
            latest?.originUrl ||
            latest?.origin_url ||
            latest?.segUrl ||
            latest?.seg_url ||
            latest?.imageUrl ||
            latest?.image_url ||
            latest?.url ||
            "";
          setGalleryPreview({
            count: uncheckedCount,
            photoUrl: previewUrl,
            farmId: latest?._farmId || null,
            sectorId: latest?._sectorId || null,
          });
        }
      } catch {
        if (mounted) {
          setGalleryPreview({ count: 0, photoUrl: "", farmId: null, sectorId: null });
        }
      }
    };
    loadGallery();
    return () => {
      mounted = false;
    };
  }, [selectedFarmId, farms]);

  useEffect(() => {
    if (!selectedFarmId) return;
    if (selectedFarmId === "ALL") {
      const allEnv = aggregateEnvFromFarms(farms);
      const focusedFarm = allFarmFocusId ? farms.find((f) => f.id === allFarmFocusId) : null;
      const focusedEnv = focusedFarm?.environment || null;
      if (focusedEnv) {
        setMetrics(
          buildMetricItems({
          severity: focusedEnv.severity ?? focusedEnv.pest,
            temp: focusedEnv.totalTemperature ?? focusedEnv.temperature,
            humid: focusedEnv.totalHumidity ?? focusedEnv.humidity,
            npk: focusedEnv.NPK,
            ph: focusedEnv.pH,
            light: focusedEnv.illumination ?? focusedEnv.light,
          })
        );
      } else {
        setMetrics(buildMetricItems(allEnv));
      }
      return;
    }
    const farm = farms.find((f) => f.id === selectedFarmId);
    const farmEnv = farm?.environment || {};
    const sectorEnv = selectedSector ? sectorEnvMap?.[selectedSector] : null;
    const activeEnv = selectedSector
      ? {
          severity: sectorEnv?.severity ?? sectorEnv?.pest,
          temp: sectorEnv?.temp,
          humid: sectorEnv?.humid,
          npk: sectorEnv?.npkObj ?? sectorEnv?.npk,
          ph: sectorEnv?.ph,
          light: sectorEnv?.light,
        }
      : {
          severity: farmEnv.severity ?? farmEnv.pest,
          temp: farmEnv.totalTemperature,
          humid: farmEnv.totalHumidity,
          npk: farmEnv.NPK,
          ph: farmEnv.pH,
          light: farmEnv.illumination,
        };
    setMetrics(buildMetricItems(activeEnv));
  }, [selectedFarmId, farms, selectedSector, sectorEnvMap, allFarmFocusId]);

  useEffect(() => {
    if (selectedFarmId !== "ALL") {
      setAllFarmFocusId(null);
    }
  }, [selectedFarmId]);

  const farmRobots = useMemo(() => {
    if (!selectedFarmId) return [];
    if (selectedFarmId === "ALL") return allRobots;
    return allRobots.filter((r) => String(r.farmId) === String(selectedFarmId));
  }, [allRobots, selectedFarmId]);

  useEffect(() => {
    if (!farmRobots.length) return undefined;
    const interval = window.setInterval(() => {
      setCarouselIndex((prev) => (prev + 1) % farmRobots.length);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [farmRobots.length]);

  const robotCarouselItem = useMemo(() => {
    if (!farmRobots.length) return null;
    const robot = farmRobots[carouselIndex % farmRobots.length];
    const status = (robot.status || "").toUpperCase();
    const mode = (robot.mode || "").toUpperCase();
    const getIcon = () => {
      if (status.includes("CHARG") || mode.includes("CHARG")) return ClockIcon;
      if (status.includes("RETURN") || mode.includes("RETURN")) return ArrowRight;
      if (status.includes("AUTO") || mode.includes("AUTO") || status.includes("RUN")) return Eye;
      return Zap;
    };
    const getLabel = () => {
      if (status.includes("CHARG") || mode.includes("CHARG")) return "충전 중";
      if (status.includes("RETURN") || mode.includes("RETURN")) return "복귀 중";
      if (status.includes("AUTO") || mode.includes("AUTO") || status.includes("RUN")) return "순찰 중";
      return "상태 정보 없음";
    };
    const progress = robot.progress ?? robot.battery ?? robot.chargePercent ?? null;
    return {
      id: robot.id,
      name: robot.name || `로봇 ${robot.id}`,
      farmId: robot.farmId,
      Icon: getIcon(),
      statusLabel: getLabel(),
      detail:
        progress !== null
          ? `진행률 ${progress}%`
          : robot.farmName
          ? `${robot.farmName} 배치`
          : "현재 작동 정보 없음",
    };
  }, [farmRobots, carouselIndex]);
  const RobotIcon = robotCarouselItem?.Icon;


  const closeModal = () => setModal(null);

  const filteredRobots = useMemo(() => {
    let list = [...allRobots];
    if (farmFilter !== "ALL") list = list.filter((r) => String(r.farmId) === String(farmFilter));
    if (modeFilter !== "ALL") {
      const wantAuto = modeFilter === "AUTO";
      list = list.filter((r) => ((r.mode || r.status || "").toUpperCase() === "AUTO") === wantAuto);
    }
    if (modal?.type === "STOP_SELECT") {
      if (stopFilter === "WORKING") list = list.filter((r) => r.status === "AUTO" || r.status === "RUNNING");
      if (stopFilter === "IDLE") list = list.filter((r) => r.status !== "AUTO" && r.status !== "RUNNING");
    }
    if (modal?.type === "RETURN_SELECT") {
      if (returnFilter === "WORKING") list = list.filter((r) => r.status === "AUTO" || r.status === "RUNNING");
      if (returnFilter === "IDLE") list = list.filter((r) => r.status !== "AUTO" && r.status !== "RUNNING");
    }
    if (onlyInWork) list = list.filter((r) => r.status === "AUTO" || r.status === "RUNNING");
    return list;
  }, [allRobots, farmFilter, onlyInWork, modeFilter, modal?.type, stopFilter, returnFilter]);

  const selectedRobots = useMemo(() => {
    const map = new Map(allRobots.map((r) => [r.id, r]));
    return selectedIds.map((id) => map.get(id)).filter(Boolean);
  }, [selectedIds, allRobots]);

  const toggleOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAll = () => {
    const allIds = filteredRobots.map((r) => r.id);
    const allSelected = allIds.length > 0 && allIds.every((id) => selectedIds.includes(id));
    setSelectedIds(allSelected ? selectedIds.filter((id) => !allIds.includes(id)) : Array.from(new Set([...selectedIds, ...allIds])));
  };



  const onConfirmFinal = async () => {
    const map = new Map(allRobots.map((r) => [r.id, r]));
    try {
      if (modal?.type === "AUTO_CONFIRM") {
        const updates = selectedIds.map((id) => {
          const r = map.get(id);
          const isAuto = (r?.mode || r?.status || "").toUpperCase() === "AUTO";
          const nextMode = isAuto ? "Manual" : "Auto";
          return { id, nextMode };
        });
        await Promise.all(updates.map((u) => updateRobot(u.id, { mode: u.nextMode })));
        setAllRobots((prev) =>
          prev.map((r) => {
            const u = updates.find((x) => x.id === r.id);
            if (!u) return r;
            return { ...r, mode: u.nextMode, status: u.nextMode === "Auto" ? "AUTO" : r.status };
          })
        );
      }
      if (modal?.type === "RETURN_CONFIRM") {
        await Promise.all(selectedIds.map((id) => robotActionReturn(id)));
      }
      if (modal?.type === "STOP_CONFIRM") {
        await Promise.all(selectedIds.map((id) => robotActionPause(id)));
      }
    } finally {
      closeModal();
    }
  };

  const selectedFarm = useMemo(
    () => (selectedFarmId && selectedFarmId !== "ALL" ? farms.find((f) => f.id === selectedFarmId) || farms[0] : null),
    [farms, selectedFarmId]
  );
  const farmTabs = useMemo(() => [{ id: "ALL", name: "ALL" }, ...farms], [farms]);
  const { listRef, visibleItems } = useTabPager(farmTabs);

  const onCreateFarm = async (event) => {
    event.preventDefault();
    if (savingFarm) return;
    setSavingFarm(true);
    try {
      const payload = {
        name: addFarmForm.name.trim() || "New Farm",
        address: addFarmForm.address.trim(),
        row: Number(addFarmForm.row) || 1,
        column: Number(addFarmForm.column) || 1,
        floors: Number(addFarmForm.floors) || 1,
      };
      const created = await createFarm(payload);
      const farmId = created?.farmId || created?.id;
      let farmDetail = null;
      if (farmId) farmDetail = await fetchFarm(farmId);
      const normalized = farmDetail
        ? {
            id: farmDetail.farmId || farmDetail.id,
            name: farmDetail.name || farmDetail.address || `Farm ${farmId}`,
            environment: farmDetail.environment || {},
            row: farmDetail.row ?? 0,
            column: farmDetail.column ?? 0,
            floors: farmDetail.floors ?? 1,
            address: farmDetail.address || "",
          }
        : {
            id: farmId || `temp-${Date.now()}`,
            name: payload.name,
            environment: {},
            row: payload.row,
            column: payload.column,
            floors: payload.floors,
            address: payload.address || "",
          };
      setFarms((prev) => [...prev, normalized]);
      setSelectedFarmId(normalized.id);
      setAddFarmOpen(false);
      setAddFarmForm({ name: "", address: "", row: "3", column: "3", floors: "1" });
    } finally {
      setSavingFarm(false);
    }
  };

  const robotCard = (
    <button
      type="button"
      className="dashBottomCard dashRobotCard"
      onClick={() => {
        if (!robotCarouselItem) return;
        navigate("/robot", { state: { robotId: robotCarouselItem.id, farmId: robotCarouselItem.farmId || selectedFarmId } });
      }}
    >
      {robotCarouselItem ? (
        <div className="dashRobotCardInner">
          <span className="dashRobotIcon">
            {RobotIcon ? <RobotIcon size={28} color="#7c3aed" /> : null}
          </span>
          <div className="dashRobotText">
            <div className="dashRobotName">{robotCarouselItem.name}</div>
            <div className="dashRobotStatus">{robotCarouselItem.statusLabel}</div>
            <div className="dashRobotDetail">{robotCarouselItem.detail}</div>
          </div>
          <span className="dashRobotArrow">
            <span className="dashRobotArrowIcon"></span>
          </span>
        </div>
      ) : (
        <div className="dashBottomCardBody">등록된 로봇 정보가 없습니다.</div>
      )}
    </button>
  );

  const galleryCard = (
    <button
      type="button"
      className="dashBottomCard dashGalleryCard"
      onClick={() => {
        if (!selectedFarmId) return;
        if (selectedFarmId === "ALL") {
          if (!galleryPreview.farmId || !galleryPreview.sectorId) return;
          navigate("/gallery", { state: { farmId: galleryPreview.farmId, sectorId: galleryPreview.sectorId } });
          return;
        }
        navigate("/gallery", { state: { farmId: selectedFarmId } });
      }}
    >
      <div className="dashGalleryText">
        <div className="dashGalleryTitle">갤러리</div>
        <div className="dashGalleryCount">업데이트 항목 {galleryPreview.count}건</div>
        <div className="dashGalleryLink">→ 바로가기</div>
      </div>
      <div className="dashGalleryThumb">
        {galleryPreview.photoUrl ? (
          <img src={galleryPreview.photoUrl} alt="최근 사진" />
        ) : (
          <div className="dashGalleryPlaceholder">이미지 없음</div>
        )}
      </div>
    </button>
  );

  if (!selectedFarmId) {
    return (
      <div className="dashPage">
        <div>농장 데이터가 없습니다.</div>
      </div>
    );
  }

  return (
    <div className="dashPage">
      <div className="dashLayout">
        <div className="dashFarmTabsWrap">
          <div className="dashFarmTabs" ref={listRef}>
            {visibleItems.map((farm) => {
              const fullName = farm.name || `Farm ${farm.id}`;
              return (
                <button
                  key={farm.id}
                  type="button"
                  className={`dashFarmTab ${farm.id === selectedFarmId ? "active" : ""}`}
                  onClick={() => setSelectedFarmId(farm.id)}
                  data-tab-btn="true"
                  title={fullName}
                >
                  {farm.id === "ALL" ? "ALL" : shortenFarmName(fullName)}
                </button>
              );
            })}
          </div>
          <div className="dashFarmTools">
            <button
              type="button"
              className="dashFarmToolBtn"
              onClick={() => setAddFarmOpen(true)}
              title="농장 추가"
            >
              <Plus size={20} />
            </button>
            <button
              type="button"
              className="dashFarmToolBtn"
              onClick={() => {
                if (!selectedFarmId || selectedFarmId === "ALL") return;
                navigate(`/farm/${selectedFarmId}`);
              }}
              title="농장 설정"
            >
              <Settings size={20} />
            </button>
          </div>
        </div>

        <div className={`dashMain ${isAllSelected ? "allMode" : ""}`}>
          <MetricCards items={metrics} />

          <div className="dashRowMid">
            {isAllSelected ? (
              <AllFarmStatusPanel
                farms={farms}
                metricKey={metricKey}
                metricOptions={metricOptions}
                onMetricChange={setMetricKey}
                focusedFarmId={allFarmFocusId}
                onFocusFarm={(id) => setAllFarmFocusId(id)}
                onOpenFarm={(id) => {
                  if (!id) return;
                  // In ALL view: second click on the active farm switches dashboard to that farm view.
                  setSelectedFarmId(id);
                  setAllFarmFocusId(null);
                  setSelectedSector(null);
                }}
              />
            ) : (
              <FarmRight
                title={"\uc139\ud130 \ubcc4 \uc0c1\ud0dc"}
                metricKey={metricKey}
                metricOptions={metricOptions}
                onMetricChange={setMetricKey}
                sectorEnvMap={sectorEnvMap}
                selectedSector={selectedSector}
                onSelectSector={setSelectedSector}
                onOpenSectorGallery={async (sectorId) => {
                  if (!sectorId || !selectedFarmId) return;
                  try {
                    const res = await fetchSectorPhotos(sectorId);
                    const photos = res?.photos || [];
                    if (!photos.length) {
                      window.alert("이미지가 없습니다.");
                      return;
                    }
                  } catch {
                    window.alert("이미지를 불러오지 못했습니다.");
                    return;
                  }
                  navigate("/gallery", {
                    state: { farmId: selectedFarmId, sectorId },
                  });
                }}
                maxRows={selectedFarm?.row}
                maxCols={selectedFarm?.column}
                panelRef={sectorPanelRef}
                fitToPanel
              />
            )}

            <div className={`dashRightStack ${isAllSelected ? "allMode" : ""}`}>
              <RiskChart title="병해충 위험" reports={reportData} rangeLabel="7 Days" allMode={isAllSelected} farms={farms} />
              {isAllSelected ? (
                <>
                  {robotCard}
                  {galleryCard}
                </>
              ) : null}
            </div>
          </div>

          {!isAllSelected && (
            <div className="dashRowBottom">
              <div className="dashLogPanel">
                <LogTable title="전체 로그" items={logs} />
              </div>
              <div className="dashBottomExtras">
                {robotCard}
                {galleryCard}
              </div>
            </div>
          )}
        </div>

      <RobotModal
        modalType={modal?.type}
        farms={[{ id: "ALL", name: "\uc804\uccb4" }, ...farms]}
        robots={filteredRobots}
        selectedIds={selectedIds}
        selectedRobots={selectedRobots}
        farmFilter={farmFilter}
        setFarmFilter={setFarmFilter}
        onlyInWork={onlyInWork}
        setOnlyInWork={setOnlyInWork}
        modeFilter={modeFilter}
        setModeFilter={setModeFilter}
        stopFilter={stopFilter}
        setStopFilter={setStopFilter}
        returnFilter={returnFilter}
        setReturnFilter={setReturnFilter}
        onToggleOne={toggleOne}
        onToggleAll={toggleAll}
        onClose={closeModal}
        onConfirmFinal={onConfirmFinal}
      />

      {addFarmOpen && (
        <div className="dashModalOverlay" role="dialog" aria-modal="true">
          <div className="dashModalCard">
            <div className="dashModalHeader">
              <div className="dashModalTitle">농장 추가</div>
              <button type="button" className="dashModalClose" onClick={() => setAddFarmOpen(false)}>
                
              </button>
            </div>
            <form className="dashModalBody" onSubmit={onCreateFarm}>
              <label className="dashModalField">
                <span>농장 이름</span>
                <input
                  type="text"
                  value={addFarmForm.name}
                  onChange={(e) => setAddFarmForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="예) Farm A"
                />
              </label>
              <label className="dashModalField">
                <span>주소</span>
                <input
                  type="text"
                  value={addFarmForm.address}
                  onChange={(e) => setAddFarmForm((prev) => ({ ...prev, address: e.target.value }))}
                  placeholder="예) Seoul"
                />
              </label>
              <div className="dashModalRow">
                <label className="dashModalField">
                  <span>행 (Row)</span>
                  <input
                    type="number"
                    min="1"
                    value={addFarmForm.row}
                    onChange={(e) => setAddFarmForm((prev) => ({ ...prev, row: e.target.value }))}
                  />
                </label>
                <label className="dashModalField">
                  <span>열 (Column)</span>
                  <input
                    type="number"
                    min="1"
                    value={addFarmForm.column}
                    onChange={(e) => setAddFarmForm((prev) => ({ ...prev, column: e.target.value }))}
                  />
                </label>
                <label className="dashModalField">
                  <span>층수</span>
                  <input
                    type="number"
                    min="1"
                    value={addFarmForm.floors}
                    onChange={(e) => setAddFarmForm((prev) => ({ ...prev, floors: e.target.value }))}
                  />
                </label>
              </div>
              <div className="dashModalActions">
                <button type="button" className="dashModalGhost" onClick={() => setAddFarmOpen(false)}>
                  취소
                </button>
                <button type="submit" className="dashModalPrimary" disabled={savingFarm}>
                  추가
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
    </div>
  );
}
