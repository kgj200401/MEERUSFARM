import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Bug, Thermometer, Droplets, TestTubes, Leaf, Sun } from "lucide-react";

function unitOf(metricKey) {
  switch (metricKey) {
    case "severity": return "%";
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

  if (metricKey === "severity" || metricKey === "humid") {
    if (v >= 70) return "cellRed";
    if (v >= 40) return "cellPink";
    if (v >= 15) return "cellLightGreen";
    return "cellGreen";
  }

  if (metricKey === "temp") {
    if (v < 16 || v > 30) return "cellRed";
    if (v < 18 || v > 27) return "cellPink";
    if (v < 20 || v > 25) return "cellLightGreen";
    return "cellGreen";
  }

  if (metricKey === "npk") {
    if (v >= 2.0) return "cellRed";
    if (v >= 1.7) return "cellPink";
    if (v >= 1.4) return "cellLightGreen";
    return "cellGreen";
  }

  if (metricKey === "ph") {
    if (v < 6.5 || v > 8.5) return "cellRed";
    if (v < 6.8 || v > 8.2) return "cellPink";
    if (v < 7.0 || v > 8.0) return "cellLightGreen";
    return "cellGreen";
  }

  if (metricKey === "light") {
    if (v < 500 || v > 800) return "cellRed";
    if (v < 550 || v > 750) return "cellPink";
    if (v < 600 || v > 700) return "cellLightGreen";
    return "cellGreen";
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
  panelRef,
  fitToPanel = false,
}) {
  const gridRef = useRef(null);
  const [gridMetrics, setGridMetrics] = useState({ colWidth: null, rowHeight: null, colGap: 15, rowGap: 9, labelWidth: 44, headerHeight: 32 });
  const unit = unitOf(metricKey);
  const metricIcons = {
    severity: Bug,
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
    const keys = Object.keys(sectorEnvMap || {});
    if (!keys.length) return { rows: [], cols: [] };

    const rowSet = new Set();
    const colSet = new Set();

    for (const k of keys) {
      const [r, c] = k.split("-");
      if (r) rowSet.add(r);
      if (c) colSet.add(c);
    }

    const derivedRows = Array.from(rowSet).sort((a, b) => String(a).localeCompare(String(b)));
    const derivedCols = Array.from(colSet)
      .sort((a, b) => {
        const na = Number(a);
        const nb = Number(b);
        if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
        return String(a).localeCompare(String(b));
      })
      .map((c) => {
        const n = Number(c);
        return Number.isFinite(n) ? n : c;
      });

    return { rows: derivedRows, cols: derivedCols };
  }, [sectorEnvMap]);

  useLayoutEffect(() => {
    const gridEl = gridRef.current;
    const panelEl = panelRef?.current;
    const measureEl = panelEl || gridEl;
    const gridBox = gridEl || panelEl;
    if (!measureEl || !gridBox) return undefined;

    let rafId = 0;
    const readMetrics = () => {
      const gridStyles = window.getComputedStyle(gridBox);
      const panelStyles = window.getComputedStyle(measureEl);
      const labelWidth = Number.parseFloat(gridStyles.getPropertyValue("--sector-label-width")) || 44;
      const colGap = Number.parseFloat(gridStyles.getPropertyValue("--sector-col-gap")) || 15;
      const rowGap = Number.parseFloat(gridStyles.getPropertyValue("--sector-row-gap")) || 9;
      const headerHeight = Number.parseFloat(gridStyles.getPropertyValue("--sector-header-height")) || 32;
      const rowMin = Number.parseFloat(gridStyles.getPropertyValue("--sector-row-height-min")) || 44;
      const rowMax = Number.parseFloat(gridStyles.getPropertyValue("--sector-row-height-max")) || 120;
      const paddingLeft = Number.parseFloat(panelStyles.paddingLeft) || 0;
      const paddingRight = Number.parseFloat(panelStyles.paddingRight) || 0;
      const width = measureEl.clientWidth - paddingLeft - paddingRight;
      const colsCount = Math.max(cols.length || 1, 1);
      const visibleCols = fitToPanel ? colsCount : (Number(gridStyles.getPropertyValue("--sector-visible-cols")) || 4);
      const available = width - labelWidth - colGap * (visibleCols - 1);
      const colWidth = available > 0 ? Math.floor(available / visibleCols) : null;

      let rowHeight = null;
      if (fitToPanel && gridEl) {
        const height = gridEl.clientHeight;
        const availableH = height - headerHeight - rowGap * (Math.max(rows.length, 1) - 1);
        rowHeight = availableH > 0 ? Math.floor(availableH / Math.max(rows.length, 1)) : null;
        if (rowHeight !== null) {
          rowHeight = Math.max(rowMin, Math.min(rowMax, rowHeight));
        }
      }

      setGridMetrics({ colWidth, rowHeight, colGap, rowGap, labelWidth, headerHeight });
    };

    const scheduleRead = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        readMetrics();
      });
    };

    scheduleRead();
    const ro = new ResizeObserver(scheduleRead);
    ro.observe(measureEl);
    return () => {
      ro.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [cols.length, rows.length, fitToPanel, panelRef]);

  const gridTemplateColumns = useMemo(() => {
    const count = cols.length || 1;
    if (gridMetrics.colWidth) {
      const labelWidth = gridMetrics.labelWidth || 44;
      return `${labelWidth}px repeat(${count}, ${gridMetrics.colWidth}px)`;
    }
    return `var(--sector-label-width) repeat(${count}, minmax(var(--sector-col-width), 1fr))`;
  }, [cols.length, gridMetrics.colWidth, gridMetrics.labelWidth]);

  const getRowTemplateColumns = (count) => {
    const safeCount = count || 1;
    if (gridMetrics.colWidth) {
      const labelWidth = gridMetrics.labelWidth || 44;
      return `${labelWidth}px repeat(${safeCount}, ${gridMetrics.colWidth}px)`;
    }
    return `var(--sector-label-width) repeat(${safeCount}, minmax(var(--sector-col-width), 1fr))`;
  };

  const gridMinWidth = useMemo(() => {
    const count = cols.length || 1;
    if (gridMetrics.colWidth) {
      const labelWidth = gridMetrics.labelWidth || 44;
      const total = labelWidth + (gridMetrics.colWidth * count) + (gridMetrics.colGap * Math.max(0, count - 1));
      return `${Math.max(0, total)}px`;
    }
    return `calc(var(--sector-label-width) + (var(--sector-col-width) * ${count}) + (var(--sector-col-gap) * ${Math.max(0, count - 1)}))`;
  }, [cols.length, gridMetrics.colWidth, gridMetrics.colGap, gridMetrics.labelWidth]);
  
  const gridStyleVars = useMemo(() => {
    if (!fitToPanel) return undefined;
    const style = {};
    if (gridMetrics.colWidth) style["--sector-col-width"] = `${gridMetrics.colWidth}px`;
    if (gridMetrics.rowHeight) style["--sector-row-height"] = `${gridMetrics.rowHeight}px`;
    return style;
  }, [fitToPanel, gridMetrics.colWidth, gridMetrics.rowHeight]);

  const gridMinHeight = useMemo(
    () => `calc(var(--sector-header-height) + (var(--sector-row-height) * ${rows.length || 1}) + (var(--sector-row-gap) * ${Math.max(0, rows.length - 1)}))`,
    [rows.length]
  );

  useLayoutEffect(() => {
    const gridEl = gridRef.current;
    if (!gridEl) return;
    let raf = 0;
    const checkOverflow = () => {
      const nodes = Array.from(gridEl.querySelectorAll(".sectorCellValue"));
      let anyOver = false;

      for (const node of nodes) {
        const valueEl = node;
        const cellBtn = valueEl.closest(".sectorCellBtn");
        const limitW = (cellBtn?.clientWidth ?? valueEl.clientWidth) - 2;
        const limitH = (cellBtn?.clientHeight ?? valueEl.clientHeight) - 2;
        const over =
          valueEl.scrollWidth > limitW ||
          valueEl.scrollHeight > limitH ||
          valueEl.clientWidth > limitW ||
          valueEl.clientHeight > limitH;
        if (over) {
          anyOver = true;
          break;
        }
      }

      if (anyOver) {
        gridEl.classList.add("valuesHidden");
      } else {
        gridEl.classList.remove("valuesHidden");
      }
    };
    raf = requestAnimationFrame(checkOverflow);
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [metricKey, sectorEnvMap, gridMetrics.colWidth, gridMetrics.rowHeight, rows.length, cols.length, selectedSector]);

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
      <div className={`sectorGrid ${fitToPanel ? "fitToPanel" : ""}`} ref={gridRef} style={gridStyleVars}>
        <div className="sectorGridInner" style={{ minWidth: fitToPanel ? "auto" : gridMinWidth, minHeight: fitToPanel ? "auto" : gridMinHeight }}>
          <div className="sectorGridTop" style={{ gridTemplateColumns }}>
            <div className="sectorCorner" />
            {cols.map((c) => (
              <div key={c} className="sectorColLabel">{c}</div>
            ))}
          </div>

          {rows.map((r) => {
            const rowCols = cols;
            const rowTemplate = getRowTemplateColumns(rowCols.length);
            return (
            <div key={r} className="sectorRow" style={{ gridTemplateColumns: rowTemplate }}>
              <div className="sectorRowLabel">{r}</div>

              {rowCols.map((c) => {
                const key = `${r}-${c}`;
                const env = sectorEnvMap?.[key] ?? null;
                const hasEnv = !!env;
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
                    disabled={!hasEnv}
                    className={`sectorCellBtn ${cellClass} ${isSelected ? "active" : ""}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!hasEnv) return;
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
          )})}
        </div>
      </div>
      )}
    </div>
  );
}
