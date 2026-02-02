import "./dashboard.css";
import "../farm/farmPage.css";
import "../robot/robotPage.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Thermometer, Droplets, TestTubes, Leaf, Sun, Clock3 as ClockIcon, Zap, Eye, ArrowRight } from "lucide-react";
import MetricCards from "./MetricCards.jsx";
import RiskChart from "./RiskChart.jsx";
import FarmRight from "../farm/FarmRight.jsx";
import LogTable from "./LogTable.jsx";
import { fetchFarms, fetchReportsByFarm, fetchSectors, fetchFarmLogs, fetchRobotsByFarm, fetchRobotSchedules, robotActionPause, robotActionReturn, updateRobot } from "../../lib/dataApi";
import useTabPager from "../../components/common/useTabPager";
import RobotModal from "../robot/RobotModal";
import { buildSectorEnvMap } from "../../lib/farmUtils";




function toEtaText(startAt) {
  const t = new Date(startAt).getTime();
  if (Number.isNaN(t)) return "-";
  const diff = Math.max(0, t - Date.now());
  const mins = Math.round(diff / 60000);
  if (mins < 60) return `${mins}분 후`;
  const hours = Math.floor(mins / 60);
  const remain = mins % 60;
  return `${hours}시간 ${remain}분 후`;
}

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
  return `${fmt(n)}:${fmt(p)}:${fmt(k)}%`;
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

