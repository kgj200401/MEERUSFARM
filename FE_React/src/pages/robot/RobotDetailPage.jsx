import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./robotDetail.css";
import { api } from "../../lib/api";

function makeId() {
  return `S-${Math.random().toString(36).slice(2, 8)}`;
}

export default function RobotDetailPage() {
  const navigate = useNavigate();
  const { robotId } = useParams();
  const [robot, setRobot] = useState(null);
  const [farms, setFarms] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    name: "",
    farmId: "",
    mode: "Auto",
  });

  const [schedules, setSchedules] = useState([]);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const [robotRes, farmsRes, schedRes] = await Promise.all([
          api.get(`/api/robots/${robotId}`),
          api.get("/api/farms"),
          api.get(`/api/robots/${robotId}/schedule`),
        ]);

        const robotData = robotRes.data || {};
        const farmList = (farmsRes.data?.farms || []).map((f) => ({
          id: f.farmId ?? f.id,
          name: f.name || f.address || `Farm ${f.farmId ?? f.id}`,
        }));

        const schedList = (schedRes.data?.schedules || []).map((s) => ({
          id: s.scheduleId,
          mode: s.patrolMode,
          time: s.time ? s.time.slice(0, 16) : "",
        }));

        if (!alive) return;
        setRobot(robotData);
        setFarms(farmList);
        setForm({
          name: robotData.name || "",
          farmId: robotData.farmId || "",
          mode: robotData.mode || "Auto",
        });
        setSchedules(schedList);
      } catch (err) {
        if (!alive) return;
        setRobot(null);
        setFarms([]);
        setSchedules([]);
      } finally {
        if (alive) setLoading(false);
      }
    };
    if (robotId) load();
    return () => { alive = false; };
  }, [robotId]);

  const onChange = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const onScheduleChange = (id, key) => (e) => {
    setSchedules((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [key]: e.target.value } : s))
    );
  };

  const addSchedule = () => {
    setSchedules((prev) => [
      ...prev,
      { id: makeId(), mode: "PATROL", time: "" },
    ]);
  };

  const removeSchedule = (id) => {
    setSchedules((prev) => prev.filter((s) => s.id !== id));
  };

  const onSave = () => {
    const run = async () => {
      try {
        await api.patch(`/api/robots/${robotId}`, {
          name: form.name,
          farmId: form.farmId,
          mode: form.mode,
        });

        const newItems = schedules.filter((s) => !s.id && s.time);
        for (const s of newItems) {
          await api.post(`/api/robots/${robotId}/schedule`, {
            patrolMode: s.mode,
            time: s.time,
          });
        }

        const robotRes = await api.get(`/api/robots/${robotId}`);
        const schedRes = await api.get(`/api/robots/${robotId}/schedule`);
        setRobot(robotRes.data || null);
        setSchedules(
          (schedRes.data?.schedules || []).map((s) => ({
            id: s.scheduleId,
            mode: s.patrolMode,
            time: s.time ? s.time.slice(0, 16) : "",
          }))
        );
      } catch (err) {
        console.log("save robot error:", err?.response?.status, err?.response?.data);
      }
    };
    run();
  };

  if (!robot && !loading) {
    return (
      <div className="detailPage">
        <div className="detailCard">로봇을 찾을 수 없습니다.</div>
      </div>
    );
  }

  return (
    <div className="detailPage">
      <div className="detailHeader">
        <div>
          <div className="detailTitle">로봇 상세</div>
          <div className="detailSub">Robot ID: {robot?.robotId ?? robot?.id}</div>
        </div>
        <div className="detailActions">
          <button type="button" className="detailGhost" onClick={() => navigate(-1)}>
            뒤로가기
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
              <span>농장</span>
              <select value={form.farmId} onChange={onChange("farmId")}>
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </label>
            <label className="detailField">
              <span>모드</span>
              <select value={form.mode} onChange={onChange("mode")}>
                <option value="Auto">Auto</option>
                <option value="Manual">Manual</option>
              </select>
            </label>
          </div>
        </div>

        <div className="detailCard">
          <div className="detailCardTitle">스케줄</div>
          <div className="scheduleList">
            {schedules.length === 0 ? (
              <div className="scheduleEmpty">등록된 스케줄이 없습니다.</div>
            ) : (
              schedules.map((s) => (
                <div key={s.id} className="scheduleRow">
                  <select value={s.mode} onChange={onScheduleChange(s.id, "mode")}>
                    <option value="PATROL">PATROL</option>
                    <option value="RETURN">RETURN</option>
                    <option value="STOP">STOP</option>
                  </select>
                  <input
                    type="datetime-local"
                    value={s.time}
                    onChange={onScheduleChange(s.id, "time")}
                  />
                  <button
                    type="button"
                    className="scheduleRemove"
                    onClick={() => removeSchedule(s.id)}
                  >
                    삭제
                  </button>
                </div>
              ))
            )}
          </div>
          <button type="button" className="scheduleAdd" onClick={addSchedule}>
            + 스케줄 추가
          </button>
          <div className="detailHint">해당 로봇의 모든 스케줄을 수정할 수 있습니다.</div>
        </div>
      </div>
    </div>
  );
}
