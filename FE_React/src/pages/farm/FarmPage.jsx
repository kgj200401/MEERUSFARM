import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./farmPage.css";
import FarmHeader from "./FarmHeader";
import FarmLeftInfo from "./FarmLeftInfo";
import FarmRight from "./FarmRight";
import LogsPanel from "./LogsPanel";
import { fetchFarms, fetchSectors, fetchFarmLogs } from "../../lib/dataApi";

export const METRIC_KEYS = ["pest", "temp", "humid", "npk", "ph", "light"];

function normalizeNpk(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return value;
  if (typeof value === "object") {
    if (typeof value.n === "number") return value.n;
    if (typeof value.N === "number") return value.N;
    const n = value.n ?? value.N;
    const p = value.p ?? value.P;
    const k = value.k ?? value.K;
    const nums = [n, p, k].filter((v) => typeof v === "number");
    if (nums.length) return nums.reduce((a, b) => a + b, 0) / nums.length;
  }
  return null;
}

function normalizeNpkObj(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") {
    return { n: value, p: value, k: value, avg: value };
  }
  if (typeof value === "object") {
    const n = value.n ?? value.N;
    const p = value.p ?? value.P;
    const k = value.k ?? value.K;
    const nums = [n, p, k].filter((v) => typeof v === "number");
    if (nums.length) {
      const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
      return { n, p, k, avg };
    }
  }
  return null;
}

function rowLabelFromNumber(n) {
  let num = Number(n);
  if (!Number.isFinite(num) || num <= 0) return "";
  let label = "";
  while (num > 0) {
    const rem = (num - 1) % 26;
    label = String.fromCharCode(65 + rem) + label;
    num = Math.floor((num - 1) / 26);
  }
  return label;
}

function buildSectorEnvMap(sectors) {
  const map = {};
  sectors.forEach((s) => {
    const rowLabel = rowLabelFromNumber(s.row);
    const col = s.col ?? s.column;
    const key = rowLabel && col ? `${rowLabel}-${col}` : s.name;
    map[key] = {
      sectorId: s.sectorId || s.id,
      pest: s.pest ?? 0,
      temp: s.temperature ?? 0,
      humid: s.humidity ?? 0,
      npk: normalizeNpk(s.soilNpk),
      npkObj: normalizeNpkObj(s.soilNpk),
      ph: s.soilPh ?? 0,
      light: s.illumination ?? 0,
    };
  });
  return map;
}

function minMaxOfFarm(sectorEnvMap) {
  const sectors = Object.values(sectorEnvMap || {});
  if (sectors.length === 0) return null;

  const init = {};
  METRIC_KEYS.forEach((k) => (init[k] = { min: Infinity, max: -Infinity }));

  sectors.forEach((s) => {
    METRIC_KEYS.forEach((k) => {
      const v = s[k];
      if (v === null || v === undefined) return;
      init[k].min = Math.min(init[k].min, v);
      init[k].max = Math.max(init[k].max, v);
    });
  });

  METRIC_KEYS.forEach((k) => {
    if (init[k].min === Infinity) init[k] = { min: null, max: null };
  });

  return init;
}

function avgNpkFromMap(sectorEnvMap) {
  const values = Object.values(sectorEnvMap || {});
  if (values.length === 0) return null;
  const numsN = [];
  const numsP = [];
  const numsK = [];
  values.forEach((v) => {
    const obj = v?.npkObj;
    if (!obj) return;
    if (typeof obj.n === "number") numsN.push(obj.n);
    if (typeof obj.p === "number") numsP.push(obj.p);
    if (typeof obj.k === "number") numsK.push(obj.k);
  });
  if (!numsN.length && !numsP.length && !numsK.length) return null;
  const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
  return {
    n: numsN.length ? avg(numsN) : null,
    p: numsP.length ? avg(numsP) : null,
    k: numsK.length ? avg(numsK) : null,
  };
}

export default function FarmPage() {
  const navigate = useNavigate();
  const [farms, setFarms] = useState([]);
  const [selectedFarmId, setSelectedFarmId] = useState(null);
  const [selectedSector, setSelectedSector] = useState(null);
  const [metricKey, setMetricKey] = useState("pest");
  const sectorPanelRef = useRef(null);
  const [robotActive, setRobotActive] = useState(false);
  const [sectorEnvMap, setSectorEnvMap] = useState({});
  const [farmLogs, setFarmLogs] = useState([]);
  const [loading, setLoading] = useState(false);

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
        }));
        setFarms(normalized);
        setSelectedFarmId(normalized[0]?.id || null);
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
  }, []);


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
          sector: l.sectorId ? sectorNameById.get(l.sectorId) || "-" : "전체",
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

  const selectedFarm = useMemo(
    () => farms.find((f) => f.id === selectedFarmId) || farms[0],
    [farms, selectedFarmId]
  );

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
        <div className="farmPage">데이터를 불러오는 중입니다.</div>
      </div>
    );
  }

  if (!selectedFarm) {
    return (
      <div className="panel sectorPanel">
        <div className="farmPage">농장 데이터가 없습니다.</div>
      </div>
    );
  }

  return (
    <div className="panel sectorPanel">
      <div className="farmPage">
        <FarmHeader
          farms={farms}
          selectedFarmId={selectedFarm.id}
          onFarmChange={(id) => {
            setSelectedFarmId(id);
            setSelectedSector(null);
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
            <FarmRight
              panelRef={sectorPanelRef}
              metricKey={metricKey}
              sectorEnvMap={sectorEnvMap}
              selectedSector={selectedSector}
              onSelectSector={setSelectedSector}
              onOpenSectorGallery={(sectorId) => {
                if (!sectorId || !selectedFarmId) return;
                navigate("/gallery", {
                  state: { farmId: selectedFarmId, sectorId },
                });
              }}
              maxRows={selectedFarm?.row}
              maxCols={selectedFarm?.column}
            />

            <LogsPanel logs={farmLogs} isAll={false} />
          </div>
        </div>
      </div>
    </div>
  );
}
