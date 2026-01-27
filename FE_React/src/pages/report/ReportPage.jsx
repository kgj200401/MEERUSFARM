import { useEffect, useMemo, useState } from "react";
import "./reportPage.css";
import ReportHeader from "./ReportHeader";
import SummaryReportPanel from "./SummaryReportPanel";
import ReportCalendar from "./ReportCalendar";
import SmartFarmAnalysisReport from "./SmartFarmAnalysisReport";

const MOCK_FARMS = [
  { id: "F1", name: "Farm 1" },
  { id: "F2", name: "Farm 2" },
];

const MOCK_DAY_META = {
  F1: {
    "2026-01-08": { level: "warn", label: "병해충 발생 45%" },
    "2026-01-09": { level: "warn", label: "병해충 발생 48%" },
    "2026-01-10": { level: "warn", label: "병해충 발생 50%" },
    "2026-01-11": { level: "danger", label: "병해충 발생 80%" },
  },
  F2: {
    "2026-01-14": { level: "warn", label: "습도 위험 68%" },
    "2026-01-18": { level: "danger", label: "병해충 발생 72%" },
  },
};

const MOCK_SUMMARY = {
  F1: {
    "2026-01-11": {
      status: "위험 (조치 필요)",
      tone: "danger",
      items: [
        { time: "06:00", title: "딸기 병해충 순찰", sub: "이상 없음", level: "ok" },
        { time: "09:00", title: "배터리 충전", sub: "이상 없음", level: "ok" },
        { time: "12:00", title: "딸기 병해충 순찰", sub: "이상 없음", level: "ok" },
        { time: "12:20", title: "습도 78% 1시간 지속", sub: "3일 연속", level: "warn" },
        { time: "15:30", title: "배터리 충전", sub: "이상 없음", level: "ok" },
        { time: "18:00", title: "딸기 병해충 순찰", sub: "잿빛 곰팡이병 증상 출현", level: "danger" },
        { time: "22:00", title: "배터리 충전", sub: "이상 없음", level: "ok" },
      ],
    },
    "2026-01-10": {
      status: "주의",
      tone: "warn",
      items: [
        { time: "07:10", title: "병해충 순찰", sub: "발생률 50% 경고", level: "warn" },
        { time: "11:00", title: "급수 점검", sub: "이상 없음", level: "ok" },
        { time: "17:40", title: "습도 점검", sub: "상승 추세", level: "warn" },
      ],
    },
  },
  F2: {
    "2026-01-18": {
      status: "위험 (조치 필요)",
      tone: "danger",
      items: [
        { time: "08:20", title: "병해충 탐지", sub: "발생률 72%", level: "danger" },
        { time: "10:30", title: "환경 센서 점검", sub: "습도 76%", level: "warn" },
      ],
    },
  },
};

const MOCK_ANALYSIS = {
  F1: {
    "2026-01-11": {
      summary: {
        title: "3줄 요약",
        lines: [
          "금일 오후 온실 A동 B-1 구역에서 초기 단계의 잿빛 곰팡이병 증상이 포착되었습니다.",
          "최근 3일간 지속된 과습 환경(평균 습도 78%)이 병원균 번식의 주요 원인으로 추정됩니다.",
          "감염 발생 후 24시간 내 방제 조치 시행 및 환경 개선이 필요합니다.",
        ],
      },
      detection: {
        title: "1. 상세 감지 개요",
        lines: [
          "자율 주행 로봇(AMR-01)이 오전 병해충 순찰 루트를 수행하던 중 B-1 구역 4번 베드에서 이상 징후를 감지했습니다.",
        ],
        list: [
          { label: "감지 방식", value: "고해상도 RGB 카메라 및 다분광 이미지 활용" },
          { label: "AI 분석 결과", value: "병명: 잿빛 곰팡이병 (Gray Mold)" },
          { label: "확신도", value: "98.5%" },
          { label: "진행 단계", value: "초기~중기" },
          { label: "병반 크기", value: "약 2cm 내외" },
        ],
      },
      environment: {
        title: "2. 환경 데이터 분석",
        lines: [
          "최근 3일간의 환경 센서 데이터 분석 결과:",
          "평균 습도 78%, 야간 결로 빈도가 높아 병원균 확산 조건이 형성되었습니다.",
        ],
      },
      images: [
        {
          id: "img-1",
          url: "https://images.unsplash.com/photo-1457530378978-8bac673b8062?auto=format&fit=crop&w=1200&q=80",
        },
        {
          id: "img-2",
          url: "https://images.unsplash.com/photo-1483794344563-d27a8d18014e?auto=format&fit=crop&w=1200&q=80",
        },
      ],
    },
  },
};

function parseYMD(ymd) {
  return new Date(`${ymd}T00:00:00`);
}

function formatYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDefaultDateForFarm(farmId) {
  const farmSummary = MOCK_SUMMARY[farmId] || {};
  const keys = Object.keys(farmSummary);
  if (keys.length > 0) return keys[0];
  return formatYMD(new Date());
}

export default function ReportPage() {
  const [farmId, setFarmId] = useState("F1");
  const [selectedDate, setSelectedDate] = useState(getDefaultDateForFarm("F1"));
  const [viewMode, setViewMode] = useState("CALENDAR");
  const [monthCursor, setMonthCursor] = useState(parseYMD(selectedDate));

  useEffect(() => {
    const next = parseYMD(selectedDate);
    if (
      next.getFullYear() !== monthCursor.getFullYear() ||
      next.getMonth() !== monthCursor.getMonth()
    ) {
      setMonthCursor(new Date(next.getFullYear(), next.getMonth(), 1));
    }
  }, [selectedDate, monthCursor]);

  const farms = MOCK_FARMS;
  const dayMetaMap = MOCK_DAY_META[farmId] || {};

  const summary = useMemo(() => {
    const farmSummary = MOCK_SUMMARY[farmId] || {};
    return farmSummary[selectedDate] || {
      status: "정상",
      tone: "ok",
      items: [{ time: "09:00", title: "요약 데이터 없음", sub: "데이터를 수집 중입니다.", level: "ok" }],
    };
  }, [farmId, selectedDate]);

  const analysis = useMemo(() => {
    const farmAnalysis = MOCK_ANALYSIS[farmId] || {};
    return farmAnalysis[selectedDate] || null;
  }, [farmId, selectedDate]);

  const shiftDate = (diff) => {
    const next = parseYMD(selectedDate);
    next.setDate(next.getDate() + diff);
    setSelectedDate(formatYMD(next));
  };

  return (
    <div className="reportPage">
      <ReportHeader
        farms={farms}
        farmId={farmId}
        onFarmChange={(next) => {
          setFarmId(next);
          setSelectedDate(getDefaultDateForFarm(next));
          setViewMode("CALENDAR");
        }}
      />

      <div className="reportLayout">
        <SummaryReportPanel
          date={selectedDate}
          summary={summary}
          onPrevDay={() => shiftDate(-1)}
          onNextDay={() => shiftDate(1)}
          onToggleDetail={() => setViewMode(viewMode === "CALENDAR" ? "DETAIL" : "CALENDAR")}
          isDetail={viewMode === "DETAIL"}
        />

        {viewMode === "CALENDAR" ? (
          <ReportCalendar
            monthDate={monthCursor}
            selectedDate={selectedDate}
            dayMetaMap={dayMetaMap}
            onDateSelect={setSelectedDate}
            onMonthChange={(next) => setMonthCursor(next)}
          />
        ) : (
          <SmartFarmAnalysisReport date={selectedDate} report={analysis} />
        )}
      </div>
    </div>
  );
}
