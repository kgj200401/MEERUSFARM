import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./farmDetail.css";

const MOCK_FARMS = [
  {
    id: "F1",
    address: "경상북도 청도군",
    row: 3,
    column: 4,
    floors: 1,
    environment: {
      totalTemperature: 23.5,
      totalHumidity: 66,
      illumination: 580,
      pH: 6.1,
      NPK: 1.6,
      pest: 18,
    },
  },
  {
    id: "F2",
    address: "전라남도 담양군",
    row: 4,
    column: 5,
    floors: 2,
    environment: {
      totalTemperature: 22.2,
      totalHumidity: 70,
      illumination: 610,
      pH: 6.0,
      NPK: 1.5,
      pest: 25,
    },
  },
];

export default function FarmDetailPage() {
  const navigate = useNavigate();
  const { farmId } = useParams();

  const farm = useMemo(
    () => MOCK_FARMS.find((f) => String(f.id) === String(farmId)) || MOCK_FARMS[0],
    [farmId]
  );

  const [form, setForm] = useState(() => ({
    address: farm?.address || "",
    row: farm?.row || 1,
    column: farm?.column || 1,
    floors: farm?.floors || 1,
  }));

  const onChange = (key) => (e) => {
    const value = e.target.type === "number" ? Number(e.target.value) : e.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const onSave = () => {
    // TODO: API 연동 (FarmDetailSerializer 기준)
    console.log("save farm:", farmId, form);
  };

  if (!farm) {
    return (
      <div className="detailPage">
        <div className="detailCard">농장을 찾을 수 없습니다.</div>
      </div>
    );
  }

  return (
    <div className="detailPage">
      <div className="detailHeader">
        <div>
          <div className="detailTitle">농장 상세</div>
          <div className="detailSub">Farm ID: {farm.id}</div>
        </div>
        <div className="detailActions">
          <button type="button" className="detailGhost" onClick={() => navigate(-1)}>
            뒤로가기
          </button>
          <button type="button" className="detailPrimary" onClick={onSave}>
            저장
          </button>
        </div>
      </div>

      <div className="detailGrid">
        <div className="detailCard">
          <div className="detailCardTitle">기본 정보</div>
          <div className="detailForm">
            <label className="detailField">
              <span>주소</span>
              <input value={form.address} onChange={onChange("address")} />
            </label>
            <label className="detailField">
              <span>행(row)</span>
              <input type="number" min="1" value={form.row} onChange={onChange("row")} />
            </label>
            <label className="detailField">
              <span>열(column)</span>
              <input type="number" min="1" value={form.column} onChange={onChange("column")} />
            </label>
            <label className="detailField">
              <span>층(floors)</span>
              <input type="number" min="1" value={form.floors} onChange={onChange("floors")} />
            </label>
          </div>
        </div>

        <div className="detailCard">
          <div className="detailCardTitle">환경 요약</div>
          <div className="detailStats">
            <div className="detailStat">
              <span>온도</span>
              <strong>{farm.environment?.totalTemperature ?? "-"}°C</strong>
            </div>
            <div className="detailStat">
              <span>습도</span>
              <strong>{farm.environment?.totalHumidity ?? "-"}%</strong>
            </div>
            <div className="detailStat">
              <span>조도</span>
              <strong>{farm.environment?.illumination ?? "-"} μmol</strong>
            </div>
            <div className="detailStat">
              <span>pH</span>
              <strong>{farm.environment?.pH ?? "-"}</strong>
            </div>
            <div className="detailStat">
              <span>NPK</span>
              <strong>{farm.environment?.NPK ?? "-"}</strong>
            </div>
            <div className="detailStat">
              <span>병해충</span>
              <strong>{farm.environment?.pest ?? "-"}%</strong>
            </div>
          </div>
          <div className="detailHint">환경 수치는 센서 측정값으로 저장 대상이 아닙니다.</div>
        </div>
      </div>
    </div>
  );
}
