import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Bug, Thermometer, Droplets, TestTubes, Leaf, Sun } from "lucide-react";

const ROWS = ["A", "B", "C"];
const COLS = [1, 2, 3, 4];

function rowLabelFromNumber(n) {
  let num = Number(n);
  if (!Number.isFinite(num) || num <= 0) return "";
  let label = "";
  while (num > 0) {
    const rem = (num - 1) % 26;
    label = String.fromCharCode(65 + rem) + label;
    num = Math.floor((num - 1) / 26);
  }
  return label;
}

function unitOf(metricKey) {
  switch (metricKey) {
    case "pest": return "%";
    case "temp": return "\xb0C";
    case "humid": return "%";
    case "npk": return "%";
    case "ph": return "pH";
    case "light": return "\xb5mol";
    default: return "";
  }
}

function fmt(metricKey, v) {
  if (v === null || v === undefined) return "";
  if (metricKey === "npk") return String(v);
  const num = Number(v);
  if (!Number.isFinite(num)) return "";
  return num.toPrecision(4);
}

function fmtNpkRatioTwo(obj) {
  if (!obj) return "";
  const toNum = (val) => (val === null || val === undefined ? null : Number(val));
  const n = toNum(obj.n);
  const p = toNum(obj.p);
  const k = toNum(obj.k);
  if (n === null && p === null && k === null) return "";
  const fmtVal = (val) => {
    if (val === null || Number.isNaN(val)) return "00";
    const safe = Math.max(0, Math.min(99, Math.round(Number(val))));
    return String(safe).padStart(2, "0");
  };
  return `${fmtVal(n)}:${fmtVal(p)}:${fmtVal(k)}`;
}

