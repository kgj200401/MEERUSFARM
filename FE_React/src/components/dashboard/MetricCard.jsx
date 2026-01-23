import "./metricCard.css";

export default function MetricCard({ metric }) {
  return (
    <div className="mCard">
      <div className="mIcon">◎</div>
      <div className="mText">
        <div className="mLabel">{metric.label}</div>
        <div className="mValue">
          <span className="mNum">{metric.value}</span>
          <span className="mUnit">{metric.unit}</span>
        </div>
      </div>
    </div>
  );
}
