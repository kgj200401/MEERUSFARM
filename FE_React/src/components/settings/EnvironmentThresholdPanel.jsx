import { useState } from "react";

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

/** ✅ 듀얼 슬라이더(최소/최대 둘 다 조절) */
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
        <span className="envValueText">
          {format(valueMin)} ~ {format(valueMax)}
        </span>
      </div>

      <div className="envSliderWrap">
        <span className="envSliderMin">{minLimit}</span>

        <div className="envDualSlider">
          {/* track */}
          <div className="envTrack" />
          {/* selected range */}
          <div
            className="envRange"
            style={{
              left: `${minPct}%`,
              width: `${Math.max(0, maxPct - minPct)}%`,
            }}
          />

          {/* min handle */}
          <input
            className="envSlider envSliderMinHandle"
            type="range"
            min={minLimit}
            max={maxLimit}
            step={step}
            value={valueMin}
            onChange={(e) => setMin(Number(e.target.value))}
          />

          {/* max handle */}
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

export default function EnvironmentThresholdPanel() {
  // ✅ 듀얼 슬라이더 값(초기값: 스샷 느낌)
  const [tempRange, setTempRange] = useState([17, 23]);      // 0~40
  const [humidRange, setHumidRange] = useState([60, 80]);    // 0~100
  const [phRange, setPhRange] = useState([5.5, 6.2]);        // 4~11
  const [lightRange, setLightRange] = useState([500, 600]);  // 400~800

  // NPK
  const [n, setN] = useState(10);
  const [p, setP] = useState(10);
  const [k, setK] = useState(10);

  const onSave = () => {
    alert(
      `저장\n온도:${tempRange[0]}~${tempRange[1]}\n습도:${humidRange[0]}~${humidRange[1]}\n` +
      `pH:${phRange[0]}~${phRange[1]}\n조도:${lightRange[0]}~${lightRange[1]}\nNPK:${n}/${p}/${k}`
    );
  };

  return (
    <div className="envPanel">
      <div className="envHeader">
        <div className="envHeaderIcon">
          <PanelIcon />
        </div>
        <div>
          <h2 className="envTitle">환경 센서 임계치 설정</h2>
          <p className="envSub">센서 값의 기준치를 설정하세요</p>
        </div>
      </div>

      <div className="envBody">
        <DualRangeRow
          label="온도"
          unit="°C"
          minLimit={0}
          maxLimit={40}
          step={1}
          valueMin={tempRange[0]}
          valueMax={tempRange[1]}
          onChange={setTempRange}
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
        />

        <div className="envRow">
          <div className="envRowTop">
            <span className="envLabel">
              NPK <span className="envUnit">(%)</span>
            </span>
          </div>

          <div className="envPills">
            <EditablePill label="질소" value={n} onChange={setN} />
            <EditablePill label="칼륨" value={k} onChange={setK} />
            <EditablePill label="인산" value={p} onChange={setP} />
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
        />

        <button type="button" className="envSave" onClick={onSave}>
          설정 저장
        </button>
      </div>
    </div>
  );
}
