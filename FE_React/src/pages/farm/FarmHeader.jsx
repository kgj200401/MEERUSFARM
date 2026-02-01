import useTabPager from "../../components/common/useTabPager";

export default function FarmHeader({ farms, selectedFarmId, onFarmChange }) {
  const { listRef, visibleItems } = useTabPager(farms);

  return (
    <div className="tabHeader">
      <div className="tabList" ref={listRef}>
        {visibleItems.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`tabBtn ${f.id === selectedFarmId ? "active" : ""}`}
            onClick={() => onFarmChange(f.id)}
            data-tab-btn="true"
          >
            {f.name}
          </button>
        ))}
      </div>
    </div>
  );
}
