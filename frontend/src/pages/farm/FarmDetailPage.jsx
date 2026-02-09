import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import "./farmdetail.css";
import "../settings.css";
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
    soilTemperatureMin: "",
    soilTemperatureMax: "",
    soilHumidityMin: "",
    soilHumidityMax: "",
    temperatureMin: "",
    temperatureMax: "",
    humidityMin: "",
    humidityMax: "",
    illuminationMin: "",
    illuminationMax: "",
    phMin: "",
    phMax: "",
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
        const rangeFrom = (range, fallbackMin, fallbackMax) => {
          if (range && typeof range.min === "number" && typeof range.max === "number") {
            return [range.min, range.max];
          }
          const base = typeof range?.target === "number"
            ? range.target
            : typeof range?.mid === "number"
              ? range.mid
              : null;
          if (typeof base === "number") {
            return [base * 0.95, base * 1.05];
          }
          return [fallbackMin, fallbackMax];
        };
        const [soilTempMin, soilTempMax] = rangeFrom(settingData?.soil_temperature_threshold, 0, 40);
        const [soilHumidMin, soilHumidMax] = rangeFrom(settingData?.soil_humidity_threshold, 0, 100);
        const [tempMin, tempMax] = rangeFrom(settingData?.temperature_threshold, 0, 40);
        const [humidMin, humidMax] = rangeFrom(settingData?.humidity_threshold, 0, 100);
        const [illumMin, illumMax] = rangeFrom(settingData?.illumination_threshold, 100, 10000);
        const [phMin, phMax] = rangeFrom(settingData?.ph_threshold, 4, 11);

        setSettingForm({
          soilTemperatureMin: soilTempMin,
          soilTemperatureMax: soilTempMax,
          soilHumidityMin: soilHumidMin,
          soilHumidityMax: soilHumidMax,
          temperatureMin: tempMin,
          temperatureMax: tempMax,
          humidityMin: humidMin,
          humidityMax: humidMax,
          illuminationMin: illumMin,
          illuminationMax: illumMax,
          phMin,
          phMax,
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
      const tempMin = toNum(settingForm.temperatureMin);
      const tempMax = toNum(settingForm.temperatureMax);
      const humidMin = toNum(settingForm.humidityMin);
      const humidMax = toNum(settingForm.humidityMax);
      const illumMin = toNum(settingForm.illuminationMin);
      const illumMax = toNum(settingForm.illuminationMax);
      const phMin = toNum(settingForm.phMin);
      const phMax = toNum(settingForm.phMax);
      const soilTempMin = toNum(settingForm.soilTemperatureMin);
      const soilTempMax = toNum(settingForm.soilTemperatureMax);
      const soilHumidMin = toNum(settingForm.soilHumidityMin);
      const soilHumidMax = toNum(settingForm.soilHumidityMax);
      const npkN = toNum(settingForm.npkN);
      const npkP = toNum(settingForm.npkP);
      const npkK = toNum(settingForm.npkK);

      const payload = {
        auto_watering: settingForm.autoWatering,
        auto_hvac: settingForm.autoHvac,
        auto_ventilation: settingForm.autoVentilation,
        auto_nutrient_control: settingForm.autoNutrient,
        soil_humidity_threshold:
          soilHumidMin === null || soilHumidMax === null
            ? setting?.soil_humidity_threshold || {}
            : { min: soilHumidMin, max: soilHumidMax },
        soil_temperature_threshold:
          soilTempMin === null || soilTempMax === null
            ? setting?.soil_temperature_threshold || {}
            : { min: soilTempMin, max: soilTempMax },
        temperature_threshold:
          tempMin === null || tempMax === null
            ? setting?.temperature_threshold || {}
            : { min: tempMin, max: tempMax },
        humidity_threshold:
          humidMin === null || humidMax === null
            ? setting?.humidity_threshold || {}
            : { min: humidMin, max: humidMax },
        illumination_threshold:
          illumMin === null || illumMax === null
            ? setting?.illumination_threshold || {}
            : { min: illumMin, max: illumMax },
        ph_threshold:
          phMin === null || phMax === null
            ? setting?.ph_threshold || {}
            : { min: phMin, max: phMax },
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

  const DualRangeRow = ({
    label,
    unit,
    minLimit,
    maxLimit,
    step = 1,
    valueMin,
    valueMax,
    onChange,
    format = (v) => v,
  }) => {
    const minPct = ((valueMin - minLimit) / (maxLimit - minLimit)) * 100;
    const maxPct = ((valueMax - minLimit) / (maxLimit - minLimit)) * 100;

    const setMin = (nextMin) => {
      const nm = Math.min(nextMin, valueMax - step);
      onChange([nm, valueMax]);
    };

    const setMax = (nextMax) => {
      const nx = Math.max(nextMax, valueMin + step);
      onChange([valueMin, nx]);
    };

    return (
      <div className="envRow">
        <div className="envRowTop">
          <span className="envLabel">
            {label} {unit ? <span className="envUnit">({unit})</span> : null}
          </span>
          <div className="envRowRight">
            <span className="envValueText">
              {format(valueMin)} ~ {format(valueMax)}
            </span>
          </div>
        </div>
        <div className="envSliderWrap">
          <span className="envSliderMin">{minLimit}</span>
          <div className="envDualSlider">
            <div className="envTrack" />
            <div
              className="envRange"
              style={{
                left: `${minPct}%`,
                width: `${Math.max(0, maxPct - minPct)}%`,
              }}
            />
            <input
              className="envSlider envSliderMinHandle"
              type="range"
              min={minLimit}
              max={maxLimit}
              step={step}
              value={valueMin}
              onChange={(e) => setMin(Number(e.target.value))}
            />
            <input
              className="envSlider envSliderMaxHandle"
              type="range"
              min={minLimit}
              max={maxLimit}
              step={step}
              value={valueMax}
              onChange={(e) => setMax(Number(e.target.value))}
            />
          </div>
          <span className="envSliderMax">{maxLimit}</span>
        </div>
      </div>
    );
  };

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
            <div className="detailCardTitle">섹터 추가</div>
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

          <div className="detailCard">
            <div className="detailCardTitle">환경 요약</div>
            <div className="detailStats">
              <div className="detailStat">
                <span>온도</span>
                <strong>{env.totalTemperature ?? "-"}C</strong>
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
                <strong>{env.severity ?? "-"}%</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="detailRightCol">
          <div className="detailCard detailSettingsCard">
            <div className="detailCardTitle">팜 셋팅</div>
            <div className="detailSettingsGroup">
              <div className="detailRangeList">
                <DualRangeRow
                  label="온도"
                  unit="C"
                  minLimit={0}
                  maxLimit={40}
                  step={2}
                  valueMin={Number(settingForm.temperatureMin)}
                  valueMax={Number(settingForm.temperatureMax)}
                  onChange={([min, max]) => setSettingForm((prev) => ({ ...prev, temperatureMin: min, temperatureMax: max }))}
                />
                <DualRangeRow
                  label="습도"
                  unit="%"
                  minLimit={0}
                  maxLimit={100}
                  step={2}
                  valueMin={Number(settingForm.humidityMin)}
                  valueMax={Number(settingForm.humidityMax)}
                  onChange={([min, max]) => setSettingForm((prev) => ({ ...prev, humidityMin: min, humidityMax: max }))}
                />
                <DualRangeRow
                  label="조도"
                  unit="μmol"
                  minLimit={100}
                  maxLimit={10000}
                  step={100}
                  valueMin={Number(settingForm.illuminationMin)}
                  valueMax={Number(settingForm.illuminationMax)}
                  onChange={([min, max]) => setSettingForm((prev) => ({ ...prev, illuminationMin: min, illuminationMax: max }))}
                />
                <DualRangeRow
                  label="토양 온도"
                  unit="C"
                  minLimit={0}
                  maxLimit={40}
                  step={2}
                  valueMin={Number(settingForm.soilTemperatureMin)}
                  valueMax={Number(settingForm.soilTemperatureMax)}
                  onChange={([min, max]) => setSettingForm((prev) => ({ ...prev, soilTemperatureMin: min, soilTemperatureMax: max }))}
                />
                <DualRangeRow
                  label="토양 습도"
                  unit="%"
                  minLimit={0}
                  maxLimit={100}
                  step={2}
                  valueMin={Number(settingForm.soilHumidityMin)}
                  valueMax={Number(settingForm.soilHumidityMax)}
                  onChange={([min, max]) => setSettingForm((prev) => ({ ...prev, soilHumidityMin: min, soilHumidityMax: max }))}
                />
                <DualRangeRow
                  label="pH"
                  unit="pH"
                  minLimit={4}
                  maxLimit={11}
                  step={0.2}
                  valueMin={Number(settingForm.phMin)}
                  valueMax={Number(settingForm.phMax)}
                  onChange={([min, max]) => setSettingForm((prev) => ({ ...prev, phMin: min, phMax: max }))}
                  format={(v) => Number(v).toFixed(1)}
                />
              </div>
              <div className="detailNpkGrid">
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
          </div>
        </div>
      </div>
    </div>
  );
}
