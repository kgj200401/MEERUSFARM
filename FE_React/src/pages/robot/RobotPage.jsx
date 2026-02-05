import { useMemo, useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import "./robotpage.css";

import RobotHeader from "./RobotHeader";
import RobotActionCards from "./RobotActionCards";
import RobotWorkLog from "./RobotWorkLog";
import RobotSchedule from "./RobotSchedule";
import RobotModal from "./RobotModal";
import { api } from "../../lib/api";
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
  const navigate = useNavigate();
  const [farms, setFarms] = useState([{ id: "ALL", name: "전체" }]);
  const [robots, setRobots] = useState([]);
  const [selectedRobotId, setSelectedRobotId] = useState(null);
  const [logs, setLogs] = useState([]);
  const [schedules, setSchedules] = useState([]);

  // modal state
  const [modal, setModal] = useState(null);
  const [farmFilter, setFarmFilter] = useState("ALL");
  const [onlyInWork, setOnlyInWork] = useState(false);
  const [stopFilter, setStopFilter] = useState("ALL");
  const [returnFilter, setReturnFilter] = useState("ALL");
  const [modeFilter, setModeFilter] = useState("ALL");
  const [selectedIds, setSelectedIds] = useState([]);

  const loadRobots = useCallback(async () => {
    try {
      const farmList = await fetchFarms();
      const normalized = farmList.map((f) => ({
        id: f.farmId || f.id,
        name: f.name || f.address || `Farm ${f.farmId || f.id}`,
      }));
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
            battery: r.battery ?? r.chargePercent ?? null,
          }));
        })
      );
      const flat = robotChunks.flat();
      setRobots(flat);
      setSelectedRobotId(flat[0]?.id || null);
    } catch {
      setRobots([]);
      setSelectedRobotId(null);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!mounted) return;
      await loadRobots();
    };
    load();
    return () => {
      mounted = false;
    };
  }, [loadRobots]);

  useEffect(() => {
    const onRobotsUpdated = () => {
      loadRobots();
    };
    window.addEventListener("app:robots-updated", onRobotsUpdated);
    return () => window.removeEventListener("app:robots-updated", onRobotsUpdated);
  }, [loadRobots]);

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
    setOnlyInWork(false);
    setModeFilter("ALL");
    setStopFilter("ALL");
    setReturnFilter("ALL");
    setSelectedIds([]);

    if (action === "AUTO") setModal({ type: "AUTO_SELECT" });
    if (action === "RETURN") setModal({ type: "RETURN_SELECT" });
    if (action === "STOP") setModal({ type: "STOP_SELECT" });
  };

  const openConfirmModal = (action) => {
    if (!selectedRobotId) {
      openSelectModal(action);
      return;
    }
    setFarmFilter("ALL");
    setOnlyInWork(false);
    setModeFilter("ALL");
    setStopFilter("ALL");
    setReturnFilter("ALL");
    setSelectedIds([selectedRobotId]);
    if (action === "AUTO") setModal({ type: "AUTO_CONFIRM" });
    if (action === "RETURN") setModal({ type: "RETURN_CONFIRM" });
    if (action === "STOP") setModal({ type: "STOP_CONFIRM" });
  };

  const closeModal = () => setModal(null);

  const filteredRobots = useMemo(() => {
    let list = [...robots];
    if (farmFilter !== "ALL") list = list.filter((r) => String(r.farmId) === String(farmFilter));
    if (modeFilter !== "ALL") {
      const wantAuto = modeFilter === "AUTO";
      list = list.filter((r) => ((r.mode || r.status || "").toUpperCase() === "AUTO") === wantAuto);
    }
    if (modal?.type === "STOP_SELECT") {
      if (stopFilter === "WORKING") list = list.filter((r) => r.status === "AUTO" || r.status === "RUNNING");
      if (stopFilter === "IDLE") list = list.filter((r) => r.status !== "AUTO" && r.status !== "RUNNING");
    }
    if (modal?.type === "RETURN_SELECT") {
      if (returnFilter === "WORKING") list = list.filter((r) => r.status === "AUTO" || r.status === "RUNNING");
      if (returnFilter === "IDLE") list = list.filter((r) => r.status !== "AUTO" && r.status !== "RUNNING");
    }
    if (onlyInWork) list = list.filter((r) => r.status === "AUTO" || r.status === "RUNNING");
    return list;
  }, [farmFilter, onlyInWork, modeFilter, robots, modal?.type, stopFilter, returnFilter]);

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
    const map = new Map(robots.map((r) => [r.id, r]));
    try {
      if (modal?.type === "AUTO_CONFIRM") {
        const updates = selectedIds.map((id) => {
          const r = map.get(id);
          const isAuto = (r?.mode || r?.status || "").toUpperCase() === "AUTO";
          const nextMode = isAuto ? "Manual" : "Auto";
          return { id, nextMode };
        });
        await Promise.all(updates.map((u) => updateRobot(u.id, { mode: u.nextMode })));
        setRobots((prev) =>
          prev.map((r) => {
            const u = updates.find((x) => x.id === r.id);
            if (!u) return r;
            return { ...r, mode: u.nextMode, status: u.nextMode === "Auto" ? "AUTO" : r.status };
          })
        );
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
      <div className="robotLayout">
      <RobotHeader
          robots={robots}
          selectedRobotId={selectedRobotId}
          onChangeRobot={setSelectedRobotId}
          onAddRobot={() => setModal({ type: "ADD" })}
          onOpenDetail={() => {
            if (!selectedRobotId) return;
            navigate(`/robot/${selectedRobotId}`);
          }}
        />

        <div className="robotMain">
          <RobotActionCards
            robot={selectedRobot}
            onAutoMode={() => openConfirmModal("AUTO")}
            onReturn={() => openConfirmModal("RETURN")}
            onStop={() => openConfirmModal("STOP")}
          />

          <div className="robotGrid">
            <div className="robotLeftCol">
          <RobotWorkLog logs={logs} />
            </div>

            <div className="robotRightCol">
              <RobotSchedule items={schedules} />
            </div>
          </div>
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
        onlyInWork={onlyInWork}
        setOnlyInWork={setOnlyInWork}
        modeFilter={modeFilter}
        setModeFilter={setModeFilter}
        stopFilter={stopFilter}
        setStopFilter={setStopFilter}
        returnFilter={returnFilter}
        setReturnFilter={setReturnFilter}
        onToggleOne={toggleOne}
        onToggleAll={toggleAll}
        onClose={closeModal}
        onNext={goConfirm}
        onBack={backToSelect}
        onConfirmFinal={onConfirmFinal}
        onAddRobot={async ({ name, serial, farmId, mode }) => {
          const cleanSerial = serial.trim();
          if (!cleanSerial || !farmId) return { ok: false, message: "시리얼과 농장을 확인해주세요." };
          const dup = robots.some((r) => (r.serial || "").toLowerCase() === cleanSerial.toLowerCase());
          if (dup) return { ok: false, message: "중복되는 시리얼 넘버입니다." };
          try {
            const res = await api.post("/api/robots", {
              farmId,
              name: name || cleanSerial,
              SN: cleanSerial,
              mode,
            });
            const robotId = res.data?.robotId || res.data?.id;
            const farmName = farms.find((f) => String(f.id) === String(farmId))?.name || `Farm ${farmId}`;
            setRobots((prev) => [
              ...prev,
              {
                id: robotId,
                name: name || cleanSerial,
                serial: cleanSerial,
                farmId,
                farmName,
                status: "IDLE",
                statusLabel: statusLabel("IDLE"),
                mode: mode || "Auto",
              },
            ]);
            if (robotId) setSelectedRobotId(robotId);
            closeModal();
            return { ok: true };
          } catch (e) {
            if (e?.response?.status === 409) {
              return { ok: false, message: "중복되는 시리얼 넘버입니다." };
            }
            return { ok: false, message: "로봇 추가에 실패했습니다." };
          }
        }}
      />
    </div>
  );
}
