import useTabPager from "../../components/common/useTabPager";

export default function RobotHeader({ robots, selectedRobotId, onChangeRobot }) {
  const { listRef, visibleItems } = useTabPager(robots);

  return (
    <div className="tabHeader">
      <div className="tabList" ref={listRef}>
        {visibleItems.map((r) => (
          <button
            key={r.id}
            type="button"
            className={`tabBtn ${r.id === selectedRobotId ? "active" : ""}`}
            onClick={() => onChangeRobot(r.id)}
            data-tab-btn="true"
          >
            {r.name}
          </button>
        ))}
      </div>
    </div>
  );
}
