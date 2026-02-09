import { NavLink } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "../../lib/api";

function IconPlant() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 22a1 1 0 0 1-1-1v-6.1c-3.6-.5-6-2.9-6-6.4V6a1 1 0 0 1 1-1c3.8 0 6.2 2 6.9 5.3.8-3.3 3.2-5.3 7-5.3a1 1 0 0 1 1 1v2.5c0 3.5-2.5 5.9-6 6.4V21a1 1 0 0 1-1 1Z"
      />
    </svg>
  );
}

function IconRobot() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M10 3h4a1 1 0 0 1 1 1v2h2a2 2 0 0 1 2 2v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8a2 2 0 0 1 2-2h2V4a1 1 0 0 1 1-1Z"
      />
    </svg>
  );
}

function IconBell() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 22a2.5 2.5 0 0 0 2.45-2H9.55A2.5 2.5 0 0 0 12 22Zm6-6V11a6 6 0 1 0-12 0v5L4.5 17.5A1 1 0 0 0 5.3 19h13.4a1 1 0 0 0 .8-1.5L18 16Z"
      />
    </svg>
  );
}

function IconUser() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2c-4 0-7.5 2.2-8.5 5.5A1 1 0 0 0 4.5 21h15a1 1 0 0 0 1-1.5C19.5 16.2 16 14 12 14Z"
      />
    </svg>
  );
}

function IconNetwork() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M8 7a4 4 0 0 1 8 0h2a6 6 0 0 0-12 0h2Zm8 10a4 4 0 0 1-8 0H6a6 6 0 0 0 12 0h-2ZM4 12a1 1 0 0 1 1-1h3a1 1 0 0 1 0 2H5a1 1 0 0 1-1-1Zm12 0a1 1 0 0 1 1-1h3a1 1 0 0 1 0 2h-3a1 1 0 0 1-1-1Z"
      />
    </svg>
  );
}

function Chevron() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M9 18a1 1 0 0 1-.7-1.7l4.6-4.6-4.6-4.6A1 1 0 0 1 9.7 5.7l5.3 5.3a1 1 0 0 1 0 1.4l-5.3 5.3A1 1 0 0 1 9 18Z"
      />
    </svg>
  );
}

export default function SettingsMenu() {
  const [alertsOn, setAlertsOn] = useState(true);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await api.get("/api/me/alarms/");
        const all = res?.data?.alarms?.all;
        if (!mounted) return;
        setAlertsOn(typeof all === "boolean" ? all : true);
      } catch {
        if (mounted) setAlertsOn(true);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const onToggleAll = async (next) => {
    setAlertsOn(next);
    try {
      await api.patch("/api/me/alarms/", {
        all: next,
        batteryIssue: next,
        obstacle: next,
        temperatureRisk: next,
        humidityRisk: next,
        soilMoistureLow: next,
      });
    } catch {
      // no-op
    }
  };

  const items = [
    { to: "farm", title: "스마트팜 설정", desc: "스마트팜 기본 설정", icon: <IconPlant /> },
    { to: "robot", title: "로봇 설정", desc: "자동화 및 제어 설정", icon: <IconRobot /> },
    { to: "alerts", title: "알림", desc: "알림 받기", icon: <IconBell />, hasToggle: true },
    { to: "account", title: "계정", desc: "프로필 및 계정 관리", icon: <IconUser /> },
    { to: "provision", title: "스마트팜 및 로봇 생성", desc: "주소 및 섹터 설정", icon: <IconNetwork /> },
  ];

  return (
    <div className="settingsLeft">
      <div className="settingsLeftInner">
        {items.map((it) => (
          <NavLink
            key={it.to}
            to={it.to}
            end
            className={({ isActive }) => `settingsItem ${isActive ? "isActive" : ""}`}
          >
            <span className="settingsItemIcon">{it.icon}</span>

            <span className="settingsItemText">
              <span className="settingsItemTitle">{it.title}</span>
              <span className="settingsItemDesc">{it.desc}</span>
            </span>

            <span className="settingsItemRight">
              {it.hasToggle ? (
                <label
                  className="settingsToggle"
                  onClick={(e) => {
                    e.stopPropagation();
                  }}
                >
                  <input
                    type="checkbox"
                    checked={alertsOn}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => onToggleAll(e.target.checked)}
                  />
                  <span className="settingsToggleTrack" />
                </label>
              ) : (
                <span className="settingsChevron" aria-hidden="true">
                  <Chevron />
                </span>
              )}
            </span>
          </NavLink>
        ))}
      </div>
    </div>
  );
}
