import { AlertTriangle } from "lucide-react";

function formatDateKorean(ymd) {
  if (!ymd) return "";
  const [y, m, d] = ymd.split("-");
  return `${y}. ${Number(m)}. ${Number(d)}`;
}

export default function SmartFarmAnalysisReport({ date, report }) {
  // 데이터 로딩 실패 또는 없는 경우
  if (!report || report.current_situation === "정보 없음") {
    return (
      <div className="analysisPanel">
        <div className="analysisTitle">스마트팜 분석 리포트</div>
        <div className="analysisEmpty">
          <AlertTriangle size={18} />
          <span>{formatDateKorean(date)} 기준 분석 리포트가 없습니다.</span>
        </div>
      </div>
    );
  }

  // 줄바꿈 대응 렌더링 함수
  const renderText = (text) => {
    if (!text) return "정보 없음";
    return String(text).split('\n').map((line, idx) => (
      <p key={idx} className="analysisParagraph">{line}</p>
    ));
  };

  return (
    <div className="analysisPanel">
      <div className="analysisTitle">스마트팜 분석 리포트</div>

      <div className="analysisSection">
        <div className="analysisSectionTitle">현재 상황</div>
        <div className="analysisCard">
          {renderText(report.current_situation)}
        </div>
      </div>

      <div className="analysisSection">
        <div className="analysisSectionTitle">권장 조치사항</div>
        <div className="analysisCard">
          {renderText(report.recommended_actions)}
        </div>
      </div>

      <div className="analysisSection">
        <div className="analysisSectionTitle">요약 리포트</div>
        <div className="analysisCard">
          {renderText(report.summary_report)}
        </div>
      </div>
    </div>
  );
}