// src/types/dashboard.ts
export type Metric = {
  key: string;
  label: string;
  value: string | number;
  unit?: string;
  icon?: string; // 필요하면 아이콘 키로 사용
};

export type ActionItem = {
  key: string;
  label: string;
  variant?: "primary" | "danger" | "neutral";
};

export type ScheduleItem = {
  id: number | string;
  title: string;
  robotName: string;
  etaText: string; // "30분 후" 같은 표시용
  isActive?: boolean;
};

export type RiskPoint = {
  dayLabel: string; // "13", "14" ...
  value: number;    // 0~100
};

export type SectorStatus = "good" | "warn" | "bad" | "unknown";

export type SectorCell = {
  id: number | string;
  row: number; // 1부터 시작 권장
  col: number; // 1부터 시작 권장
  status: SectorStatus;
  label?: string; // "A-1" 같은 표시
  tooltip?: string;
};

export type LogItem = {
  id: number | string;
  title: string;
  tag: "농장" | "로봇" | "리포트" | string;
  date: string; // "2026-01-21" or "24.Jan.2021" 등
  status?: "ok" | "warn" | "bad";
};
