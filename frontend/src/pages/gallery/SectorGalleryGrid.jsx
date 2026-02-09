import { useEffect, useMemo, useRef, useState } from "react";

function riskClass(risk) {
  if (risk === "높음") return "riskHigh";
  if (risk === "보통") return "riskMid";
  return "riskLow";
}

export default function SectorGalleryGrid({ sectors, onOpenSector }) {
  const ITEMS_PER_PAGE = 30;
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const sentinelRef = useRef(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setVisibleCount(ITEMS_PER_PAGE);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [sectors]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisibleCount((prev) =>
            Math.min(prev + ITEMS_PER_PAGE, sectors.length),
          );
        }
      },
      { root: null, rootMargin: "200px", threshold: 0 },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sectors.length]);

  const visibleSectors = useMemo(
    () => sectors.slice(0, visibleCount),
    [sectors, visibleCount],
  );

  return (
    <div className="sectorGridWrap">
      <div className="sectorCards">
        {visibleSectors.map((s) => {
          const rep = s.images?.[0]?.url; // ✅ 대표 이미지는 첫 번째로
          const count = s.images?.length || 0;

          return (
            <button
              key={s.sectorId}
              type="button"
              className="sectorCard"
              onClick={() => onOpenSector(s.sectorId)}
            >
              <div className="sectorThumb">
                {rep ? <img src={rep} alt={`${s.sectorName} 대표`} /> : null}
                <span className={`riskBadge ${riskClass(s.risk)}`}>{s.risk}</span>
              </div>

              <div className="sectorMeta">
                <div className="sectorName">{s.sectorName}</div>
                <div className="sectorDate">감지일: {s.capturedAt}</div>

                <div className="sectorCount">
                  <span className="checkDot" aria-hidden="true" />
                  {count}개의 이미지
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <div ref={sentinelRef} aria-hidden="true" />
    </div>
  );
}
