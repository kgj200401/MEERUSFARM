import { useMemo, useState } from "react";
import "./riskChart.css";

const MODES = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
];

const WEEK_LABELS = ["월", "화", "수", "목", "금", "토", "일"];

function clampPct(v) {
  const num = Number(v);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, num));
}

function addDays(d, days) {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}

function formatDate(d) {
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
}

function formatWeek(d) {
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const week = Math.ceil((d.getDate() + first.getDay()) / 7);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${week}주차`;
}

function toWeekly(points) {
  if (!points.length) return [];
  return WEEK_LABELS.map((label, i) => ({
    label,
    value: clampPct(points[i % points.length]?.value ?? 0),
  }));
}

export default function RiskChart({ title, points }) {
  const [mode, setMode] = useState("day");
  const [cursor, setCursor] = useState(0);
  const baseDate = useMemo(() => new Date(), []);

  const viewDate = useMemo(() => {
    if (mode === "day") return addDays(baseDate, cursor);
    if (mode === "week") return addDays(baseDate, cursor * 7);
    return baseDate;
  }, [baseDate, cursor, mode]);

  const dayPoints = useMemo(() => points || [], [points]);
  const weekPoints = useMemo(() => toWeekly(dayPoints), [dayPoints]);

  const activePoints = mode === "week" ? weekPoints : dayPoints;
  const dateLabel = mode === "week" ? formatWeek(viewDate) : formatDate(viewDate);

  return (
    <div className="rkCard">
      <div className="rkHead">
        <div className="rkTitleWrap">
          <div className="rkH">{title}</div>
          <div className="rkDateRow">
            <button type="button" className="rkNav" onClick={() => setCursor((c) => c - 1)} aria-label="previous">
              <svg className="rkNavIcon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <div className="rkDateText">{dateLabel}</div>
            <button type="button" className="rkNav" onClick={() => setCursor((c) => c + 1)} aria-label="next">
              <svg className="rkNavIcon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
        <div className="rkModeBtns">
          {MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              className={`rkModeBtn ${mode === m.key ? "active" : ""}`}
              onClick={() => {
                setMode(m.key);
                setCursor(0);
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {mode === "day" ? (
        <div className="rkDayPanel">
          <div className="rkDayValue">{dayPoints[0] ? clampPct(dayPoints[0].value).toFixed(1) : "-"}%</div>
          <div className="rkSummary">
            {"리포트 요약: 현재 데이터 기반으로 병해충 위험도를 모니터링 중입니다."}
          </div>
        </div>
      ) : (
        <>
          <div className={`rkChart rkChart-${mode}`}>
            {activePoints.length === 0 ? (
              <div className="rkEmpty">{"현재 값이 없습니다."}</div>
            ) : activePoints.map((p) => (
              <div key={p.label} className="rkBarWrap">
                <div className="rkBar" style={{ height: `${Math.max(0, Math.min(100, p.value))}%` }} />
              </div>
            ))}
          </div>
          <div className="rkAxis">
            {activePoints.map((p) => (
              <div key={p.label} className="rkAxisLabel">{p.label}</div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
