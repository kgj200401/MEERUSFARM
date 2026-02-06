import { useEffect, useMemo, useState } from "react";
import "./riskchart.css";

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

function formatDate(d) {
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
}

function formatWeek(d) {
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const week = Math.ceil((d.getDate() + first.getDay()) / 7);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${week}주차`;
}

function formatDateKey(value) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 10);
}

export default function RiskChart({ title, reports = [], allMode = false, farms = [] }) {
  const [mode, setMode] = useState("day");
  const [cursor, setCursor] = useState(0);

  const normalizedReports = useMemo(() => {
    return [...reports]
      .map((r) => {
        const createdAt = formatDateKey(r.createdAt || r.label);
        const value = typeof r.value === "number" ? r.value : Number(r.value) || 0;
        return {
          ...r,
          createdAt: createdAt || formatDateKey(r.label),
          value,
          summary: r.summary || "",
          farmId: r.farmId,
          farmName: r.farmName || r.label,
          threeLineSummary: r.threeLineSummary || "", // Ensure threeLineSummary is available
        };
      })
      .filter((r) => r.createdAt);
  }, [reports]);

  const baseDate = useMemo(() => {
    if (!normalizedReports.length) return new Date();
    return new Date(normalizedReports[0].createdAt);
  }, [normalizedReports]);

  useEffect(() => {
    setCursor(0);
  }, [normalizedReports]);

  useEffect(() => {
    if (!allMode) return;
    setMode("day");
    setCursor(0);
  }, [allMode]);

  const viewDate = useMemo(() => {
    const current = new Date(baseDate);
    if (mode === "week") {
      current.setDate(current.getDate() + cursor * 7);
    } else {
      current.setDate(current.getDate() + cursor);
    }
    return current;
  }, [baseDate, cursor, mode]);

  const reportsByDate = useMemo(() => {
    const map = new Map();
    normalizedReports.forEach((item) => {
      map.set(item.createdAt, item);
    });
    return map;
  }, [normalizedReports]);

  const reportsByDateFarm = useMemo(() => {
    const map = new Map();
    normalizedReports.forEach((item) => {
      if (!item.farmId) return;
      const key = item.createdAt;
      const farmMap = map.get(key) || new Map();
      farmMap.set(item.farmId, item);
      map.set(key, farmMap);
    });
    return map;
  }, [normalizedReports]);

  const levelColor = (level) => {
    if (level >= 5) return "#ef4444";
    if (level >= 4) return "#f97316";
    if (level >= 3) return "#facc15";
    if (level >= 2) return "#86efac";
    return "#22c55e";
  };


  const toLevel = (value) => {
    const num = Number(value);
    if (!Number.isFinite(num)) return 1;
    if (num >= 80) return 5;
    if (num >= 60) return 4;
    if (num >= 40) return 3;
    if (num >= 20) return 2;
    return 1;
  };

  const dateLabel = mode === "week" ? formatWeek(viewDate) : formatDate(viewDate);
  const dayKey = formatDateKey(viewDate);
  const dayReport = reportsByDate.get(dayKey);
  const dayValue = dayReport?.value;
  // const daySummary = dayReport?.summary; // Original line
  const dayPct = dayValue !== undefined ? clampPct(dayValue) : 0; // Directly use dayValue as percentage
  const dayLevel = toLevel(dayValue);
  
  const threeLineSummary = dayReport?.threeLineSummary;
  const summaryText = threeLineSummary?.trim()
    ? threeLineSummary
    : dayReport?.summary?.trim() // Fallback to summary_report
    ? dayReport.summary
    : "리포트 요약: 현재 데이터 기반으로 병해충 위험도를 모니터링 중입니다.";


  const weekPoints = useMemo(() => {
    const start = new Date(viewDate);
    const offset = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - offset);
    return WEEK_LABELS.map((label, idx) => {
      const day = new Date(start);
      day.setDate(day.getDate() + idx);
      const key = formatDateKey(day);
      const report = reportsByDate.get(key);
      return {
        label,
        value: clampPct(report?.value ?? 0),
      };
    });
  }, [viewDate, reportsByDate]);

  const allPoints = useMemo(() => {
    if (!allMode) return [];
    const dayMap = reportsByDateFarm.get(dayKey) || new Map();
    const farmList = (farms || []).filter((f) => String(f.id) !== "ALL");
    return farmList.map((f) => {
      const item = dayMap.get(f.id);
      const level = toLevel(item?.value);
      return { label: f.name, value: level };
    });
  }, [allMode, dayKey, farms, reportsByDateFarm]);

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
        {!allMode ? (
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
        ) : null}
      </div>

      {allMode ? (
        <div className="rkChart rkChart-all">
          {allPoints.length === 0 ? (
            <div className="rkEmpty">{"현재 값이 없습니다."}</div>
          ) : (
            allPoints.map((p) => {
              const normalized = 12 + ((p.value / 5) * (180 - 12));
              return (
                <div key={p.label} className="rkBarWrap">
                  <div
                    className="rkBar"
                    style={{
                      height: `${normalized}px`,
                      background: `linear-gradient(180deg, ${levelColor(p.value)} 0%, ${levelColor(p.value)} 100%)`,
                    }}
                  />
                  <div className="rkBarLabel">
                    <span className="rkBarValue">{`${p.value}단계`}</span>
                    <span className="rkAxisLabel">{p.label}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : mode === "day" ? (
        <div className="rkDayPanel">
          <div className="rkGaugeBlock">
            <div
              className="rkGauge"
              style={{
                "--pct": dayPct, // Use dayPct directly as it's already 0-100
                "--gauge-color": levelColor(dayLevel || 1),
              }}
              aria-hidden="true"
            >
              <div className="rkGaugeTicks" />
              <div className="rkGaugeNeedle" />
              <div className="rkGaugeCenter" />
              <div className="rkGaugeValue">{dayValue !== undefined ? `${dayPct}%` : "-"}</div>
            </div>
          </div>
          <div className="rkSummary">{summaryText}</div>
        </div>
      ) : (
        <>
          <div className={`rkChart rkChart-${mode}`}>
            {weekPoints.length === 0 ? (
              <div className="rkEmpty">{"현재 값이 없습니다."}</div>
            ) : (
              (() => {
                const maxValue = Math.max(...weekPoints.map((p) => p.value), 1);
                const baseHeight = 12;
                const chartPhysicalHeight = 180;
                const getBarColor = (value) => {
                  if (value >= 60) return "#ef4444";
                  if (value >= 35) return "#facc15";
                  return "#22c55e";
                };
                return weekPoints.map((p) => {
                  const normalized =
                    p.value === 0 ? baseHeight : baseHeight + ((p.value / maxValue) * (chartPhysicalHeight - baseHeight));
                  return (
                    <div key={p.label} className="rkBarWrap">
                      <div
                        className="rkBar"
                        style={{
                          height: `${normalized}px`,
                          background: `linear-gradient(180deg, ${getBarColor(p.value)} 0%, ${getBarColor(p.value)} 100%)`,
                        }}
                      />
                      <div className="rkBarLabel">
                        <span className="rkBarValue">{toLevel(p.value)}단계</span>
                        <span className="rkAxisLabel">{p.label}</span>
                      </div>
                    </div>
                  );
                });
              })()
            )}
          </div>
        </>
      )}
    </div>
  );
}
