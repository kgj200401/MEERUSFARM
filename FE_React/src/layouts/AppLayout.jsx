import { Outlet } from "react-router-dom";
import { useMemo } from "react";
import Sidebar from "../components/layout/Sidebar.jsx";
import Topbar from "../components/layout/Topbar.jsx";
import "../App.css";

export default function AppLayout() {
  // ✅ currentUser를 저장해둔 위치에 맞춰 key만 바꾸면 됨
  // 예: "user", "currentUser", "profile" 등 프로젝트마다 다름
  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  }, []);

  return (
    <div className="appShell">
      <Sidebar />
      <div className="appMain">
        {/* ✅ 여기! */}
        <Topbar user={user} />
        <div className="appContent">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
