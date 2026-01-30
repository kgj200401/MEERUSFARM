import { useNavigate } from "react-router-dom";
import { Power, Clock, Plus } from "lucide-react";

const TIMES = ["06:00", "12:00", "18:00"];

export default function FarmSettings() {
  const navigate = useNavigate();

  return (
    <div className="farmSettingsPage">
      <div className="farmSettingsHeader">
        <button
          type="button"
          className="farmSettingsBack"
          onClick={() => navigate("/settings")}
          aria-label="Back to settings"
        >
          ←
        </button>
        <div>
          <h2 className="farmSettingsTitle">로봇 설정</h2>
          <p className="farmSettingsSub">자동화 및 제어 설정</p>
        </div>
      </div>

      <div className="farmSettingsDivider" />

      <div className="farmSettingsSection">
        <div className="farmSettingsSectionHeader">
          <div className="farmSettingsIcon green">
            <Power size={20} />
          </div>
          <div>
            <div className="farmSettingsSectionTitle">자동 모드</div>
            <div className="farmSettingsSectionDesc">로봇의 자동 운영 모드를 설정합니다</div>
          </div>
        </div>

        <div className="farmSettingsAutoCard">
          <div>
            <div className="farmSettingsAutoTitle">Auto Mode</div>
            <div className="farmSettingsAutoDesc">자동 모드가 활성화되어 있습니다</div>
          </div>
          <label className="settingsToggle">
            <input type="checkbox" defaultChecked />
            <span className="settingsToggleTrack" />
          </label>
        </div>
      </div>

      <div className="farmSettingsDivider" />

      <div className="farmSettingsSection">
        <div className="farmSettingsSectionHeader">
          <div className="farmSettingsIcon blue">
            <Clock size={20} />
          </div>
          <div>
            <div className="farmSettingsSectionTitle">순찰 주기</div>
            <div className="farmSettingsSectionDesc">
              24시간 타임라인에서 원하는 시간에 순찰을 설정합니다
            </div>
          </div>
        </div>

        <div className="farmSettingsTimeline">
          <div className="farmSettingsTimeRow">
            <span>0:00</span>
            <span>6:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>24:00</span>
          </div>
          <div className="farmSettingsBar">
            <div className="farmSettingsBarFill" />
            <div className="farmSettingsDot" style={{ left: "22%" }} />
            <div className="farmSettingsDot" style={{ left: "50%" }} />
            <div className="farmSettingsDot" style={{ left: "78%" }} />
          </div>
          <div className="farmSettingsSegmentRow">
            <span>야간</span>
            <span>오전</span>
            <span>오후</span>
            <span>저녁</span>
          </div>
        </div>

        <button type="button" className="farmSettingsAdd">
          <Plus size={16} />
          순찰 시간 추가
        </button>

        <div className="farmSettingsTimes">
          <div className="farmSettingsTimesTitle">설정된 순찰 시간 (3개)</div>
          <div className="farmSettingsTimesRow">
            {TIMES.map((t) => (
              <span key={t} className="farmSettingsTimeTag">
                {t} <span className="farmSettingsTimeRemove">×</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      <button type="button" className="farmSettingsSave">
        설정 저장
      </button>
    </div>
  );
}
