import { useNavigate } from "react-router-dom";
import { MapPin, Bot, Scissors, Plus } from "lucide-react";

export default function ProvisionSettings() {
  const navigate = useNavigate();

  return (
    <div className="provPage">
      <div className="provHeader">
        <button
          type="button"
          className="provBackBtn"
          onClick={() => navigate("/settings")}
          aria-label="Back to settings"
        >
          ←
        </button>
        <div>
          <h2 className="provTitle">농장 및 로봇 설정</h2>
          <p className="provSub">농장 정보와 로봇을 등록하고 섹션을 설정하세요</p>
        </div>
      </div>

      <div className="provDivider" />

      <div className="provSection">
        <div className="provSectionHeader">
          <div className="provIcon provIconGreen">
            <MapPin size={20} />
          </div>
          <div className="provSectionText">
            <div className="provSectionTitle">농장 주소</div>
            <div className="provSectionDesc">농장의 위치를 입력하세요</div>
          </div>
        </div>
        <input
          className="provInput"
          placeholder="예: 경기도 화성시 향남읍 농장로 123"
        />
      </div>

      <div className="provDivider" />

      <div className="provSection">
        <div className="provSectionRow">
          <div className="provSectionHeader">
            <div className="provIcon provIconBlue">
              <Bot size={20} />
            </div>
            <div className="provSectionText">
              <div className="provSectionTitle">로봇 등록</div>
              <div className="provSectionDesc">최소 1대 이상의 로봇을 등록해야 합니다</div>
            </div>
          </div>

          <button type="button" className="provActionBtn provActionBlue">
            <Plus size={16} />
            로봇 추가
          </button>
        </div>

        <div className="provInfoBox">등록된 로봇이 없습니다. 로봇을 추가해주세요.</div>
      </div>

      <div className="provDivider" />

      <div className="provSection">
        <div className="provSectionRow">
          <div className="provSectionHeader">
            <div className="provIcon provIconYellow">
              <Scissors size={20} />
            </div>
            <div className="provSectionText">
              <div className="provSectionTitle">농장 지도 및 섹터 설정</div>
              <div className="provSectionDesc">농장을 섹션별로 나누어 관리하세요</div>
            </div>
          </div>

          <button type="button" className="provActionBtn provActionYellow">
            <Plus size={16} />
            섹터 추가
          </button>
        </div>

        <div className="provMap">
          <img
            src="https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=80"
            alt="farm map"
          />
          <div className="provSector provSectorGreen">섹터 1</div>
          <div className="provSector provSectorBlue">섹터 2</div>
          <div className="provSector provSectorYellow">섹터 3</div>
        </div>

        <div className="provTags">
          <div className="provTagsTitle">등록된 섹션 (3개)</div>
          <div className="provTagRow">
            <span className="provTag provTagGreen">섹터 1</span>
            <span className="provTag provTagBlue">섹터 2</span>
            <span className="provTag provTagYellow">섹터 3</span>
          </div>
        </div>
      </div>

      <button type="button" className="provSave">
        설정 저장
      </button>
    </div>
  );
}
