import { Routes, Route, Navigate } from "react-router-dom";
import AppLayout from "./layouts/AppLayout.jsx";
import Dashboard from "./pages/dashboard/DashboardPage.jsx";
import Login from "./pages/Login.jsx";

import RobotPage from "./pages/robot/RobotPage.jsx";
import FarmPage from "./pages/farm/FarmPage.jsx";
import FarmDetailPage from "./pages/farm/FarmDetailPage.jsx";
import RobotDetailPage from "./pages/robot/RobotDetailPage.jsx";
import GalleryPage from "./pages/gallery/GalleryPage.jsx";
import Settings from "./pages/Settings.jsx";
import ReportPage from "./pages/report/ReportPage.jsx";
import FAQPage from "./pages/FAQ/FAQPage.jsx";
import MasterPage from "./pages/master/MasterPage.jsx";
import DebugReportPage from "./pages/DebugReportPage.jsx";

import AccountEdit from "./pages/settings/AccountEdit.jsx";
import FarmSettings from "./pages/settings/FarmSettings.jsx";
import RobotSettings from "./pages/settings/RobotSettings.jsx";
import AlertsSettings from "./pages/settings/AlertsSettings.jsx";
import AccountSettings from "./pages/settings/AccountSettings.jsx";
import ProvisionSettings from "./pages/settings/ProvisionSettings.jsx";

import { isAuthed } from "./lib/auth.js";

function PrivateRoute({ children }) {
  return isAuthed() ? children : <Navigate to="/login" replace />;
}

function StaffRoute({ children }) {
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }
  const isStaff = !!(user?.is_staff || user?.isStaff);
  return isStaff ? children : <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/debug-report" element={<DebugReportPage />} />

      <Route
        element={
          <PrivateRoute>
            <AppLayout />
          </PrivateRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />

        <Route path="/farm" element={<FarmPage />} />
        <Route path="/farm/:farmId" element={<FarmDetailPage />} />
        <Route path="/robot" element={<RobotPage />} />
        <Route path="/robot/:robotId" element={<RobotDetailPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/report" element={<ReportPage />} />
        <Route path="/faq" element={<FAQPage />} />
        <Route
          path="/master"
          element={
            <StaffRoute>
              <MasterPage />
            </StaffRoute>
          }
        />

        <Route path="/settings" element={<Settings />}>
          <Route index element={<Navigate to="/dashboard" replace />} />

          <Route path="farm" element={<FarmSettings />} />
          <Route path="robot" element={<RobotSettings />} />
          <Route path="alerts" element={<AlertsSettings />} />
          <Route path="account" element={<AccountSettings />} />
          <Route path="account/edit" element={<AccountEdit />} />
          <Route path="provision" element={<ProvisionSettings />} />
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
