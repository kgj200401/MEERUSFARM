import { useNavigate } from "react-router-dom";
import { Battery, TriangleAlert, Thermometer, Droplets, Droplet } from "lucide-react";

const ALERT_ITEMS = [
  {
    key: "battery",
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
    key: "temp",
    title: "온도 위험",
    desc: "설정한 온도 임계치를 벗어나면 알림",
    Icon: Thermometer,
    tone: "orange",
    defaultOn: true,
  },
  {
    key: "humid",
    title: "습도 위험",
    desc: "설정한 습도 임계치를 벗어나면 알림",
    Icon: Droplets,
    tone: "blue",
    defaultOn: true,
  },
  {
    key: "soil",
    title: "토양 수분 부족",
    desc: "토양 수분이 기준치 이하로 떨어지면 알림",
    Icon: Droplet,
    tone: "teal",
    defaultOn: false,
  },
];

export default function AlertsSettings() {
  const navigate = useNavigate();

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
                <input type="checkbox" defaultChecked={item.defaultOn} />
                <span className="settingsToggleTrack" />
              </label>
            </div>
          );
        })}
      </div>

      <button type="button" className="alertsSave">
        설정 저장
      </button>
    </div>
  );
}
