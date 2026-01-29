import { useEffect, useMemo, useState } from "react";
import "./galleryPage.css";
import { fetchFarms, fetchSectors, fetchSectorPhotos } from "../../lib/dataApi";

export default function GalleryPage() {
  const [farms, setFarms] = useState([]);
  const [selectedFarmId, setSelectedFarmId] = useState(null);
  const [sectors, setSectors] = useState([]);
  const [selectedSectorId, setSelectedSectorId] = useState(null);
  const [photos, setPhotos] = useState([]);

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
        setSelectedFarmId(normalized[0]?.id || null);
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
        setSectors(list);
        setSelectedSectorId(list[0]?.sectorId || list[0]?.id || null);
      } catch {
        if (mounted) {
          setSectors([]);
          setSelectedSectorId(null);
        }
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [selectedFarmId]);

  useEffect(() => {
    if (!selectedSectorId) return;
    let mounted = true;
    const load = async () => {
      try {
        const res = await fetchSectorPhotos(selectedSectorId);
        const list = res?.photos || [];
        if (mounted) setPhotos(list);
      } catch {
        if (mounted) setPhotos([]);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [selectedSectorId]);

  const farmOptions = useMemo(() => farms, [farms]);
  const sectorOptions = useMemo(
    () => sectors.map((s) => ({ id: s.sectorId || s.id, name: s.name })),
    [sectors]
  );

  return (
    <div className="galleryPage">
      <div className="galleryHeader">
        <div className="galleryTitle">Gallery</div>
        <div className="galleryFilters">
          <select value={selectedFarmId || ""} onChange={(e) => setSelectedFarmId(Number(e.target.value))}>
            {farmOptions.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
          <select value={selectedSectorId || ""} onChange={(e) => setSelectedSectorId(Number(e.target.value))}>
            {sectorOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {photos.length === 0 ? (
        <div className="galleryEmpty">등록된 사진 데이터가 없습니다.</div>
      ) : (
        <div className="galleryGrid">
          {photos.map((p) => (
            <div key={p.photoId || p.id} className="galleryItem">
              <img src={p.imageUrl} alt="sector" />
              <div className="galleryMeta">
                <div>{p.status}</div>
                <div>{String(p.created_at || p.createdAt).replace("T", " ").slice(0, 16)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
