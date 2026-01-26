import "./topbar.css";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Bell, ChevronDown, User, LayoutGrid, Circle } from "lucide-react";

export default function Topbar({ user }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  const displayName = user?.name || user?.username || "User";
  const role = user?.role || "Admin";
  const avatarUrl = user?.profileImageUrl || user?.profile_image || user?.avatarUrl || "";

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();

  useEffect(() => {
    const onDown = (e) => {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const goAccount = () => {
    setOpen(false);
    navigate("/settings/account"); // ✅ http://localhost:5173/settings/account
  };

  return (
    <header className="tb">
      <div />

      <div className="tbSearch">
        <Search size={18} className="tbIcon" />
        <input className="tbSearchInput" placeholder="Search" />
      </div>

      <div className="tbRight">
        <button className="tbNoti tbFaint" type="button" title="Notifications">
          <Bell size={20} className="tbNotiIcon" />
          <span className="tbDot" aria-hidden="true" />
        </button>

        <div className="tbProfileWrap" ref={wrapRef}>
          <button
            type="button"
            className={`tbProfileBtn tbFaint ${open ? "isOpen" : ""}`}
            onClick={() => setOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={open}
          >
            {avatarUrl ? (
              <img className="tbAvatarImg" src={avatarUrl} alt={`${displayName} avatar`} />
            ) : (
              <div className="tbAvatarFallback" aria-hidden="true">
                {initials || "U"}
              </div>
            )}

            <div className="tbMeta">
              <div className="tbName">{displayName}</div>
              <div className="tbRole">{role}</div>
            </div>

            <ChevronDown size={18} className={`tbChevIcon ${open ? "rot" : ""}`} />
          </button>

          {open && (
            <div className="tbMenu" role="menu">
              {/* ✅ 마이페이지 -> /settings/account */}
              <button className="tbMenuItem" type="button" role="menuitem" onClick={goAccount}>
                <span className="tbMenuIcon"><User size={18} /></span>
                <span className="tbMenuText">마이페이지</span>
              </button>

              <button
                className="tbMenuItem tbMenuItemDisabled"
                type="button"
                role="menuitem"
                onClick={(e) => {
                  e.preventDefault();
                  // 아직 라우팅 없어서 클릭 막음
                }}
                aria-disabled="true"
              >
                <span className="tbMenuIcon"><LayoutGrid size={18} /></span>
                <span className="tbMenuText">농장 목록</span>
              </button>

              <button
                className="tbMenuItem tbMenuItemDisabled"
                type="button"
                role="menuitem"
                onClick={(e) => {
                  e.preventDefault();
                }}
                aria-disabled="true"
              >
                <span className="tbMenuIcon"><Circle size={18} /></span>
                <span className="tbMenuText">로봇 목록</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
