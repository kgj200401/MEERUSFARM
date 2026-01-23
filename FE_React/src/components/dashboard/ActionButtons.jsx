import "./actionButtons.css";

export default function ActionButtons({ items, onAction }) {
  return (
    <div className="abWrap">
      {items.map((a) => (
        <button key={a.key} className="abBtn" type="button" onClick={() => onAction(a.key)}>
          <span className="abIcon">◎</span>
          <span className="abLabel">{a.label}</span>
        </button>
      ))}
    </div>
  );
}
