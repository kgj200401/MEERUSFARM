import "./sidebar.css";
import { NavLink, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import MiniSidebar from "./MiniSidebar.jsx";
import { logout } from "../../lib/auth";
import {
  LayoutDashboard,
  Bot,
  Sprout,
  Image as GalleryIcon,
  FileText,
  HelpCircle,
  Settings,
  LogOut,
  Shield,
} from "lucide-react";

const nav = [
  { key: "dashboard", label: "Dashboard", Icon: LayoutDashboard, path: "/dashboard" },
  { key: "robot", label: "Robot", Icon: Bot, path: "/robot"  }, // 아직 라우팅 없으면 disabled
  { key: "farm", label: "Farm", Icon: Sprout, path: "/farm" }, // ✅ 추가
  { key: "gallery", label: "Gallery", Icon: GalleryIcon, path: "/gallery" },
  { key: "report", label: "Report", Icon: FileText, path: "/report" },
  { key: "faq", label: "FAQ", Icon: HelpCircle, path: "/faq" },
  { key: "settings", label: "Settings", Icon: Settings, path: "/settings" },
  { key: "master", label: "Master", Icon: Shield, path: "/master" },
];

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const user = getCurrentUser();
  const isStaff = !!(user?.is_staff || user?.isStaff);

  useEffect(() => {
    document.documentElement.style.setProperty("--sb-width", collapsed ? "88px" : "260px");
  }, [collapsed]);

  if (collapsed) {
    return (
      <MiniSidebar
        nav={nav.filter((item) => (item.key === "master" ? isStaff : true))}
        onExpand={() => setCollapsed(false)}
      />
    );
  }

  return (
    <aside className={`sb ${collapsed ? "collapsed" : ""}`}>
      <button
        type="button"
        className="sbBrand"
        onClick={() => setCollapsed((prev) => !prev)}
        aria-label="Toggle sidebar"
      >
        <div className="sbLogo" aria-hidden="true" />
        <div className="sbTitle">Meer us Farm</div>
      </button>

      <nav className="sbNav">
        {nav
          .filter((item) => (item.key === "master" ? isStaff : true))
          .map(({ key, label, Icon, path }) => {
          // ✅ path가 있으면 라우팅
          if (path) {
            return (
              <NavLink
                key={key}
                to={path}
                className={({ isActive }) => `sbItem ${isActive ? "active" : ""}`}
              >
                <span className="sbIcon">
                  <Icon size={20} />
                </span>
                <span className="sbText">{label}</span>
              </NavLink>
            );
          }

          // ✅ path 없으면 비활성(hover는 유지하고 싶으면 disabled 빼고 aria-disabled로 처리 가능)
          return (
            <button
              key={key}
              type="button"
              className="sbItem"
              disabled
            >
              <span className="sbIcon">
                <Icon size={20} />
              </span>
              <span className="sbText">{label}</span>
            </button>
          );
        })}

        <button
          className="sbItem sbSignout"
          type="button"
          onClick={() => {
            logout();
            navigate("/login", { replace: true });
          }}
        >
          <span className="sbIcon"><LogOut size={20} /></span>
          <span className="sbText">Sign Out</span>
        </button>
      </nav>
    </aside>
  );
}
