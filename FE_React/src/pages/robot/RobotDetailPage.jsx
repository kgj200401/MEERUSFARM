import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./robotDetail.css";
import {
  fetchRobot,
  fetchRobotSchedules,
  createRobotSchedule,
  updateRobot,
  deleteRobot,
  fetchFarms,
} from "../../lib/dataApi";

export default function RobotDetailPage() {
  const navigate = useNavigate();
  const { robotId } = useParams();

  const [robot, setRobot] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [farms, setFarms] = useState([]);
  const [form, setForm] = useState({
    name: "",
    sn: "",
    farmId: "",
    mode: "Auto",
  });
  const [newSchedule, setNewSchedule] = useState({ mode: "PATROL", time: "" });

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const farmList = await fetchFarms();
        if (mounted) {
          setFarms(
            farmList.map((f) => ({
              id: f.farmId || f.id,
              name: f.name || f.address || `Farm ${f.farmId || f.id}`,
            }))
          );
        }
        const data = await fetchRobot(robotId);
        if (!mounted) return;
        setRobot(data);
        setForm({
          name: data.name || data.SN || "",
          sn: data.SN || "",
          farmId: data.farmId || "",
          mode: data.mode || "Auto",
        });
        const scheduleRes = await fetchRobotSchedules(robotId);
        setSchedules(scheduleRes?.schedules || []);
      } catch {
        if (mounted) setRobot(null);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [robotId]);

  const onChange = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const onSave = async () => {
    try {
      await updateRobot(robotId, { name: form.name, farmId: form.farmId, mode: form.mode });
    } catch {
      // handled by global forbidden modal
    }
  };

  const onDelete = async () => {
    if (!window.confirm("이 로봇을 삭제할까요?")) return;
    try {
      await deleteRobot(robotId);
      navigate("/robot");
    } catch {
      // noop
    }
  };

  const addSchedule = async () => {
    if (!newSchedule.time) return;
    try {
      const res = await createRobotSchedule(robotId, {
        patrolMode: newSchedule.mode,
        // send local time string 그대로 (datetime-local) to avoid UTC shift
        time: newSchedule.time,
      });
      const added = res?.schedule;
      setSchedules((prev) => [...prev, added || { patrolMode: newSchedule.mode, time: newSchedule.time }]);
      setNewSchedule({ mode: "PATROL", time: "" });
    } catch {
      // noop
    }
  };

  if (!robot) {
    return (
      <div className="detailPage">
        <div className="detailCard">로봇 데이터가 없습니다.</div>
      </div>
    );
  }

  return (
    <div className="detailPage">
      <div className="detailHeader">
        <div>
          <div className="detailTitle">로봇 상세</div>
          <div className="detailSub">Robot ID: {robot.robotId || robot.id}</div>
        </div>
        <div className="detailActions">
          <button type="button" className="detailGhost" onClick={() => navigate(-1)}>
            뒤로가기
          </button>
          <button type="button" className="detailDanger" onClick={onDelete}>
            삭제
          </button>
          <button type="button" className="detailPrimary" onClick={onSave}>
            저장
          </button>
        </div>
      </div>

      <div className="detailGrid">
        <div className="detailCard">
          <div className="detailCardTitle">기본 정보</div>
          <div className="detailForm">
            <label className="detailField">
              <span>로봇 이름</span>
              <input value={form.name} onChange={onChange("name")} />
            </label>
            <label className="detailField">
              <span>시리얼 넘버</span>
              <input value={form.sn} readOnly />
            </label>
            <label className="detailField">
              <span>농장 배치</span>
              <select value={form.farmId} onChange={onChange("farmId")}>
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="detailField">
              <span>모드 변경</span>
              <select value={form.mode} onChange={onChange("mode")}>
                <option value="Auto">Auto</option>
                <option value="Manual">Manual</option>
              </select>
            </label>
          </div>
        </div>

        <div className="detailCard">
          <div className="detailCardTitle">스케줄</div>
          <div className="rdScheduleList">
            {schedules.length === 0 ? (
              <div className="rdEmpty">등록된 스케줄 데이터가 없습니다.</div>
            ) : (
              schedules.map((s) => (
                <div key={s.scheduleId || s.id} className="rdScheduleItem">
                  <div className="rdScheduleMain">{s.patrolMode}</div>
                  <div className="rdScheduleSub">{String(s.time).replace("T", " ").slice(0, 16)}</div>
                </div>
              ))
            )}
          </div>
          <div className="rdScheduleAdd">
            <select
              value={newSchedule.mode}
              onChange={(e) => setNewSchedule((prev) => ({ ...prev, mode: e.target.value }))}
            >
              <option value="PATROL">PATROL</option>
              <option value="INSPECTION">INSPECTION</option>
            </select>
            <input
              type="datetime-local"
              value={newSchedule.time}
              onChange={(e) => setNewSchedule((prev) => ({ ...prev, time: e.target.value }))}
            />
            <button type="button" onClick={addSchedule}>
              추가
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
