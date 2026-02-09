export default function GlobalAlert({ open, title, message, onConfirm }) {
  if (!open) return null;
  return (
    <div className="globalModal">
      <div className="globalModalCard">
        <div className="globalModalTitle">{title}</div>
        <div className="globalModalMessage">{message}</div>
        <div className="globalModalActions">
          <button type="button" className="globalModalPrimary" onClick={onConfirm}>
            확인
          </button>
        </div>
      </div>
    </div>
  );
}
