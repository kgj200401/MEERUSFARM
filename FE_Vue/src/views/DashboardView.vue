<!-- src/views/DashboardView.vue -->
<template>
  <div class="dash">
    <header class="topbar">
      <h1>Dashboard</h1>
    </header>

    <MetricCards class="card metrics" :items="metrics" />

    <ActionButtons
      class="card actions"
      :items="actions"
      @action="onAction"
    />

    <ScheduleList
      class="card schedule"
      title="작업 일정"
      :items="schedules"
      @seeAll="onSeeAllSchedule"
    />

    <RiskChart
      class="card risk"
      title="병해충 위험도"
      :points="risks"
      :rangeLabel="'7 Days'"
    />

    <SectorGrid
      class="card sectors"
      title="섹터 별 상태"
      :cells="sectors"
      :showAxis="true"
      @select="onSelectSector"
    />

    <LogTable
      class="card logs"
      title="전체 로그"
      :items="logs"
      @rowClick="onClickLog"
    />
  </div>
</template>

<script setup lang="ts">
import { useDashboardData } from "@/composables/useDashboardData";

import MetricCards from "@/components/dashboard/MetricCards.vue";
import ActionButtons from "@/components/dashboard/ActionButtons.vue";
import ScheduleList from "@/components/dashboard/ScheduleList.vue";
import RiskChart from "@/components/dashboard/RiskChart.vue";
import SectorGrid from "@/components/dashboard/SectorGrid.vue";
import LogTable from "@/components/dashboard/LogTable.vue";

const { metrics, actions, schedules, risks, sectors, logs } = useDashboardData();

function onAction(key: string) {
  // 예: API 호출 or 상태 변경
  console.log("action:", key);
}

function onSeeAllSchedule() {
  console.log("see all schedules");
}

function onSelectSector(sectorId: string | number) {
  console.log("select sector:", sectorId);
}

function onClickLog(id: string | number) {
  console.log("click log:", id);
}
</script>

<style scoped>
.dash {
  padding: 24px;
  display: grid;
  gap: 18px;

  /* ✅ 12컬럼 그리드 (폭 계산 꼬임 방지) */
  grid-template-columns: repeat(12, minmax(0, 1fr));
  align-content: start;
}

.topbar   { grid-column: 1 / -1; }

.search {
  width: 320px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid #e6e8ef;
  outline: none;
}

.card {
  min-width: 0;
  overflow: hidden; /* ✅ 차트/테이블 삐져나오는 것 방지 */
}

.metrics  { grid-column: 1 / -1; }
.actions  { grid-column: 1 / span 4; }
.schedule { grid-column: 5 / span 4; }
.risk     { grid-column: 9 / span 4; }

.sectors  { grid-column: 1 / span 7; }
.logs     { grid-column: 8 / -1; }

@media (max-width: 1100px) {
  .actions  { grid-column: 1 / span 6; }
  .schedule { grid-column: 7 / span 6; }
  .risk     { grid-column: 1 / -1; }

  .sectors  { grid-column: 1 / -1; }
  .logs     { grid-column: 1 / -1; }
}

/* --- 모바일: 1열 --- */
@media (max-width: 680px) {
  .actions,
  .schedule,
  .risk,
  .sectors,
  .logs {
    grid-column: 1 / -1;
  }
  .search { width: 100%; }
}
</style>
