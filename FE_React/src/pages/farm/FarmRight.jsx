const ROWS = ["A", "B", "C"];
const COLS = [1, 2, 3, 4];

function unitOf(metricKey) {
  switch (metricKey) {
    case "pest": return "%";
    case "temp": return "°C";
    case "humid": return "%";
    case "npk": return "ds/m";
    case "ph": return "pH";
    case "light": return "μmol";
    default: return "";
  }
}

function fmt(metricKey, v) {
  if (v === null || v === undefined) return "";
  if (metricKey === "ph" || metricKey === "npk") return Number(v).toFixed(1);
  return String(v);
}

function colorByMetric(metricKey, v) {
  if (v === null || v === undefined) return "cellGray";

  if (metricKey === "pest" || metricKey === "humid") {
    if (v >= 70) return "cellRed";
    if (v >= 40) return "cellPink";
    if (v >= 15) return "cellLightGreen";
    return "cellGreen";
  }

  if (metricKey === "temp") {
    if (v >= 28) return "cellRed";
    if (v >= 25) return "cellPink";
    if (v >= 22) return "cellLightGreen";
    return "cellGreen";
  }

  if (metricKey === "npk") {
    if (v >= 2.0) return "cellRed";
    if (v >= 1.7) return "cellPink";
    if (v >= 1.4) return "cellLightGreen";
    return "cellGreen";
  }

  if (metricKey === "ph") {
    if (v < 5.5 || v > 7.0) return "cellRed";
    if (v < 5.8 || v > 6.7) return "cellPink";
    if (v < 6.0 || v > 6.5) return "cellLightGreen";
    return "cellGreen";
  }

  if (metricKey === "light") {
    if (v >= 700) return "cellGreen";
    if (v >= 600) return "cellLightGreen";
    if (v >= 500) return "cellPink";
    return "cellRed";
  }

  return "cellGray";
}

export default function FarmRight({
  metricKey,
  sectorEnvMap = {},   // ✅ undefined 방지
  selectedSector,
  onSelectSector,
}) {
  const unit = unitOf(metricKey);

  return (
    // ✅ 핵심 1) sectorPanel 클래스 추가
    <div className="panel sectorPanel" onClick={() => onSelectSector(null)}>
      <div className="panelHeader">
        <div className="panelTitle">섹터 별 상태</div>
      </div>

      {/* ✅ 핵심 2) 이 래퍼가 flex:1을 먹게 하려면 grid에도 클래스 유지 */}
      <div className="sectorGrid" onClick={(e) => e.stopPropagation()}>
        <div className="sectorGridTop">
          <div />
          {COLS.map((c) => (
            <div key={c} className="sectorColLabel">{c}</div>
          ))}
        </div>

        {ROWS.map((r) => (
          <div key={r} className="sectorRow">
            <div className="sectorRowLabel">{r}</div>

            {COLS.map((c) => {
              const key = `${r}-${c}`;
              const env = sectorEnvMap?.[key] ?? null;
              const value = env?.[metricKey];

              const hasSelection = !!selectedSector;
              const isSelected = selectedSector === key;

              const cellClass = hasSelection
                ? (isSelected ? colorByMetric(metricKey, value) : "cellGray")
                : colorByMetric(metricKey, value);

              return (
                <button
                  key={key}
                  type="button"
                  className={`sectorCellBtn ${cellClass} ${isSelected ? "active" : ""}`}
                  onClick={() => onSelectSector(key)}
                >
                  {(!hasSelection || isSelected) ? (
                    <div className="sectorCellValue">
                      {fmt(metricKey, value)}
                      {fmt(metricKey, value) ? unit : ""}
                    </div>
                  ) : null}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="sectorHint">
        섹터 클릭: 좌측 값 변경 · 빈 공간 클릭: 전체(모든 섹터) 보기
      </div>
    </div>
  );
}
