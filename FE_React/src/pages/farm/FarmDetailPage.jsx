import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./farmDetail.css";
import { fetchFarm, updateFarm } from "../../lib/dataApi";

export default function FarmDetailPage() {
  const navigate = useNavigate();
  const { farmId } = useParams();

  const [farm, setFarm] = useState(null);
  const [form, setForm] = useState({
    name: "",
    address: "",
    row: 1,
    column: 1,
    floors: 1,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const data = await fetchFarm(farmId);
        if (!mounted) return;
        setFarm(data);
        setForm({
          name: data?.name || "",
          address: data?.address || "",
          row: data?.row || 1,
          column: data?.column || 1,
          floors: data?.floors || 1,
        });
      } catch {
        if (mounted) setFarm(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [farmId]);

  const onChange = (key) => (e) => {
    const value = e.target.type === "number" ? Number(e.target.value) : e.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const onSave = async () => {
    try {
      await updateFarm(farmId, form);
    } catch {
      // no-op: global forbidden modal will handle 403
    }
  };

  if (loading && !farm) {
    return (
      <div className="detailPage">
        <div className="detailCard">데이터를 불러오는 중입니다.</div>
      </div>
    );
  }

  if (!farm) {
    return (
      <div className="detailPage">
        <div className="detailCard">농장 데이터가 없습니다.</div>
      </div>
    );
  }

  const env = farm.environment || {};

  return (
    <div className="detailPage">
      <div className="detailHeader">
        <div>
          <div className="detailTitle">농장 상세</div>
          <div className="detailSub">Farm ID: {farm.farmId || farm.id}</div>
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
              <span>농장 이름</span>
              <input value={form.name} onChange={onChange("name")} />
            </label>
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
              <strong>{env.totalTemperature ?? "-"}°C</strong>
            </div>
            <div className="detailStat">
              <span>습도</span>
              <strong>{env.totalHumidity ?? "-"}%</strong>
            </div>
            <div className="detailStat">
              <span>조도</span>
              <strong>{env.illumination ?? "-"} μmol</strong>
            </div>
            <div className="detailStat">
              <span>pH</span>
              <strong>{env.pH ?? "-"}</strong>
            </div>
            <div className="detailStat">
              <span>NPK</span>
              <strong>{env.NPK ?? "-"}</strong>
            </div>
            <div className="detailStat">
              <span>병해충</span>
              <strong>{env.pest ?? "-"}%</strong>
            </div>
          </div>
          <div className="detailHint">환경 수치는 센서 측정값으로 저장 대상이 아닙니다.</div>
        </div>
      </div>
    </div>
  );
}
