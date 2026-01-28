import { useEffect, useMemo, useState } from "react";
import "./farmPage.css";
import FarmHeader from "./FarmHeader";
import FarmLeftInfo from "./FarmLeftInfo";
import FarmRight from "./FarmRight";
import LogsPanel from "./LogsPanel"; // ✅ 추가
import { api } from "../../lib/api";

export const METRIC_KEYS = ["pest", "temp", "humid", "npk", "ph", "light"];

function minMaxOfFarm(map) {
  const sectors = Object.values(map);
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
  const [loading, setLoading] = useState(true);

  const selectedFarm = useMemo(
    () => farms.find((f) => f.id === selectedFarmId) || farms[0] || null,
    [farms, selectedFarmId]
  );

  useEffect(() => {
    let alive = true;
    const loadFarms = async () => {
      try {
        const res = await api.get("/api/farms");
        const list = (res.data?.farms || []).map((f) => ({
          id: f.farmId ?? f.id,
          name: f.name || f.address || `Farm ${f.farmId ?? f.id}`,
          address: f.address,
        }));
        if (!alive) return;
        setFarms(list);
        setSelectedFarmId(list[0]?.id ?? null);
      } catch (err) {
        if (!alive) return;
        setFarms([]);
        setSelectedFarmId(null);
      } finally {
        if (alive) setLoading(false);
      }
    };
    loadFarms();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!selectedFarm?.id) {
      setSectorEnvMap({});
      setFarmLogs([]);
      return;
    }

    let alive = true;
    const loadFarmData = async () => {
      try {
        const [sectorsRes, logsRes] = await Promise.all([
          api.get(`/api/farms/${selectedFarm.id}/sectors`),
          api.get(`/api/farms/${selectedFarm.id}/logs`),
        ]);

        const sectors = sectorsRes.data?.sectors || [];
        const nextMap = {};
        sectors.forEach((s) => {
          const key = s.name || `${s.row}-${s.col}`;
          const npk = s.soilNpk;
          let npkValue = null;
          if (npk && typeof npk === "object") {
            const vals = [npk.n, npk.p, npk.k].filter((v) => typeof v === "number");
            npkValue = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
          } else if (typeof npk === "number") {
            npkValue = npk;
          }

          nextMap[key] = {
            pest: s.pest,
            temp: s.temperature,
            humid: s.humidity,
            npk: npkValue,
            ph: s.soilPh,
            light: s.illumination,
          };
        });

        const logs = logsRes.data?.logs || [];
        const formattedLogs = logs.map((l) => ({
          id: l.logId,
          title: l.title,
          workType: l.category,
          farmId: l.farmId,
          farmName: selectedFarm.name,
          sector: l.sectorId ? String(l.sectorId) : "전체",
          at: l.createdAt?.replace("T", " ") || l.createdAt || "",
        }));

        if (!alive) return;
        setSectorEnvMap(nextMap);
        setFarmLogs(formattedLogs);
      } catch (err) {
        if (!alive) return;
        setSectorEnvMap({});
        setFarmLogs([]);
      }
    };

    loadFarmData();
    return () => { alive = false; };
  }, [selectedFarm?.id, selectedFarm?.name]);

  const leftValue = useMemo(() => {
    if (!selectedFarm) return null;
    if (selectedSector) {
      const env = sectorEnvMap[selectedSector];
      return { mode: "SINGLE", single: env || null };
    }
    return { mode: "RANGE", range: minMaxOfFarm(sectorEnvMap) };
  }, [selectedFarm, selectedSector, sectorEnvMap]);

  return (
    <div className="panel sectorPanel" > 
      <div className="farmPage">
        <FarmHeader
          farms={farms}
          selectedFarmId={selectedFarm?.id}
          onFarmChange={(id) => {
            setSelectedFarmId(id);
            setSelectedSector(null);
          }}
        />

        {!loading && farms.length === 0 ? (
          <div className="farmEmpty">현재 값이 없습니다.</div>
        ) : (
        <div className="farmLayout">
          <FarmLeftInfo
            metricKey={metricKey}
            onSelectMetric={setMetricKey}
            valueModel={leftValue}
          />

          {/* ✅ 오른쪽: 섹터 + 로그(분리) */}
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
        )}
      </div>
    </div>
  );
}
