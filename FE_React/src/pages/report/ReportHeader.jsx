import useTabPager from "../../components/common/useTabPager";

export default function ReportHeader({ farms, farmId, onFarmChange }) {
  const { listRef, visibleItems } = useTabPager(farms);

  return (
    <div className="reportHeader">
      <div className="reportHeaderLeft">
        <div className="reportTitle">Report</div>

        <div className="tabHeader tabHeaderInline">
          <div className="tabList" ref={listRef}>
            {visibleItems.map((farm) => (
              <button
                key={farm.id}
                type="button"
                className={`tabBtn ${farm.id === farmId ? "active" : ""}`}
                onClick={() => onFarmChange(farm.id)}
                data-tab-btn="true"
              >
                {farm.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
