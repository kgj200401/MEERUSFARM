import { useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { Battery, TriangleAlert, Thermometer, Droplets, Droplet } from "lucide-react";
import { api } from "../../lib/api";

const ALERT_ITEMS = [
  {
    key: "batteryIssue",
    title: "배터리 이슈",
    desc: "로봇 배터리가 20% 이하로 떨어지면 알림",
    Icon: Battery,
    tone: "yellow",
    defaultOn: true,
  },
  {
    key: "obstacle",
    title: "장애물 발생",
    desc: "로봇이 장애물을 감지하거나 경로가 차단되면 알림",
    Icon: TriangleAlert,
    tone: "red",
    defaultOn: true,
  },
  {
    key: "temperatureRisk",
    title: "온도 위험",
    desc: "설정한 온도 임계치를 벗어나면 알림",
    Icon: Thermometer,
    tone: "orange",
    defaultOn: true,
  },
  {
    key: "humidityRisk",
    title: "습도 위험",
    desc: "설정한 습도 임계치를 벗어나면 알림",
    Icon: Droplets,
    tone: "blue",
    defaultOn: true,
  },
  {
    key: "soilMoistureLow",
    title: "토양 수분 부족",
    desc: "토양 수분이 기준치 이하로 떨어지면 알림",
    Icon: Droplet,
    tone: "teal",
    defaultOn: false,
  },
];

const ALL_KEYS = ALERT_ITEMS.map((i) => i.key);

export default function AlertsSettings() {
  const navigate = useNavigate();
  const [alarms, setAlarms] = useState({
    all: true,
    batteryIssue: true,
    obstacle: true,
    temperatureRisk: true,
    humidityRisk: true,
    soilMoistureLow: false,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await api.get("/api/me/alarms/");
        const data = res?.data?.alarms || {};
        if (!mounted) return;
        const next = {
          all: data.all ?? true,
          batteryIssue: data.batteryIssue ?? true,
          obstacle: data.obstacle ?? true,
          temperatureRisk: data.temperatureRisk ?? true,
          humidityRisk: data.humidityRisk ?? true,
          soilMoistureLow: data.soilMoistureLow ?? false,
        };
        next.all = ALL_KEYS.every((k) => !!next[k]);
        setAlarms(next);
      } catch {
        if (mounted) setAlarms((prev) => ({ ...prev }));
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const onToggle = (key) => (e) => {
    const checked = e.target.checked;
    setAlarms((prev) => {
      const next = { ...prev, [key]: checked };
      next.all = ALL_KEYS.every((k) => !!next[k]);
      return next;
    });
  };

  const onSave = async () => {
    setSaving(true);
    try {
      await api.patch("/api/me/alarms/", {
        all: alarms.all,
        batteryIssue: alarms.batteryIssue,
        obstacle: alarms.obstacle,
        temperatureRisk: alarms.temperatureRisk,
        humidityRisk: alarms.humidityRisk,
        soilMoistureLow: alarms.soilMoistureLow,
      });
    } finally {
      setSaving(false);
    }
  };

  const allLabel = useMemo(() => (alarms.all ? "전체 알림 ON" : "전체 알림 OFF"), [alarms.all]);

  return (
    <div className="alertsPage">
      <div className="alertsHeader">
        <button
          type="button"
          className="alertsBack"
          onClick={() => navigate("/settings")}
          aria-label="Back to settings"
        >
          ←
        </button>
        <div>
          <h2 className="alertsTitle">알림 설정</h2>
          <p className="alertsSub">중요한 이벤트에 대한 알림을 관리합니다</p>
        </div>
      </div>

      <div className="alertsDivider" />

      <div className="alertsList">
        {ALERT_ITEMS.map((item) => {
          const Icon = item.Icon;
          return (
            <div key={item.key} className="alertsRow">
              <div className={`alertsIcon ${item.tone}`}>
                <Icon size={20} />
              </div>

              <div className="alertsText">
                <div className="alertsRowTitle">{item.title}</div>
                <div className="alertsRowDesc">{item.desc}</div>
              </div>

              <label className="settingsToggle">
                <input
                  type="checkbox"
                  checked={!!alarms[item.key]}
                  onChange={onToggle(item.key)}
                />
                <span className="settingsToggleTrack" />
              </label>
            </div>
          );
        })}
      </div>

      <div className="alertsSaveRow">
        <span className="alertsAllState">{allLabel}</span>
        <button type="button" className="alertsSave" onClick={onSave} disabled={saving}>
          설정 저장
        </button>
      </div>
    </div>
  );
}
