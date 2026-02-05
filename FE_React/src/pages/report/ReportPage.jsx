import { useEffect, useMemo, useState } from "react";
import "./reportpage.css";
import ReportHeader from "./ReportHeader";
import SummaryReportPanel from "./SummaryReportPanel";
import ReportCalendar from "./ReportCalendar";
import SmartFarmAnalysisReport from "./SmartFarmAnalysisReport";
import { fetchFarms, fetchReportsByFarm, fetchReport } from "../../lib/dataApi";

function parseYMD(ymd) {
  return new Date(`${ymd}T00:00:00`);
}

function formatYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function ReportPage() {
  const [farms, setFarms] = useState([]);
  const [farmId, setFarmId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(formatYMD(new Date()));
  const [viewMode, setViewMode] = useState("CALENDAR");
  const [monthCursor, setMonthCursor] = useState(parseYMD(formatYMD(new Date())));
  const [reports, setReports] = useState([]);
  const [reportDetail, setReportDetail] = useState(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const list = await fetchFarms();
        const normalized = list.map((f) => ({
          id: f.farmId || f.id,
          name: f.name || f.address || `Farm ${f.farmId || f.id}`,
        }));
        if (mounted) {
          setFarms(normalized);
          setFarmId(normalized[0]?.id || null);
        }
      } catch {
        if (mounted) setFarms([]);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!farmId) return;
    let mounted = true;
    const load = async () => {
      try {
        const res = await fetchReportsByFarm(farmId);
        const list = res?.reports || [];
        if (mounted) setReports(list);
      } catch {
        if (mounted) setReports([]);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [farmId]);

  useEffect(() => {
    const next = parseYMD(selectedDate);
    setMonthCursor(new Date(next.getFullYear(), next.getMonth(), 1));
  }, [selectedDate]);

  const dayMetaMap = useMemo(() => {
    const map = {};
    reports.forEach((r) => {
      const date = (r.createdAt || r.create_time || "").toString().slice(0, 10);
      if (!date) return;
      map[date] = {
        level: "warn",
        label: r.risk ? `위험도: ${r.risk}` : "리포트 있음",
      };
    });
    return map;
  }, [reports]);

  useEffect(() => {
    const match = reports.find((r) => String(r.createdAt || "").startsWith(selectedDate));
    if (!match?.reportId) {
      setReportDetail(null);
      return;
    }
    let mounted = true;
    const load = async () => {
      try {
        const detail = await fetchReport(match.reportId);
        if (mounted) setReportDetail(detail);
      } catch {
        if (mounted) setReportDetail(null);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [reports, selectedDate]);

  const summary = useMemo(() => {
    if (!reportDetail) {
      return {
        status: "데이터 없음",
        tone: "ok",
        items: [{ time: "-", title: "리포트 데이터가 없습니다.", sub: "데이터를 수집 중입니다.", level: "ok" }],
      };
    }
    return {
      status: reportDetail.risk || "정상",
      tone: "warn",
      items: [{ time: "-", title: reportDetail.content || "리포트 내용 없음", sub: "", level: "warn" }],
    };
  }, [reportDetail]);

  const analysis = useMemo(() => {
    if (!reportDetail) return null;
    return {
      summary: {
        title: reportDetail.three_line_summary ? "3줄 요약" : "리포트 요약",
        lines: reportDetail.three_line_summary ? reportDetail.three_line_summary.split('\n') : [reportDetail.summary_report || "요약 리포트 내용이 없습니다."],
      },
      currentSituation: {
        title: "현재 상황",
        content: reportDetail.current_situation || "현재 상황에 대한 분석이 없습니다.",
      },
      recommendedActions: {
        title: "권장 조치사항",
        content: reportDetail.recommended_actions || "권장 조치사항이 없습니다.",
      },
      // Keep other fields if they are used elsewhere in SmartFarmAnalysisReport
      detection: {
        title: "상세 감지 개요",
        lines: [],
        list: [],
      },
      environment: {
        title: "환경 데이터 분석",
        lines: [],
      },
      images: [],
    };
  }, [reportDetail]);

  const shiftDate = (diff) => {
    const next = parseYMD(selectedDate);
    next.setDate(next.getDate() + diff);
    setSelectedDate(formatYMD(next));
  };

  if (!farmId) {
    return (
      <div className="reportPage">
        <div>농장 데이터가 없습니다.</div>
      </div>
    );
  }

  return (
    <div className="reportPage">
      <div className="reportShell">
        <ReportHeader
          farms={farms}
          farmId={farmId}
          onFarmChange={(next) => {
            setFarmId(next);
            setSelectedDate(formatYMD(new Date()));
            setViewMode("CALENDAR");
          }}
        />

        <div className="reportMain">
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
      </div>
    </div>
  );
}
