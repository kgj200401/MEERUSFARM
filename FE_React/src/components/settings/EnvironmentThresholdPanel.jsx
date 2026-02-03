import { useEffect, useMemo, useState } from "react";
import { api } from "../../lib/api";
import "../../pages/Settings.css";
import { Bell } from "lucide-react";

function PanelIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M7 7h10v2H7V7Zm0 8h10v2H7v-2Zm-4-4h18v2H3v-2Z"
      />
    </svg>
  );
}

/** ✅ NPK 입력용(이전 답변 그대로) */
function EditablePill({ label, value, onChange, min = 0, max = 100 }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));

  const commit = () => {
    const num = Number(draft);
    if (Number.isNaN(num)) {
      setDraft(String(value));
      setEditing(false);
      return;
    }
    const clamped = Math.min(max, Math.max(min, num));
    onChange(clamped);
    setDraft(String(clamped));
    setEditing(false);
  };

  const cancel = () => {
    setDraft(String(value));
    setEditing(false);
  };

  return (
    <div className="envPill envPillEditable">
      <span className="envPillLabel">{label} :</span>

      {!editing ? (
        <button
          type="button"
          className="envPillValueBtn"
          onClick={() => {
            setDraft(String(value));
            setEditing(true);
          }}
        >
          {value}
        </button>
      ) : (
        <input
          className="envPillInput"
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") cancel();
          }}
          autoFocus
        />
      )}
    </div>
  );
}

/** ✅ 듀얼 슬라이더(최소/최대 조절) */
function DualRangeRow({
  label,
  unit,
  minLimit,
  maxLimit,
  step = 1,
  valueMin,
  valueMax,
  onChange,
  format = (v) => v,
  toggleChecked,
  onToggle,
  toggleDisabled = false,
}) {
  const minPct = ((valueMin - minLimit) / (maxLimit - minLimit)) * 100;
  const maxPct = ((valueMax - minLimit) / (maxLimit - minLimit)) * 100;

  const setMin = (nextMin) => {
    const nm = Math.min(nextMin, valueMax - step);
    onChange([nm, valueMax]);
  };

  const setMax = (nextMax) => {
    const nx = Math.max(nextMax, valueMin + step);
    onChange([valueMin, nx]);
  };

  return (
    <div className="envRow">
      <div className="envRowTop">
        <span className="envLabel">
          {label} {unit ? <span className="envUnit">({unit})</span> : null}
        </span>
        <div className="envRowRight">
          <span className="envValueText">
            {format(valueMin)} ~ {format(valueMax)}
          </span>
          {onToggle ? (
            <label className={`envToggle ${toggleDisabled ? "isDisabled" : ""}`}>
              <input
                type="checkbox"
                checked={!!toggleChecked}
                onChange={() => onToggle(!toggleChecked)}
                disabled={toggleDisabled}
              />
              <span className="envToggleTrack" />
            </label>
          ) : null}
        </div>
      </div>

      <div className="envSliderWrap">
        <span className="envSliderMin">{minLimit}</span>

        <div className="envDualSlider">
          <div className="envTrack" />
          <div
            className="envRange"
            style={{
              left: `${minPct}%`,
              width: `${Math.max(0, maxPct - minPct)}%`,
            }}
          />

          <input
            className="envSlider envSliderMinHandle"
            type="range"
            min={minLimit}
            max={maxLimit}
            step={step}
            value={valueMin}
            onChange={(e) => setMin(Number(e.target.value))}
          />

          <input
            className="envSlider envSliderMaxHandle"
            type="range"
            min={minLimit}
            max={maxLimit}
            step={step}
            value={valueMax}
            onChange={(e) => setMax(Number(e.target.value))}
          />
        </div>

        <span className="envSliderMax">{maxLimit}</span>
      </div>
    </div>
  );
}

