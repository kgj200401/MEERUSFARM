// src/composables/useDashboardData.ts
import { ref } from "vue";
import type {
  Metric,
  ActionItem,
  ScheduleItem,
  RiskPoint,
  SectorCell,
  LogItem,
} from "@/types/dashboard.ts";

export function useDashboardData() {
  const metrics = ref<Metric[]>([
    { key: "temp", label: "온도", value: 20, unit: "°C" },
    { key: "hum", label: "습도", value: 60, unit: "%" },
    { key: "npk", label: "NPK", value: 1.5, unit: "dS/m" },
    { key: "ph", label: "산도", value: 6, unit: "pH" },
    { key: "lux", label: "조도", value: 600, unit: "μmol" },
  ]);

  const actions = ref<ActionItem[]>([
    { key: "auto", label: "자동 모드", variant: "primary" },
    { key: "stop", label: "긴급 정지", variant: "danger" },
    { key: "return", label: "로봇 귀환", variant: "neutral" },
  ]);

  const schedules = ref<ScheduleItem[]>([
    { id: 1, title: "1번 농장 순찰", robotName: "1번 로봇", etaText: "30분 후", isActive: true },
    { id: 2, title: "1번 농장 정밀 순찰", robotName: "1번 로봇", etaText: "4시간 30분 후" },
    { id: 3, title: "1번 농장 수확", robotName: "1번 로봇", etaText: "10시간 30분 후" },
  ]);

  const risks = ref<RiskPoint[]>([
    { dayLabel: "13", value: 62 },
    { dayLabel: "14", value: 40 },
    { dayLabel: "15", value: 88 },
    { dayLabel: "16", value: 55 },
    { dayLabel: "17", value: 77 },
    { dayLabel: "18", value: 95 },
    { dayLabel: "19", value: 35 },
  ]);

  // ✅ 섹터 수량/위치(row,col)에 따라 자동 배치됨
  const sectors = ref<SectorCell[]>([
    { id: 1, row: 1, col: 1, status: "good", label: "A-1" },
    { id: 2, row: 1, col: 2, status: "bad", label: "A-2" },
    { id: 3, row: 1, col: 3, status: "good", label: "A-3" },
    { id: 4, row: 1, col: 4, status: "bad", label: "A-4" },

    { id: 5, row: 2, col: 1, status: "bad", label: "B-1" },
    { id: 6, row: 2, col: 2, status: "good", label: "B-2" },
    { id: 7, row: 2, col: 3, status: "warn", label: "B-3" },
    { id: 8, row: 2, col: 4, status: "good", label: "B-4" },

    { id: 9, row: 3, col: 1, status: "good", label: "C-1" },
    { id: 10, row: 3, col: 2, status: "good", label: "C-2" },
    { id: 11, row: 3, col: 3, status: "warn", label: "C-3" },
    { id: 12, row: 3, col: 4, status: "good", label: "C-4" },
  ]);

  const logs = ref<LogItem[]>([
    { id: 1, title: "Marketplace", tag: "농장", date: "24.Jan.2021", status: "ok" },
    { id: 2, title: "Venus Dashboard Builder", tag: "로봇", date: "30.Dec.2021", status: "bad" },
    { id: 3, title: "Venus Design System", tag: "로봇", date: "20.May.2021", status: "warn" },
    { id: 4, title: "Uranus", tag: "농장", date: "12.Jul.2021", status: "ok" },
    { id: 5, title: "Venus Design System", tag: "리포트", date: "20.May.2021", status: "warn" },
  ]);

  return { metrics, actions, schedules, risks, sectors, logs };
}
