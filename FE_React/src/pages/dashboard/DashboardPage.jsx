import "./dashboard.css";
import "../farm/farmPage.css";
import { useEffect, useMemo, useState } from "react";
import { actions } from "./dashboardData";
import { Thermometer, Droplets, TestTubes, Leaf, Sun } from "lucide-react";
import MetricCards from "./MetricCards.jsx";
import ActionButtons from "./ActionButtons.jsx";
import ScheduleList from "./ScheduleList.jsx";
import RiskChart from "./RiskChart.jsx";
import FarmRight from "../farm/FarmRight.jsx";
import LogTable from "./LogTable.jsx";
import { fetchFarms, fetchSectors, fetchFarmLogs, fetchRobotsByFarm, fetchRobotSchedules } from "../../lib/dataApi";

function buildSectorEnvMap(sectors) {
  const map = {};
  sectors.forEach((s) => {
    map[s.name] = {
      pest: s.pest ?? 0,
      temp: s.temperature ?? 0,
      humid: s.humidity ?? 0,
      npk: typeof s.soilNpk === "number" ? s.soilNpk : s.soilNpk?.n ?? 0,
      ph: s.soilPh ?? 0,
      light: s.illumination ?? 0,
    };
  });
  return map;
}

function riskFromPest(sectors) {
  if (!sectors.length) return [];
  return sectors.slice(0, 7).map((s, idx) => ({
    dayLabel: String(idx + 1),
    value: Math.min(100, Math.max(0, Number(s.pest ?? 0))),
  }));
}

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

export default function DashboardPage() {
  const [farms, setFarms] = useState([]);
  const [selectedFarmId, setSelectedFarmId] = useState(null);
  const [metricKey, setMetricKey] = useState("humid");
  const [selectedSector, setSelectedSector] = useState(null);
  const [sectorEnvMap, setSectorEnvMap] = useState({});
  const [riskPoints, setRiskPoints] = useState([]);
  const [metrics, setMetrics] = useState([]);
  const [logs, setLogs] = useState([]);
  const [schedules, setSchedules] = useState([]);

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
        }));
        if (!mounted) return;
        setFarms(normalized);
        setSelectedFarmId(normalized[0]?.id || null);
      } catch {
        if (mounted) setFarms([]);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedFarmId) return;
    let mounted = true;
    const load = async () => {
      try {
        const farm = farms.find((f) => f.id === selectedFarmId);
        const env = farm?.environment || {};
        const metricItems = [
          { key: "temp", label: "온도", value: env.totalTemperature ?? "-", unit: "°C", Icon: Thermometer, iconColor: "#ef4444", iconBg: "#fef2f2" },
          { key: "hum", label: "습도", value: env.totalHumidity ?? "-", unit: "%", Icon: Droplets, iconColor: "#3b82f6", iconBg: "#eff6ff" },
          { key: "npk", label: "NPK", value: env.NPK ?? "-", unit: "dS/m", Icon: TestTubes, iconColor: "#f59e0b", iconBg: "#fff7ed" },
          { key: "ph", label: "산도", value: env.pH ?? "-", unit: "pH", Icon: Leaf, iconColor: "#22c55e", iconBg: "#ecfdf3" },
          { key: "lux", label: "조도", value: env.illumination ?? "-", unit: "μmol", Icon: Sun, iconColor: "#f59e0b", iconBg: "#fff7ed" },
        ];
        setMetrics(metricItems);

        const sectorRes = await fetchSectors(selectedFarmId);
        const sectors = sectorRes?.sectors || [];
        const map = buildSectorEnvMap(sectors);
        if (!mounted) return;
        setSectorEnvMap(map);
        setRiskPoints(riskFromPest(sectors));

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

        const robotRes = await fetchRobotsByFarm(selectedFarmId);
        const robots = robotRes?.robots || [];
        const scheduleChunks = await Promise.all(
          robots.map(async (r) => {
            const res = await fetchRobotSchedules(r.robotId || r.id);
            const items = res?.schedules || [];
            return items.map((s) => ({
              id: s.scheduleId || s.id,
              title: `${farm?.name || "Farm"} 순찰`,
              robotName: r.SN || `Robot ${r.robotId || r.id}`,
              startAt: s.time,
              etaText: toEtaText(s.time),
              isActive: false,
            }));
          })
        );
        setSchedules(scheduleChunks.flat());
      } catch {
        if (mounted) {
          setSectorEnvMap({});
          setRiskPoints([]);
          setLogs([]);
          setSchedules([]);
        }
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [selectedFarmId, farms]);

  if (!selectedFarmId) {
    return (
      <div className="dashPage">
        <div className="dashBreadcrumb">Pages / Dashboard</div>
        <h1 className="dashTitle">Dashboard</h1>
        <div>농장 데이터가 없습니다.</div>
      </div>
    );
  }

  return (
    <div className="dashPage">
      <div className="dashBreadcrumb">Pages / Dashboard</div>
      <h1 className="dashTitle">Dashboard</h1>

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
        />
        <RiskChart title="병해충 위험도" points={riskPoints} rangeLabel="7 Days" />
      </div>

      <div className="dashRowBottom">
        <ActionButtons items={actions} onAction={(k) => console.log("action:", k)} />
        <ScheduleList title="작업 일정" items={schedules} onSeeAll={() => console.log("see all")} />
        <LogTable title="전체 로그" items={logs} />
      </div>
    </div>
  );
}
