import { useMemo, useState } from "react";
import "./galleryPage.css";

import GalleryHeader from "./GalleryHeader";
import SectorGalleryGrid from "./SectorGalleryGrid";
import SectorGalleryDetail from "./SectorGalleryDetail";

/** ✅ mock 데이터(나중에 API로 교체) */
const MOCK_FARMS = [
  { id: "F1", name: "Farm 1" },
  { id: "F2", name: "Farm 2" },
];

const MOCK_GALLERY = {
  F1: [
    {
      sectorId: "S1",
      sectorName: "섹터 1",
      risk: "높음", // 낮음/보통/높음
      capturedAt: "2024-01-20",
      images: [
        {
          id: "F1-S1-1",
          url: "https://images.unsplash.com/photo-1545243424-0ce743321e11?auto=format&fit=crop&w=1600&q=80",
        },
        {
          id: "F1-S1-2",
          url: "https://images.unsplash.com/photo-1524594154908-edd665bdec47?auto=format&fit=crop&w=1600&q=80",
        },
        {
          id: "F1-S1-3",
          url: "https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=1600&q=80",
        },
        {
          id: "F1-S1-4",
          url: "https://images.unsplash.com/photo-1461354464878-ad92f492a5a0?auto=format&fit=crop&w=1600&q=80",
        },
      ],
    },
    {
      sectorId: "S2",
      sectorName: "섹터 2",
      risk: "보통",
      capturedAt: "2024-01-21",
      images: [
        {
          id: "F1-S2-1",
          url: "https://images.unsplash.com/photo-1482192505345-5655af888cc4?auto=format&fit=crop&w=1600&q=80",
        },
        {
          id: "F1-S2-2",
          url: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1600&q=80",
        },
      ],
    },
    {
      sectorId: "S3",
      sectorName: "섹터 3",
      risk: "낮음",
      capturedAt: "2024-01-22",
      images: [
        {
          id: "F1-S3-1",
          url: "https://images.unsplash.com/photo-1455656678494-4d1b5f3e7ad4?auto=format&fit=crop&w=1600&q=80",
        },
        {
          id: "F1-S3-2",
          url: "https://images.unsplash.com/photo-1524593119773-0882b3f37272?auto=format&fit=crop&w=1600&q=80",
        },
      ],
    },
  ],
  F2: [
    {
      sectorId: "S1",
      sectorName: "섹터 1",
      risk: "보통",
      capturedAt: "2024-02-10",
      images: [
        {
          id: "F2-S1-1",
          url: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1600&q=80",
        },
      ],
    },
    {
      sectorId: "S2",
      sectorName: "섹터 2",
      risk: "높음",
      capturedAt: "2024-02-11",
      images: [
        {
          id: "F2-S2-1",
          url: "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1600&q=80",
        },
        {
          id: "F2-S2-2",
          url: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1600&q=80",
        },
      ],
    },
  ],
};

export default function GalleryPage() {
  const [farmId, setFarmId] = useState("F1");

  // ✅ 상세 화면 전환용
  const [selectedSectorId, setSelectedSectorId] = useState(null); // null이면 grid
  const [activeIndex, setActiveIndex] = useState(0);

  const farms = MOCK_FARMS;

  const sectors = useMemo(() => {
    return MOCK_GALLERY[farmId] || [];
  }, [farmId]);

  const selectedSector = useMemo(() => {
    if (!selectedSectorId) return null;
    return sectors.find((s) => s.sectorId === selectedSectorId) || null;
  }, [sectors, selectedSectorId]);

  const onOpenSector = (sectorId) => {
    setSelectedSectorId(sectorId);
    setActiveIndex(0);
  };

  const onBack = () => {
    setSelectedSectorId(null);
    setActiveIndex(0);
  };

  return (
    <div className="galleryPage">
      <GalleryHeader
        farms={farms}
        farmId={farmId}
        onFarmChange={(next) => {
          setFarmId(next);
          setSelectedSectorId(null);
          setActiveIndex(0);
        }}
      />

      {!selectedSector ? (
        <SectorGalleryGrid sectors={sectors} onOpenSector={onOpenSector} />
      ) : (
        <SectorGalleryDetail
          sector={selectedSector}
          activeIndex={activeIndex}
          setActiveIndex={setActiveIndex}
          onBack={onBack}
        />
      )}
    </div>
  );
}
