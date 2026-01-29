import { Outlet, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import Sidebar from "../components/layout/Sidebar.jsx";
import Topbar from "../components/layout/Topbar.jsx";
import GlobalAlert from "../components/common/GlobalAlert.jsx";
import "../App.css";

export default function AppLayout() {
  const navigate = useNavigate();
  const [forbidden, setForbidden] = useState(null);
  // ✅ currentUser를 저장해둔 위치에 맞춰 key만 바꾸면 됨
  // 예: "user", "currentUser", "profile" 등 프로젝트마다 다름
  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    const onForbidden = (event) => {
      const message = event?.detail?.message || "접근 권한이 없습니다.";
      setForbidden(message);
    };
    window.addEventListener("app:forbidden", onForbidden);
    return () => window.removeEventListener("app:forbidden", onForbidden);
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
      <GlobalAlert
        open={!!forbidden}
        title="권한 오류"
        message={`${forbidden || ""} 메인 대시보드로 이동합니다.`}
        onConfirm={() => {
          setForbidden(null);
          navigate("/dashboard", { replace: true });
        }}
      />
    </div>
  );
}
