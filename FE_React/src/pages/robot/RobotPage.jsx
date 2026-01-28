import { useMemo, useState, useEffect } from "react";
import "./robotPage.css";

import RobotHeader from "./RobotHeader";
import RobotActionCards from "./RobotActionCards";
import RobotWorkLog from "./RobotWorkLog";
import RobotSchedule from "./RobotSchedule";
import RobotModeTime from "./RobotModeTime";
import RobotModal from "./RobotModal";
import {
  fetchFarms,
  fetchRobotsByFarm,
  fetchRobotLogs,
  fetchRobotSchedules,
  robotActionPause,
  robotActionReturn,
  updateRobot,
} from "../../lib/dataApi";

function statusLabel(status) {
  switch ((status || "").toUpperCase()) {
    case "AUTO":
      return "자동 작업중";
    case "RUNNING":
      return "작업중";
    case "PAUSED":
      return "일시 정지";
    case "RETURNING":
      return "복귀중";
    case "CHARGING":
      return "충전중";
    default:
      return "대기중";
  }
}

export default function RobotPage() {
  const [farms, setFarms] = useState([{ id: "ALL", name: "전체" }]);
  const [robots, setRobots] = useState([]);
  const [selectedRobotId, setSelectedRobotId] = useState(null);
  const [logs, setLogs] = useState([]);
  const [schedules, setSchedules] = useState([]);

  // modal state
  const [modal, setModal] = useState(null);
  const [farmFilter, setFarmFilter] = useState("ALL");
  const [onlyWorking, setOnlyWorking] = useState(false);
  const [onlyInWork, setOnlyInWork] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const farmList = await fetchFarms();
        const normalized = farmList.map((f) => ({
          id: f.farmId || f.id,
          name: f.name || f.address || `Farm ${f.farmId || f.id}`,
        }));
        if (!mounted) return;
        setFarms([{ id: "ALL", name: "전체" }, ...normalized]);

        const robotChunks = await Promise.all(
          normalized.map(async (f) => {
            const res = await fetchRobotsByFarm(f.id);
            const list = res?.robots || [];
            return list.map((r) => ({
              id: r.robotId || r.id,
              name: r.name || r.SN || `Robot ${r.robotId || r.id}`,
              farmId: f.id,
              farmName: f.name,
              status: r.status || "IDLE",
              statusLabel: statusLabel(r.status),
              mode: r.mode || "Auto",
            }));
          })
        );
        if (mounted) {
          const flat = robotChunks.flat();
          setRobots(flat);
          setSelectedRobotId(flat[0]?.id || null);
        }
      } catch {
        if (mounted) {
          setRobots([]);
          setSelectedRobotId(null);
        }
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedRobotId) return;
    let mounted = true;
    const load = async () => {
      try {
        const logRes = await fetchRobotLogs(selectedRobotId);
        const logItems = (logRes?.logs || []).map((l) => ({
          id: l.logId || l.id,
          title: l.title,
          work: l.type || l.category,
          date: (l.createdAt || "").toString().replace("T", " ").slice(0, 19),
          status: l.progressionRate > 70 ? "At risk" : l.progressionRate > 30 ? "Waiting" : "Completed",
          progress: l.progressionRate ?? 0,
        }));
        const scheduleRes = await fetchRobotSchedules(selectedRobotId);
        const scheduleItems = (scheduleRes?.schedules || []).map((s) => ({
          id: s.scheduleId || s.id,
          time: (s.time || "").toString().slice(11, 16) || "-",
          title: "정기 순찰",
          sub: "- 예정 작업",
          badge: "Waiting",
        }));
        if (mounted) {
          setLogs(logItems);
          setSchedules(scheduleItems);
        }
      } catch {
        if (mounted) {
          setLogs([]);
          setSchedules([]);
        }
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [selectedRobotId]);

  const selectedRobot = useMemo(
    () => robots.find((r) => r.id === selectedRobotId) || robots[0],
    [selectedRobotId, robots]
  );

  const openSelectModal = (action) => {
    setFarmFilter("ALL");
    setOnlyWorking(false);
    setOnlyInWork(false);
    setSelectedIds([]);

    if (action === "AUTO") setModal({ type: "AUTO_SELECT" });
    if (action === "RETURN") setModal({ type: "RETURN_SELECT" });
    if (action === "STOP") setModal({ type: "STOP_SELECT" });
  };

  const closeModal = () => setModal(null);

  const filteredRobots = useMemo(() => {
    let list = [...robots];
    if (farmFilter !== "ALL") list = list.filter((r) => String(r.farmId) === String(farmFilter));
    if (onlyWorking) list = list.filter((r) => r.status === "AUTO" || r.status === "RUNNING");
    if (onlyInWork) list = list.filter((r) => r.status === "AUTO" || r.status === "RUNNING");
    return list;
  }, [farmFilter, onlyWorking, onlyInWork, robots]);

  const selectedRobots = useMemo(() => {
    const map = new Map(robots.map((r) => [r.id, r]));
    return selectedIds.map((id) => map.get(id)).filter(Boolean);
  }, [selectedIds, robots]);

  const toggleOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAll = () => {
    const allIds = filteredRobots.map((r) => r.id);
    const allSelected = allIds.length > 0 && allIds.every((id) => selectedIds.includes(id));
    setSelectedIds(allSelected ? selectedIds.filter((id) => !allIds.includes(id)) : Array.from(new Set([...selectedIds, ...allIds])));
  };

  const goConfirm = () => {
    if (!selectedIds.length) return;
    if (modal?.type === "AUTO_SELECT") setModal({ type: "AUTO_CONFIRM" });
    if (modal?.type === "RETURN_SELECT") setModal({ type: "RETURN_CONFIRM" });
    if (modal?.type === "STOP_SELECT") setModal({ type: "STOP_CONFIRM" });
  };

  const backToSelect = () => {
    if (modal?.type === "AUTO_CONFIRM") setModal({ type: "AUTO_SELECT" });
    if (modal?.type === "RETURN_CONFIRM") setModal({ type: "RETURN_SELECT" });
    if (modal?.type === "STOP_CONFIRM") setModal({ type: "STOP_SELECT" });
  };

  const onConfirmFinal = async () => {
    try {
      if (modal?.type === "AUTO_CONFIRM") {
        await Promise.all(selectedIds.map((id) => updateRobot(id, { mode: "Auto" })));
      }
      if (modal?.type === "RETURN_CONFIRM") {
        await Promise.all(selectedIds.map((id) => robotActionReturn(id)));
      }
      if (modal?.type === "STOP_CONFIRM") {
        await Promise.all(selectedIds.map((id) => robotActionPause(id)));
      }
    } finally {
      closeModal();
    }
  };

  if (!selectedRobot) {
    return <div className="robotPage">로봇 데이터가 없습니다.</div>;
  }

  return (
    <div className="robotPage">
      <RobotHeader robots={robots} selectedRobotId={selectedRobotId} onChangeRobot={setSelectedRobotId} />

      <RobotActionCards
        robot={selectedRobot}
        onAutoMode={() => openSelectModal("AUTO")}
        onReturn={() => openSelectModal("RETURN")}
        onStop={() => openSelectModal("STOP")}
      />

      <div className="robotGrid">
        <div className="robotLeftCol">
          <RobotWorkLog logs={logs} />
          <RobotModeTime />
        </div>

        <div className="robotRightCol">
          <RobotSchedule items={schedules} />
        </div>
      </div>

      <RobotModal
        modalType={modal?.type}
        farms={farms}
        robots={filteredRobots}
        selectedIds={selectedIds}
        selectedRobots={selectedRobots}
        farmFilter={farmFilter}
        setFarmFilter={setFarmFilter}
        onlyWorking={onlyWorking}
        setOnlyWorking={setOnlyWorking}
        onlyInWork={onlyInWork}
        setOnlyInWork={setOnlyInWork}
        onToggleOne={toggleOne}
        onToggleAll={toggleAll}
        onClose={closeModal}
        onNext={goConfirm}
        onBack={backToSelect}
        onConfirmFinal={onConfirmFinal}
      />
    </div>
  );
}
