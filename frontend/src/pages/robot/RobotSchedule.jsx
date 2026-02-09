function badgeClass(b) {
  if (b === "Completed") return "badge green";
  if (b === "In progress") return "badge orange";
  if (b === "Waiting") return "badge yellow";
  if (b === "At risk") return "badge red";
  return "badge";
}

export default function RobotSchedule({ items }) {
  return (
    <div className="panel schedulePanel">
      <div className="panelHeader">
        <div className="panelTitle">작업 일정</div>
        <div className="panelDate">26.01.20</div>
      </div>

      <div className="scheduleList">
        {items.map((it) => (
          <div key={it.id} className="scheduleRow">
            <div className="scheduleTime">{it.time}</div>
            <div className="scheduleMain">
              <div className="scheduleTitle">{it.title}</div>
              <div className="scheduleSub">{it.sub}</div>
            </div>
            <div className={badgeClass(it.badge)}>{it.badge}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
