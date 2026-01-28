import {
  Bug,
  Thermometer,
  Droplets,
  TestTubes,
  Leaf,
  Sun,
  LocateFixed,
} from "lucide-react";

const METRICS = [
  { key: "pest", title: "병해충", unit: "%", activeClass: "mPurple", Icon: Bug, iconTone: "tonePurple" },
  { key: "temp", title: "온도", unit: "°C", activeClass: "mRed", Icon: Thermometer, iconTone: "toneRed" },
  { key: "humid", title: "습도", unit: "%", activeClass: "mBlue", Icon: Droplets, iconTone: "toneBlue" },
  { key: "npk", title: "NPK", unit: "dS/m", activeClass: "mOrange", Icon: TestTubes, iconTone: "toneOrange" },
  { key: "ph", title: "산도", unit: "pH", activeClass: "mGreen", Icon: Leaf, iconTone: "toneGreen" },
  { key: "light", title: "조도", unit: "μmol", activeClass: "mYellow", Icon: Sun, iconTone: "toneYellow" },
];

function fmt(metricKey, v) {
  if (v === null || v === undefined) return "-";
  if (metricKey === "ph" || metricKey === "npk") return Number(v).toFixed(1);
  return String(v);
}

export default function FarmLeftInfo({ metricKey, onSelectMetric, valueModel }) {
  const isEmpty =
    !valueModel ||
    (valueModel.mode === "RANGE" && !valueModel.range) ||
    (valueModel.mode === "SINGLE" && !valueModel.single);

  const getValueText = (k) => {
    if (!valueModel) return "-";

    // 섹터 선택: 단일 값
    if (valueModel.mode === "SINGLE") {
      return fmt(k, valueModel.single?.[k]);
    }

    // 전체: min ~ max
    const mm = valueModel.range?.[k];
    return `${fmt(k, mm?.min)} ~ ${fmt(k, mm?.max)}`;
  };

  return (
    <div className="farmLeft">
      {isEmpty ? <div className="leftEmpty">현재 값이 없습니다.</div> : null}
      <div className="leftStack">
        {METRICS.map((m) => {
          const active = metricKey === m.key;
          const Icon = m.Icon;

          return (
            <button
              key={m.key}
              type="button"
              className={`leftCard ${active ? `isActive ${m.activeClass}` : ""}`}
              onClick={() => onSelectMetric(m.key)}
            >
              <div className={`leftIconCircle ${active ? "isActive" : ""}`}>
                <Icon size={18} className={`leftIcon ${m.iconTone}`} />
              </div>

              <div className="leftText">
                {/* ✅ 이름은 좌측 정렬 */}
                <div className="leftTitleRow">
                  <div className="leftTitle">{m.title}</div>
                </div>

                {/* ✅ 값은 중앙 정렬 */}
                <div className="leftValueCenter">
                  <span className="leftValueText">{getValueText(m.key)}</span>
                  <span className="leftUnit">{m.unit}</span>
                </div>
              </div>
            </button>
          );
        })}

        {/* 로봇 위치 */}
        <button type="button" className="leftCard robotCard">
          <div className="leftIconCircle isActive">
            <LocateFixed size={18} className="leftIcon toneGray" />
          </div>

          <div className="leftText">
            <div className="leftTitleRow">
              <div className="leftTitle">로봇 위치</div>
            </div>
            <div className="leftValueCenter">
              <span className="leftValueText">실시간</span>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
