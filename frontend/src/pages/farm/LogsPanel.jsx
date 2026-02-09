import { useMemo, useState } from "react";

export default function LogsPanel({ logs = [], isAll = false }) {
  const baseLogs = logs;

  const statusLabel = (value) => {
    const key = String(value || "").toUpperCase();
    const map = {
      MAINT: "점검",
      SENSOR: "센서",
      SYSTEM: "시스템",
      PATROL: "순찰",
      CHARGE: "충전",
      RETURN: "복귀",
      AUTO: "자동",
      MANUAL: "수동",
      WARNING: "경고",
      ALERT: "경고",
      ISSUE: "이슈",
      NORMAL: "정상",
      ERROR: "오류",
    };
    return map[key] || value;
  };

  const workTypes = useMemo(() => {
    const set = new Set(baseLogs.map((l) => l.workType));
    return ["ALL", ...Array.from(set)];
  }, [baseLogs]);

  const sectorsOrFarms = useMemo(() => {
    if (isAll) {
      const set = new Set(baseLogs.map((l) => l.farmName));
      return ["ALL", ...Array.from(set)];
    }
    const set = new Set(baseLogs.map((l) => l.sector));
    return ["ALL", ...Array.from(set)];
  }, [baseLogs, isAll]);

  const [workFilter, setWorkFilter] = useState("ALL");
  const [secOrFarmFilter, setSecOrFarmFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");

  const filtered = useMemo(() => {
    return baseLogs.filter((l) => {
      if (workFilter !== "ALL" && l.workType !== workFilter) return false;

      if (secOrFarmFilter !== "ALL") {
        if (isAll) {
          if (l.farmName !== secOrFarmFilter) return false;
        } else {
          if (l.sector !== secOrFarmFilter) return false;
        }
      }

      if (dateFilter && !l.at.startsWith(dateFilter)) return false;
      return true;
    });
  }, [baseLogs, workFilter, secOrFarmFilter, dateFilter, isAll]);

  return (
    <div className="panel logsPanel">
      <div className="panel">
        <div className="panelHeader">
          <div className="panelTitle">{"로그"}</div>

          <div className="logFilters">
            <select className="logSelect" value={workFilter} onChange={(e) => setWorkFilter(e.target.value)}>
              {workTypes.map((w) => (
                <option key={w} value={w}>{w === "ALL" ? "작업 별" : statusLabel(w)}</option>
              ))}
            </select>

            <select className="logSelect" value={secOrFarmFilter} onChange={(e) => setSecOrFarmFilter(e.target.value)}>
              {sectorsOrFarms.map((s) => (
                <option key={s} value={s}>
                  {s === "ALL" ? (isAll ? "농장 별" : "섹터 별") : s}
                </option>
              ))}
            </select>

            <input className="logDate" type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
          </div>
        </div>

        <div className="logTableWrap">
          <table className="logTable">
            <thead>
              <tr>
                <th>{"로그명"}</th>
                <th>{"작업"}</th>
                <th>{isAll ? "농장" : "섹터"}</th>
                <th>{"년월일시"}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((l) => (
                <tr key={l.id}>
                  <td className="logTitle">{l.title}</td>
                  <td><span className="logBadge">{statusLabel(l.workType)}</span></td>
                  <td>{isAll ? l.farmName : l.sector}</td>
                  <td className="logAt">{l.at}</td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={4} className="logEmpty">{"조건에 맞는 로그가 없습니다."}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
