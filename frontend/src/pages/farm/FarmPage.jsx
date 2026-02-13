import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./farmpage.css";
import "../dashboard/dashboard.css";
import FarmHeader from "./FarmHeader";
import FarmLeftInfo from "./FarmLeftInfo";
import FarmRight from "./FarmRight";
import LogsPanel from "./LogsPanel";
import { fetchFarms, fetchSectors, fetchFarmLogs, createFarm, fetchFarm, fetchSectorPhotos } from "../../lib/dataApi";
import { buildSectorEnvMap, minMaxOfFarm, avgNpkFromMap, normalizeNpk } from "../../lib/farmUtils";

function unitOf(metricKey) {
  switch (metricKey) {
    case "severity": return "%";
    case "temp": return "\xb0C";
    case "humid": return "%";
    case "npk": return "%";
    case "ph": return "pH";
    case "light": return "\xb5mol";
    default: return "";
  }
}

function formatSig(value, digits) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "-";
  return num.toPrecision(digits);
}

function formatNpkRatioTwo(value) {
  const n = value?.N ?? value?.n ?? 0;
  const p = value?.P ?? value?.p ?? 0;
  const k = value?.K ?? value?.k ?? 0;
  const fmt = (v) => {
    const num = Number(v);
    const safe = Number.isFinite(num) ? Math.round(num) : 0;
    const clamped = Math.max(0, Math.min(99, safe));
    return String(clamped).padStart(2, "0");
  };
  return `${fmt(n)}:${fmt(p)}:${fmt(k)}%`;
}

function colorByMetric(metricKey, v) {
  if (v === null || v === undefined) return "cellGray";

  if (metricKey === "severity" || metricKey === "humid") {
    if (v >= 70) return "cellRed";
    if (v >= 40) return "cellPink";
    if (v >= 15) return "cellLightGreen";
    return "cellGreen";
  }

  if (metricKey === "temp") {
    if (v < 16 || v > 30) return "cellRed";
    if (v < 18 || v > 27) return "cellPink";
    if (v < 20 || v > 25) return "cellLightGreen";
    return "cellGreen";
  }

  if (metricKey === "npk") {
    if (v >= 2.0) return "cellRed";
    if (v >= 1.7) return "cellPink";
    if (v >= 1.4) return "cellLightGreen";
    return "cellGreen";
  }

  if (metricKey === "ph") {
    if (v < 6.5 || v > 8.5) return "cellRed";
    if (v < 6.8 || v > 8.2) return "cellPink";
    if (v < 7.0 || v > 8.0) return "cellLightGreen";
    return "cellGreen";
  }

  if (metricKey === "light") {
    if (v < 500 || v > 800) return "cellRed";
    if (v < 550 || v > 750) return "cellPink";
    if (v < 600 || v > 700) return "cellLightGreen";
    return "cellGreen";
  }

  return "cellGray";
}

function getFarmMetricValue(env, metricKey) {
  if (!env) return null;
  switch (metricKey) {
    case "severity": return env.severity ?? env.pest;
    case "temp": return env.totalTemperature ?? env.temperature;
    case "humid": return env.totalHumidity ?? env.humidity;
    case "npk": return normalizeNpk(env.NPK ?? env.npk ?? env.soilNpk);
    case "ph": return env.pH ?? env.ph ?? env.soilPh;
    case "light": return env.illumination ?? env.light;
    default: return null;
  }
}

