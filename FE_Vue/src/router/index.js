import { createRouter, createWebHistory } from "vue-router";

import DashboardView from "../views/DashboardView.vue";

// 나머지는 일단 플레이스홀더
import RobotView from "../views/RobotView.vue";
import FarmView from "../views/FarmView.vue";
import ReportView from "../views/ReportView.vue";
import FaqView from "../views/FaqView.vue";
import SettingsView from "../views/SettingsView.vue";

const routes = [
  { path: "/", name: "dashboard", component: DashboardView },
  { path: "/robot", name: "robot", component: RobotView },
  { path: "/farm", name: "farm", component: FarmView },
  { path: "/report", name: "report", component: ReportView },
  { path: "/faq", name: "faq", component: FaqView },
  { path: "/settings", name: "settings", component: SettingsView },
];

export default createRouter({
  history: createWebHistory(),
  routes,
});
