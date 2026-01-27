import "./sidebar.css";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Bot,
  Sprout,
  Image as GalleryIcon,
  FileText,
  HelpCircle,
  Settings,
  LogOut,
} from "lucide-react";

const nav = [
  { key: "dashboard", label: "Dashboard", Icon: LayoutDashboard, path: "/dashboard" },
  { key: "robot", label: "Robot", Icon: Bot, path: "/robot"  }, // 아직 라우팅 없으면 disabled
  { key: "farm", label: "Farm", Icon: Sprout, path: "/farm" }, // ✅ 추가
  { key: "gallery", label: "Gallery", Icon: GalleryIcon },
  { key: "report", label: "Report", Icon: FileText },
  { key: "faq", label: "FAQ", Icon: HelpCircle },
  { key: "settings", label: "Settings", Icon: Settings, path: "/settings" },
];

export default function Sidebar() {
  return (
    <aside className="sb">
      <div className="sbBrand">
        <div className="sbLogo" aria-hidden="true" />
        <div className="sbTitle">Meer us Farm</div>
      </div>

      <nav className="sbNav">
        {nav.map(({ key, label, Icon, path }) => {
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
      </nav>

      <button className="sbSignout" type="button">
        <span className="sbIcon"><LogOut size={20} /></span>
        <span className="sbText">Sign Out</span>
      </button>
    </aside>
  );
}
