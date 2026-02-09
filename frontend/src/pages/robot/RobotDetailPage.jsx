import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./robotdetail.css";
import { ArrowLeft } from "lucide-react";
import {
  fetchRobot,
  fetchRobotSchedules,
  createRobotSchedule,
  deleteRobotSchedule,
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
  const buildDefaultScheduleTime = (repeatType = "DAILY") => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    if (repeatType === "ONCE") {
      const yyyy = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const day = String(now.getDate()).padStart(2, "0");
      return `${yyyy}-${month}-${day}T${hh}:${mm}`;
    }
    return `${hh}:${mm}`;
  };

  const buildDailyDateTime = (timeValue) => {
    const now = new Date();
    const [hh, mm] = timeValue.split(":");
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}T${hh}:${mm}`;
  };

  const [newSchedule, setNewSchedule] = useState({
    mode: "PATROL",
    repeatType: "DAILY",
    time: buildDefaultScheduleTime("DAILY"),
  });

  const schedulePoints = useMemo(() => {
    const toPercent = (value) => {
      if (!value) return null;
      const raw = String(value);
      const match = raw.match(/(\d{2}):(\d{2})/);
      if (!match) return null;
      const hours = Number(match[1]) + Number(match[2]) / 60;
      if (!Number.isFinite(hours)) return null;
      return Math.min(100, Math.max(0, (hours / 24) * 100));
    };
    return schedules
      .map((s) => {
        const pos = toPercent(s.time);
        if (!Number.isFinite(pos)) return null;
        return { pos, mode: s.patrolMode };
      })
      .filter(Boolean);
  }, [schedules]);

  const scheduleModeLabel = (value) => {
    if (value === "PATROL") return "순찰";
    if (value === "INSPECTION") return "정밀순찰";
    return value || "-";
  };

  const scheduleRepeatLabel = (value) => (value === "ONCE" ? "1회" : "매일");

  const formatScheduleTime = (s) => {
    const raw = String(s?.time || "");
    const match = raw.match(/(\d{2}:\d{2})/);
    if (!match) return raw.replace("T", " ").slice(0, 16);
    if (s?.repeatType === "ONCE") {
      return raw.replace("T", " ").slice(0, 16);
    }
    return match[1];
  };

  async function createDefaultSchedules() {
    const defaults = [
      { patrolMode: "PATROL", time: buildDailyDateTime("06:00"), repeatType: "DAILY" },
      { patrolMode: "INSPECTION", time: buildDailyDateTime("12:00"), repeatType: "DAILY" },
      { patrolMode: "PATROL", time: buildDailyDateTime("18:00"), repeatType: "DAILY" },
    ];
    const created = await Promise.all(
      defaults.map((d) =>
        createRobotSchedule(robotId, {
          patrolMode: d.patrolMode,
          time: d.time,
          repeatType: d.repeatType,
        }).then((res) => res?.schedule || d)
      )
    );
    setSchedules(created);
  }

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
        const list = scheduleRes?.schedules || [];
        if (list.length === 0) {
          await createDefaultSchedules();
        } else {
          setSchedules(list);
        }
      } catch {
        if (mounted) setRobot(null);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [robotId]); // eslint-disable-line react-hooks/exhaustive-deps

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
    let timeValue = newSchedule.time;
    if (newSchedule.repeatType === "DAILY") {
      timeValue = buildDailyDateTime(newSchedule.time);
    }
    try {
      const res = await createRobotSchedule(robotId, {
        patrolMode: newSchedule.mode,
        // send local time string 그대로 (datetime-local) to avoid UTC shift
        time: timeValue,
        repeatType: newSchedule.repeatType,
      });
      const added = res?.schedule;
      setSchedules((prev) => [
        ...prev,
        added || { patrolMode: newSchedule.mode, time: timeValue, repeatType: newSchedule.repeatType },
      ]);
      setNewSchedule({
        mode: "PATROL",
        repeatType: "DAILY",
        time: buildDefaultScheduleTime("DAILY"),
      });
    } catch {
      // noop
    }
  };

  const onResetSchedules = async () => {
    try {
      const existing = schedules.map((s) => s.scheduleId || s.id).filter(Boolean);
      await Promise.all(existing.map((id) => deleteRobotSchedule(robotId, id)));
    } catch {
      // ignore delete failures
    }
    await createDefaultSchedules();
  };

  const onDeleteSchedule = async (scheduleId) => {
    try {
      await deleteRobotSchedule(robotId, scheduleId);
      setSchedules((prev) => prev.filter((s) => (s.scheduleId || s.id) !== scheduleId));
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
        <div className="detailTitleRow">
          <button
            type="button"
            className="detailBackBtn"
            onClick={() => navigate(-1)}
            aria-label="뒤로가기"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="detailTitle">로봇 상세</div>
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
              <span>현재 작업 상태</span>
              <input value={robot.status || "-"} readOnly />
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
              <span>배터리 상태 (%)</span>
              <input value={Number.isFinite(robot.battery) ? robot.battery : "-"} readOnly />
            </label>
            <label className="detailField">
              <span>시리얼 넘버</span>
              <input value={form.sn} readOnly />
            </label>
            <label className="detailField">
              <span>모드 변경</span>
              <div className="modeToggle">
                <button
                  type="button"
                  className="modeToggleBtn active"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      mode: prev.mode === "Auto" ? "Manual" : "Auto",
                    }))
                  }
                >
                  {form.mode === "Auto" ? "자동 모드" : "수동 모드"}
                </button>
              </div>
            </label>
          </div>
          <div className="detailCardActions">
            <button type="button" className="detailDanger" onClick={onDelete}>
              삭제
            </button>
            <button type="button" className="detailPrimary" onClick={onSave}>
              저장
            </button>
          </div>
        </div>

        <div className="detailCard">
          <div className="detailCardTitleRow">
            <div className="detailCardTitle">스케줄</div>
            <button type="button" className="rdScheduleResetBtn" onClick={onResetSchedules}>
              스케줄 초기화
            </button>
          </div>

          <div className="rdTimeline">
            <div className="rdTimelineAxis">
              {["0:00", "6:00", "12:00", "18:00", "24:00"].map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            <div className="rdTimelineBar">
              <div className="rdTimelineGrid" />
              {schedulePoints.map((p, idx) => (
                <span
                  key={`${p.pos}-${idx}`}
                  className={`rdTimelineDot ${p.mode === "INSPECTION" ? "inspection" : "patrol"}`}
                  style={{ left: `${p.pos}%` }}
                />
              ))}
            </div>
            <div className="rdTimelineSlots">
              <span>야간</span>
              <span>오전</span>
              <span>오후</span>
              <span>저녁</span>
            </div>
          </div>

          <div className="rdScheduleAdd">
            <div className="rdScheduleRepeat">
              <button
                type="button"
                className="rdScheduleRepeatBtn active"
                onClick={() =>
                  setNewSchedule((prev) => {
                    const nextType = prev.repeatType === "DAILY" ? "ONCE" : "DAILY";
                    return {
                      ...prev,
                      repeatType: nextType,
                      time: buildDefaultScheduleTime(nextType),
                    };
                  })
                }
              >
                {newSchedule.repeatType === "DAILY" ? "매일 반복" : "1회 예약"}
              </button>
            </div>
            <div className="rdScheduleAddRow">
              <select
                value={newSchedule.mode}
                onChange={(e) => setNewSchedule((prev) => ({ ...prev, mode: e.target.value }))}
              >
                <option value="PATROL">순찰</option>
                <option value="INSPECTION">정밀순찰</option>
              </select>
              {newSchedule.repeatType === "DAILY" ? (
                <input
                  type="time"
                  value={newSchedule.time}
                  onChange={(e) => setNewSchedule((prev) => ({ ...prev, time: e.target.value }))}
                />
              ) : (
                <input
                  type="datetime-local"
                  value={newSchedule.time}
                  onChange={(e) => setNewSchedule((prev) => ({ ...prev, time: e.target.value }))}
                />
              )}
              <button type="button" onClick={addSchedule}>
                추가
              </button>
            </div>
          </div>

          <div className="rdScheduleList">
            {schedules.length === 0 ? (
              <div className="rdEmpty">등록된 스케줄 데이터가 없습니다.</div>
            ) : (
              schedules.map((s) => (
                <div key={s.scheduleId || s.id} className="rdScheduleItem">
                  <div className="rdScheduleMain">{scheduleModeLabel(s.patrolMode)}</div>
                  <div className="rdScheduleSub">
                    {scheduleRepeatLabel(s.repeatType)}  {formatScheduleTime(s)}
                  </div>
                  <button
                    type="button"
                    className="rdScheduleDelete"
                    onClick={() => onDeleteSchedule(s.scheduleId || s.id)}
                  >
                    삭제
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
