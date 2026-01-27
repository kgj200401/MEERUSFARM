import { Routes, Route, Navigate } from "react-router-dom";
import AppLayout from "./layouts/AppLayout.jsx";
import Dashboard from "./pages/dashboard/DashboardPage.jsx";
import Login from "./pages/Login.jsx";

import RobotPage from "./pages/robot/RobotPage.jsx";
import FarmPage from "./pages/farm/FarmPage.jsx"; // ✅ 추가 (경로는 네 폴더에 맞게)
import GalleryPage from "./pages/gallery/GalleryPage.jsx";
import Settings from "./pages/Settings.jsx";
import ReportPage from "./pages/report/ReportPage.jsx";
import FAQPage from "./pages/FAQ/FAQPage.jsx";


import EnvironmentThresholdPanel from "./components/settings/EnvironmentThresholdPanel.jsx";
import AccountEdit from "./pages/settings/AccountEdit.jsx";
import FarmSettings from "./pages/settings/FarmSettings.jsx";
import RobotSettings from "./pages/settings/RobotSettings.jsx";
import AlertsSettings from "./pages/settings/AlertsSettings.jsx";
import AccountSettings from "./pages/settings/AccountSettings.jsx";
import ProvisionSettings from "./pages/settings/ProvisionSettings.jsx";


import { isAuthed } from "./lib/auth";

function PrivateRoute({ children }) {
  return isAuthed() ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      {/* 로그인 (네브바 없음) */}
      <Route path="/login" element={<Login />} />

      {/* 네브바(사이드바/탑바) 있는 영역 */}
      <Route
        element={
          <PrivateRoute>
            <AppLayout />
          </PrivateRoute>
        }
      >
        {/* ✅ 기본 화면 */}
        <Route path="/dashboard" element={<Dashboard />} />

        {/* ✅ Farm 화면 (요청한 섹터 클릭/좌측 연동 포함 페이지) */}
        <Route path="/farm" element={<FarmPage />} />
        <Route path="/robot" element={<RobotPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/report" element={<ReportPage />} />
        <Route path="/faq" element={<FAQPage />} />
        {/* ✅ Settings 중첩 라우트 */}
        <Route path="/settings" element={<Settings />}>
          {/* ✅ /settings 기본 화면 */}
          <Route index element={<EnvironmentThresholdPanel />} />

          {/* ✅ 왼쪽 메뉴 클릭 시 이동되는 세부 페이지 */}
          <Route path="farm" element={<FarmSettings />} />
          <Route path="robot" element={<RobotSettings />} />
          <Route path="alerts" element={<AlertsSettings />} />
          <Route path="account" element={<AccountSettings />} />
          <Route path="account/edit" element={<AccountEdit />} />
          <Route path="provision" element={<ProvisionSettings />} />
        </Route>
      </Route>

      {/* 기본/예외 처리 */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
