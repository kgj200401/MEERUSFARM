import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";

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
  title = "섹터 별 상태",
  metricKey,
  metricOptions,
  onMetricChange,
  sectorEnvMap = {},
  selectedSector,
  onSelectSector,
}) {
  const [metricOpen, setMetricOpen] = useState(false);
  const unit = unitOf(metricKey);

  const selectedMetricLabel = useMemo(() => {
    const found = metricOptions?.find((m) => m.key === metricKey);
    return found?.label || metricKey;
  }, [metricKey, metricOptions]);

  const hasData = useMemo(
    () => Object.keys(sectorEnvMap || {}).length > 0,
    [sectorEnvMap]
  );

  const { rows, cols } = useMemo(() => {
    const keys = Object.keys(sectorEnvMap || {});
    if (keys.length === 0) return { rows: ROWS, cols: COLS };

    const rowSet = new Set();
    const colSet = new Set();

    for (const k of keys) {
      const [r, c] = k.split("-");
      if (r) rowSet.add(r);
      if (c) colSet.add(c);
    }

    const nextRows = rowSet.size
      ? Array.from(rowSet).sort((a, b) => String(a).localeCompare(String(b)))
      : ROWS;

    const nextCols = colSet.size
      ? Array.from(colSet)
        .sort((a, b) => {
          const na = Number(a);
          const nb = Number(b);
          if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
          return String(a).localeCompare(String(b));
        })
        .map((c) => {
          const n = Number(c);
          return Number.isFinite(n) ? n : c;
        })
      : COLS;

    return { rows: nextRows, cols: nextCols };
  }, [sectorEnvMap]);

  const gridTemplateColumns = useMemo(
    () => `44px repeat(${cols.length || 1}, minmax(160px, 1fr))`,
    [cols.length]
  );

  return (
    <div className="panel sectorPanel" onClick={() => onSelectSector(null)}>
      <div className="panelHeader">
        <div className="panelTitle">{title}</div>
        {metricOptions?.length ? (
          <div className="sectorMetricWrap" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="sectorMetricBtn"
              onClick={() => setMetricOpen((v) => !v)}
            >
              {selectedMetricLabel}
              <ChevronDown size={16} className={`sectorMetricChev ${metricOpen ? "open" : ""}`} />
            </button>
            {metricOpen && (
              <div className="sectorMetricMenu">
                {metricOptions.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    className={`sectorMetricItem ${m.key === metricKey ? "active" : ""}`}
                    onClick={() => {
                      onMetricChange?.(m.key);
                      setMetricOpen(false);
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </div>

      {!hasData ? (
        <div className="sectorEmpty">현재 값이 없습니다.</div>
      ) : (
      <div
        className="sectorGrid"
        onClick={(e) => {
          e.stopPropagation();
          setMetricOpen(false);
        }}
      >
        <div className="sectorGridInner">
          <div className="sectorGridTop" style={{ gridTemplateColumns }}>
            <div />
            {cols.map((c) => (
              <div key={c} className="sectorColLabel">{c}</div>
            ))}
          </div>

          {rows.map((r) => (
            <div key={r} className="sectorRow" style={{ gridTemplateColumns }}>
              <div className="sectorRowLabel">{r}</div>

              {cols.map((c) => {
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
      </div>
      )}

      <div className="sectorHint">
        섹터 클릭: 좌측 값 변경 · 빈 공간 클릭: 전체(모든 섹터) 보기
      </div>
    </div>
  );
}
