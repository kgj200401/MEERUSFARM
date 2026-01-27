import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./robotDetail.css";

const MOCK_FARMS = [
  { id: "F1", name: "Farm 1" },
  { id: "F2", name: "Farm 2" },
];

const MOCK_ROBOTS = [
  {
    id: "R1",
    name: "로봇 1",
    farmId: "F1",
    mode: "Auto",
  },
  {
    id: "R2",
    name: "로봇 2",
    farmId: "F2",
    mode: "Manual",
  },
];

const MOCK_SCHEDULES = {
  R1: [
    { id: "S1", mode: "PATROL", time: "2026-01-27T09:30" },
    { id: "S2", mode: "RETURN", time: "2026-01-27T13:30" },
  ],
  R2: [
    { id: "S3", mode: "PATROL", time: "2026-01-27T10:00" },
  ],
};

function makeId() {
  return `S-${Math.random().toString(36).slice(2, 8)}`;
}

export default function RobotDetailPage() {
  const navigate = useNavigate();
  const { robotId } = useParams();

  const robot = useMemo(
    () => MOCK_ROBOTS.find((r) => String(r.id) === String(robotId)) || MOCK_ROBOTS[0],
    [robotId]
  );

  const [form, setForm] = useState(() => ({
    name: robot?.name || "",
    farmId: robot?.farmId || "",
    mode: robot?.mode || "Auto",
  }));

  const [schedules, setSchedules] = useState(() => {
    const list = MOCK_SCHEDULES[robot?.id] || [];
    return list.map((s) => ({ ...s }));
  });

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
    // TODO: API 연동
    // robot: { name, farmId, mode }
    // schedules: [{ id, mode, time }]
    console.log("save robot:", robotId, form, schedules);
  };

  if (!robot) {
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
          <div className="detailSub">Robot ID: {robot.id}</div>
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
                {MOCK_FARMS.map((f) => (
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
