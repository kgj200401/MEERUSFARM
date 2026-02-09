import { useMemo, useState } from "react";

export default function RobotWorkLog({ logs }) {
  const [workFilter, setWorkFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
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

  const robotStatusLabel = (value) => {
    const key = String(value || "").toUpperCase();
    const map = {
      "AT RISK": "위험",
      WAITING: "대기",
      COMPLETED: "완료",
      RUNNING: "진행 중",
      ERROR: "오류",
      NORMAL: "정상",
    };
    return map[key] || value;
  };

  const formatProgress = (value) => {
    const num = Number(value);
    if (!Number.isFinite(num)) return "-";
    return num.toFixed(3);
  };

  const dateKey = (value) => {
    if (!value) return "";
    return String(value).slice(0, 10);
  };

  const workOptions = useMemo(() => {
    const set = new Set((logs || []).map((l) => l.work).filter(Boolean));
    return ["ALL", ...Array.from(set)];
  }, [logs]);

  const statusOptions = useMemo(() => {
    const set = new Set((logs || []).map((l) => l.status).filter(Boolean));
    return ["ALL", ...Array.from(set)];
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return (logs || []).filter((l) => {
      if (workFilter !== "ALL" && l.work !== workFilter) return false;
      if (dateFilter && dateKey(l.date) !== dateFilter) return false;
      if (statusFilter !== "ALL" && l.status !== statusFilter) return false;
      return true;
    });
  }, [logs, workFilter, dateFilter, statusFilter]);

  return (
    <div className="panel robotWorkLog">
      <div className="panelHeader">
        <div className="panelTitle">작업 로그</div>
        <div className="logFilters">
          <select className="logSelect" value={workFilter} onChange={(e) => setWorkFilter(e.target.value)}>
            {workOptions.map((opt) => (
              <option key={opt} value={opt}>{opt === "ALL" ? "작업 별" : opt}</option>
            ))}
          </select>
          <select className="logSelect" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            {statusOptions.map((opt) => (
              <option key={opt} value={opt}>{opt === "ALL" ? "상태 별" : statusLabel(opt)}</option>
            ))}
          </select>
          <input className="logDate" type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
        </div>
      </div>

      <div className="logTableWrap">
        <table className="logTable">
          <thead>
            <tr>
              <th>로그명</th>
              <th>작업</th>
              <th>일자</th>
              <th>상태</th>
              <th>진행률</th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.map((l) => (
              <tr key={l.id}>
                <td className="logTitle">{l.title}</td>
                <td><span className="workPill">{statusLabel(l.work)}</span></td>
                <td>{l.date}</td>
                <td><span className="statusPill">{robotStatusLabel(l.status)}</span></td>
                <td>{formatProgress(l.progress)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
