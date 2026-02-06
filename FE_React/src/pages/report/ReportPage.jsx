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

  // 1. 농장 목록 로드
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
          if (normalized.length > 0) setFarmId(normalized[0].id);
        }
      } catch {
        if (mounted) setFarms([]);
      }
    };
    load();
    return () => { mounted = false; };
  }, []);

  // 2. 해당 농장의 리포트 목록 로드
  useEffect(() => {
    if (!farmId) return;
    let mounted = true;
    const load = async () => {
      try {
        const res = await fetchReportsByFarm(farmId);
        // 응답 구조가 { reports: [...] } 이거나 [...] 배열인 경우 모두 대응
        const list = res?.reports || (Array.isArray(res) ? res : []);
        if (mounted) setReports(list);
      } catch {
        if (mounted) setReports([]);
      }
    };
    load();
    return () => { mounted = false; };
  }, [farmId]);

  // 3. 날짜 변경 시 월 이동
  useEffect(() => {
    const next = parseYMD(selectedDate);
    setMonthCursor(new Date(next.getFullYear(), next.getMonth(), 1));
  }, [selectedDate]);

  // 달력 마킹용 맵
  const dayMetaMap = useMemo(() => {
    const map = {};
    reports.forEach((r) => {
      const dateStr = (r.createdAt || r.create_time || r.date || "").toString().slice(0, 10);
      if (!dateStr) return;
      map[dateStr] = {
        level: "warn",
        label: r.risk_level ? `위험도: ${r.risk_level}` : "리포트 있음",
      };
    });
    return map;
  }, [reports]);

  // 4. 상세 리포트 데이터 가져오기 (가장 중요한 부분)
  useEffect(() => {
    // 날짜 매칭 로직 강화
    const match = reports.find((r) => {
      const rDate = (r.createdAt || r.create_time || r.date || "").toString().slice(0, 10);
      return rDate === selectedDate;
    });

    // ID 필드가 reportId일 수도, id일 수도 있음
    const idToFetch = match?.reportId || match?.id;

    if (!idToFetch) {
      setReportDetail(null);
      return;
    }

    let mounted = true;
    const load = async () => {
      try {
        const detail = await fetchReport(idToFetch);
        if (mounted) setReportDetail(detail);
      } catch (err) {
        console.error("Detail Fetch Error:", err);
        if (mounted) setReportDetail(null);
      }
    };
    load();
    return () => { mounted = false; };
  }, [reports, selectedDate]);

  // 요약 정보 가공 (모든 키 케이스 대응)
  const summary = useMemo(() => {
    if (!reportDetail) {
      return {
        status: "데이터 없음",
        tone: "ok",
        items: [{ time: "-", title: "리포트 데이터가 없습니다.", sub: "데이터를 수집 중입니다.", level: "ok" }],
      };
    }
    const risk = reportDetail.risk_level ?? reportDetail.riskLevel ?? "??";
    const titleText = reportDetail.three_line_summary || reportDetail.threeLineSummary || "요약 정보가 없습니다.";
    
    return {
      status: `위험도 ${risk}%`,
      tone: "warn",
      items: [{ time: "-", title: titleText, sub: "", level: "warn" }],
    };
  }, [reportDetail]);

  // 상세 분석 정보 가공 (모든 키 케이스 대응)
  const analysis = useMemo(() => {
    if (!reportDetail) return null;
    return {
      current_situation: reportDetail.current_situation || reportDetail.currentSituation || "정보 없음",
      recommended_actions: reportDetail.recommended_actions || reportDetail.recommendedActions || "정보 없음",
      summary_report: reportDetail.summary_report || reportDetail.summaryReport || "정보 없음",
    };
  }, [reportDetail]);

  const shiftDate = (diff) => {
    const next = parseYMD(selectedDate);
    next.setDate(next.getDate() + diff);
    setSelectedDate(formatYMD(next));
  };

  if (!farmId) {
    return <div className="reportPage"><div className="reportShell">농장 정보를 불러오는 중입니다...</div></div>;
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