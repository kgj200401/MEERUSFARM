import "./metricCard.css";

export default function MetricCard({ metric }) {
  const Icon = metric.Icon;

  return (
    <div className="mCard">
      <div
        className="mIcon"
        style={{ background: metric.iconBg || "#F4F7FE", color: metric.iconColor || "#1f6f56" }}
      >
        {Icon ? <Icon size={28} /> : "◎"}
      </div>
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
