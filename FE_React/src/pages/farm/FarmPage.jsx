import { useEffect, useMemo, useState } from "react";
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
  }
  return null;
}

function buildSectorEnvMap(sectors) {
  const map = {};
  sectors.forEach((s) => {
    map[s.name] = {
      pest: s.pest ?? 0,
      temp: s.temperature ?? 0,
      humid: s.humidity ?? 0,
      npk: normalizeNpk(s.soilNpk),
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

export default function FarmPage() {
  const [farms, setFarms] = useState([]);
  const [selectedFarmId, setSelectedFarmId] = useState(null);
  const [selectedSector, setSelectedSector] = useState(null);
  const [metricKey, setMetricKey] = useState("pest");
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
    return { mode: "RANGE", range: minMaxOfFarm(sectorEnvMap) };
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
          <FarmLeftInfo metricKey={metricKey} onSelectMetric={setMetricKey} valueModel={leftValue} />

          <div className="farmRight">
            <FarmRight
              metricKey={metricKey}
              sectorEnvMap={sectorEnvMap}
              selectedSector={selectedSector}
              onSelectSector={setSelectedSector}
            />

            <LogsPanel logs={farmLogs} isAll={false} />
          </div>
        </div>
      </div>
    </div>
  );
}
