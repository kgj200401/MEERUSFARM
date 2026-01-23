import "./topbar.css";
import { Search, Bell, ChevronDown } from "lucide-react";

export default function Topbar() {
  return (
    <header className="tb">
      <div />
      <div className="tbSearch">
        <Search size={18} className="tbIcon" />
        <input className="tbSearchInput" placeholder="Search" />
      </div>

      <div className="tbRight">
        <button className="tbNoti" type="button" title="Notifications">
          <Bell size={20} className="tbNotiIcon" />
        </button>

        <div className="tbProfile">
          <div className="tbAvatar" />
          <div className="tbMeta">
            <div className="tbName">Musfiq</div>
            <div className="tbRole">Admin</div>
          </div>
          <ChevronDown size={18} className="tbChevIcon" />
        </div>
      </div>
    </header>
  );
}