export default function EnvironmentThresholdPanel({ variant }) {
  // ✅ 최소/최대 기준
  const [tempRange, setTempRange] = useState([20, 25]);      // 0~40
  const [humidRange, setHumidRange] = useState([40, 60]);    // 0~100
  const [phRange, setPhRange] = useState([7.5, 8.5]);        // 4~11
  const [lightRange, setLightRange] = useState([500, 600]);  // 400~800

  // NPK
  const [n, setN] = useState(59.5);
  const [p, setP] = useState(14.3);
  const [k, setK] = useState(26.2);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [alarmEnabled, setAlarmEnabled] = useState(true);
  const [alarmTemp, setAlarmTemp] = useState(true);
  const [alarmHumid, setAlarmHumid] = useState(true);
  const [alarmNpk, setAlarmNpk] = useState(true);
  const [alarmPh, setAlarmPh] = useState(true);
  const [alarmLight, setAlarmLight] = useState(true);
  const [alarmObstacle, setAlarmObstacle] = useState(true);
  const [alarmBattery, setAlarmBattery] = useState(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("alarmPrefs");
      if (!raw) return;
      const prefs = JSON.parse(raw);
      if (typeof prefs.enabled === "boolean") setAlarmEnabled(prefs.enabled);
      if (typeof prefs.temp === "boolean") setAlarmTemp(prefs.temp);
      if (typeof prefs.humid === "boolean") setAlarmHumid(prefs.humid);
      if (typeof prefs.npk === "boolean") setAlarmNpk(prefs.npk);
      if (typeof prefs.ph === "boolean") setAlarmPh(prefs.ph);
      if (typeof prefs.light === "boolean") setAlarmLight(prefs.light);
      if (typeof prefs.obstacle === "boolean") setAlarmObstacle(prefs.obstacle);
      if (typeof prefs.battery === "boolean") setAlarmBattery(prefs.battery);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const prefs = {
      enabled: alarmEnabled,
      temp: alarmTemp,
      humid: alarmHumid,
      npk: alarmNpk,
      ph: alarmPh,
      light: alarmLight,
      obstacle: alarmObstacle,
      battery: alarmBattery,
    };
    try {
      localStorage.setItem("alarmPrefs", JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [alarmEnabled, alarmTemp, alarmHumid, alarmNpk, alarmPh, alarmLight, alarmObstacle, alarmBattery]);

  const alarmsDisabled = useMemo(() => !alarmEnabled, [alarmEnabled]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await api.get("/api/me/thresholds/");
        const t = res?.data?.thresholds || {};
        if (!mounted) return;
        const rangeOrDefault = (range, fallbackMin, fallbackMax) => {
          if (!range) return [fallbackMin, fallbackMax];
          if (typeof range.min === "number" && typeof range.max === "number") {
            return [range.min, range.max];
          }
          if (typeof range.mid === "number") {
            const min = range.mid * 0.95;
            const max = range.mid * 1.05;
            return [min, max];
          }
          return [fallbackMin, fallbackMax];
        };
        setTempRange(rangeOrDefault(t.temperature, 20, 25));
        setHumidRange(rangeOrDefault(t.humidity, 40, 60));
        setPhRange(rangeOrDefault(t.ph, 7.5, 8.5));
        setLightRange(rangeOrDefault(t.illumination, 500, 600));
        if (t.npk?.n?.mid) setN(Math.round(t.npk.n.mid));
        if (t.npk?.p?.mid) setP(Math.round(t.npk.p.mid));
        if (t.npk?.k?.mid) setK(Math.round(t.npk.k.mid));
      } catch {
        // keep defaults
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const onSave = () => {
    setConfirmOpen(true);
  };

  const confirmSave = async () => {
    setSaving(true);
    try {
      await api.patch("/api/me/thresholds/", {
        temperature: { min: tempRange[0], max: tempRange[1] },
        humidity: { min: humidRange[0], max: humidRange[1] },
        ph: { min: phRange[0], max: phRange[1] },
        illumination: { min: lightRange[0], max: lightRange[1] },
        npk: { n: Math.round(n), p: Math.round(p), k: Math.round(k) },
      });
      setConfirmOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`envPanel ${variant === "popover" ? "envPanelPopover" : ""}`}>
      {variant === "popover" ? null : (
        <div className="envHeader">
          <div className="envHeaderIcon">
            <PanelIcon />
          </div>
          <div>
            <h2 className="envTitle">환경 센서 임계치 설정</h2>
            <p className="envSub">센서 값의 기준치를 설정하세요</p>
          </div>
        </div>
      )}

      <div className="envBody">
        <div className="envAlertRow">
          <div className="envAlertIcon">
            <Bell size={20} />
          </div>
          <div className="envAlertText">
            <div className="envAlertTitle">알림</div>
            <div className="envAlertDesc">알림 받기</div>
          </div>
          <label className="envToggle">
            <input
              type="checkbox"
              checked={alarmEnabled}
              onChange={() => setAlarmEnabled((v) => !v)}
            />
            <span className="envToggleTrack" />
          </label>
        </div>

        <DualRangeRow
          label="온도"
          unit="°C"
          minLimit={0}
          maxLimit={40}
          step={1}
          valueMin={tempRange[0]}
          valueMax={tempRange[1]}
          onChange={setTempRange}
          toggleChecked={alarmTemp}
          onToggle={setAlarmTemp}
          toggleDisabled={alarmsDisabled}
        />

        <DualRangeRow
          label="습도"
          unit="%"
          minLimit={0}
          maxLimit={100}
          step={1}
          valueMin={humidRange[0]}
          valueMax={humidRange[1]}
          onChange={setHumidRange}
          toggleChecked={alarmHumid}
          onToggle={setAlarmHumid}
          toggleDisabled={alarmsDisabled}
        />

        <div className="envRow">
        <div className="envRowTop">
          <span className="envLabel">
            NPK <span className="envUnit">(%)</span>
          </span>
          <div className="envRowRight">
            <label className={`envToggle ${alarmsDisabled ? "isDisabled" : ""}`}>
              <input
                type="checkbox"
                checked={alarmNpk}
                onChange={() => setAlarmNpk((v) => !v)}
                disabled={alarmsDisabled}
              />
              <span className="envToggleTrack" />
            </label>
          </div>
        </div>

          <div className="envPills">
            <EditablePill label="질소" value={Math.round(n)} onChange={(v) => setN(Math.round(v))} />
            <EditablePill label="칼륨" value={Math.round(k)} onChange={(v) => setK(Math.round(v))} />
            <EditablePill label="인산" value={Math.round(p)} onChange={(v) => setP(Math.round(v))} />
          </div>
        </div>

        <DualRangeRow
          label="산도"
          unit="pH"
          minLimit={4}
          maxLimit={11}
          step={0.1}
          valueMin={phRange[0]}
          valueMax={phRange[1]}
          onChange={setPhRange}
          format={(v) => Number(v).toFixed(1)}
          toggleChecked={alarmPh}
          onToggle={setAlarmPh}
          toggleDisabled={alarmsDisabled}
        />

        <DualRangeRow
          label="조도"
          unit="μmol"
          minLimit={400}
          maxLimit={800}
          step={10}
          valueMin={lightRange[0]}
          valueMax={lightRange[1]}
          onChange={setLightRange}
          toggleChecked={alarmLight}
          onToggle={setAlarmLight}
          toggleDisabled={alarmsDisabled}
        />

        <div className="envRow">
          <div className="envRowTop">
            <span className="envLabel">로봇 알림</span>
            <div className="envRowRight envRowRightWrap">
              <label className={`envToggleGroup ${alarmsDisabled ? "isDisabled" : ""}`}>
                <span className="envToggleLabel">장애물</span>
                <span className={`envToggle ${alarmsDisabled ? "isDisabled" : ""}`}>
                  <input
                    type="checkbox"
                    checked={alarmObstacle}
                    onChange={() => setAlarmObstacle((v) => !v)}
                    disabled={alarmsDisabled}
                  />
                  <span className="envToggleTrack" />
                </span>
              </label>
              <label className={`envToggleGroup ${alarmsDisabled ? "isDisabled" : ""}`}>
                <span className="envToggleLabel">배터리</span>
                <span className={`envToggle ${alarmsDisabled ? "isDisabled" : ""}`}>
                  <input
                    type="checkbox"
                    checked={alarmBattery}
                    onChange={() => setAlarmBattery((v) => !v)}
                    disabled={alarmsDisabled}
                  />
                  <span className="envToggleTrack" />
                </span>
              </label>
            </div>
          </div>
        </div>

        <button type="button" className="envSave" onClick={onSave}>
          설정 저장
        </button>
      </div>

      {confirmOpen && (
        <div className="globalModal">
          <div className="globalModalCard">
            <div className="globalModalTitle">설정 저장</div>
            <div className="globalModalMessage">
              변경된 임계치를 저장할까요? NPK는 저장 시 자동으로 ±5% 범위가 적용됩니다.
            </div>
            <div className="globalModalActions">
              <button
                type="button"
                className="globalModalGhost"
                onClick={() => setConfirmOpen(false)}
                disabled={saving}
              >
                취소
              </button>
              <button
                type="button"
                className="globalModalPrimary"
                onClick={confirmSave}
                disabled={saving}
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
