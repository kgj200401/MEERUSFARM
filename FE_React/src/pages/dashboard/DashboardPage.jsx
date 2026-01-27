import "./dashboard.css";
import "../farm/farmPage.css";
import { useMemo, useState } from "react";
import { metrics, actions, schedules, risks, logs } from "./dashboardData";
import { MOCK_SECTOR_ENV } from "../farm/FarmPage.jsx";

import MetricCards from "./MetricCards.jsx";
import ActionButtons from "./ActionButtons.jsx";
import ScheduleList from "./ScheduleList.jsx";
import RiskChart from "./RiskChart.jsx";
import FarmRight from "../farm/FarmRight.jsx";
import LogTable from "./LogTable.jsx";

export default function DashboardPage() {
  const [selectedSector, setSelectedSector] = useState(null);
  const [metricKey, setMetricKey] = useState("humid");
  const sectorEnvMap = useMemo(() => MOCK_SECTOR_ENV[1] || {}, []);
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
