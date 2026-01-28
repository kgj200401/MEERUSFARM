import "./dashboard.css";
import "../farm/farmPage.css";
import { useEffect, useMemo, useState } from "react";
import { actions } from "./dashboardData";
import { Thermometer, Droplets, TestTubes, Leaf, Sun } from "lucide-react";
import { api } from "../../lib/api";

import MetricCards from "./MetricCards.jsx";
import ActionButtons from "./ActionButtons.jsx";
import ScheduleList from "./ScheduleList.jsx";
import RiskChart from "./RiskChart.jsx";
import FarmRight from "../farm/FarmRight.jsx";
import LogTable from "./LogTable.jsx";

export default function DashboardPage() {
  const [selectedSector, setSelectedSector] = useState(null);
  const [metricKey, setMetricKey] = useState("humid");
  const [sectorEnvMap, setSectorEnvMap] = useState({});
  const [metricCards, setMetricCards] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [risks, setRisks] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const farmsRes = await api.get("/api/farms");
        const farms = farmsRes.data?.farms || [];
        const farmId = farms[0]?.farmId ?? farms[0]?.id;
        if (!farmId) {
          if (alive) {
            setMetricCards([]);
            setSectorEnvMap({});
            setSchedules([]);
            setRisks([]);
            setLogs([]);
            setLoading(false);
          }
          return;
        }

        const [farmRes, sectorsRes, logsRes] = await Promise.all([
          api.get(`/api/farms/${farmId}`),
          api.get(`/api/farms/${farmId}/sectors`),
          api.get(`/api/farms/${farmId}/logs`),
        ]);

        const env = farmRes.data?.environment || {};
        const withValue = (value, unit) => (
          value === null || value === undefined ? { value: "없음", unit: "" } : { value, unit }
        );

        const nextMetricCards = [
          { key: "temp", label: "온도", ...withValue(env.totalTemperature, "°C"), Icon: Thermometer, iconColor: "#ef4444", iconBg: "#fef2f2" },
          { key: "hum", label: "습도", ...withValue(env.totalHumidity, "%"), Icon: Droplets, iconColor: "#3b82f6", iconBg: "#eff6ff" },
          { key: "npk", label: "NPK", ...withValue(env.NPK, "dS/m"), Icon: TestTubes, iconColor: "#f59e0b", iconBg: "#fff7ed" },
          { key: "ph", label: "산도", ...withValue(env.pH, "pH"), Icon: Leaf, iconColor: "#22c55e", iconBg: "#ecfdf3" },
          { key: "lux", label: "조도", ...withValue(env.illumination, "μmol"), Icon: Sun, iconColor: "#f59e0b", iconBg: "#fff7ed" },
        ];

        const sectors = sectorsRes.data?.sectors || [];
        const nextMap = {};
        sectors.forEach((s) => {
          const key = s.name || `${s.row}-${s.col}`;
          const npk = s.soilNpk;
          let npkValue = null;
          if (npk && typeof npk === "object") {
            const vals = [npk.n, npk.p, npk.k].filter((v) => typeof v === "number");
            npkValue = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
          } else if (typeof npk === "number") {
            npkValue = npk;
          }

          nextMap[key] = {
            pest: s.pest,
            temp: s.temperature,
            humid: s.humidity,
            npk: npkValue,
            ph: s.soilPh,
            light: s.illumination,
          };
        });

        const nextLogs = (logsRes.data?.logs || []).map((l) => ({
          id: l.logId,
          title: l.title,
          tag: l.category,
          date: l.createdAt?.split("T")[0] || l.createdAt || "",
          status: "ok",
        }));

        if (!alive) return;
        setMetricCards(nextMetricCards);
        setSectorEnvMap(nextMap);
        setSchedules([]);
        setRisks([]);
        setLogs(nextLogs);
        setLoading(false);
      } catch (err) {
        if (!alive) return;
        setMetricCards([]);
        setSectorEnvMap({});
        setSchedules([]);
        setRisks([]);
        setLogs([]);
        setLoading(false);
      }
    };
    load();
    return () => { alive = false; };
  }, []);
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

  return (
    <div className="dashPage">
      <div className="dashBreadcrumb">Pages / Dashboard</div>
      <h1 className="dashTitle">Dashboard</h1>

      <MetricCards items={metricCards} />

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
        <RiskChart title="병해충 위험도" points={risks} rangeLabel="7 Days" />
      </div>

      <div className="dashRowBottom">
        <ActionButtons items={actions} onAction={(k) => console.log("action:", k)} />
        <ScheduleList title="작업 일정" items={schedules} onSeeAll={() => console.log("see all")} />
        <LogTable title="전체 로그" items={logs} />
      </div>
    </div>
  );
}
