import useTabPager from "../../components/common/useTabPager";

export default function GalleryHeader({ farms, farmId, onFarmChange }) {
  const { listRef, visibleItems } = useTabPager(farms);

  return (
    <div className="galleryHeader">
      <div className="galleryHeaderLeft">
        <div className="galleryTitle">Gallery</div>

        <div className="tabHeader tabHeaderInline">
          <div className="tabList" ref={listRef}>
            {visibleItems.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`tabBtn ${f.id === farmId ? "active" : ""}`}
                onClick={() => onFarmChange(f.id)}
                data-tab-btn="true"
              >
                {f.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