function npkValueForColor(env) {
  if (!env) return null;
  const obj = env.npkObj;
  if (obj && typeof obj.avg === "number") return obj.avg;
  if (obj) {
    const nums = [obj.n, obj.p, obj.k].filter((v) => typeof v === "number");
    if (nums.length) return nums.reduce((a, b) => a + b, 0) / nums.length;
  }
  return typeof env.npk === "number" ? env.npk : null;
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
  onOpenSectorGallery,
  maxRows,
  maxCols,
  panelRef,
}) {
  const gridRef = useRef(null);
  const [gridMetrics, setGridMetrics] = useState({ colWidth: null, colGap: 15, labelWidth: 44 });
  const unit = unitOf(metricKey);
  const metricIcons = {
    pest: Bug,
    temp: Thermometer,
    humid: Droplets,
    npk: TestTubes,
    ph: Leaf,
    light: Sun,
  };

  const hasData = useMemo(
    () => Object.keys(sectorEnvMap || {}).length > 0,
    [sectorEnvMap]
  );

  const { rows, cols } = useMemo(() => {
    const safeMaxRows = Number(maxRows) > 0 ? Number(maxRows) : null;
    const safeMaxCols = Number(maxCols) > 0 ? Number(maxCols) : null;

    const keys = Object.keys(sectorEnvMap || {});
    const rowSet = new Set();
    const colSet = new Set();

    for (const k of keys) {
      const [r, c] = k.split("-");
      if (r) rowSet.add(r);
      if (c) colSet.add(c);
    }

    const derivedRows = rowSet.size
      ? Array.from(rowSet).sort((a, b) => String(a).localeCompare(String(b)))
      : [];

    const derivedCols = colSet.size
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
      : [];

    const minRows = ROWS.length;
    const minCols = Math.max(COLS.length, 5);
    const rowCount = safeMaxRows
      ? Math.max(safeMaxRows, derivedRows.length || 0, minRows)
      : Math.max(derivedRows.length || 0, minRows);
    const colCount = safeMaxCols
      ? Math.max(safeMaxCols, derivedCols.length || 0, minCols)
      : Math.max(derivedCols.length || 0, minCols);

    const nextRows = Array.from({ length: rowCount }, (_, i) => rowLabelFromNumber(i + 1));
    const nextCols = Array.from({ length: colCount }, (_, i) => i + 1);

    return { rows: nextRows, cols: nextCols };
  }, [sectorEnvMap, maxRows, maxCols]);

  useLayoutEffect(() => {
    const gridEl = gridRef.current;
    const panelEl = panelRef?.current;
    const measureEl = panelEl || gridEl;
    const gridBox = gridEl || panelEl;
    if (!measureEl || !gridBox) return undefined;
    const readMetrics = () => {
      const gridStyles = window.getComputedStyle(gridBox);
      const panelStyles = window.getComputedStyle(measureEl);
      const labelWidth = Number.parseFloat(gridStyles.getPropertyValue("--sector-label-width")) || 44;
      const visibleCols = Number(gridStyles.getPropertyValue("--sector-visible-cols")) || 4;
      const colGap = Number.parseFloat(gridStyles.getPropertyValue("--sector-col-gap")) || 15;
      const paddingLeft = Number.parseFloat(panelStyles.paddingLeft) || 0;
      const paddingRight = Number.parseFloat(panelStyles.paddingRight) || 0;
      const width = measureEl.clientWidth - paddingLeft - paddingRight;
      const available = width - labelWidth - colGap * (visibleCols - 1);
      const colWidth = available > 0 ? Math.floor(available / visibleCols) : null;
      setGridMetrics({ colWidth, colGap, labelWidth });
    };
    readMetrics();
    const ro = new ResizeObserver(readMetrics);
    ro.observe(measureEl);
    return () => ro.disconnect();
  }, []);

  const gridTemplateColumns = useMemo(() => {
    const count = cols.length || 1;
    if (gridMetrics.colWidth) {
      const labelWidth = gridMetrics.labelWidth || 44;
      return `${labelWidth}px repeat(${count}, ${gridMetrics.colWidth}px)`;
    }
    return `var(--sector-label-width) repeat(${count}, minmax(var(--sector-col-width), 1fr))`;
  }, [cols.length, gridMetrics.colWidth]);

  const gridMinWidth = useMemo(() => {
    const count = cols.length || 1;
    if (gridMetrics.colWidth) {
      const labelWidth = gridMetrics.labelWidth || 44;
      const total = labelWidth + (gridMetrics.colWidth * count) + (gridMetrics.colGap * Math.max(0, count - 1));
      return `${Math.max(0, total)}px`;
    }
    return `calc(var(--sector-label-width) + (var(--sector-col-width) * ${count}) + (var(--sector-col-gap) * ${Math.max(0, count - 1)}))`;
  }, [cols.length, gridMetrics.colWidth, gridMetrics.colGap]);
  const gridMinHeight = useMemo(
    () => `calc(var(--sector-header-height) + (var(--sector-row-height) * ${rows.length || 1}) + (var(--sector-row-gap) * ${Math.max(0, rows.length - 1)}))`,
    [rows.length]
  );

  return (
    <div ref={panelRef} className="panel sectorPanel" onClick={() => onSelectSector(null)}>
      <div className="panelHeader">
        <div className="panelTitle">{title}</div>
        {metricOptions?.length ? (
          <div className="sectorMetricIconRow">
            {metricOptions.map((m) => {
              const Icon = metricIcons[m.key];
              return (
                <button
                  key={m.key}
                  type="button"
                  className={`sectorMetricIconBtn metric-${m.key} ${m.key === metricKey ? "active" : ""}`}
                  title={m.label}
                  onClick={() => onMetricChange?.(m.key)}
                >
                  {Icon ? <Icon size={16} /> : "?"}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {!hasData ? (
        <div className="sectorEmpty">등록된 섹터가 없습니다.</div>
      ) : (
      <div className="sectorGrid" ref={gridRef}>
        <div className="sectorGridInner" style={{ minWidth: gridMinWidth, minHeight: gridMinHeight }}>
          <div className="sectorGridTop" style={{ gridTemplateColumns }}>
            <div className="sectorCorner" />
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
                const npkRatio = metricKey === "npk" ? fmtNpkRatioTwo(env?.npkObj) : "";
                const metricValueForColor = metricKey === "npk" ? npkValueForColor(env) : value;

                const hasSelection = !!selectedSector;
                const isSelected = selectedSector === key;
                const dimValue = hasSelection && !isSelected;

                const cellClass = hasSelection
                  ? (isSelected ? colorByMetric(metricKey, metricValueForColor) : "cellGray")
                  : colorByMetric(metricKey, metricValueForColor);

                return (
                  <button
                    key={key}
                    type="button"
                    className={`sectorCellBtn ${cellClass} ${isSelected ? "active" : ""}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isSelected) {
                        onOpenSectorGallery?.(env?.sectorId);
                        return;
                      }
                      onSelectSector(key);
                    }}
                  >
                    <div className={`sectorCellValue ${dimValue ? "dim" : ""}`}>
                      {metricKey === "npk"
                        ? npkRatio
                        : fmt(metricKey, value)}
                      {metricKey === "npk"
                        ? "%"
                        : (fmt(metricKey, value) ? unit : "")}
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      )}
    </div>
  );
}
