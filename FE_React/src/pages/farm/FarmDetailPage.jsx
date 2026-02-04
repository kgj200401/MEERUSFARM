import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import "./farmDetail.css";
import {
  fetchFarm,
  fetchFarmSetting,
  updateFarm,
  updateFarmSetting,
  deleteFarm,
  createSector,
} from "../../lib/dataApi";
import { rowLabelFromNumber } from "../../lib/farmUtils";

export default function FarmDetailPage() {
  const navigate = useNavigate();
  const { farmId } = useParams();

  const [farm, setFarm] = useState(null);
  const [setting, setSetting] = useState(null);
  const [form, setForm] = useState({
    name: "",
    address: "",
    row: 1,
    column: 1,
    floors: 1,
  });
  const [settingForm, setSettingForm] = useState({
    soilTemperatureTarget: "",
    soilHumidityTarget: "",
    temperatureTarget: "",
    humidityTarget: "",
    illuminationTarget: "",
    phTarget: "",
    npkN: "",
    npkP: "",
    npkK: "",
    autoWatering: false,
    autoHvac: false,
    autoVentilation: false,
    autoNutrient: false,
  });
  const [loading, setLoading] = useState(false);
  const [sectorForm, setSectorForm] = useState({ row: "", col: "" });
  const [sectorSaving, setSectorSaving] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const data = await fetchFarm(farmId);
        const settingData = await fetchFarmSetting(farmId);
        if (!mounted) return;
        setFarm(data);
        setSetting(settingData);
        setForm({
          name: data?.name || "",
          address: data?.address || "",
          row: data?.row || 1,
          column: data?.column || 1,
          floors: data?.floors || 1,
        });
        setSettingForm({
          soilTemperatureTarget: settingData?.soil_temperature_threshold?.target ?? 0,
          soilHumidityTarget: settingData?.soil_humidity_threshold?.target ?? 0,
          temperatureTarget: settingData?.temperature_threshold?.target ?? 0,
          humidityTarget: settingData?.humidity_threshold?.target ?? 0,
          illuminationTarget: settingData?.illumination_threshold?.target ?? 0,
          phTarget: settingData?.ph_threshold?.target ?? 0,
          npkN: settingData?.npk_threshold?.N ?? settingData?.npk_threshold?.n ?? 0,
          npkP: settingData?.npk_threshold?.P ?? settingData?.npk_threshold?.p ?? 0,
          npkK: settingData?.npk_threshold?.K ?? settingData?.npk_threshold?.k ?? 0,
          autoWatering: !!settingData?.auto_watering,
          autoHvac: !!settingData?.auto_hvac,
          autoVentilation: !!settingData?.auto_ventilation,
          autoNutrient: !!settingData?.auto_nutrient_control,
        });
      } catch {
        if (mounted) {
          setFarm(null);
          setSetting(null);
        }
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

  const onSettingChange = (key) => (e) => {
    const { type, value, checked } = e.target;
    const next = type === "checkbox" ? checked : value;
    setSettingForm((prev) => ({ ...prev, [key]: next }));
  };

  const onSectorChange = (key) => (e) => {
    setSectorForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const toNum = (value) => {
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
  };

  const onSave = async () => {
    try {
      await updateFarm(farmId, form);
      const tempTarget = toNum(settingForm.temperatureTarget);
      const humidTarget = toNum(settingForm.humidityTarget);
      const illumTarget = toNum(settingForm.illuminationTarget);
      const phTarget = toNum(settingForm.phTarget);
      const soilTempTarget = toNum(settingForm.soilTemperatureTarget);
      const soilHumidTarget = toNum(settingForm.soilHumidityTarget);
      const npkN = toNum(settingForm.npkN);
      const npkP = toNum(settingForm.npkP);
      const npkK = toNum(settingForm.npkK);

      const payload = {
        auto_watering: settingForm.autoWatering,
        auto_hvac: settingForm.autoHvac,
        auto_ventilation: settingForm.autoVentilation,
        auto_nutrient_control: settingForm.autoNutrient,
        soil_humidity_threshold:
          soilHumidTarget === null ? setting?.soil_humidity_threshold || {} : { target: soilHumidTarget },
        soil_temperature_threshold:
          soilTempTarget === null ? setting?.soil_temperature_threshold || {} : { target: soilTempTarget },
        temperature_threshold:
          tempTarget === null ? setting?.temperature_threshold || {} : { target: tempTarget },
        humidity_threshold:
          humidTarget === null ? setting?.humidity_threshold || {} : { target: humidTarget },
        illumination_threshold:
          illumTarget === null ? setting?.illumination_threshold || {} : { target: illumTarget },
        ph_threshold: phTarget === null ? setting?.ph_threshold || {} : { target: phTarget },
        npk_threshold:
          npkN === null && npkP === null && npkK === null
            ? setting?.npk_threshold || {}
            : {
                N: npkN,
                P: npkP,
                K: npkK,
              },
      };
      await updateFarmSetting(farmId, payload);
    } catch {
      // no-op: global forbidden modal will handle 403
    }
  };

  const onAddSector = async () => {
    if (!farmId || sectorSaving) return;
    const rowNum = Number(sectorForm.row);
    const colNum = Number(sectorForm.col);
    if (!Number.isFinite(rowNum) || rowNum <= 0) return;
    if (!Number.isFinite(colNum) || colNum <= 0) return;
    setSectorSaving(true);
    try {
      const rowLabel = rowLabelFromNumber(rowNum) || String(rowNum);
      const name = `${rowLabel}${colNum}`;
      await createSector(farmId, { name, row: rowNum, col: colNum });
      setSectorForm({ row: "", col: "" });
    } finally {
      setSectorSaving(false);
    }
  };

  const onDelete = async () => {
    if (!window.confirm("이 농장을 삭제할까요? 관련 섹터/데이터가 함께 삭제됩니다.")) return;
    try {
      await deleteFarm(farmId);
      navigate("/farm");
    } catch {
      // no-op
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
  const npkText = (() => {
    const value = env.NPK;
    if (value === null || value === undefined) return "-";
    if (typeof value === "number") return value.toFixed(1);
    if (typeof value === "object") {
      const n = value.N ?? value.n;
      const p = value.P ?? value.p;
      const k = value.K ?? value.k;
      const parts = [n, p, k].map((v) =>
        typeof v === "number" ? v.toFixed(1) : "-"
      );
      return parts.join(":");
    }
    return "-";
  })();

  return (
    <div className="detailPage">
      <div className="detailHeader">
        <div className="detailTitleRow">
          <button
            type="button"
            className="detailBackBtn"
            onClick={() => navigate(-1)}
            aria-label="뒤로가기"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="detailTitle">농장 상세</div>
        </div>
      </div>

      <div className="detailGrid">
        <div className="detailLeftCol">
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
            <div className="detailCardActions">
              <button type="button" className="detailDanger" onClick={onDelete}>
                삭제
              </button>
              <button type="button" className="detailPrimary" onClick={onSave}>
                저장
              </button>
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
                <strong>{npkText}</strong>
              </div>
              <div className="detailStat">
                <span>병해충</span>
                <strong>{env.pest ?? "-"}%</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="detailRightCol">
          <div className="detailCard detailSettingsCard">
            <div className="detailCardTitle">팜 셋팅</div>
            <div className="detailSettingsGroup">
              <div className="detailSettingsGrid">
                <label className="detailField">
                  <span>온도</span>
                  <input
                    type="number"
                    value={settingForm.temperatureTarget}
                    onChange={onSettingChange("temperatureTarget")}
                  />
                </label>
                <label className="detailField">
                  <span>습도</span>
                  <input
                    type="number"
                    value={settingForm.humidityTarget}
                    onChange={onSettingChange("humidityTarget")}
                  />
                </label>
                <label className="detailField">
                  <span>조도</span>
                  <input
                    type="number"
                    value={settingForm.illuminationTarget}
                    onChange={onSettingChange("illuminationTarget")}
                  />
                </label>
                <label className="detailField">
                  <span>토양 온도</span>
                  <input
                    type="number"
                    value={settingForm.soilTemperatureTarget}
                    onChange={onSettingChange("soilTemperatureTarget")}
                  />
                </label>
                <label className="detailField">
                  <span>토양 습도</span>
                  <input
                    type="number"
                    value={settingForm.soilHumidityTarget}
                    onChange={onSettingChange("soilHumidityTarget")}
                  />
                </label>
                <label className="detailField">
                  <span>pH</span>
                  <input type="number" value={settingForm.phTarget} onChange={onSettingChange("phTarget")} />
                </label>
                <label className="detailField">
                  <span>N</span>
                  <input type="number" value={settingForm.npkN} onChange={onSettingChange("npkN")} />
                </label>
                <label className="detailField">
                  <span>P</span>
                  <input type="number" value={settingForm.npkP} onChange={onSettingChange("npkP")} />
                </label>
                <label className="detailField">
                  <span>K</span>
                  <input type="number" value={settingForm.npkK} onChange={onSettingChange("npkK")} />
                </label>
              </div>
              <div className="detailSettingsSaveRow">
                <button type="button" className="detailPrimary" onClick={onSave}>
                  팜 셋팅 저장
                </button>
              </div>
            </div>
            <div className="detailSettingsGroup autoControl">
              <div className="detailSettingsTitle">자동 제어</div>
              <div className="detailToggleRow toneBlue">
                <span>수동 물주기</span>
                <label className="settingsToggle">
                  <input
                    type="checkbox"
                    checked={settingForm.autoWatering}
                    onChange={onSettingChange("autoWatering")}
                  />
                  <span className="settingsToggleTrack" />
                </label>
              </div>
              <div className="detailToggleRow toneOrange">
                <span>냉난방</span>
                <label className="settingsToggle">
                  <input
                    type="checkbox"
                    checked={settingForm.autoHvac}
                    onChange={onSettingChange("autoHvac")}
                  />
                  <span className="settingsToggleTrack" />
                </label>
              </div>
              <div className="detailToggleRow toneGreen">
                <span>환기</span>
                <label className="settingsToggle">
                  <input
                    type="checkbox"
                    checked={settingForm.autoVentilation}
                    onChange={onSettingChange("autoVentilation")}
                  />
                  <span className="settingsToggleTrack" />
                </label>
              </div>
              <div className="detailToggleRow tonePurple">
                <span>양분 공급</span>
                <label className="settingsToggle">
                  <input
                    type="checkbox"
                    checked={settingForm.autoNutrient}
                    onChange={onSettingChange("autoNutrient")}
                  />
                  <span className="settingsToggleTrack" />
                </label>
              </div>
            </div>
            <div className="detailSettingsGroup">
              <div className="detailSettingsTitle">섹터 추가</div>
              <div className="detailSectorAddRow">
                <div className="detailSectorPair">
                  <span className="detailSectorLabel">행</span>
                  <input type="number" min="1" value={sectorForm.row} onChange={onSectorChange("row")} />
                </div>
                <div className="detailSectorPair">
                  <span className="detailSectorLabel">열</span>
                  <input type="number" min="1" value={sectorForm.col} onChange={onSectorChange("col")} />
                </div>
                <button type="button" className="detailPrimary" onClick={onAddSector} disabled={sectorSaving}>
                  추가
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
