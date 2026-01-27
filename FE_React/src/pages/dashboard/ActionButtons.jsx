import "./actionButtons.css";

export default function ActionButtons({ items, onAction }) {
  return (
    <div className="abWrap">
      {items.map((a) => {
        const Icon = a.Icon;
        return (
          <button key={a.key} className="abBtn" type="button" onClick={() => onAction(a.key)}>
            <span
              className="abIcon"
              style={{ background: a.iconBg || "#F4F7FE", color: a.iconColor || "#1f6f56" }}
            >
              {Icon ? <Icon size={28} /> : "◎"}
            </span>
            <span className="abLabel">{a.label}</span>
          </button>
        );
      })}
    </div>
  );
}
