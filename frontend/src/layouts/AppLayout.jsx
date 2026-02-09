import { Outlet, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import Topbar from "../components/layout/Topbar.jsx";
import GlobalAlert from "../components/common/GlobalAlert.jsx";
import { api } from "../lib/api.js";
import { createFarm, fetchFarms, fetchRobotsByFarm } from "../lib/dataApi.js";
import "../app.css";

export default function AppLayout() {
  const navigate = useNavigate();
  const [forbidden, setForbidden] = useState(null);
  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingRobots, setLoadingRobots] = useState(true);
  const [contentReady, setContentReady] = useState(false);
  const [farms, setFarms] = useState([]);
  const [robots, setRobots] = useState([]);
  const [farmForm, setFarmForm] = useState({
    name: "",
    address: "",
    row: "3",
    column: "3",
    floors: "1",
  });
  const [farmError, setFarmError] = useState("");
  const [robotForm, setRobotForm] = useState({
    name: "",
    serial: "",
    farmId: "",
    mode: "Auto",
  });
  const [robotError, setRobotError] = useState("");
  // ✅ currentUser를 저장해둔 위치에 맞춰 key만 바꾸면 됨
  // 예: "user", "currentUser", "profile" 등 프로젝트마다 다름
  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    const onForbidden = (event) => {
      const message = event?.detail?.message || "접근 권한이 없습니다.";
      setForbidden(message);
    };
    window.addEventListener("app:forbidden", onForbidden);
    return () => window.removeEventListener("app:forbidden", onForbidden);
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadFarms = async () => {
      try {
        const list = await fetchFarms();
        if (!mounted) return;
        const normalized = (list || []).map((f) => ({
          ...f,
          id: f.id ?? f.farmId,
        }));
        setFarms(normalized);
      } catch {
        if (!mounted) return;
        setFarms([]);
      } finally {
        if (mounted) setLoadingInit(false);
      }
    };
    loadFarms();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadRobots = async () => {
      if (mounted) setLoadingRobots(true);
      if (!farms.length) {
        if (mounted) setRobots([]);
        if (mounted) setLoadingRobots(false);
        return;
      }
      const validFarms = farms
        .map((f) => ({ ...f, _id: f.id ?? f.farmId }))
        .filter((f) => f._id !== undefined && f._id !== null && f._id !== "");
      if (!validFarms.length) {
        if (mounted) setRobots([]);
        if (mounted) setLoadingRobots(false);
        return;
      }
      try {
        const chunks = await Promise.all(
          validFarms.map(async (f) => {
            const res = await fetchRobotsByFarm(f._id);
            return res?.robots || [];
          })
        );
        if (!mounted) return;
        setRobots(chunks.flat());
      } catch {
        if (mounted) setRobots([]);
      } finally {
        if (mounted) setLoadingRobots(false);
      }
    };
    loadRobots();
    return () => {
      mounted = false;
    };
  }, [farms]);

  useEffect(() => {
    if (!farms.length) return;
    const firstId = farms[0]?.id ?? farms[0]?.farmId ?? "";
    setRobotForm((prev) => ({
      ...prev,
      farmId: prev.farmId || firstId,
    }));
  }, [farms]);

  const needsFarm = !loadingInit && farms.length === 0;
  const needsRobot = !loadingInit && !loadingRobots && farms.length > 0 && robots.length === 0;

  useEffect(() => {
    if (loadingInit || loadingRobots) {
      setContentReady(false);
      return;
    }
    const timer = setTimeout(() => setContentReady(true), 220);
    return () => clearTimeout(timer);
  }, [loadingInit, loadingRobots]);

  return (
    <div className="appShell">
      <div className="appMain">
        {/* ✅ 여기! */}
        <Topbar user={user} />
        <div className={`appContent ${contentReady ? "appContentReady" : "appContentHold"}`}>
          <Outlet />
        </div>
      </div>
      <GlobalAlert
        open={!!forbidden}
        title="권한 오류"
        message={`${forbidden || ""} 메인 대시보드로 이동합니다.`}
        onConfirm={() => {
          setForbidden(null);
          navigate("/dashboard", { replace: true });
        }}
      />
      {needsFarm ? (
        <div className="globalModal" role="dialog" aria-modal="true">
          <div className="globalModalCard">
            <div className="globalModalTitle">농장 추가</div>
            <div className="globalModalMessage">
              농장이 없습니다. 먼저 농장을 추가해주세요.
            </div>
            <div className="provModalGrid" style={{ marginTop: 16 }}>
              <label className="provModalField">
                <span>농장 이름</span>
                <input
                  value={farmForm.name}
                  onChange={(e) => setFarmForm((prev) => ({ ...prev, name: e.target.value }))}
                />
              </label>
              <label className="provModalField">
                <span>주소</span>
                <input
                  value={farmForm.address}
                  onChange={(e) => setFarmForm((prev) => ({ ...prev, address: e.target.value }))}
                />
              </label>
              <label className="provModalField">
                <span>행(row)</span>
                <input
                  value={farmForm.row}
                  onChange={(e) => setFarmForm((prev) => ({ ...prev, row: e.target.value }))}
                />
              </label>
              <label className="provModalField">
                <span>열(column)</span>
                <input
                  value={farmForm.column}
                  onChange={(e) => setFarmForm((prev) => ({ ...prev, column: e.target.value }))}
                />
              </label>
              <label className="provModalField">
                <span>층(floors)</span>
                <input
                  value={farmForm.floors}
                  onChange={(e) => setFarmForm((prev) => ({ ...prev, floors: e.target.value }))}
                />
              </label>
            </div>
            {farmError ? <div className="provModalError">{farmError}</div> : null}
            <div className="globalModalActions">
              <button
                type="button"
                className="globalModalPrimary"
                onClick={async () => {
                  try {
                    setFarmError("");
                    await createFarm({
                      name: farmForm.name.trim() || "New Farm",
                      address: farmForm.address.trim(),
                      row: Number(farmForm.row) || 1,
                      column: Number(farmForm.column) || 1,
                      floors: Number(farmForm.floors) || 1,
                    });
                    const list = await fetchFarms();
                    setFarms(list || []);
                    setFarmForm({ name: "", address: "", row: "3", column: "3", floors: "1" });
                  } catch {
                    setFarmError("농장 추가에 실패했습니다.");
                  }
                }}
              >
                농장 추가
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {needsRobot ? (
        <div className="globalModal" role="dialog" aria-modal="true">
          <div className="globalModalCard">
            <div className="globalModalTitle">로봇 추가</div>
            <div className="globalModalMessage">
              로봇이 없습니다. 로봇을 추가해주세요.
            </div>
            <div className="provModalGrid" style={{ marginTop: 16 }}>
              <label className="provModalField">
                <span>로봇 이름</span>
                <input
                  value={robotForm.name}
                  onChange={(e) => setRobotForm((prev) => ({ ...prev, name: e.target.value }))}
                />
              </label>
              <label className="provModalField">
                <span>시리얼 넘버</span>
                <input
                  value={robotForm.serial}
                  onChange={(e) => setRobotForm((prev) => ({ ...prev, serial: e.target.value }))}
                />
              </label>
              <label className="provModalField">
                <span>농장 선택</span>
                <select
                  value={robotForm.farmId}
                  onChange={(e) => setRobotForm((prev) => ({ ...prev, farmId: e.target.value }))}
                >
                  {farms.map((f, idx) => {
                    const id = f.id ?? f.farmId;
                    if (id === undefined || id === null || id === "") return null;
                    return (
                      <option key={`${id}-${idx}`} value={id}>
                        {f.name}
                      </option>
                    );
                  })}
                </select>
              </label>
              <label className="provModalField">
                <span>모드</span>
                <select
                  value={robotForm.mode}
                  onChange={(e) => setRobotForm((prev) => ({ ...prev, mode: e.target.value }))}
                >
                  <option value="Auto">Auto</option>
                  <option value="Manual">Manual</option>
                </select>
              </label>
            </div>
            {robotError ? <div className="provModalError">{robotError}</div> : null}
            <div className="globalModalActions">
              <button
                type="button"
                className="globalModalPrimary"
                onClick={async () => {
                  const cleanSerial = robotForm.serial.trim();
                  if (!cleanSerial || !robotForm.farmId) {
                    setRobotError("시리얼과 농장을 확인해주세요.");
                    return;
                  }
                  try {
                    setRobotError("");
                    await api.post("/api/robots", {
                      farmId: robotForm.farmId,
                      name: robotForm.name || cleanSerial,
                      SN: cleanSerial,
                      mode: robotForm.mode,
                    });
                    const chunks = await Promise.all(
                      farms.map(async (f) => {
                        const res = await fetchRobotsByFarm(f.id);
                        return res?.robots || [];
                      })
                    );
                    setRobots(chunks.flat());
                    setRobotForm((prev) => ({ ...prev, name: "", serial: "" }));
                    window.dispatchEvent(new CustomEvent("app:robots-updated"));
                  } catch (e) {
                    if (e?.response?.status === 409) {
                      setRobotError("중복되는 시리얼 넘버입니다.");
                    } else {
                      setRobotError("로봇 추가에 실패했습니다.");
                    }
                  }
                }}
              >
                로봇 추가
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
