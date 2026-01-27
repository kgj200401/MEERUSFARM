import "./metricCards.css";
import MetricCard from "./MetricCard.jsx";

export default function MetricCards({ items = [] }) {
  // items가 undefined여도 빈 배열로 처리
  return (
    <div className="metricGrid">
      {items.map((m) => (
        <MetricCard key={m.key} metric={m} />
      ))}
    </div>
  );
}
