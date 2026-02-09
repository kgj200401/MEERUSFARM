import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Droplets, Beaker, Thermometer, Wind } from "lucide-react";

function DualRange({
  label,
  minLimit,
  maxLimit,
  step,
  valueMin,
  valueMax,
  onChange,
  color,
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
    <div className="robotSettingsRange">
      <div className="robotSettingsRangeTop">
        <span>{label}</span>
        <span className="robotSettingsRangeValue">
          {valueMin} ~ {valueMax}
        </span>
      </div>
      <div className="envDualSlider robotRange" style={{ "--range-color": color }}>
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
      <div className="robotSettingsRangeHint">
        <span>{minLimit}</span>
        <span>{maxLimit}</span>
      </div>
    </div>
  );
}

export default function RobotSettings() {
  const navigate = useNavigate();
  const [wateringRange, setWateringRange] = useState([60, 70]);
  const [phRange, setPhRange] = useState([5.5, 6.0]);
  const [tempRange, setTempRange] = useState([15, 20]);
  const [humidRange, setHumidRange] = useState([60, 70]);

  const items = [
    {
      key: "watering",
      title: "자동 물주기",
      desc: "토양 습도가 낮을 때 자동으로 물을 공급합니다",
      Icon: Droplets,
      tone: "blue",
      rangeLabel: "토양 습도 기준 ( % )",
      range: wateringRange,
      setRange: setWateringRange,
      rangeMin: 0,
      rangeMax: 100,
      step: 1,
      color: "#4f6ef7",
    },
    {
      key: "nutrient",
      title: "자동 양액 조절",
      desc: "pH 수치에 따라 양액의 양을 자동으로 조절합니다",
      Icon: Beaker,
      tone: "purple",
      rangeLabel: "산도 기준 ( pH )",
      range: phRange,
      setRange: setPhRange,
      rangeMin: 4,
      rangeMax: 11,
      step: 0.1,
      helper: "적정 pH 범위: 5.5 ~ 6.5",
      color: "#7c3aed",
    },
    {
      key: "hvac",
      title: "자동 냉난방",
      desc: "온도에 따라 설정 가능하도록 해줍니다.",
      Icon: Thermometer,
      tone: "orange",
      rangeLabel: "온도 기준 ( ℃ )",
      range: tempRange,
      setRange: setTempRange,
      rangeMin: 0,
      rangeMax: 40,
      step: 1,
      color: "#f97316",
    },
    {
      key: "vent",
      title: "자동 환기",
      desc: "습도가 높을 때 자동으로 환기를 시작합니다",
      Icon: Wind,
      tone: "green",
      rangeLabel: "대기중 습도 기준 ( % )",
      range: humidRange,
      setRange: setHumidRange,
      rangeMin: 0,
      rangeMax: 100,
      step: 1,
      color: "#22c55e",
    },
  ];

  return (
    <div className="robotSettingsPage">
      <div className="robotSettingsHeader">
        <button
          type="button"
          className="robotSettingsBack"
          onClick={() => navigate("/settings")}
          aria-label="Back to settings"
        >
          ←
        </button>
        <div>
          <h2 className="robotSettingsTitle">스마트팜 설정</h2>
          <p className="robotSettingsSub">자동화 및 제어 설정</p>
        </div>
      </div>

      <div className="robotSettingsDivider" />

      <div className="robotSettingsList">
        {items.map((item) => {
          const Icon = item.Icon;
          return (
            <div key={item.key} className="robotSettingsCard">
              <div className="robotSettingsTop">
                <div className={`robotSettingsIcon ${item.tone}`}>
                  <Icon size={20} />
                </div>
                <div className="robotSettingsText">
                  <div className="robotSettingsRowTitle">{item.title}</div>
                  <div className="robotSettingsRowDesc">{item.desc}</div>
                </div>
                <label className="settingsToggle">
                  <input type="checkbox" defaultChecked />
                  <span className="settingsToggleTrack" />
                </label>
              </div>

              <DualRange
                label={item.rangeLabel}
                minLimit={item.rangeMin}
                maxLimit={item.rangeMax}
                step={item.step}
                valueMin={item.range[0]}
                valueMax={item.range[1]}
                onChange={item.setRange}
                color={item.color}
              />

              {item.helper ? (
                <div className="robotSettingsHelper">{item.helper}</div>
              ) : null}
            </div>
          );
        })}
      </div>

      <button type="button" className="robotSettingsSave">
        설정 저장
      </button>
    </div>
  );
}