function AllFarmStatusPanel({
  farms,
  metricKey,
  focusedFarmId,
  onFocusFarm,
  onOpenFarm,
}) {
  const unit = unitOf(metricKey);
  return (
    <div
      className="panel sectorPanel farmStatusPanel"
      onClick={(e) => {
        const target = e.target;
        if (!(target instanceof Element)) return;
        if (target.closest(".farmStatusItem")) return;
        if (target.closest(".sectorMetricIconBtn")) return;
        onFocusFarm?.(null);
      }}
    >
      <div className="panelHeader">
        <div className="panelTitle">{"\ub18d\uc7a5 \ubcc4 \uc0c1\ud0dc"}</div>
      </div>
      {farms.length === 0 ? (
        <div className="sectorEmpty">{"\ub18d\uc7a5 \ub370\uc774\ud130\uac00 \uc5c6\uc2b5\ub2c8\ub2e4."}</div>
      ) : (
        <div className="farmStatusList">
          {farms.map((farm) => {
            const env = farm.environment || {};
            const metricValue = getFarmMetricValue(env, metricKey);
            const valueForColor = metricKey === "npk" ? normalizeNpk(env.NPK ?? env.npk ?? env.soilNpk) : metricValue;
            const hasMetric = metricKey === "npk"
              ? valueForColor !== null && valueForColor !== undefined
              : Number.isFinite(Number(metricValue));
            const displayValue = hasMetric
              ? (metricKey === "npk" ? formatNpkRatioTwo(env.NPK ?? env.npk ?? env.soilNpk) : formatSig(metricValue, 4))
              : "-";
            const isActive = focusedFarmId === farm.id;
            const cellClass = colorByMetric(metricKey, valueForColor);
            return (
              <button
                key={farm.id}
                type="button"
                className={`farmStatusItem ${isActive ? `active ${cellClass}` : ""}`}
                onClick={() => {
                  if (isActive) {
                    onOpenFarm?.(farm.id);
                    return;
                  }
                  onFocusFarm?.(farm.id);
                }}
                title={farm.name || `Farm ${farm.id}`}
              >
                <div className="farmStatusName">{farm.name || `Farm ${farm.id}`}</div>
                <div className={`farmStatusValue ${colorByMetric(metricKey, valueForColor)}`}>
                  {displayValue}{hasMetric ? unit : ""}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function FarmPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [farms, setFarms] = useState([]);
  const [selectedFarmId, setSelectedFarmId] = useState(null);
  const [selectedSector, setSelectedSector] = useState(null);
  const [metricKey, setMetricKey] = useState("severity");
  const sectorPanelRef = useRef(null);
  const [robotActive, setRobotActive] = useState(false);
  const [sectorEnvMap, setSectorEnvMap] = useState({});
  const [farmLogs, setFarmLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [allFarmFocusId, setAllFarmFocusId] = useState(null);

  const [addFarmOpen, setAddFarmOpen] = useState(false);
  const [addFarmForm, setAddFarmForm] = useState({
    name: "",
    address: "",
    row: "3",
    column: "3",
    floors: "1",
  });
  const [savingFarm, setSavingFarm] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const list = await fetchFarms();
        if (!mounted) return;
        const normalized = list.map((f) => ({
          id: f.farmId || f.id,
          name: f.name || f.address || `Farm ${f.farmId || f.id}`,
          address: f.address || "",
          row: f.row ?? 0,
          column: f.column ?? 0,
          environment: f.environment || {},
        }));
        setFarms(normalized);
        const fromState = location.state?.farmId;
        const nextId = fromState && normalized.some((f) => String(f.id) === String(fromState))
          ? fromState
          : normalized[0]?.id || null;
        setSelectedFarmId(nextId);
      } catch {
        if (mounted) setFarms([]);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [location.state?.farmId]);

  useEffect(() => {
    const handleOutsideSectorClick = (event) => {
      const panel = sectorPanelRef.current;
      if (!panel) return;
      if (!panel.contains(event.target)) {
        setSelectedSector(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideSectorClick);
    return () => document.removeEventListener("mousedown", handleOutsideSectorClick);
  }, []);

  useEffect(() => {
    if (!selectedFarmId) return;
    if (selectedFarmId === "ALL") {
      setSectorEnvMap({});
      setFarmLogs([]);
      setAllFarmFocusId(null);
      return;
    }
    let mounted = true;
    const load = async () => {
      try {
        const sectorRes = await fetchSectors(selectedFarmId);
        if (!mounted) return;
        const sectors = sectorRes?.sectors || [];
        const map = buildSectorEnvMap(sectors);
        setSectorEnvMap(map);

        const logsRes = await fetchFarmLogs(selectedFarmId);
        const logs = logsRes?.logs || [];
        const sectorNameById = new Map(sectors.map((s) => [s.sectorId || s.id, s.name]));
        const farmName = farms.find((f) => f.id === selectedFarmId)?.name || `Farm ${selectedFarmId}`;
        const normalizedLogs = logs.map((l) => ({
          id: l.logId || l.id,
          title: l.title,
          workType: l.type || l.category,
          farmName,
          sector: l.sectorId ? sectorNameById.get(l.sectorId) || "-" : "\uC804\uCCB4",
          at: (l.createdAt || "").toString().replace("T", " ").slice(0, 19),
        }));
        if (mounted) setFarmLogs(normalizedLogs);
      } catch {
        if (mounted) {
          setSectorEnvMap({});
          setFarmLogs([]);
        }
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [selectedFarmId, farms]);

  const onCreateFarm = async (event) => {
    event.preventDefault();
    if (savingFarm) return;
    setSavingFarm(true);
    try {
      const payload = {
        name: addFarmForm.name.trim() || "New Farm",
        address: addFarmForm.address.trim(),
        row: Number(addFarmForm.row) || 1,
        column: Number(addFarmForm.column) || 1,
        floors: Number(addFarmForm.floors) || 1,
      };
      const created = await createFarm(payload);
      const farmId = created?.farmId || created?.id;
      let farmDetail = null;
      try {
        if (farmId) farmDetail = await fetchFarm(farmId);
      } catch {
        farmDetail = null;
      }
      const normalized = farmDetail
        ? {
            id: farmDetail.farmId || farmDetail.id,
            name: farmDetail.name || farmDetail.address || `Farm ${farmId}`,
            address: farmDetail.address || "",
            row: farmDetail.row ?? 0,
            column: farmDetail.column ?? 0,
            floors: farmDetail.floors ?? 1,
          }
        : {
            id: farmId || `temp-${Date.now()}`,
            name: payload.name,
            address: payload.address || "",
            row: payload.row,
            column: payload.column,
            floors: payload.floors,
          };
      setFarms((prev) => [...prev, normalized]);
      setSelectedFarmId(normalized.id);
      setAddFarmOpen(false);
      setAddFarmForm({ name: "", address: "", row: "3", column: "3", floors: "1" });
    } finally {
      setSavingFarm(false);
    }
  };

  const selectedFarm = useMemo(
    () => (selectedFarmId && selectedFarmId !== "ALL" ? farms.find((f) => f.id === selectedFarmId) || farms[0] : null),
    [farms, selectedFarmId]
  );

  const farmTabs = useMemo(() => [{ id: "ALL", name: "ALL" }, ...farms], [farms]);

  const leftValue = useMemo(() => {
    if (selectedSector) {
      const env = sectorEnvMap[selectedSector];
      return { mode: "SINGLE", single: env || null };
    }
    return {
      mode: "RANGE",
      range: minMaxOfFarm(sectorEnvMap),
      npkRatio: avgNpkFromMap(sectorEnvMap),
    };
  }, [selectedSector, sectorEnvMap]);

  if (loading && farms.length === 0) {
    return (
      <div className="panel sectorPanel">
        <div className="farmPage">{"\uB370\uC774\uD130\uB97C \uBD88\uB7EC\uC624\uB294 \uC911\uC785\uB2C8\uB2E4."}</div>
      </div>
    );
  }

  if (!selectedFarm && selectedFarmId !== "ALL") {
    return (
      <div className="panel sectorPanel">
        <div className="farmPage">{"\uB18D\uC7A5 \uB370\uC774\uD130\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4."}</div>
      </div>
    );
  }

  return (
    <div className="panel sectorPanel farmPanel">
      <div className="farmPage">
        <div className="farmShell">
          <FarmHeader
            farms={farmTabs}
            selectedFarmId={selectedFarmId}
            onFarmChange={(id) => {
              setSelectedFarmId(id);
              setSelectedSector(null);
            }}
            onAddFarm={() => setAddFarmOpen(true)}
            onOpenDetail={(id) => {
              if (!id || id === "ALL") return;
              navigate(`/farm/${id}`);
            }}
          />

          <div className="farmLayout">
            <FarmLeftInfo
              metricKey={metricKey}
              onSelectMetric={setMetricKey}
              valueModel={leftValue}
              robotActive={robotActive}
              onToggleRobot={() => setRobotActive((prev) => !prev)}
            />

            <div className="farmRight">
              {selectedFarmId === "ALL" ? (
                <AllFarmStatusPanel
                  farms={farms}
                  metricKey={metricKey}
                  focusedFarmId={allFarmFocusId}
                  onFocusFarm={(id) => setAllFarmFocusId(id)}
                  onOpenFarm={(id) => {
                    setSelectedFarmId(id);
                    setSelectedSector(null);
                  }}
                />
              ) : (
                <FarmRight
                  panelRef={sectorPanelRef}
                  metricKey={metricKey}
                  sectorEnvMap={sectorEnvMap}
                  selectedSector={selectedSector}
                  onSelectSector={setSelectedSector}
                  onOpenSectorGallery={async (sectorId) => {
                    if (!sectorId || !selectedFarmId) return;
                    try {
                      const res = await fetchSectorPhotos(sectorId);
                      const photos = res?.photos || [];
                      if (!photos.length) {
                        window.alert("이미지가 없습니다.");
                        return;
                      }
                    } catch {
                      window.alert("이미지를 불러오지 못했습니다.");
                      return;
                    }
                    navigate("/gallery", {
                      state: { farmId: selectedFarmId, sectorId },
                    });
                  }}
                  maxRows={selectedFarm?.row}
                  maxCols={selectedFarm?.column}
                />
              )}

              <LogsPanel logs={farmLogs} isAll={false} />
            </div>
          </div>
        </div>

        {addFarmOpen && (
          <div className="dashModalOverlay" role="dialog" aria-modal="true">
            <div className="dashModalCard">
              <div className="dashModalHeader">
                <div className="dashModalTitle">{"\uB18D\uC7A5 \uCD94\uAC00"}</div>
                <button type="button" className="dashModalClose" onClick={() => setAddFarmOpen(false)}>x</button>
              </div>
              <form className="dashModalBody" onSubmit={onCreateFarm}>
                <label className="dashModalField">
                  <span>{"\uB18D\uC7A5 \uC774\uB984"}</span>
                  <input
                    type="text"
                    value={addFarmForm.name}
                    onChange={(e) => setAddFarmForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder={"\uC608) Farm A"}
                  />
                </label>
                <label className="dashModalField">
                  <span>{"\uC8FC\uC18C"}</span>
                  <input
                    type="text"
                    value={addFarmForm.address}
                    onChange={(e) => setAddFarmForm((prev) => ({ ...prev, address: e.target.value }))}
                    placeholder={"\uC608) Seoul"}
                  />
                </label>
                <div className="dashModalRow">
                  <label className="dashModalField">
                    <span>{"\uD589 (Row)"}</span>
                    <input
                      type="number"
                      min="1"
                      value={addFarmForm.row}
                      onChange={(e) => setAddFarmForm((prev) => ({ ...prev, row: e.target.value }))}
                    />
                  </label>
                  <label className="dashModalField">
                    <span>{"\uC5F4 (Column)"}</span>
                    <input
                      type="number"
                      min="1"
                      value={addFarmForm.column}
                      onChange={(e) => setAddFarmForm((prev) => ({ ...prev, column: e.target.value }))}
                    />
                  </label>
                  <label className="dashModalField">
                    <span>{"\uCE35\uC218"}</span>
                    <input
                      type="number"
                      min="1"
                      value={addFarmForm.floors}
                      onChange={(e) => setAddFarmForm((prev) => ({ ...prev, floors: e.target.value }))}
                    />
                  </label>
                </div>
                <div className="dashModalActions">
                  <button type="button" className="dashModalGhost" onClick={() => setAddFarmOpen(false)}>
                    {"\uCDE8\uC18C"}
                  </button>
                  <button type="submit" className="dashModalPrimary" disabled={savingFarm}>
                    {"\uCD94\uAC00"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
