import { AlertTriangle } from "lucide-react";

function formatDateKorean(ymd) {
  const [y, m, d] = ymd.split("-");
  return `${y}. ${Number(m)}. ${Number(d)}`;
}

export default function SmartFarmAnalysisReport({ date, report }) {
  if (!report) {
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

  return (
          <div className="analysisPanel">
            <div className="analysisTitle">스마트팜 분석 리포트</div>
    
            {report.currentSituation && (
              <div className="analysisSection">
                <div className="analysisSectionTitle">{report.currentSituation.title}</div>
                <div className="analysisCard">
                  <p className="analysisParagraph">{report.currentSituation.content}</p>
                </div>
              </div>
            )}
    
            {report.recommendedActions && (
              <div className="analysisSection">
                <div className="analysisSectionTitle">{report.recommendedActions.title}</div>
                <div className="analysisCard">
                  {report.recommendedActions.content.split('\n').map((line, idx) => (
                    <p key={`rec-line-${idx}`} className="analysisParagraph">
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            )}
    
            {report.summary && report.summary.lines.length > 0 && (
              <div className="analysisSection">
                <div className="analysisSectionTitle">요약 리포트</div>
                <div className="analysisCard">
                  {report.summary.lines.map((line, idx) => (
                    <p key={`sum-line-${idx}`} className="analysisParagraph">
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>  );
}
