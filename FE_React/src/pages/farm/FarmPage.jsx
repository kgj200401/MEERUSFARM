import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./farmpage.css";
import FarmHeader from "./FarmHeader";
import FarmLeftInfo from "./FarmLeftInfo";
import FarmRight from "./FarmRight";
import LogsPanel from "./LogsPanel";
import { fetchFarms, fetchSectors, fetchFarmLogs } from "../../lib/dataApi";
import {
  METRIC_KEYS,
  buildSectorEnvMap,
  minMaxOfFarm,
  avgNpkFromMap,
} from "../../lib/farmUtils";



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
    <div className="panel sectorPanel farmPanel">
      <div className="farmPage">
        <div className="farmShell">
          <FarmHeader
            farms={farms}
            selectedFarmId={selectedFarm.id}
            onFarmChange={(id) => {
              setSelectedFarmId(id);
              setSelectedSector(null);
            }}
            onAddFarm={() => navigate("/settings/provision")}
            onOpenDetail={(id) => {
              if (!id) return;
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
    </div>
  );
}
