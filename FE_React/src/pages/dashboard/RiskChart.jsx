import "./riskChart.css";

export default function RiskChart({ title, points, rangeLabel }) {
  return (
    <div className="rkCard">
      <div className="rkHead">
        <div className="rkH">{title}</div>
        <button className="rkRange" type="button">{rangeLabel} ▾</button>
      </div>

      <div className="rkChart">
        {points.length === 0 ? (
          <div className="rkEmpty">현재 값이 없습니다.</div>
        ) : points.map((p) => (
          <div key={p.dayLabel} className="rkBarWrap">
            <div className="rkBar" style={{ height: `${Math.max(0, Math.min(100, p.value))}%` }} />
            <div className="rkDay">{p.dayLabel}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
