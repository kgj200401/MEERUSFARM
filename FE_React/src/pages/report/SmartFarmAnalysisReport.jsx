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

      <div className="analysisSection">
        <div className="analysisSectionTitle">{report.summary.title}</div>
        <div className="analysisCard">
          {report.summary.lines.map((line, idx) => (
            <p key={`${line}-${idx}`} className="analysisParagraph">
              {line}
            </p>
          ))}
        </div>
      </div>

      <div className="analysisSection">
        <div className="analysisSectionTitle">{report.detection.title}</div>
        <div className="analysisCard">
          {report.detection.lines.map((line, idx) => (
            <p key={`${line}-${idx}`} className="analysisParagraph">
              {line}
            </p>
          ))}

          <div className="analysisList">
            {report.detection.list.map((row) => (
              <div key={row.label} className="analysisListRow">
                <span className="analysisLabel">{row.label}</span>
                <span className="analysisValue">{row.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="analysisImages">
        {report.images.map((img) => (
          <div key={img.id} className="analysisImageCard">
            <img src={img.url} alt="analysis" />
          </div>
        ))}
      </div>

      <div className="analysisSection">
        <div className="analysisSectionTitle">{report.environment.title}</div>
        <div className="analysisCard">
          {report.environment.lines.map((line, idx) => (
            <p key={`${line}-${idx}`} className="analysisParagraph">
              {line}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
