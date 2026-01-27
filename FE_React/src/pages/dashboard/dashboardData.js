import {
  Thermometer,
  Droplets,
  TestTubes,
  Leaf,
  Sun,
  Clock3,
  TriangleAlert,
  Home,
} from "lucide-react";

export const metrics = [
  { key: "temp", label: "온도", value: 20, unit: "°C", Icon: Thermometer, iconColor: "#ef4444", iconBg: "#fef2f2" },
  { key: "hum", label: "습도", value: 60, unit: "%", Icon: Droplets, iconColor: "#3b82f6", iconBg: "#eff6ff" },
  { key: "npk", label: "NPK", value: 1.5, unit: "dS/m", Icon: TestTubes, iconColor: "#f59e0b", iconBg: "#fff7ed" },
  { key: "ph", label: "산도", value: 6, unit: "pH", Icon: Leaf, iconColor: "#22c55e", iconBg: "#ecfdf3" },
  { key: "lux", label: "조도", value: 600, unit: "μmol", Icon: Sun, iconColor: "#f59e0b", iconBg: "#fff7ed" },
];

export const actions = [
  { key: "auto", label: "자동 모드", Icon: Clock3, iconColor: "#6366f1", iconBg: "#eef2ff" },
  { key: "stop", label: "긴급 정지", Icon: TriangleAlert, iconColor: "#ef4444", iconBg: "#fef2f2" },
  { key: "return", label: "로봇 귀환", Icon: Home, iconColor: "#f59e0b", iconBg: "#fff7ed" },
];

export const schedules = [
  { id: 1, title: "1번 농장 순찰", robotName: "1번 로봇", etaText: "30분 후", startAt: "2026-01-27T09:30:00", isActive: true },
  { id: 2, title: "1번 농장 정밀 순찰", robotName: "1번 로봇", etaText: "4시간 30분 후", startAt: "2026-01-27T13:30:00" },
  { id: 3, title: "1번 농장 순찰", robotName: "1번 로봇", etaText: "10시간 30분 후", startAt: "2026-01-27T19:30:00" },
  { id: 4, title: "배터리 충전", robotName: "2번 로봇", etaText: "1시간 후", startAt: "2026-01-27T10:00:00" },
];

export const risks = [
  { dayLabel: "13", value: 62 },
  { dayLabel: "14", value: 40 },
  { dayLabel: "15", value: 88 },
  { dayLabel: "16", value: 55 },
  { dayLabel: "17", value: 77 },
  { dayLabel: "18", value: 95 },
  { dayLabel: "19", value: 35 },
];

export const logs = [
  { id: 1, title: "Marketplace", tag: "농장", date: "24.Jan.2021", status: "ok" },
  { id: 2, title: "Venus Dashboard Builder", tag: "로봇", date: "30.Dec.2021", status: "bad" },
  { id: 3, title: "Venus Design System", tag: "로봇", date: "20.May.2021", status: "warn" },
  { id: 4, title: "Uranus", tag: "농장", date: "12.Jul.2021", status: "ok" },
  { id: 5, title: "Venus Design System", tag: "리포트", date: "20.May.2021", status: "warn" },
];
