import { useMemo } from "react";
import "./sectorGrid.css";

export default function SectorGrid({ title, cells }) {
  const maxRow = useMemo(() => Math.max(0, ...cells.map((c) => c.row)), [cells]);
  const maxCol = useMemo(() => Math.max(0, ...cells.map((c) => c.col)), [cells]);

  const map = useMemo(() => {
    const m = new Map();
    for (const c of cells) m.set(`${c.row}:${c.col}`, c);
    return m;
  }, [cells]);

  const rendered = useMemo(() => {
    const out = [];
    for (let r = 1; r <= maxRow; r++) {
      for (let c = 1; c <= maxCol; c++) {
        const key = `${r}:${c}`;
        out.push({ key, cell: map.get(key) });
      }
    }
    return out;
  }, [map, maxRow, maxCol]);

  return (
    <div className="sgCard">
      <div className="sgHead">
        <div className="sgH">{title}</div>
        <button className="sgFilter" type="button">습도 ▾</button>
      </div>

      <div className="sgGridScroll">
        <div className="sgGrid" style={{ gridTemplateColumns: `repeat(${maxCol || 1}, minmax(180px, 1fr))` }}>
          {rendered.map((x) =>
            x.cell ? (
              <button
                key={x.key}
                className={`sgCell ${x.cell.status}`}
                type="button"
              >
                {x.cell.label}
              </button>
            ) : (
              <div key={x.key} className="sgEmpty" />
            )
          )}
        </div>
      </div>
    </div>
  );
}
