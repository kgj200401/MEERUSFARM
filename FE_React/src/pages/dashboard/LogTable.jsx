import "./logTable.css";

export default function LogTable({ title, items }) {
  return (
    <div className="lgCard">
      <div className="lgHead">
        <div className="lgH">{title}</div>
        <button className="lgMore" type="button">⋯</button>
      </div>

      <div className="lgThead">
        <div>Title</div>
        <div>Type</div>
        <div>Date</div>
      </div>

      <div className="lgList">
        {items.length === 0 ? (
          <div className="lgEmpty">현재 값이 없습니다.</div>
        ) : items.map((r) => (
          <button key={r.id} className="lgRow" type="button">
            <div className="lgTitle">{r.title}</div>
            <div className="lgType">
              <span className={`lgDot ${r.status || "ok"}`} />
              <span>{r.tag}</span>
            </div>
            <div className="lgDate">{r.date}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
