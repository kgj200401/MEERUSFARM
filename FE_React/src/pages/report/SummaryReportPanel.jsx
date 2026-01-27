import { ChevronLeft, ChevronRight } from "lucide-react";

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
}) {
  return (
    <div className="summaryPanel">
      <div className="summaryHeader">
        <div className="summaryTitle">요약 리포트</div>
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

      <div className={`summaryStatus ${summary.tone}`}>{summary.status}</div>

      <div className="summaryList">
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
      </div>

      <button type="button" className="summaryActionBtn" onClick={onToggleDetail}>
        {isDetail ? "뒤로가기" : "자세히 보기"}
      </button>
    </div>
  );
}
