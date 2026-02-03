import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import "./galleryPage.css";
import { fetchFarms, fetchSectors, fetchSectorPhotos, deletePhoto, fetchPhoto } from "../../lib/dataApi";
import GalleryHeader from "./GalleryHeader";

export default function GalleryPage() {
  const location = useLocation();
  const initialFarmIdRef = useRef(location.state?.farmId ?? null);
  const initialSectorIdRef = useRef(location.state?.sectorId ?? null);
  const fallbackPhotos = useMemo(
    () => [
      {
        id: "fallback-1",
        imageUrl: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&q=80",
        status: "SAMPLE",
        createdAt: "2026-01-29T09:00:00",
      },
      {
        id: "fallback-2",
        imageUrl: "https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=1200&q=80",
        status: "SAMPLE",
        createdAt: "2026-01-29T09:10:00",
      },
      {
        id: "fallback-3",
        imageUrl: "https://images.unsplash.com/photo-1446071103084-c257b5f70672?auto=format&fit=crop&w=1200&q=80",
        status: "SAMPLE",
        createdAt: "2026-01-29T09:20:00",
      },
      {
        id: "fallback-4",
        imageUrl: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
        status: "SAMPLE",
        createdAt: "2026-01-29T09:30:00",
      },
      {
        id: "fallback-5",
        imageUrl: "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1200&q=80",
        status: "SAMPLE",
        createdAt: "2026-01-29T09:40:00",
      },
      {
        id: "fallback-6",
        imageUrl: "https://images.unsplash.com/photo-1470770903676-69b98201ea1c?auto=format&fit=crop&w=1200&q=80",
        status: "SAMPLE",
        createdAt: "2026-01-29T09:50:00",
      },
    ],
    []
  );

  const [farms, setFarms] = useState([]);
  const [selectedFarmId, setSelectedFarmId] = useState(null);
  const [sectorGalleries, setSectorGalleries] = useState([]);
  const [selectedSectorId, setSelectedSectorId] = useState(null);
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const list = await fetchFarms();
        const normalized = list.map((f) => ({
          id: f.farmId || f.id,
          name: f.name || f.address || `Farm ${f.farmId || f.id}`,
        }));
        if (!mounted) return;
        setFarms(normalized);
        const preferredFarmId = initialFarmIdRef.current;
        const exists = normalized.find((f) => f.id === preferredFarmId);
        setSelectedFarmId(exists ? preferredFarmId : normalized[0]?.id || null);
      } catch {
        if (mounted) setFarms([]);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedFarmId) return;
    let mounted = true;
    const load = async () => {
      try {
        const res = await fetchSectors(selectedFarmId);
        const list = res?.sectors || [];
        if (!mounted) return;

        const galleries = await Promise.all(
          list.map(async (s) => {
            const sectorId = s.sectorId || s.id;
            try {
              const photosRes = await fetchSectorPhotos(sectorId);
              const raw = photosRes?.photos || [];
              const photos = raw.length
                ? raw
                : fallbackPhotos.map((p) => ({
                    ...p,
                    id: `${sectorId}-${p.id}`,
                  }));
              const unreadCount = photos.filter((p) => p && p.is_checked === false).length;
              return {
                sectorId,
                name: s.name,
                photos,
                unreadCount,
              };
            } catch {
              const photos = fallbackPhotos.map((p) => ({
                ...p,
                id: `${sectorId}-${p.id}`,
              }));
              return {
                sectorId,
                name: s.name,
                photos,
                unreadCount: 0,
              };
            }
          })
        );

        if (!mounted) return;
        setSectorGalleries(galleries);
        const preferredSectorId = initialSectorIdRef.current;
        const exists = preferredSectorId
          ? galleries.find((g) => g.sectorId === preferredSectorId)
          : null;
        if (exists) {
          setSelectedSectorId(preferredSectorId);
          setSelectedPhotoIdx(0);
          initialSectorIdRef.current = null;
        } else {
          setSelectedSectorId(null);
          setSelectedPhotoIdx(0);
        }
      } catch {
        if (mounted) {
          setSectorGalleries([]);
          setSelectedSectorId(null);
          setSelectedPhotoIdx(0);
        }
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [selectedFarmId, fallbackPhotos]);

  const farmOptions = useMemo(() => farms, [farms]);
  const selectedGallery = useMemo(
    () => sectorGalleries.find((g) => g.sectorId === selectedSectorId) || null,
    [sectorGalleries, selectedSectorId]
  );

  const selectedPhotos = selectedGallery?.photos || [];
  const activePhoto = selectedPhotos[selectedPhotoIdx] || null;
  const activeDate = activePhoto?.created_at || activePhoto?.createdAt || "";
  const activeStatus = activePhoto?.status || "NORMAL";

  const riskClass = activeStatus === "ABNORMAL" ? "riskHigh" : "riskLow";
  const riskLabel = activeStatus === "ABNORMAL" ? "위험도: 높음" : "위험도: 낮음";

  const onDeletePhoto = async () => {
    if (!activePhoto) return;
    const photoId = activePhoto.photoId || activePhoto.id;
    if (!photoId) return;
    if (!window.confirm("현재 선택한 이미지를 삭제할까요?")) return;
    try {
      await deletePhoto(photoId);
      let nextPhotos = [];
      setSectorGalleries((prev) =>
        prev.map((g) => {
          if (g.sectorId !== selectedSectorId) return g;
          const updated = g.photos.filter((p) => (p.photoId || p.id) !== photoId);
          nextPhotos = updated;
          return { ...g, photos: updated };
        })
      );
      if (nextPhotos.length === 0) {
        setSelectedSectorId(null);
        setSelectedPhotoIdx(0);
      } else {
        setSelectedPhotoIdx((prev) => Math.min(prev, nextPhotos.length - 1));
      }
    } catch {
      // no-op
    }
  };

  useEffect(() => {
    if (!activePhoto || !selectedSectorId) return;
    const photoId = activePhoto.photoId;
    if (!photoId) return;
    if (activePhoto.is_checked === true) return;
    let mounted = true;
    const markChecked = async () => {
      try {
        const updated = await fetchPhoto(photoId);
        if (!mounted) return;
        const isChecked = updated?.is_checked ?? true;
        setSectorGalleries((prev) =>
          prev.map((g) => {
            if (g.sectorId !== selectedSectorId) return g;
            const nextPhotos = g.photos.map((p) => {
              const pid = p.photoId || p.id;
              if (pid !== photoId) return p;
              return { ...p, is_checked: isChecked };
            });
            return { ...g, photos: nextPhotos };
          })
        );
      } catch {
        // no-op
      }
    };
    markChecked();
    return () => {
      mounted = false;
    };
  }, [activePhoto, selectedSectorId]);

  useEffect(() => {
    if (!selectedGallery || selectedPhotos.length === 0) return;
    const onKeyDown = (e) => {
      if (e.key === "ArrowLeft") {
        setSelectedPhotoIdx((prev) =>
          (prev - 1 + selectedPhotos.length) % selectedPhotos.length
        );
      }
      if (e.key === "ArrowRight") {
        setSelectedPhotoIdx((prev) => (prev + 1) % selectedPhotos.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedGallery, selectedPhotos.length]);

  return (
    <div className="galleryPage">
      <GalleryHeader farms={farmOptions} farmId={selectedFarmId} onFarmChange={setSelectedFarmId} />

      {selectedGallery ? (
        <div className="detailPage">
          <div className="detailTop">
            <button
              type="button"
              className="backBtn"
              onClick={() => {
                setSelectedSectorId(null);
                setSelectedPhotoIdx(0);
              }}
            >
              ←
            </button>
            <div className="detailTitle">
              <div className="detailSector">{selectedGallery.name}</div>
              <div className={`riskPill ${riskClass}`}>{riskLabel}</div>
            </div>
            <div className="detailDate">
              {String(activeDate).replace("T", " ").slice(0, 10)}
            </div>
            <button type="button" className="detailDeleteBtn" onClick={onDeletePhoto}>
              삭제
            </button>
          </div>

          <div className="viewer">
            <button
              type="button"
              className="navArrow left"
              onClick={() => {
                if (!selectedPhotos.length) return;
                setSelectedPhotoIdx((prev) =>
                  (prev - 1 + selectedPhotos.length) % selectedPhotos.length
                );
              }}
            >
              ‹
            </button>
            <div className="viewerMain">
              {activePhoto ? <img src={activePhoto.imageUrl} alt="sector" /> : null}
              <div className="viewerIndex">
                이미지 {selectedPhotoIdx + 1} / {Math.max(1, selectedPhotos.length)}
              </div>
            </div>
            <button
              type="button"
              className="navArrow right"
              onClick={() => {
                if (!selectedPhotos.length) return;
                setSelectedPhotoIdx((prev) => (prev + 1) % selectedPhotos.length);
              }}
            >
              ›
            </button>
          </div>

          <div className="thumbRow">
            {selectedPhotos.map((p, idx) => (
              <button
                type="button"
                key={p.photoId || p.id}
                className={`thumb ${idx === selectedPhotoIdx ? "active" : ""}`}
                onClick={() => setSelectedPhotoIdx(idx)}
              >
                <img src={p.imageUrl} alt="thumb" />
                {p.is_checked === false && idx !== selectedPhotoIdx ? (
                  <div className="thumbUnread" aria-label="미확인 이미지" />
                ) : null}
                {idx === selectedPhotoIdx ? <div className="thumbCheck">✓</div> : null}
              </button>
            ))}
          </div>
        </div>
      ) : sectorGalleries.length === 0 ? (
        <div className="galleryEmpty">등록된 사진 데이터가 없습니다.</div>
      ) : (
        <div className="sectorGridWrap">
          <div className="sectorCards">
            {sectorGalleries.map((g) => {
              const cover = g.photos[0];
              const createdAt = cover?.created_at || cover?.createdAt || "";
              const status = cover?.status || "NORMAL";
              const cardRiskClass = status === "ABNORMAL" ? "riskHigh" : "riskLow";
              const cardRiskLabel = status === "ABNORMAL" ? "높음" : "낮음";
              return (
                <button
                  key={g.sectorId}
                  type="button"
                  className="sectorCard"
                  onClick={() => {
                    setSelectedSectorId(g.sectorId);
                    setSelectedPhotoIdx(0);
                  }}
                >
                  <div className="sectorThumb">
                    {cover ? <img src={cover.imageUrl} alt="cover" /> : null}
                    {g.unreadCount > 0 ? <div className="unreadDot" aria-label="미확인 이미지" /> : null}
                    <div className={`riskBadge ${cardRiskClass}`}>위험도 {cardRiskLabel}</div>
                  </div>
                  <div className="sectorMeta">
                    <div className="sectorName">{g.name}</div>
                    <div className="sectorDate">
                      감지일: {String(createdAt).replace("T", " ").slice(0, 10)}
                    </div>
                    <div className="sectorCount">
                      <span className="checkDot" />
                      {g.photos.length}개의 이미지
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
