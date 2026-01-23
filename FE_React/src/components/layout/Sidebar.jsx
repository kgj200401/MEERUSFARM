import "./sidebar.css";
import {
  LayoutDashboard,
  Bot,
  Sprout,
  FileText,
  HelpCircle,
  Settings,
  LogOut
} from "lucide-react";

const nav = [
  { key: "dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { key: "robot", label: "Robot", Icon: Bot },
  { key: "farm", label: "Farm", Icon: Sprout },
  { key: "report", label: "Report", Icon: FileText },
  { key: "faq", label: "FAQ", Icon: HelpCircle },
  { key: "settings", label: "Settings", Icon: Settings },
];

export default function Sidebar() {
  return (
    <aside className="sb">
      <div className="sbBrand">
        <div className="sbLogo">
          {/* 로고도 SVG로 바꾸고 싶으면 여기 */}
        </div>
        <div className="sbTitle">SmartFram</div>
      </div>

      <nav className="sbNav">
        {nav.map(({ key, label, Icon }) => (
          <button
            key={key}
            className={`sbItem ${key === "dashboard" ? "active" : ""}`}
            type="button"
          >
            <span className="sbIcon">
              <Icon size={20} />
            </span>
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <button className="sbSignout" type="button">
        <span className="sbIcon"><LogOut size={20} /></span>
        <span>Sign Out</span>
      </button>
    </aside>
  );
}
