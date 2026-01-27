import { useMemo, useState } from "react";
import "./farmPage.css";
import FarmHeader from "./FarmHeader";
import FarmLeftInfo from "./FarmLeftInfo";
import FarmRight from "./FarmRight";
import LogsPanel from "./LogsPanel"; // ✅ 추가

const MOCK_FARMS = [
  { id: 1, name: "Farm1" },
  { id: 2, name: "Farm2" },
  { id: 3, name: "Farm3" },
];

export const MOCK_SECTOR_ENV = {
  1: {
    "A-1": { pest: 12, temp: 23, humid: 61, npk: 1.4, ph: 6.1, light: 580 },
    "A-2": { pest: 30, temp: 25, humid: 70, npk: 1.5, ph: 6.0, light: 600 },
    "A-3": { pest: 18, temp: 22, humid: 55, npk: 1.7, ph: 6.2, light: 520 },
    "A-4": { pest: 16, temp: 21, humid: 59, npk: 1.6, ph: 6.1, light: 560 },
    "B-1": { pest: 50, temp: 24, humid: 62, npk: 1.5, ph: 6.0, light: 610 },
    "B-2": { pest: 22, temp: 23, humid: 58, npk: 1.4, ph: 6.1, light: 590 },
    "B-3": { pest: 18, temp: 21, humid: 57, npk: 1.6, ph: 6.2, light: 540 },
    "B-4": { pest: 9, temp: 20, humid: 53, npk: 1.5, ph: 6.0, light: 500 },
    "C-1": { pest: 3, temp: 20, humid: 50, npk: 1.3, ph: 5.9, light: 480 },
    "C-2": { pest: 4, temp: 20, humid: 51, npk: 1.4, ph: 6.0, light: 490 },
    "C-3": { pest: 7, temp: 21, humid: 52, npk: 1.4, ph: 6.0, light: 510 },
    "C-4": { pest: 9, temp: 22, humid: 54, npk: 1.5, ph: 6.1, light: 520 },
  },
};

const MOCK_LOGS = [
  { id: 1, title: "잿빛 곰팡이병 방제 작업 시작", workType: "방제", farmId: 1, farmName: "Farm1", sector: "전체", at: "2026-01-19 07:50:20" },
  { id: 2, title: "잿빛 곰팡이병 증상 출현", workType: "병해충", farmId: 1, farmName: "Farm1", sector: "A-3", at: "2026-01-19 07:30:20" },
  { id: 3, title: "습도 70% 이상 1시간 경과", workType: "스마트팜 환경", farmId: 1, farmName: "Farm1", sector: "B-1", at: "2026-01-19 07:50:20" },
  { id: 4, title: "장애물 발견", workType: "기타 이슈", farmId: 1, farmName: "Farm1", sector: "C-4", at: "2026-01-19 07:03:40" },
];

export const METRIC_KEYS = ["pest", "temp", "humid", "npk", "ph", "light"];

function minMaxOfFarm(farmId) {
  const map = MOCK_SECTOR_ENV[farmId] || {};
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
  const [selectedFarmId, setSelectedFarmId] = useState(1);
  const [selectedSector, setSelectedSector] = useState(null);
  const [metricKey, setMetricKey] = useState("pest");

  const farms = MOCK_FARMS;

  const selectedFarm = useMemo(
    () => farms.find((f) => f.id === selectedFarmId) || farms[0],
    [farms, selectedFarmId]
  );

  const sectorEnvMap = useMemo(
    () => MOCK_SECTOR_ENV[selectedFarm.id] || {},
    [selectedFarm]
  );

  const leftValue = useMemo(() => {
    if (selectedSector) {
      const env = sectorEnvMap[selectedSector];
      return { mode: "SINGLE", single: env || null };
    }
    return { mode: "RANGE", range: minMaxOfFarm(selectedFarm.id) };
  }, [selectedFarm, selectedSector, sectorEnvMap]);

  const farmLogs = useMemo(
    () => MOCK_LOGS.filter((l) => l.farmId === selectedFarm.id),
    [selectedFarm]
  );

  return (
    <div className="panel sectorPanel" > 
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
      </div>
    </div>
  );
}
