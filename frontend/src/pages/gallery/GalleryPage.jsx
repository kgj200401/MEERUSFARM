import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import "./gallerypage.css";
import {
  fetchFarms,
  fetchSectors,
  fetchSectorPhotos,
  deletePhoto,
  clearPhotoVariant,
  fetchPhoto,
  fetchReportsByFarm,
} from "../../lib/dataApi";

function shortenFarmName(name) {
  const txt = String(name || "").trim();
  if (!txt) return "";
  const m = txt.match(/\b(Admin|User)\s*Farm\s*(\d+)\b/i);
  if (m) return `${m[1][0].toUpperCase()}F${m[2]}`;
  const digits = (txt.match(/\d+/g) || []).join("");
  const letters = txt.replace(/[^A-Za-z]/g, "");
  const head = letters ? letters.slice(0, 2).toUpperCase() : "F";
  return `${head}${digits || ""}`.slice(0, 4);
}

export default function GalleryPage() {
  const location = useLocation();
  const initialFarmIdRef = useRef(location.state?.farmId ?? null);
  const initialSectorIdRef = useRef(location.state?.sectorId ?? null);
  const initialPhotoIdRef = useRef(location.state?.photoId ?? null);
  const initialVariantRef = useRef(location.state?.variant ?? null);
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
  const [reportsByFarm, setReportsByFarm] = useState([]);
  const [selectedReportDate, setSelectedReportDate] = useState("");
  const [selectedReportId, setSelectedReportId] = useState("");
  const [variantFilter, setVariantFilter] = useState("ALL"); // ALL | ORIGIN | SEG

  const toYMD = (value) => String(value || "").replace("T", " ").slice(0, 10);
  const stampKey = (value) => String(value || "").replace(" ", "T").slice(0, 16);
  const hmLabel = (value) => {
    const stamp = String(value || "").replace(" ", "T");
    const part = stamp.slice(11, 16);
    return /^\d\d:\d\d$/.test(part) ? part : "";
  };

  const levelToInfo = (rawLevel, rawInfo) => {
    if (rawInfo) {
      const code = String(rawInfo).split("(")[0].trim();
      const mapKo = {
        Normal: "정상",
        Initial: "초기",
        Progressing: "진행",
        Serious: "심각",
        Critical: "위험",
      };
      return { code, ko: mapKo[code] || code || "알 수 없음" };
    }
    const lvl = Number(rawLevel);
    const score = Number.isFinite(lvl) ? lvl / 100 : null; // level은 % 단위 저장 → 0~1 스케일
    if (score === null) return { code: "Unknown", ko: "알 수 없음" };
    let code = "Critical";
    if (score <= 0) code = "Normal";
    else if (score <= 0.1) code = "Initial";
    else if (score <= 0.3) code = "Progressing";
    else if (score <= 0.5) code = "Serious";
    const mapKo = {
      Normal: "정상",
      Initial: "초기",
      Progressing: "진행",
      Serious: "심각",
      Critical: "위험",
      Unknown: "알 수 없음",
    };
    return { code, ko: mapKo[code] };
  };

  const expandPhoto = (p) => {
    if (!p) return [];
    const photoId = p.photoId || p.id;
    const rawInfo = p.info_text || p.infoText || p.info || "";
    const info_text = rawInfo ? rawInfo.split("(")[0].trim() : "";
    const base = {
      ...p,
      photoId,
      created_at: p.created_at || p.createdAt,
      level: p.level ?? p.status,
      info_text,
    };

    const originUrl = p.originUrl || p.origin_url || p.imageUrl || p.image || "";
    const boxUrl = p.boxUrl || p.box_url || "";
    const segUrl = p.segUrl || p.seg_url || "";

    const info = levelToInfo(base.level, info_text);

    // 항상 seg → box → origin 순서로 나열
    const items = [];
    if (segUrl) items.push({ ...base, info, id: `${photoId}-seg`, imageUrl: segUrl, variant: "seg" });
    if (boxUrl) items.push({ ...base, info, id: `${photoId}-box`, imageUrl: boxUrl, variant: "box" });
    if (originUrl) items.push({ ...base, info, id: `${photoId}-origin`, imageUrl: originUrl, variant: "origin" });

    if (!items.length && p.imageUrl) {
      items.push({ ...base, id: `${photoId}-img`, imageUrl: p.imageUrl, variant: "origin" });
    }
    return items;
  };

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
              const pickCover = (arr) => {
                if (!Array.isArray(arr) || arr.length === 0) return null;
                const sorted = arr
                  .map((p) => ({
                    ...p,
                    _lvl: Number(p.level),
                  }))
                  .sort((a, b) => (Number.isFinite(b._lvl) && Number.isFinite(a._lvl) ? b._lvl - a._lvl : 0));
                return sorted[0] || null;
              };
              const coverBase = pickCover(raw);
              const photos = raw.length ? raw.flatMap(expandPhoto) : [];
              const coverPhoto =
                coverBase && (coverBase.seg_url || coverBase.segUrl || coverBase.origin_url || coverBase.box_url)
                  ? {
                      imageUrl:
                        coverBase.seg_url ||
                        coverBase.segUrl ||
                        coverBase.origin_url ||
                        coverBase.box_url,
                      variant: coverBase.seg_url || coverBase.segUrl ? "seg" : "origin",
                      level: coverBase.level,
                      info_text: coverBase.info_text,
                      info: levelToInfo(coverBase.level, coverBase.info_text),
                      created_at: coverBase.time_stamp || coverBase.created_at,
                    }
                  : null;
              const unreadCount = raw.length
                ? raw.filter((p) => p && p.is_checked === false).length
                : photos.filter((p) => p && p.is_checked === false).length;
              return {
                sectorId,
                name: s.name,
                photos,
                unreadCount,
                coverPhoto,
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
                coverPhoto: photos[0] || null,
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
          const v = String(initialVariantRef.current || "").toLowerCase();
          if (v === "seg") setVariantFilter("SEG");
          else if (v === "origin") setVariantFilter("ORIGIN");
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

  useEffect(() => {
    if (!selectedFarmId) return;
    let mounted = true;
    const load = async () => {
      try {
        const res = await fetchReportsByFarm(selectedFarmId);
        const list = res?.reports || (Array.isArray(res) ? res : []);
        if (!mounted) return;
        setReportsByFarm(list);
      } catch {
        if (mounted) setReportsByFarm([]);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [selectedFarmId]);

  const reportDates = useMemo(() => {
    const set = new Set();
    for (const r of reportsByFarm) {
      const ymd = toYMD(r.createdAt || r.create_time || r.date);
      if (ymd) set.add(ymd);
    }
    return Array.from(set).sort((a, b) => String(b).localeCompare(String(a)));
  }, [reportsByFarm]);

  const photoStampSet = useMemo(() => {
    const set = new Set();
    const raw = selectedGallery?.photos || [];
    for (const p of raw) {
      const key = stampKey(p.created_at || p.createdAt);
      if (key) set.add(key);
    }
    return set;
  }, [selectedGallery]);

  useEffect(() => {
    if (!selectedGallery) return;
    // Default date: photo date -> latest report date -> empty
    const photoDate = toYMD((selectedGallery.photos?.[0] || {}).created_at || (selectedGallery.photos?.[0] || {}).createdAt);
    const nextDate = photoDate || reportDates[0] || "";
    const nextReports = reportsByFarm.filter((r) => toYMD(r.createdAt || r.create_time || r.date) === nextDate);
    const filtered = nextReports.filter((r) => {
      const key = stampKey(r.timestamp || r.createdAt || r.create_time || r.date);
      return key && photoStampSet.has(key);
    });
    const sorted = filtered
      .slice()
      .sort((a, b) =>
        String(b.timestamp || b.createdAt || b.create_time || b.date).localeCompare(
          String(a.timestamp || a.createdAt || a.create_time || a.date)
        )
      );
    const nextReportId = sorted[0] ? String(sorted[0].reportId || sorted[0].id) : "";
    const v = String(initialVariantRef.current || "").toLowerCase();
    const nextVariant = v === "seg" ? "SEG" : v === "origin" ? "ORIGIN" : "ALL";
    const timer = window.setTimeout(() => {
      setSelectedReportDate(nextDate);
      setSelectedReportId(nextReportId);
      setVariantFilter(nextVariant);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [selectedGallery, reportDates, reportsByFarm, photoStampSet]);

  const reportsForDate = useMemo(() => {
    if (!selectedReportDate) return [];
    return reportsByFarm.filter((r) => {
      const ymd = toYMD(r.createdAt || r.create_time || r.date);
      return ymd === selectedReportDate;
    });
  }, [reportsByFarm, selectedReportDate]);

  const reportsForDateWithPhotos = useMemo(() => {
    if (reportsForDate.length === 0) return [];
    return reportsForDate.filter((r) => {
      const key = stampKey(r.timestamp || r.createdAt || r.create_time || r.date);
      return key && photoStampSet.has(key);
    });
  }, [reportsForDate, photoStampSet]);

  const activeReport = useMemo(() => {
    if (!selectedReportId) return null;
    return (
      reportsForDateWithPhotos.find((r) => String(r.reportId || r.id) === String(selectedReportId)) ||
      null
    );
  }, [reportsForDateWithPhotos, selectedReportId]);

  useEffect(() => {
    if (!selectedReportDate) return;
    if (reportsForDateWithPhotos.length === 0) {
      if (selectedReportId) setSelectedReportId("");
      return;
    }
    const exists = reportsForDateWithPhotos.some(
      (r) => String(r.reportId || r.id) === String(selectedReportId)
    );
    if (!exists) {
      const first = reportsForDateWithPhotos[0];
      setSelectedReportId(first ? String(first.reportId || first.id) : "");
    }
  }, [reportsForDateWithPhotos, selectedReportDate, selectedReportId]);

  const reportStamp = useMemo(() => {
    if (!activeReport) return "";
    return stampKey(activeReport.timestamp || activeReport.createdAt || activeReport.create_time || activeReport.date);
  }, [activeReport]);

  const selectedPhotos = useMemo(() => {
    const raw = selectedGallery?.photos || [];
    const byVariant =
      variantFilter === "ALL"
        ? raw
        : raw.filter((p) => (variantFilter === "ORIGIN" ? p.variant !== "seg" : p.variant === "seg"));

    const byStamp = reportStamp
      ? byVariant.filter((p) => stampKey(p.created_at || p.createdAt) === reportStamp)
      : byVariant;

    return byStamp;
  }, [selectedGallery, variantFilter, reportStamp]);

  useEffect(() => {
    const target = initialPhotoIdRef.current;
    if (!target) return;
    if (!selectedSectorId) return;
    const idx = selectedPhotos.findIndex((p) => String(p.photoId || p.id) === String(target));
    if (idx >= 0) {
      setSelectedPhotoIdx(idx);
      initialPhotoIdRef.current = null;
      initialVariantRef.current = null;
    }
  }, [selectedPhotos, selectedSectorId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSelectedPhotoIdx(0);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [variantFilter, reportStamp, selectedSectorId]);

  const activePhoto = selectedPhotos[selectedPhotoIdx] || null;
  const activeLevel = Number(activePhoto?.level);
  const activeInfo = levelToInfo(activeLevel, activePhoto?.info_text || activePhoto?.info?.code);

  const badgeClass = (code) => {
    switch ((code || "").toLowerCase()) {
      case "normal":
        return "riskNormal";
      case "initial":
        return "riskInitial";
      case "progressing":
        return "riskProgress";
      case "serious":
        return "riskSerious";
      case "critical":
        return "riskCritical";
      default:
        return "riskLow";
    }
  };

  const riskClass = badgeClass(activeInfo.code);
  const riskLabel = `위험도: ${activeInfo.ko || "알 수 없음"}`;

  const onDeletePhoto = async () => {
    if (!activePhoto) return;
    const photoId = activePhoto.photoId || activePhoto.id;
    if (!photoId) return;
    if (!window.confirm("현재 선택한 이미지를 삭제할까요?")) return;
    try {
      const variant = activePhoto.variant;
      if (variant === "seg" || variant === "box" || variant === "origin") {
        await clearPhotoVariant(photoId, variant);
      } else {
        await deletePhoto(photoId);
      }

      // 서버 상태와 맞추기 위해 다시 로드
      const res = await fetchSectorPhotos(selectedSectorId);
      const raw = res?.photos || [];
      const photos = raw.flatMap(expandPhoto);

      setSectorGalleries((prev) =>
        prev.map((g) => (g.sectorId === selectedSectorId ? { ...g, photos } : g))
      );

      if (photos.length === 0) {
        setSelectedSectorId(null);
        setSelectedPhotoIdx(0);
      } else {
        setSelectedPhotoIdx((prev) => Math.min(prev, photos.length - 1));
      }
    } catch (e) {
      console.error(e);
      window.alert("이미지 삭제에 실패했습니다. 다시 시도해주세요.");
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
      <div className="galleryShell">
        <aside className="galleryFarmTabsWrap" aria-label="농장 선택">
          <div className="galleryFarmTabs">
            {farmOptions.map((f) => {
              const fullName = f?.name || `Farm ${f?.id}`;
              return (
                <button
                  key={f.id}
                  type="button"
                  className={`galleryFarmTab ${f.id === selectedFarmId ? "active" : ""}`}
                  onClick={() => {
                    setSelectedFarmId(f.id);
                    setSelectedSectorId(null);
                    setSelectedPhotoIdx(0);
                  }}
                  title={fullName}
                >
                  {shortenFarmName(fullName)}
                </button>
              );
            })}
          </div>
        </aside>

        <div className="galleryMain">
          <div className="galleryMainHeader">
            <div className="galleryTitle">Gallery</div>
          </div>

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
            <div className="detailControls">
              <div className="detailControl">
                <div className="detailControlLabel">Date</div>
                <input
                  className="detailControlInput"
                  type="date"
                  value={selectedReportDate}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSelectedReportDate(next);
                    const nextReports = reportsByFarm.filter((r) => toYMD(r.createdAt || r.create_time || r.date) === next);
                    const filtered = nextReports.filter((r) => {
                      const key = stampKey(r.timestamp || r.createdAt || r.create_time || r.date);
                      return key && photoStampSet.has(key);
                    });
                    const sorted = filtered
                      .slice()
                      .sort((a, b) =>
                        String(b.timestamp || b.createdAt || b.create_time || b.date).localeCompare(
                          String(a.timestamp || a.createdAt || a.create_time || a.date)
                        )
                      );
                    setSelectedReportId(sorted[0] ? String(sorted[0].reportId || sorted[0].id) : "");
                  }}
                />
              </div>
              <div className="detailControl">
                <div className="detailControlLabel">Report</div>
                <div className="reportButtons" role="list">
                  {reportsForDateWithPhotos.map((r) => {
                    const rid = String(r.reportId || r.id);
                    const t = hmLabel(r.timestamp || r.createdAt || r.create_time || r.date) || rid;
                    return (
                      <button
                        key={rid}
                        type="button"
                        className={`reportBtn ${String(selectedReportId) === rid ? "active" : ""}`}
                        onClick={() => setSelectedReportId(rid)}
                        role="listitem"
                        title={t}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                className="detailToggleBtn"
                onClick={() => {
                  setVariantFilter((prev) => {
                    if (prev === "ALL") return "ORIGIN";
                    if (prev === "ORIGIN") return "SEG";
                    return "ALL";
                  });
                }}
                title="Image type"
              >
                {variantFilter === "ALL" ? "전체" : variantFilter === "ORIGIN" ? "원본" : "분석"}
              </button>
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
              <ChevronLeft size={26} />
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
              <ChevronRight size={26} />
            </button>
          </div>

          <div className="thumbRow">
            {selectedPhotos.map((p, idx) => (
              <button
                type="button"
                key={p.id}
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
              const cover = g.coverPhoto || g.photos[0];
              const createdAt = cover?.created_at || cover?.createdAt || "";
              const level = Number(cover?.level);
              const info = levelToInfo(level, cover?.info_text || cover?.info?.code);
              const cardRiskClass = badgeClass(info.code);
              const cardRiskLabel = info.ko || "알 수 없음";
              const unreadCount = Array.isArray(g.photos)
                ? g.photos.filter((p) => p && p.is_checked === false).length
                : 0;
              const photoCount = g.photos?.length || 0;
              return (
                <button
                  key={g.sectorId}
                  type="button"
                  className="sectorCard"
                  onClick={() => {
                    if (!photoCount) {
                      window.alert("이미지가 없습니다.");
                      return;
                    }
                    setSelectedSectorId(g.sectorId);
                    setSelectedPhotoIdx(0);
                  }}
                >
                  <div className="sectorThumb">
                    {cover ? <img src={cover.imageUrl} alt="cover" /> : <div className="sectorThumbEmpty">이미지 없음</div>}
                    {unreadCount > 0 ? <div className="unreadDot" aria-label="미확인 이미지" /> : null}
                    <div className={`riskBadge ${cardRiskClass}`}>위험도 {cardRiskLabel}</div>
                  </div>
                  <div className="sectorMeta">
                    <div className="sectorName">{g.name}</div>
                    <div className="sectorDate">
                      감지일: {String(createdAt).replace("T", " ").slice(0, 10)}
                    </div>
                    <div className="sectorCount">
                      <span className="checkDot" />
                      {photoCount ? `${photoCount}개의 이미지` : "이미지 없음"}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
