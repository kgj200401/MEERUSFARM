import "./logTable.css";

export default function LogTable({ title, items }) {
  const getStatusClass = (value) => {
    const text = String(value || "");
    if (text.includes("병해충") || text.includes("위험")) return "danger";
    if (text.includes("방제")) return "warn";
    if (text.includes("이슈") || text.includes("경고")) return "warn";
    return "normal";
  };

  const getSourceClass = (value) => {
    if (value === "로봇") return "robot";
    if (value === "리포트") return "report";
    return "farm";
  };

  return (
    <div className="lgCard">
      <div className="lgHead">
        <div className="lgH">{title}</div>
        <button className="lgMore" type="button">⋯</button>
      </div>

      <div className="lgThead">
        <div>로그명</div>
        <div>분류</div>
        <div>상태</div>
        <div>섹터</div>
        <div>일자</div>
      </div>

      <div className="lgList">
        {items.length === 0 ? (
          <div className="lgEmpty">현재 값이 없습니다.</div>
        ) : items.map((r) => (
          <button key={r.id} className="lgRow" type="button">
            <div className="lgTitle">{r.title}</div>
            <div className="lgSource">
              <span className={`lgTag ${getSourceClass(r.sourceType)}`}>{r.sourceType || "농장"}</span>
              <span className="lgSourceName">{r.sourceName || "-"}</span>
            </div>
            <div className="lgStatus">
              <span className={`lgStatusTag ${getStatusClass(r.category || r.tag)}`}>
                {r.category || r.tag || "-"}
              </span>
            </div>
            <div className="lgSector">{r.sector || "전체"}</div>
            <div className="lgDate">{r.date}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
