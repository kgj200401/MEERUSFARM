import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./reportpage.css";
import ReportHeader from "./ReportHeader";
import SummaryReportPanel from "./SummaryReportPanel";
import ReportCalendar from "./ReportCalendar";
import SmartFarmAnalysisReport from "./SmartFarmAnalysisReport";
import {
  fetchFarms,
  fetchFarmLogs,
  fetchRobotLogs,
  fetchRobotsByFarm,
  fetchReportsByFarm,
  fetchReport,
  fetchSectors,
  fetchSectorPhotos,
} from "../../lib/dataApi";

function parseYMD(ymd) {
  return new Date(`${ymd}T00:00:00`);
}

function formatYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function safeTimeKey(value) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  const hh = String(parsed.getHours()).padStart(2, "0");
  const mm = String(parsed.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

function safeHM(value) {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "-";
  const hh = String(parsed.getHours()).padStart(2, "0");
  const mm = String(parsed.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export default function ReportPage() {
  const navigate = useNavigate();
  const [farms, setFarms] = useState([]);
  const [farmId, setFarmId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(formatYMD(new Date()));
  const [viewMode, setViewMode] = useState("CALENDAR");
  const [monthCursor, setMonthCursor] = useState(parseYMD(formatYMD(new Date())));
  const [reports, setReports] = useState([]);
  const [forcedReportId, setForcedReportId] = useState(null);
  const [reportDetail, setReportDetail] = useState(null);
  const [dailyLogs, setDailyLogs] = useState([]);
  const [detailImages, setDetailImages] = useState([]);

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
    const resetTimer = window.setTimeout(() => {
      setForcedReportId(null);
    }, 0);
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
    return () => {
      mounted = false;
      window.clearTimeout(resetTimer);
    };
  }, [farmId]);

  // 3. 날짜 변경 시 월 이동
  useEffect(() => {
    const next = parseYMD(selectedDate);
    const timer = window.setTimeout(() => {
      setMonthCursor(new Date(next.getFullYear(), next.getMonth(), 1));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [selectedDate]);

  // 달력 마킹용 맵
  const dayMetaMap = useMemo(() => {
    const map = {};
    reports.forEach((r) => {
      const dateStr = (r.createdAt || r.create_time || r.date || "").toString().slice(0, 10);
      if (!dateStr) return;
      const riskRaw = r.risk_level ?? r.riskLevel ?? null;
      const riskNum = Number(riskRaw);
      const level = Number.isFinite(riskNum)
        ? (riskNum >= 70 ? "danger" : riskNum <= 30 ? "ok" : "warn")
        : "warn";
      map[dateStr] = {
        level,
        label: Number.isFinite(riskNum) ? `위험도: ${riskNum}` : "리포트 있음",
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
    const idToFetch = forcedReportId || match?.reportId || match?.id;

    if (!idToFetch) {
      const timer = window.setTimeout(() => {
        setReportDetail(null);
      }, 0);
      return () => window.clearTimeout(timer);
    }

    let mounted = true;
    const load = async () => {
      try {
        const detail = await fetchReport(idToFetch);
        if (mounted) {
          setReportDetail(detail);
          const detailYmd = String(
            detail?.createdAt || detail?.create_time || detail?.createTime || detail?.created_at || detail?.date || ""
          ).slice(0, 10);
          if (forcedReportId && detailYmd && detailYmd !== selectedDate) {
            setSelectedDate(detailYmd);
          }
        }
      } catch (err) {
        console.error("Detail Fetch Error:", err);
        if (mounted) setReportDetail(null);
      }
    };
    load();
    return () => { mounted = false; };
  }, [reports, selectedDate, forcedReportId]);

  // Daily logs (farm + robots) for selected date
  useEffect(() => {
    if (!farmId) return;
    let mounted = true;
    const load = async () => {
      try {
        const [farmLogsRes, robotsRes] = await Promise.all([
          fetchFarmLogs(farmId),
          fetchRobotsByFarm(farmId),
        ]);
        const farmLogs = farmLogsRes?.logs || [];
        const robots = robotsRes?.robots || [];
        const robotLogChunks = await Promise.all(
          robots.map(async (r) => {
            try {
              return await fetchRobotLogs(r.robotId || r.id);
            } catch {
              return null;
            }
          })
        );

        const items = [];

        farmLogs.forEach((l) => {
          const createdAt = l.createdAt || l.create_time || l.created_at;
          const dateKey = String(createdAt || "").slice(0, 10);
          if (dateKey !== selectedDate) return;
          const ts = new Date(createdAt || 0).getTime();
          if (!Number.isFinite(ts)) return;
          items.push({
            id: `farm-${l.logId || l.id || Math.random()}`,
            title: l.title || "농장 로그",
            createdAt,
            time: safeHM(createdAt),
            ts,
            sourceType: "farm",
            isPatrolComplete: Boolean(l.reportId),
            reportId: l.reportId ?? null,
          });
        });

        robotLogChunks.forEach((res) => {
          const logs = res?.logs || [];
          logs.forEach((l) => {
            const createdAt = l.createdAt || l.create_time || l.created_at;
            const dateKey = String(createdAt || "").slice(0, 10);
            if (dateKey !== selectedDate) return;
            const ts = new Date(createdAt || 0).getTime();
            if (!Number.isFinite(ts)) return;
            const title = l.title || "로봇 로그";
            items.push({
              id: `robot-${l.logId || l.id || Math.random()}`,
              title,
              createdAt,
              time: safeHM(createdAt),
              ts,
              sourceType: "robot",
              isPatrolComplete: Boolean(l.reportId),
              reportId: l.reportId ?? null,
            });
          });
        });

        items.sort((a, b) => b.ts - a.ts);
        if (mounted) setDailyLogs(items);
      } catch {
        if (mounted) setDailyLogs([]);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [farmId, selectedDate]);

  // In DETAIL mode, show up to 10 images with the same timestamp (minute key) as the report.
  useEffect(() => {
    if (viewMode !== "DETAIL") {
      const timer = window.setTimeout(() => {
        setDetailImages([]);
      }, 0);
      return () => window.clearTimeout(timer);
    }
    if (!farmId || !reportDetail) {
      const timer = window.setTimeout(() => {
        setDetailImages([]);
      }, 0);
      return () => window.clearTimeout(timer);
    }
    let mounted = true;
    const load = async () => {
      try {
        const reportTs =
          reportDetail.createdAt ||
          reportDetail.create_time ||
          reportDetail.createTime ||
          reportDetail.created_at ||
          reportDetail.date ||
          "";
        const reportKey = safeTimeKey(reportTs);
        if (!reportKey) {
          if (mounted) setDetailImages([]);
          return;
        }

        const sectorsRes = await fetchSectors(farmId);
        const sectors = sectorsRes?.sectors || [];
        const photoLists = await Promise.all(
          sectors.map(async (s) => {
            const sectorId = s.sectorId || s.id;
            if (!sectorId) return [];
            try {
              const res = await fetchSectorPhotos(sectorId, false);
              const photos = res?.photos || [];
              return photos.map((p) => ({ ...p, __sectorId: sectorId }));
            } catch {
              return [];
            }
          })
        );

        const matched = [];
        for (const list of photoLists) {
          for (const p of list) {
            const photoTs =
              p.createdAt ||
              p.create_time ||
              p.created_at ||
              p.timestamp ||
              p.taken_at ||
              p.date ||
              "";
            const key = safeTimeKey(photoTs);
            if (!key || key !== reportKey) continue;

            const originUrl = p.origin_url || p.originUrl || p.origin || "";
            const segUrl = p.seg_url || p.segUrl || p.seg || "";
            const fallbackUrl = p.url || p.image_url || p.imageUrl || "";

             const sectorId = p.__sectorId || null;
             const photoId = p.photoId || p.id || null;
             if (originUrl) matched.push({ id: `o-${photoId || Math.random()}`, url: originUrl, sectorId, photoId, variant: "origin" });
             if (segUrl) matched.push({ id: `s-${photoId || Math.random()}`, url: segUrl, sectorId, photoId, variant: "seg" });
             if (!originUrl && !segUrl && fallbackUrl) {
               matched.push({ id: `p-${photoId || Math.random()}`, url: fallbackUrl, sectorId, photoId, variant: "origin" });
             }
            if (matched.length >= 10) break;
          }
          if (matched.length >= 10) break;
        }

        if (mounted) setDetailImages(matched.slice(0, 10));
      } catch {
        if (mounted) setDetailImages([]);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [farmId, reportDetail, viewMode]);

  // 요약 정보 가공 (모든 키 케이스 대응)
  const summary = useMemo(() => {
    if (!reportDetail) {
      return {
        status: "데이터 없음",
        tone: "ok",
        items: [{ time: "-", title: "리포트 데이터가 없습니다.", sub: "데이터를 수집 중입니다.", level: "ok" }],
      };
    }
    const riskRaw = reportDetail.risk_level ?? reportDetail.riskLevel ?? "??";
    const riskNum = Number(riskRaw);
    const titleText = reportDetail.three_line_summary || reportDetail.threeLineSummary || "요약 정보가 없습니다.";
    const tone = Number.isFinite(riskNum) ? (riskNum >= 70 ? "danger" : riskNum <= 30 ? "ok" : "warn") : "warn";
    
    return {
      status: `위험도 ${riskRaw}%`,
      tone,
      items: [{ time: "-", title: titleText, sub: "", level: tone }],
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

  const openLinkedReport = (reportId) => {
    if (!reportId) return;
    setForcedReportId(reportId);
    setViewMode("DETAIL");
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
              onToggleDetail={() => {
                setForcedReportId(null);
                setViewMode("CALENDAR");
              }}
              isDetail={viewMode === "DETAIL"}
              canOpenDetail={Boolean(reportDetail) && viewMode !== "DETAIL"}
              onOpenDetail={() => {
                if (!reportDetail) return;
                setViewMode("DETAIL");
              }}
                logs={dailyLogs}
                onOpenLinkedReport={openLinkedReport}
                images={detailImages}
                onImageClick={(img) => {
                  const sectorId = img?.sectorId;
                  if (!sectorId) return;
                  navigate("/gallery", {
                    state: {
                      farmId,
                      sectorId,
                      photoId: img?.photoId ?? null,
                      variant: img?.variant ?? null,
                    },
                  });
                }}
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
