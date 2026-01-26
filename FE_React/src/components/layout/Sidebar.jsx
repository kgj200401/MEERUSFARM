import "./sidebar.css";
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

// ✅ 라우팅 되는 메뉴만 path를 넣습니다.
const nav = [
  { key: "dashboard", label: "Dashboard", Icon: LayoutDashboard, path: "/dashboard" },
  { key: "robot", label: "Robot", Icon: Bot },               // ❗ 아직 라우팅 안 하면 disabled
  { key: "farm", label: "Farm", Icon: Sprout },
  { key: "gallery", label: "Gallery", Icon: GalleryIcon },   // ✅ Farm/Report 대신 Gallery
  { key: "report", label: "Report", Icon: FileText },
  { key: "faq", label: "FAQ", Icon: HelpCircle },            // ❗ 아직 라우팅 안 하면 disabled
  { key: "settings", label: "Settings", Icon: Settings, path: "/settings" },
];

export default function Sidebar() {
  // ✅ 현재 활성 탭(하드코딩 대신: 실제 프로젝트 라우트에 맞춰 조정)
  // - 지금은 dashboard를 기본 활성으로 보이게 해둠
  const activeKey = "dashboard";

  return (
    <aside className="sb">
      <div className="sbBrand">
        <div className="sbLogo" aria-hidden="true">
          {/* 로고 필요하면 SVG 넣기 */}
        </div>
        <div className="sbTitle">Meer us Farm</div>
      </div>

      <nav className="sbNav">
        {nav.map(({ key, label, Icon, path }) => {
          const isActive = key === activeKey;

          // ✅ Dashboard/Settings만 실제로 이동 가능하게
          if (path) {
            return (
              <a
                key={key}
                href={path}
                className={`sbItem ${isActive ? "active" : ""}`}
              >
                <span className="sbIcon">
                  <Icon size={20} />
                </span>
                <span className="sbText">{label}</span>
              </a>
            );
          }

          // ✅ 나머지는 disabled(오류 없이), 나중에 라우팅 추가하면 아래 주석만 풀면 됨
          return (
            <button
              key={key}
              type="button"
              className={`sbItem ${isActive ? "active" : ""}`}
              disabled
              // onClick={() => navigate("/robot")} // ✅ 라우팅 생기면 사용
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
        <span className="sbIcon">
          <LogOut size={20} />
        </span>
        <span className="sbText">Sign Out</span>
      </button>
    </aside>
  );
}
