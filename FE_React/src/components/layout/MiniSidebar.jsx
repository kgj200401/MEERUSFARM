import "./miniSidebar.css";
import { NavLink, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { logout } from "../../lib/auth";

export default function MiniSidebar({ nav, onExpand }) {
  const navigate = useNavigate();

  return (
    <aside className="msb">
      <button
        type="button"
        className="msbBrand"
        onClick={onExpand}
        aria-label="Expand sidebar"
      >
        <div className="msbLogo" aria-hidden="true" />
      </button>

      <nav className="msbNav">
        {nav.map(({ key, label, Icon, path }) => (
          <NavLink
            key={key}
            to={path}
            className={({ isActive }) => `msbItem ${isActive ? "active" : ""}`}
            title={label}
            aria-label={label}
          >
            <Icon size={20} />
          </NavLink>
        ))}

        <button
          className="msbItem msbSignout"
          type="button"
          aria-label="Sign Out"
          title="Sign Out"
          onClick={() => {
            logout();
            navigate("/login", { replace: true });
          }}
        >
          <LogOut size={20} />
        </button>
      </nav>
    </aside>
  );
}
