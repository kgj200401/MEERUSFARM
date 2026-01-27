import { useMemo, useState } from "react";
import "./robotPage.css";

import RobotHeader from "./RobotHeader";
import RobotActionCards from "./RobotActionCards";
import RobotWorkLog from "./RobotWorkLog";
import RobotSchedule from "./RobotSchedule";
import RobotModeTime from "./RobotModeTime";
import RobotModal from "./RobotModal";

/** ===== mock 데이터(나중에 API로 교체) ===== */
const MOCK_FARMS = [
  { id: "ALL", name: "전체" },
  { id: "F1", name: "농장 1" },
  { id: "F2", name: "농장 2" },
];

const MOCK_ROBOTS = [
  { id: "R1", name: "로봇 1", farmId: "F1", farmName: "농장 1", status: "AUTO", statusLabel: "자동 작업중" },
  { id: "R2", name: "로봇 2", farmId: "F1", farmName: "농장 1", status: "CHARGING", statusLabel: "충전중" },
  { id: "R3", name: "로봇 3", farmId: "F2", farmName: "농장 2", status: "AUTO", statusLabel: "자동 작업중" },
  { id: "R4", name: "로봇 4", farmId: "F2", farmName: "농장 2", status: "CHARGING", statusLabel: "충전중" },
];

const MOCK_LOGS = [
  { id: 1, title: "딸기 병해충 순찰", work: "순찰", date: "2026-01-20 13:10:20", status: "Completed", progress: 100 },
  { id: 2, title: "배터리 충전", work: "충전", date: "2026-01-20 11:10:20", status: "Waiting", progress: 35 },
  { id: 3, title: "장애물 회피", work: "회피", date: "2026-01-20 10:10:20", status: "At risk", progress: 68 },
];

const MOCK_SCHEDULE = [
  { id: 1, time: "06:00", title: "딸기 병해충 순찰", sub: "- 이상 없음, 2시간 20분 소요", badge: "Completed" },
  { id: 2, time: "09:00", title: "배터리 충전", sub: "- 이상 없음, 1시간 소요", badge: "Completed" },
  { id: 3, time: "12:00", title: "딸기 병해충 순찰", sub: "- 작업 중, 1시간 20분 소요 중", badge: "In progress" },
  { id: 4, time: "15:30", title: "배터리 충전", sub: "- 1시간 소요 예정", badge: "Waiting" },
  { id: 5, time: "18:00", title: "딸기 병해충 순찰", sub: "- 2시간 20분 소요 예정", badge: "At risk" },
];

export default function RobotPage() {
  const [selectedRobotId, setSelectedRobotId] = useState("R1");

  // 모달 상태
  const [modal, setModal] = useState(null);
  // modal = { type: "AUTO_SELECT" | "AUTO_CONFIRM" | "RETURN_SELECT" | "RETURN_CONFIRM" | "STOP_SELECT" | "STOP_CONFIRM", payload: {...} }

  // 선택 상태(모달에서 공유)
  const [farmFilter, setFarmFilter] = useState("ALL");
  const [onlyWorking, setOnlyWorking] = useState(false);   // (AUTO/STOP) 자동 작업중만
  const [onlyInWork, setOnlyInWork] = useState(false);     // (RETURN) 작업중만 (원하면 조건 바꿔도 됨)
  const [selectedIds, setSelectedIds] = useState([]);

  const selectedRobot = useMemo(
    () => MOCK_ROBOTS.find((r) => r.id === selectedRobotId) || MOCK_ROBOTS[0],
    [selectedRobotId]
  );

  /** ===== 모달 오픈 헬퍼 ===== */
  const openSelectModal = (action) => {
    // 초기화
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
    let list = [...MOCK_ROBOTS];

    if (farmFilter !== "ALL") list = list.filter((r) => r.farmId === farmFilter);

    // AUTO/STOP: 자동 작업중만
    if (onlyWorking) list = list.filter((r) => r.status === "AUTO");

    // RETURN: 작업중만(여기서는 AUTO를 작업중으로 가정)
    if (onlyInWork) list = list.filter((r) => r.status === "AUTO");

    return list;
  }, [farmFilter, onlyWorking, onlyInWork]);

  const selectedRobots = useMemo(() => {
    const map = new Map(MOCK_ROBOTS.map((r) => [r.id, r]));
    return selectedIds.map((id) => map.get(id)).filter(Boolean);
  }, [selectedIds]);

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

  const onConfirmFinal = () => {
    // ✅ 여기서 API 호출로 바꾸면 됨
    if (modal?.type === "AUTO_CONFIRM") {
      console.log("자동모드 전환:", selectedIds);
    }
    if (modal?.type === "RETURN_CONFIRM") {
      console.log("로봇 귀환:", selectedIds);
    }
    if (modal?.type === "STOP_CONFIRM") {
      console.log("긴급 정지:", selectedIds);
    }

    closeModal();
  };

  return (
    <div className="robotPage">
      <RobotHeader
        robots={MOCK_ROBOTS}
        selectedRobotId={selectedRobotId}
        onChangeRobot={setSelectedRobotId}
      />

      <RobotActionCards
        robot={selectedRobot}
        onAutoMode={() => openSelectModal("AUTO")}
        onReturn={() => openSelectModal("RETURN")}
        onStop={() => openSelectModal("STOP")}
      />

      <div className="robotGrid">
        <div className="robotLeftCol">
          <RobotWorkLog logs={MOCK_LOGS} />
          <RobotModeTime />
        </div>

        <div className="robotRightCol">
          <RobotSchedule items={MOCK_SCHEDULE} />
        </div>
      </div>

      {/* ===== 모달 ===== */}
      <RobotModal
        modalType={modal?.type}
        farms={MOCK_FARMS}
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
