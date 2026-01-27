import "./dashboard.css";
import { metrics, actions, schedules, risks, sectors, logs } from "./dashboardData";

import MetricCards from "./MetricCards.jsx";
import ActionButtons from "./ActionButtons.jsx";
import ScheduleList from "./ScheduleList.jsx";
import RiskChart from "./RiskChart.jsx";
import SectorGrid from "./SectorGrid.jsx";
import LogTable from "./LogTable.jsx";

export default function DashboardPage() {
  return (
    <div className="dashPage">
      <div className="dashBreadcrumb">Pages / Dashboard</div>
      <h1 className="dashTitle">Dashboard</h1>

      <MetricCards items={metrics} />

      <div className="dashRowTop">
        <ActionButtons items={actions} onAction={(k) => console.log("action:", k)} />
        <ScheduleList title="작업 일정" items={schedules} onSeeAll={() => console.log("see all")} />
        <RiskChart title="병해충 위험도" points={risks} rangeLabel="7 Days" />
      </div>

      <div className="dashRowBottom">
        <SectorGrid title="섹터 별 상태" cells={sectors} />
        <LogTable title="전체 로그" items={logs} />
      </div>
    </div>
  );
}
