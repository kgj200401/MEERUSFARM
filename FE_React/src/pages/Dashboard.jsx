import "./dashboard.css";
import { metrics, actions, schedules, risks, sectors, logs } from "../mock/dashboardData";

import MetricCards from "../components/dashboard/MetricCards.jsx";
import ActionButtons from "../components/dashboard/ActionButtons.jsx";
import ScheduleList from "../components/dashboard/ScheduleList.jsx";
import RiskChart from "../components/dashboard/RiskChart.jsx";
import SectorGrid from "../components/dashboard/SectorGrid.jsx";
import LogTable from "../components/dashboard/LogTable.jsx";

export default function Dashboard() {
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
