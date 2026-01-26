import { Outlet, useLocation } from "react-router-dom";
import SettingsMenu from "../components/settings/SettingsMenu";
import "./Settings.css";


export default function Settings() {
  const { pathname } = useLocation();

  // ✅ /settings 일 때만 왼쪽 메뉴를 보여줌
  const isIndex =
    pathname === "/settings" || pathname === "/settings/";

  return (
    <div className="settingsPage">
      <div className="settingsCard">
        <div className={`settingsGrid ${isIndex ? "" : "isSingle"}`}>
          {isIndex ? <SettingsMenu /> : null}

          <div className={`settingsRight ${isIndex ? "" : "isSingle"}`}>
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