function buildMetricItems(env) {
  return [
    { key: "temp", label: "온도", value: formatSig(env.temp, 3), unit: "\xb0C", Icon: Thermometer, iconColor: "#ef4444", iconBg: "#fef2f2" },
    { key: "hum", label: "습도", value: formatSig(env.humid, 3), unit: "%", Icon: Droplets, iconColor: "#3b82f6", iconBg: "#eff6ff" },
    { key: "ph", label: "산도", value: formatSig(env.ph, 3), unit: "pH", Icon: Leaf, iconColor: "#22c55e", iconBg: "#ecfdf3" },
    { key: "lux", label: "조도", value: formatInt(env.light), unit: "\xb5mol", Icon: Sun, iconColor: "#f59e0b", iconBg: "#fff7ed" },
    { key: "npk", label: "NPK", value: formatNpkRatioTwo(env.npk), unit: "", Icon: TestTubes, iconColor: "#f59e0b", iconBg: "#fff7ed" },
  ];
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [farms, setFarms] = useState([]);
  const [selectedFarmId, setSelectedFarmId] = useState(null);
  const [metricKey, setMetricKey] = useState("humid");
  const sectorPanelRef = useRef(null);
  const [selectedSector, setSelectedSector] = useState(null);
  const [sectorEnvMap, setSectorEnvMap] = useState({});
  const [reportData, setReportData] = useState([]);
  const [metrics, setMetrics] = useState([]);
  const [logs, setLogs] = useState([]);

  const [allRobots, setAllRobots] = useState([]);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [modal, setModal] = useState(null);
  const [farmFilter, setFarmFilter] = useState("ALL");
  const [onlyInWork, setOnlyInWork] = useState(false);
  const [stopFilter, setStopFilter] = useState("ALL");
  const [returnFilter, setReturnFilter] = useState("ALL");
  const [modeFilter, setModeFilter] = useState("ALL");
  const [selectedIds, setSelectedIds] = useState([]);

  const metricOptions = useMemo(
    () => [
      { key: "pest", label: "병해충" },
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
        setSelectedFarmId(normalized[0]?.id || null);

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
    const load = async () => {
      try {
        const sectorRes = await fetchSectors(selectedFarmId);
        const sectors = sectorRes?.sectors || [];
        const map = buildSectorEnvMap(sectors);
        if (!mounted) return;
        setSectorEnvMap(map);

        const logsRes = await fetchFarmLogs(selectedFarmId);
        const farmLogs = logsRes?.logs || [];
        const logItems = farmLogs.slice(0, 5).map((l) => ({
          id: l.logId || l.id,
          title: l.title,
          tag: l.type || l.category || "농장",
          date: (l.createdAt || "").toString().replace("T", " ").slice(0, 10),
          status: l.progressionRate > 70 ? "bad" : l.progressionRate > 30 ? "warn" : "ok",
        }));
        setLogs(logItems);

        const farm = farms.find((f) => f.id === selectedFarmId);
        const robotRes = await fetchRobotsByFarm(selectedFarmId);
        const robots = robotRes?.robots || [];
        const scheduleChunks = await Promise.all(
          robots.map(async (r) => {
            const res = await fetchRobotSchedules(r.robotId || r.id);
            const items = res?.schedules || [];
            return items.map((s) => ({
              id: s.scheduleId || s.id,
              title: `${farm?.name || "Farm"} 순찰`,
              robotName: (() => {
                const rawName = (r.name || "").trim();
                const serial = (r.SN || "").trim();
                return rawName && rawName !== serial ? rawName : `Robot ${r.robotId || r.id}`;
              })(),
              startAt: s.time,
              etaText: toEtaText(s.time),
              isActive: false,
            }));
          })
        );


        const reportsRes = await fetchReportsByFarm(selectedFarmId);
        const list = reportsRes?.reports || [];
        const parsed = list
          .map((r) => {
            const dateValue = r.createdAt || r.create_time || r.createTime || "";
            const numeric = Number(String(r.risk || "").replace("%", "").trim());
            const value = Number.isFinite(numeric) ? numeric : 0;
            return {
              label: dateValue ? dateValue.toString().slice(0, 10) : "",
              value,
              createdAt: dateValue,
              summary: r.summary || r.content || "",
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
    const farm = farms.find((f) => f.id === selectedFarmId);
    const farmEnv = farm?.environment || {};
    const sectorEnv = selectedSector ? sectorEnvMap?.[selectedSector] : null;
    const activeEnv = selectedSector
      ? {
          pest: sectorEnv?.pest,
          temp: sectorEnv?.temp,
          humid: sectorEnv?.humid,
          npk: sectorEnv?.npkObj ?? sectorEnv?.npk,
          ph: sectorEnv?.ph,
          light: sectorEnv?.light,
        }
      : {
          pest: farmEnv.pest,
          temp: farmEnv.totalTemperature,
          humid: farmEnv.totalHumidity,
          npk: farmEnv.NPK,
          ph: farmEnv.pH,
          light: farmEnv.illumination,
        };
    setMetrics(buildMetricItems(activeEnv));
  }, [selectedFarmId, farms, selectedSector, sectorEnvMap]);

  const farmRobots = useMemo(() => {
    if (!selectedFarmId) return [];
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
      name: robot.name || `로봇 ${robot.id}`,
        Icon: getIcon(),
      statusLabel: getLabel(),
      detail: progress !== null ? `진행률 ${progress}%` : robot.farmName ? `${robot.farmName} 배치` : "현재 작동 정보 없음",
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
    () => farms.find((f) => f.id === selectedFarmId) || farms[0],
    [farms, selectedFarmId]
  );
  const { listRef, visibleItems } = useTabPager(farms);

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
                  {shortenFarmName(fullName)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="dashMain">
          <MetricCards items={metrics} />

          <div className="dashRowMid">
            <FarmRight
              title="섹터 별 상태"
              metricKey={metricKey}
              metricOptions={metricOptions}
              onMetricChange={setMetricKey}
              sectorEnvMap={sectorEnvMap}
              selectedSector={selectedSector}
              onSelectSector={setSelectedSector}
              onOpenSectorGallery={(sectorId) => {
                if (!sectorId || !selectedFarmId) return;
                navigate("/gallery", {
                  state: { farmId: selectedFarmId, sectorId },
                });
              }}
              maxRows={selectedFarm?.row}
              maxCols={selectedFarm?.column}
              panelRef={sectorPanelRef}
            />
          <RiskChart title="병해충 위험도" reports={reportData} rangeLabel="7 Days" />
          </div>

      <div className="dashRowBottom">
        <div className="dashLogPanel">
          <LogTable title="전체 로그" items={logs} />
        </div>
        <div className="dashBottomExtras">
          <button
            type="button"
            className="dashBottomCard dashRobotCard"
            onClick={() => {
              if (!robotCarouselItem) return;
              navigate("/robot", { state: { robotId: robotCarouselItem.id, farmId: selectedFarmId } });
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
                  <span className="dashRobotArrowIcon">›</span>
                </span>
              </div>
            ) : (
              <div className="dashBottomCardBody">등록된 로봇 정보가 없습니다.</div>
            )}
          </button>
          <div className="dashBottomCard dashGalleryCard">
            <div className="dashGalleryCardTitle">알림/액션</div>
            <div className="dashGalleryCardBody">실시간 경고나 조치 버튼으로 활용하세요.</div>
          </div>
        </div>
      </div>
        </div>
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
    </div>
  );
}
