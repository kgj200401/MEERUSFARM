import "./logtable.css";
import { useMemo, useState } from "react";

export default function LogTable({ title, items }) {
  const [classFilter, setClassFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sectorFilter, setSectorFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("");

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

  const dateKey = (value) => {
    if (!value) return "";
    return String(value).slice(0, 10);
  };

  const classOptions = useMemo(() => {
    const set = new Set();
    (items || []).forEach((l) => {
      if (l.sourceType) set.add(l.sourceType);
      if (l.sourceName) set.add(l.sourceName);
    });
    return ["ALL", ...Array.from(set)];
  }, [items]);

  const statusOptions = useMemo(() => {
    const set = new Set((items || []).map((l) => l.category || l.tag).filter(Boolean));
    return ["ALL", ...Array.from(set)];
  }, [items]);

  const sectorOptions = useMemo(() => {
    const set = new Set((items || []).map((l) => l.sector).filter(Boolean));
    return ["ALL", ...Array.from(set)];
  }, [items]);

  const filteredItems = useMemo(() => {
    return (items || []).filter((l) => {
      if (
        classFilter !== "ALL"
        && l.sourceType !== classFilter
        && l.sourceName !== classFilter
      ) return false;
      if (statusFilter !== "ALL" && (l.category || l.tag) !== statusFilter) return false;
      if (sectorFilter !== "ALL" && (l.sector || "전체") !== sectorFilter) return false;
      if (dateFilter && dateKey(l.date) !== dateFilter) return false;
      return true;
    });
  }, [items, classFilter, statusFilter, sectorFilter, dateFilter]);

  const getStatusClass = (value) => {
    const text = String(value || "");
    const upper = text.toUpperCase();
    if (text.includes("병해충") || text.includes("위험") || upper.includes("RISK") || upper.includes("DANGER")) return "danger";
    if (text.includes("방제") || text.includes("이슈") || text.includes("경고") || upper.includes("ISSUE") || upper.includes("WARN")) return "warn";
    return "normal";
  };

  return (
    <div className="lgCard">
      <div className="lgHead">
        <div className="lgH">{title}</div>
        <div className="lgFilters">
          <select className="logSelect" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
            {classOptions.map((opt) => (
              <option key={opt} value={opt}>{opt === "ALL" ? "분류 별" : opt}</option>
            ))}
          </select>
          <select className="logSelect" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            {statusOptions.map((opt) => (
              <option key={opt} value={opt}>{opt === "ALL" ? "상태 별" : statusLabel(opt)}</option>
            ))}
          </select>
          <select className="logSelect" value={sectorFilter} onChange={(e) => setSectorFilter(e.target.value)}>
            {sectorOptions.map((opt) => (
              <option key={opt} value={opt}>{opt === "ALL" ? "섹터 별" : opt}</option>
            ))}
          </select>
          <input className="logDate" type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
        </div>
      </div>

      <div className="lgThead">
        <div>로그명</div>
        <div>분류</div>
        <div>상태</div>
        <div>섹터</div>
        <div>일자</div>
      </div>

      <div className="lgList">
        {filteredItems.length === 0 ? (
          <div className="lgEmpty">현재 값이 없습니다.</div>
        ) : filteredItems.map((r) => (
          <button key={r.id} className="lgRow" type="button">
            <div className="lgTitle">{r.title}</div>
            <div className="lgSource">
              <span className="lgSourceName">{r.sourceName || "-"}</span>
            </div>
            <div className="lgStatus">
              <span className={`lgStatusTag ${getStatusClass(r.category || r.tag)}`}>
                {statusLabel(r.category || r.tag || "-")}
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
