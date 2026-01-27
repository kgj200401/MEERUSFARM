import "./scheduleList.css";

export default function ScheduleList({ title, items, onSeeAll }) {
  return (
    <div className="scCard">
      <div className="scHead">
        <div className="scH">{title}</div>
        <button className="scSee" type="button" onClick={onSeeAll}>See all</button>
      </div>

      <div className="scList">
        {items.map((s) => (
          <div key={s.id} className={`scRow ${s.isActive ? "active" : ""}`}>
            <div className="scLeft">
              <div className="scTitle">{s.title}</div>
              <div className="scSub">By Mark Benjamin</div>
            </div>
            <div className="scMid">{s.robotName}</div>
            <div className="scRight">{s.etaText}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
