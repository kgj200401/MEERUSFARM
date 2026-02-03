import useTabPager from "../../components/common/useTabPager";
import { Settings } from "lucide-react";

function shortenRobotName(name) {
  const safeName = String(name || "").trim();
  if (!safeName) return "RB";
  const parts = safeName.split(/\s+/).filter(Boolean);
  const initials = parts
    .map((part) => {
      const match = part.match(/[A-Za-z0-9]/);
      return match ? match[0] : "";
    })
    .filter(Boolean)
    .join("")
    .toUpperCase();
  if (!initials) return safeName.slice(0, 2).toUpperCase();
  return initials.slice(0, 2);
}

export default function RobotHeader({ robots, selectedRobotId, onChangeRobot, onAddRobot, onOpenDetail }) {
  const { listRef, visibleItems } = useTabPager(robots);

  return (
    <div className="robotTabsWrap">
      <div className="robotTabs" ref={listRef}>
        {visibleItems.map((r) => (
          <button
            key={r.id}
            type="button"
            className={`robotTabBtn ${r.id === selectedRobotId ? "active" : ""}`}
            onClick={() => onChangeRobot(r.id)}
            data-tab-btn="true"
            title={r.name || `Robot ${r.id}`}
          >
            {shortenRobotName(r.name || `Robot ${r.id}`)}
          </button>
        ))}
      </div>
      <div className="robotTools">
        <button type="button" className="robotToolBtn" onClick={onAddRobot} title="로봇 추가">
          +
        </button>
        <button type="button" className="robotToolBtn" onClick={onOpenDetail} title="로봇 디테일">
          <Settings size={20} />
        </button>
      </div>
    </div>
  );
}
