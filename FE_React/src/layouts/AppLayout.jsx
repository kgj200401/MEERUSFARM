import { Outlet } from "react-router-dom";
import Sidebar from "../components/layout/Sidebar.jsx";
import Topbar from "../components/layout/Topbar.jsx";
import "../App.css"; // 기존 appShell 스타일 그대로 쓰려면 유지

export default function AppLayout() {
  return (
    <div className="appShell">
      <Sidebar />
      <div className="appMain">
        <Topbar />
        <div className="appContent">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
