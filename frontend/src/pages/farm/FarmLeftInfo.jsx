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
  { key: "severity", title: "병해충", unit: "%", activeClass: "mPurple", Icon: Bug, iconTone: "tonePurple" },
  { key: "temp", title: "온도", unit: "C", activeClass: "mRed", Icon: Thermometer, iconTone: "toneRed" },
  { key: "humid", title: "습도", unit: "%", activeClass: "mBlue", Icon: Droplets, iconTone: "toneBlue" },
  { key: "npk", title: "NPK", unit: "%", activeClass: "mOrange", Icon: TestTubes, iconTone: "toneOrange" },
  { key: "ph", title: "산도", unit: "pH", activeClass: "mGreen", Icon: Leaf, iconTone: "toneGreen" },
  { key: "light", title: "조도", unit: "\u00B5mol", activeClass: "mYellow", Icon: Sun, iconTone: "toneYellow" },
];

function fmtNumber(value, digits = 1) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "-";
  return num.toFixed(digits);
}

function fmtRange(metricKey, range) {
  if (!range || range.min === null || range.max === null) return "-";
  const min = Number(range.min);
  const max = Number(range.max);
  if (!Number.isFinite(min) || !Number.isFinite(max)) return "-";
  if (metricKey === "light") {
    return `${Math.round(min)}~${Math.round(max)}`;
  }
  return `${min.toFixed(1)}~${max.toFixed(1)}`;
}

function fmtNpkRatio(obj) {
  if (!obj) return "-";
  const fmt = (val) => {
    if (val === null || val === undefined) return "00";
    const safe = Math.max(0, Math.min(99, Math.round(Number(val))));
    return String(safe).padStart(2, "0");
  };
  return `${fmt(obj.n)}:${fmt(obj.p)}:${fmt(obj.k)}`;
}

export default function FarmLeftInfo({
  metricKey,
  onSelectMetric,
  valueModel,
  robotActive,
  onToggleRobot,
}) {
  const mode = valueModel?.mode || "RANGE";
  const range = valueModel?.range || null;
  const single = valueModel?.single || null;

  const displayValue = (metric) => {
    if (metric.key === "npk") {
      if (mode === "SINGLE") return fmtNpkRatio(single?.npkObj ?? single?.npk);
      return fmtNpkRatio(valueModel?.npkRatio);
    }

    if (mode === "SINGLE") {
      if (metric.key === "temp") return fmtNumber(single?.temp);
      if (metric.key === "humid") return fmtNumber(single?.humid);
      if (metric.key === "ph") return fmtNumber(single?.ph);
      if (metric.key === "light") return Math.round(Number(single?.light ?? 0)).toString();
      if (metric.key === "severity") return fmtNumber(single?.severity ?? single?.pest);
      return "-";
    }

    return fmtRange(metric.key, range?.[metric.key]);
  };

  const metricLabel = (metric) => {
    if (!metric?.unit) return metric?.title || "";
    return `${metric.title} (${metric.unit})`;
  };

  return (
    <div className="farmLeftInfo">
      <div className="metricCards">
        {METRICS.map((metric) => (
          <button
            key={metric.key}
            className={`metricCard ${metricKey === metric.key ? `active ${metric.activeClass}` : ""}`}
            onClick={() => onSelectMetric(metric.key)}
          >
            <div className={`metricIcon ${metric.iconTone}`}>
              <metric.Icon size={22} />
            </div>
            <div className="metricText">
              <div className="metricTitle">{metricLabel(metric)}</div>
              <div className="metricValue">
                {displayValue(metric)}
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="leftDivider" />

      <button
        type="button"
        className={`robotLocationCard ${robotActive ? "active" : ""}`}
        onClick={() => onToggleRobot?.()}
      >
        <div className="robotLocationIcon">
          <LocateFixed size={24} />
        </div>
        <div className="robotLocationText">
          <div className="robotLocationLabel">실시간</div>
          <div className="robotLocationTitle">로봇 위치</div>
        </div>
      </button>
    </div>
  );
}
