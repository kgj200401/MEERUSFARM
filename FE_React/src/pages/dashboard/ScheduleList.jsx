import "./scheduleList.css";

export default function ScheduleList({ title, items, onSeeAll }) {
  const now = Date.now();
  const visibleItems = items.filter((s) => {
    if (!s.startAt) return true;
    const t = new Date(s.startAt).getTime();
    if (Number.isNaN(t)) return true;
    return t >= now;
  });

  return (
    <div className="scCard">
      <div className="scHead">
        <div className="scH">{title}</div>
        <button className="scSee" type="button" onClick={onSeeAll}>See all</button>
      </div>

      <div className="scList">
        {visibleItems.length === 0 ? (
          <div className="scEmpty">예정된 작업이 없습니다.</div>
        ) : (
          visibleItems.map((s) => (
            <div key={s.id} className={`scRow ${s.isActive ? "active" : ""}`}>
              <div className="scLeft">
                <div className="scTitle">{s.title}</div>
                <div className="scSub">By Mark Benjamin</div>
              </div>
              <div className="scMid">{s.robotName}</div>
              <div className="scRight">{s.etaText}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
