import { ChevronLeft, ChevronRight, FileText } from "lucide-react";

function formatDateKorean(ymd) {
  const [y, m, d] = ymd.split("-");
  return `${y}. ${Number(m)}. ${Number(d)}`;
}

export default function SummaryReportPanel({
  date,
  summary,
  onPrevDay,
  onNextDay,
  onToggleDetail,
  isDetail,
  canOpenDetail,
  onOpenDetail,
  logs = [],
  onOpenLinkedReport,
  onOpenNearestReport,
  images = [],
  onImageClick,
}) {
  const openReport = onOpenLinkedReport || onOpenNearestReport;
  const panelTitle = isDetail ? "리포트 이미지" : "요약 리포트";

  return (
    <div className="summaryPanel">
      <div className="summaryHeader">
        <div className="summaryTitle">{panelTitle}</div>
        <div className="summaryDateRow">
          <button type="button" className="summaryNavBtn" onClick={onPrevDay}>
            <ChevronLeft size={18} />
          </button>
          <div className="summaryDate">{formatDateKorean(date)}</div>
          <button type="button" className="summaryNavBtn" onClick={onNextDay}>
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {!isDetail ? (
        <button
          type="button"
          className={`summaryStatus ${summary.tone} ${canOpenDetail ? "clickable" : ""}`}
          onClick={() => {
            if (!canOpenDetail || !onOpenDetail) return;
            onOpenDetail();
          }}
        >
          {summary.status}
        </button>
      ) : null}

      <div className="summaryList">
        {isDetail ? (
          <div className="detailImageGrid">
            {images.map((img) => (
              <div key={img.id} className="detailImageCard">
                <button
                  type="button"
                  className="detailImageBtn"
                  onClick={() => {
                    if (typeof onImageClick === "function") onImageClick(img);
                  }}
                >
                  <img className="detailImage" src={img.url} alt="" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <>
            {summary.items.map((item, index) => (
              <div key={`${item.time}-${index}`} className="summaryItem">
                <div className="summaryTime">{item.time}</div>
                <div className={`summaryDot ${item.level}`} />
                <div className="summaryContent">
                  <div className="summaryItemTitle">{item.title}</div>
                  <div className="summaryItemSub">{item.sub}</div>
                </div>
              </div>
            ))}

            {logs.map((log) => {
              const canOpenLinked = log.isPatrolComplete && log.reportId && typeof openReport === "function";
              return (
              <div
                key={log.id}
                className={`summaryItem dailyLogItem ${log.isPatrolComplete ? "patrol" : ""} ${canOpenLinked ? "clickable" : ""}`}
                onClick={canOpenLinked ? () => openReport(log.reportId) : undefined}
              >
                <div className="summaryTime">{log.time}</div>
                <div className={`summaryDot ${log.sourceType === "robot" ? "warn" : "ok"}`} />
                <div className="summaryContent">
                  <div className="summaryItemTitle">{log.title}</div>
                  <div className="summaryItemSub" />
                </div>

                {canOpenLinked ? (
                  <button
                    type="button"
                    className="patrolDocBtn"
                    onClick={(e) => {
                      e.stopPropagation();
                      openReport(log.reportId);
                    }}
                    aria-label="open nearest report"
                    title="open nearest report"
                  >
                    <FileText size={18} />
                  </button>
                ) : null}
              </div>
              );
            })}
          </>
        )}
      </div>

      {isDetail ? (
        <button type="button" className="summaryActionBtn" onClick={onToggleDetail}>
          뒤로가기
        </button>
      ) : null}
    </div>
  );
}
