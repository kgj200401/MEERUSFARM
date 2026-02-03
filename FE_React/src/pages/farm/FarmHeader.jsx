import { Plus, Settings } from "lucide-react";

function shortenFarmName(name) {
  const safeName = String(name || "").trim();
  if (!safeName) return "Farm";
  const parts = safeName.split(/\s+/).filter(Boolean);
  const initials = parts
    .map((part) => {
      const match = part.match(/[A-Za-z0-9]/);
      return match ? match[0] : "";
    })
    .filter(Boolean)
    .join("");
  return (initials || safeName.slice(0, 1)).toUpperCase();
}

export default function FarmHeader({
  farms,
  selectedFarmId,
  onFarmChange,
  onAddFarm,
  onOpenDetail,
}) {
  return (
    <div className="farmTabsWrap">
      <div className="farmTabs">
        {farms.map((f) => {
          const fullName = f.name || `Farm ${f.id}`;
          return (
          <button
            key={f.id}
            type="button"
            className={`farmTab ${f.id === selectedFarmId ? "active" : ""}`}
            onClick={() => onFarmChange(f.id)}
            title={fullName}
          >
            {f.id === "ALL" ? "ALL" : shortenFarmName(fullName)}
          </button>
        )})}
      </div>
      <div className="farmTools">
        <button
          className="farmToolBtn"
          type="button"
          aria-label="농장 추가"
          onClick={onAddFarm}
        >
          <Plus />
        </button>
        <button
          className="farmToolBtn"
          type="button"
          aria-label="농장 디테일"
          onClick={() => onOpenDetail?.(selectedFarmId)}
        >
          <Settings />
        </button>
      </div>
    </div>
  );
}
