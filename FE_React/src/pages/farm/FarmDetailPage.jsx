import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./farmDetail.css";
import { api } from "../../lib/api";

export default function FarmDetailPage() {
  const navigate = useNavigate();
  const { farmId } = useParams();
  const [farm, setFarm] = useState(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    address: "",
    row: 1,
    column: 1,
    floors: 1,
  });

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await api.get(`/api/farms/${farmId}`);
        if (!alive) return;
        const data = res.data || {};
        setFarm(data);
        setForm({
          address: data.address || "",
          row: data.row || 1,
          column: data.column || 1,
          floors: data.floors || 1,
        });
      } catch (err) {
        if (!alive) return;
        setFarm(null);
      } finally {
        if (alive) setLoading(false);
      }
    };
    if (farmId) load();
    return () => { alive = false; };
  }, [farmId]);

  const onChange = (key) => (e) => {
    const value = e.target.type === "number" ? Number(e.target.value) : e.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const onSave = async () => {
    try {
      await api.patch(`/api/farms/${farmId}`, form);
      const res = await api.get(`/api/farms/${farmId}`);
      setFarm(res.data || null);
    } catch (err) {
      console.log("save farm error:", err?.response?.status, err?.response?.data);
    }
  };

  if (!farm && !loading) {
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
          <div className="detailSub">Farm ID: {farm?.farmId ?? farm?.id}</div>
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
              <strong>{farm?.environment?.totalTemperature ?? "-"}°C</strong>
            </div>
            <div className="detailStat">
              <span>습도</span>
              <strong>{farm?.environment?.totalHumidity ?? "-"}%</strong>
            </div>
            <div className="detailStat">
              <span>조도</span>
              <strong>{farm?.environment?.illumination ?? "-"} μmol</strong>
            </div>
            <div className="detailStat">
              <span>pH</span>
              <strong>{farm?.environment?.pH ?? "-"}</strong>
            </div>
            <div className="detailStat">
              <span>NPK</span>
              <strong>{farm?.environment?.NPK ?? "-"}</strong>
            </div>
            <div className="detailStat">
              <span>병해충</span>
              <strong>{farm?.environment?.pest ?? "-"}%</strong>
            </div>
          </div>
          <div className="detailHint">환경 수치는 센서 측정값으로 저장 대상이 아닙니다.</div>
        </div>
      </div>
    </div>
  );
}
