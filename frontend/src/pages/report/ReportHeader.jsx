import useTabPager from "../../components/common/useTabPager";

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

export default function ReportHeader({ farms, farmId, onFarmChange }) {
  const { listRef, visibleItems } = useTabPager(farms);

  return (
    <div className="reportHeader">
      <div className="reportFarmTabs" ref={listRef}>
        {visibleItems.map((farm) => {
          const fullName = farm.name || `Farm ${farm.id}`;
          return (
            <button
              key={farm.id}
              type="button"
              className={`reportFarmTab ${farm.id === farmId ? "active" : ""}`}
              onClick={() => onFarmChange(farm.id)}
              data-tab-btn="true"
              title={fullName}
            >
              {shortenFarmName(fullName)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
