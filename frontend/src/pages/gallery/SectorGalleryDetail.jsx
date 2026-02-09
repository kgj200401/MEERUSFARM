import { ChevronLeft, ChevronRight, ArrowLeft } from "lucide-react";

function riskClass(risk) {
  if (risk === "높음") return "riskHigh";
  if (risk === "보통") return "riskMid";
  return "riskLow";
}

export default function SectorGalleryDetail({ sector, activeIndex, setActiveIndex, onBack }) {
  const images = sector.images || [];
  const total = images.length;

  const clamp = (n) => {
    if (total === 0) return 0;
    return (n + total) % total;
  };

  const goPrev = () => setActiveIndex((i) => clamp(i - 1));
  const goNext = () => setActiveIndex((i) => clamp(i + 1));

  const active = images[activeIndex];

  return (
    <div className="detailPage">
      <div className="detailTop">
        <button className="backBtn" type="button" onClick={onBack}>
          <ArrowLeft size={20} />
        </button>

        <div className="detailTitle">
          <span className="detailSector">{sector.sectorName}</span>
          <span className={`riskPill ${riskClass(sector.risk)}`}>위험도: {sector.risk}</span>
        </div>

        <div className="detailDate">{sector.capturedAt}</div>
      </div>

      <div className="viewer">
        <button className="navArrow left" type="button" onClick={goPrev} aria-label="Previous">
          <ChevronLeft color="#0f172a" size={26} />
        </button>

        <div className="viewerMain">
          {active ? <img src={active.url} alt={`${sector.sectorName} ${activeIndex + 1}`} /> : null}
          <div className="viewerIndex">이미지 {activeIndex + 1} / {total}</div>
        </div>

        <button className="navArrow right" type="button" onClick={goNext} aria-label="Next">
          <ChevronRight color="#0f172a" size={26} />
        </button>
      </div>

      <div className="thumbRow">
        {images.map((img, i) => (
          <button
            key={img.id}
            type="button"
            className={`thumb ${i === activeIndex ? "active" : ""}`}
            onClick={() => setActiveIndex(i)}
          >
            <img src={img.url} alt={`thumb ${i + 1}`} />
            {i === activeIndex ? <span className="thumbCheck">✓</span> : null}
          </button>
        ))}
      </div>
    </div>
  );
}
