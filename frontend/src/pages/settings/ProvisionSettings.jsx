import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Bot, Scissors, Plus } from "lucide-react";
import { api } from "../../lib/api";
import { fetchFarms } from "../../lib/dataApi";

function sendSerialWarning(serial) {
  api
    .post("/api/logs/warn", {
      type: "DUPLICATE_SERIAL",
      message: "중복 시리얼 넘버 입력",
      serial,
    })
    .catch(() => {});
}

export default function ProvisionSettings() {
  const navigate = useNavigate();

  const [addressInput, setAddressInput] = useState("");
  const [farms, setFarms] = useState([]);
  const [robots, setRobots] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [loading, setLoading] = useState(false);

  const [farmModalOpen, setFarmModalOpen] = useState(false);
  const [robotModalOpen, setRobotModalOpen] = useState(false);
  const [sectorModalOpen, setSectorModalOpen] = useState(false);
  const [sectorConfirmOpen, setSectorConfirmOpen] = useState(false);
  const [uiModal, setUiModal] = useState({
    open: false,
    title: "",
    message: "",
    showCancel: false,
    onConfirm: null,
  });

  const openAlert = (message, title = "알림") => {
    setUiModal({
      open: true,
      title,
      message,
      showCancel: false,
      onConfirm: null,
    });
  };

  const openConfirm = (message, onConfirm, title = "확인") => {
    setUiModal({
      open: true,
      title,
      message,
      showCancel: true,
      onConfirm,
    });
  };

  const closeUiModal = () => {
    setUiModal({ open: false, title: "", message: "", showCancel: false, onConfirm: null });
  };

  const [farmForm, setFarmForm] = useState({
    name: "",
    address: "",
    row: 3,
    column: 4,
  });

  const [robotForm, setRobotForm] = useState({
    name: "",
    serial: "",
    farmId: "",
    mode: "Auto",
  });

  const [sectorForm, setSectorForm] = useState({
    name: "",
    farmId: "",
    row: 1,
    column: 1,
  });
  const [selectedFarmId, setSelectedFarmId] = useState("");

  const loadAll = async (mountedRef) => {
    setLoading(true);
    try {
      const farmList = await fetchFarms();
      if (!mountedRef.current) return;
      const normalized = farmList.map((f) => ({
        id: f.farmId || f.id,
        name: f.name || f.address || `Farm ${f.farmId || f.id}`,
        address: f.address || "",
        row: f.row || 1,
        column: f.column || 1,
        floors: f.floors || 1,
      }));
      setFarms(normalized);

      const sectorChunks = await Promise.all(
        normalized.map(async (f) => {
          const res = await api.get(`/api/farms/${f.id}/sectors`);
          const list = res.data?.sectors || [];
          return list.map((s) => ({
            id: s.sectorId || s.id,
            name: s.name,
            farmId: f.id,
            row: s.row || 1,
            column: s.col || 1,
          }));
        })
      );
      if (mountedRef.current) setSectors(sectorChunks.flat());

      const robotChunks = await Promise.all(
        normalized.map(async (f) => {
          const res = await api.get(`/api/robots/farms/${f.id}`);
          const list = res.data?.robots || [];
          return list.map((r) => ({
            id: r.robotId || r.id,
            name: r.name || r.SN || `Robot ${r.robotId || r.id}`,
            serial: r.SN || "",
            farmId: f.id,
            mode: r.mode || "Auto",
          }));
        })
      );
      if (mountedRef.current) setRobots(robotChunks.flat());
    } catch {
      if (mountedRef.current) {
        setFarms([]);
        setSectors([]);
        setRobots([]);
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    const mountedRef = { current: true };
    loadAll(mountedRef);
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const onFocus = () => {
      const mountedRef = { current: true };
      loadAll(mountedRef);
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  const currentFarm = useMemo(
    () => farms.find((f) => String(f.id) === String(sectorForm.farmId)),
    [farms, sectorForm.farmId]
  );
  const selectedFarm = useMemo(
    () => farms.find((f) => String(f.id) === String(selectedFarmId)),
    [farms, selectedFarmId]
  );

  useEffect(() => {
    if (!sectorModalOpen || !sectorForm.farmId) return;
    let mounted = true;
    const load = async () => {
      try {
        const res = await api.get(`/api/farms/${sectorForm.farmId}/sectors`);
        const list = res.data?.sectors || [];
        if (!mounted) return;
        setSectors((current) => {
          const others = current.filter((s) => String(s.farmId) !== String(sectorForm.farmId));
          const mapped = list.map((s) => ({
            id: s.sectorId || s.id,
            name: s.name,
            farmId: sectorForm.farmId,
            row: s.row || 1,
            column: s.col || 1,
          }));
          return [...others, ...mapped];
        });
      } catch {
        // noop
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [sectorModalOpen, sectorForm.farmId]);

  useEffect(() => {
    if (!sectorForm.farmId) return;
    setSelectedFarmId(String(sectorForm.farmId));
  }, [sectorForm.farmId]);

  useEffect(() => {
    if (selectedFarmId) return;
    if (farms.length === 0) return;
    setSelectedFarmId(String(farms[0].id));
  }, [farms, selectedFarmId]);

  const openFarmModal = () => {
    setFarmForm((prev) => ({
      ...prev,
      address: addressInput || prev.address,
    }));
    setFarmModalOpen(true);
  };

  const ensureFarms = async () => {
    if (farms.length > 0) return farms;
    try {
      const farmList = await fetchFarms();
      const normalized = farmList.map((f) => ({
        id: f.farmId || f.id,
        name: f.name || f.address || `Farm ${f.farmId || f.id}`,
        address: f.address || "",
        row: f.row || 1,
        column: f.column || 1,
        floors: f.floors || 1,
      }));
      setFarms(normalized);
      return normalized;
    } catch {
      setFarms([]);
      return [];
    }
  };

  const openRobotModal = async () => {
    const list = await ensureFarms();
    if (list.length === 0) {
      openAlert("농장을 먼저 추가해 주세요.");
      return;
    }
    setRobotForm((prev) => ({
      ...prev,
      farmId: prev.farmId || list[0]?.id || "",
    }));
    setRobotModalOpen(true);
  };

  const openSectorModal = async () => {
    const list = await ensureFarms();
    if (list.length === 0) {
      openAlert("농장을 먼저 추가해 주세요.");
      return;
    }
    const nextFarmId = sectorForm.farmId || list[0]?.id || "";
    setSectorForm((prev) => ({
      ...prev,
      farmId: nextFarmId,
    }));
    setSelectedFarmId(String(nextFarmId));
    // 선택된 농장의 섹터 배치를 팝업에서 바로 볼 수 있도록 갱신
    try {
      const res = await api.get(`/api/farms/${nextFarmId}/sectors`);
      const sectorList = res.data?.sectors || [];
      setSectors((current) => {
        const others = current.filter((s) => String(s.farmId) !== String(nextFarmId));
        const mapped = sectorList.map((s) => ({
          id: s.sectorId || s.id,
          name: s.name,
          farmId: nextFarmId,
          row: s.row || 1,
          column: s.col || 1,
        }));
        return [...others, ...mapped];
      });
    } catch {
      // noop
    }
    setSectorModalOpen(true);
  };

  const onFarmChange = (key) => (e) => {
    const value = key === "row" || key === "column" ? Number(e.target.value) : e.target.value;
    setFarmForm((prev) => ({ ...prev, [key]: value }));
  };

  const onRobotChange = (key) => (e) => {
    setRobotForm((prev) => ({ ...prev, [key]: e.target.value }));
  };

  const onSectorChange = (key) => (e) => {
    const value = key === "row" || key === "column" ? Number(e.target.value) : e.target.value;
    setSectorForm((prev) => ({ ...prev, [key]: value }));
  };

  const addFarm = async () => {
    if (!farmForm.address.trim()) {
      openAlert("농장 주소를 입력해주세요.", "필수 정보 누락");
      return;
    }
    const farmName = farmForm.name.trim() || farmForm.address.trim();
    if (!farmName) {
      openAlert("농장 이름 또는 주소를 입력해주세요.", "필수 정보 누락");
      return;
    }
    try {
      const payload = {
        name: farmName,
        address: farmForm.address.trim(),
        row: farmForm.row,
        column: farmForm.column,
        floors: 1,
      };
      const res = await api.post("/api/farms", payload);
      const farmId = res.data?.farmId;
      const newFarm = {
        id: farmId,
        name: farmName,
        address: farmForm.address.trim(),
        row: farmForm.row,
        column: farmForm.column,
        floors: 1,
      };
      setFarms((prev) => [...prev, newFarm]);
      setFarmForm({ name: "", address: "", row: 3, column: 4 });
      setAddressInput("");
      setFarmModalOpen(false);
    } catch {
      openAlert("농장 추가에 실패했습니다.");
    }
  };

  const addRobot = async () => {
    const serial = robotForm.serial.trim();
    if (!serial || !robotForm.farmId) return;

    const dup = robots.some((r) => r.serial.toLowerCase() === serial.toLowerCase());
    if (dup) {
      openAlert("중복되는 시리얼 넘버입니다.");
      sendSerialWarning(serial);
      return;
    }

    try {
      const res = await api.post("/api/robots", {
        farmId: robotForm.farmId,
        name: robotForm.name || serial,
        SN: serial,
        mode: robotForm.mode,
      });
      const robotId = res.data?.robotId;
      setRobots((prev) => [
        ...prev,
        {
          id: robotId,
          name: robotForm.name || serial,
          serial,
          farmId: robotForm.farmId,
          mode: robotForm.mode,
        },
      ]);
      setRobotForm({ name: "", serial: "", farmId: farms[0]?.id || "", mode: "Auto" });
      setRobotModalOpen(false);
    } catch (e) {
      if (e?.response?.status === 409) {
        openAlert("중복되는 시리얼 넘버입니다.");
        sendSerialWarning(serial);
      } else {
        openAlert("로봇 추가에 실패했습니다.");
      }
    }
  };

  const confirmSectorAdd = () => {
    if (!sectorForm.name || !sectorForm.farmId) return;
    if (!currentFarm) return;

    const duplicateSpot = sectors.some(
      (s) =>
        String(s.farmId) === String(sectorForm.farmId) &&
        Number(s.row) === Number(sectorForm.row) &&
        Number(s.column) === Number(sectorForm.column)
    );
    if (duplicateSpot) {
      openAlert("이미 해당 위치에 등록된 섹터가 있습니다.");
      return;
    }

    const needExpand =
      sectorForm.row > currentFarm.row || sectorForm.column > currentFarm.column;

    if (needExpand) {
      setSectorConfirmOpen(true);
      return;
    }

    addSector(false);
  };

  const proceedSectorAdd = () => {
    if (!currentFarm) return;
    const duplicateSpot = sectors.some(
      (s) =>
        String(s.farmId) === String(sectorForm.farmId) &&
        Number(s.row) === Number(sectorForm.row) &&
        Number(s.column) === Number(sectorForm.column)
    );
    if (duplicateSpot) {
      openAlert("이미 해당 위치에 등록된 섹터가 있습니다.");
      setSectorConfirmOpen(false);
      return;
    }
    addSector(true);
  };

  const addSector = async (expand) => {
    try {
      const res = await api.post(`/api/farms/${sectorForm.farmId}/sectors`, {
        name: sectorForm.name,
        row: sectorForm.row,
        col: sectorForm.column,
      });
      const sectorId = res.data?.sectorId;
      if (expand) {
        await api.patch(`/api/farms/${sectorForm.farmId}`, {
          row: Math.max(currentFarm.row, sectorForm.row),
          column: Math.max(currentFarm.column, sectorForm.column),
        });
        setFarms((prev) =>
          prev.map((f) =>
            f.id === currentFarm.id
              ? {
                ...f,
                row: Math.max(f.row, sectorForm.row),
                column: Math.max(f.column, sectorForm.column),
              }
              : f
          )
        );
      }
      setSectors((prev) => [
        ...prev,
        {
          id: sectorId,
          name: sectorForm.name,
          farmId: sectorForm.farmId,
          row: sectorForm.row,
          column: sectorForm.column,
        },
      ]);
      setSectorConfirmOpen(false);
      setSectorModalOpen(false);
      setSectorForm({ name: "", farmId: farms[0]?.id || "", row: 1, column: 1 });
    } catch {
      openAlert("섹터 추가에 실패했습니다.");
      setSectorConfirmOpen(false);
    }
  };

  const sectorTags = useMemo(
    () => sectors.map((s) => s.name),
    [sectors]
  );

  const mapFarm = selectedFarm || currentFarm || farms[0];
  const sectorRows = sectors
    .filter((s) => String(s.farmId) === String(mapFarm?.id))
    .map((s) => Number(s.row) || 1);
  const sectorCols = sectors
    .filter((s) => String(s.farmId) === String(mapFarm?.id))
    .map((s) => Number(s.column) || 1);

  const maxRow = Math.max(1, ...sectorRows);
  const maxCol = Math.max(1, ...sectorCols);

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
          <p className="provSub">농장 정보와 로봇을 등록하고 섹터를 설정하세요</p>
        </div>
      </div>

      <div className="provDivider" />

      <div className="provSection">
        <div className="provSectionRow">
          <div className="provSectionHeader">
            <div className="provIcon provIconGreen">
              <MapPin size={20} />
            </div>
            <div className="provSectionText">
              <div className="provSectionTitle">농장 주소</div>
              <div className="provSectionDesc">농장의 위치를 입력하세요</div>
            </div>
          </div>
          {addressInput.trim() ? (
            <button type="button" className="provActionBtn provActionGreen" onClick={openFarmModal}>
              <Plus size={16} />
              농장 추가
            </button>
          ) : null}
        </div>
        <input
          className="provInput"
          value={addressInput}
          onChange={(e) => setAddressInput(e.target.value)}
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

          <button type="button" className="provActionBtn provActionBlue" onClick={openRobotModal}>
            <Plus size={16} />
            로봇 추가
          </button>
        </div>

        {loading ? (
          <div className="provInfoBox">데이터를 불러오는 중입니다.</div>
        ) : robots.length === 0 ? (
          <div className="provInfoBox">등록된 로봇 데이터가 없습니다.</div>
        ) : (
          <div className="provList">
            {robots.map((r) => (
              <div key={r.id} className="provListRow">
                <div>
                  <div className="provListTitle">{r.name}</div>
                  <div className="provListSub">{r.serial}</div>
                </div>
                <div className="provListMeta">
                  <span>{farms.find((f) => f.id === r.farmId)?.name || "-"}</span>
                  <span className="provListBadge">{r.mode}</span>
                </div>
              </div>
            ))}
          </div>
        )}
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
              <div className="provSectionDesc">농장을 섹터별로 나누어 관리하세요</div>
            </div>
          </div>

          <button type="button" className="provActionBtn provActionYellow" onClick={openSectorModal}>
            <Plus size={16} />
            섹터 추가
          </button>
        </div>

        <div className="provMap">
          <img
            src="https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=80"
            alt="farm map"
            className="provMapImg"
          />
          <div className="provMapScroll">
            <div
              className="provMapGrid"
              style={{
                gridTemplateColumns: `repeat(${maxCol}, 120px)`,
                gridTemplateRows: `repeat(${maxRow}, 78px)`,
              }}
            >
              {sectors
                .filter((s) => String(s.farmId) === String(mapFarm?.id))
                .map((s, idx) => (
                  <div
                    key={s.id}
                    className={`provSector ${["provSectorGreen", "provSectorBlue", "provSectorYellow"][idx % 3]}`}
                    style={{
                      gridRow: s.row,
                      gridColumn: s.column,
                    }}
                    onClick={() => {
                      openConfirm(`"${s.name}" 섹터를 삭제할까요?`, async () => {
                        try {
                          await api.delete(`/api/farms/${s.farmId}/sectors/${s.id}`);
                          setSectors((prev) => prev.filter((x) => x.id !== s.id));
                        } catch {
                          openAlert("섹터 삭제에 실패했습니다.");
                        }
                      }, "섹터 삭제");
                    }}
                  >
                    {s.name}
                  </div>
                ))}
            </div>
          </div>
        </div>

        <div className="provTags">
          <div className="provTagsTitle">등록된 섹터 ({sectorTags.length}개)</div>
          <div className="provTagRow">
            {sectorTags.length === 0 ? (
              <span className="provTag">등록된 섹터 데이터가 없습니다.</span>
            ) : (
              sectorTags.map((name, idx) => (
                <span
                  key={`${name}-${idx}`}
                  className={`provTag ${["provTagGreen", "provTagBlue", "provTagYellow"][idx % 3]}`}
                >
                  {name}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      <button type="button" className="provSave">
        설정 저장
      </button>

      {farmModalOpen && (
        <div className="provModal">
          <div className="provModalCard">
            <div className="provModalTitle">농장 추가</div>
            <label className="provModalField">
              <span>농장 이름</span>
              <input value={farmForm.name} onChange={onFarmChange("name")} />
            </label>
            <label className="provModalField">
              <span>주소</span>
              <input value={farmForm.address} onChange={onFarmChange("address")} />
            </label>
            <div className="provModalGrid">
              <label className="provModalField">
                <span>행</span>
                <input type="number" min="1" value={farmForm.row} onChange={onFarmChange("row")} />
              </label>
              <label className="provModalField">
                <span>열</span>
                <input type="number" min="1" value={farmForm.column} onChange={onFarmChange("column")} />
              </label>
            </div>
            <div className="provModalActions">
              <button type="button" className="provModalGhost" onClick={() => setFarmModalOpen(false)}>
                취소
              </button>
              <button type="button" className="provModalPrimary" onClick={addFarm}>
                추가
              </button>
            </div>
          </div>
        </div>
      )}

      {robotModalOpen && (
        <div className="provModal">
          <div className="provModalCard">
            <div className="provModalTitle">로봇 추가</div>
            <label className="provModalField">
              <span>로봇 이름</span>
              <input value={robotForm.name} onChange={onRobotChange("name")} />
            </label>
            <label className="provModalField">
              <span>시리얼 넘버</span>
              <input value={robotForm.serial} onChange={onRobotChange("serial")} />
            </label>
            <label className="provModalField">
              <span>농장 선택</span>
              <select value={robotForm.farmId} onChange={onRobotChange("farmId")}>
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </label>
            <label className="provModalField">
              <span>모드</span>
              <select value={robotForm.mode} onChange={onRobotChange("mode")}>
                <option value="Auto">Auto</option>
                <option value="Manual">Manual</option>
              </select>
            </label>
            <div className="provModalActions">
              <button type="button" className="provModalGhost" onClick={() => setRobotModalOpen(false)}>
                취소
              </button>
              <button type="button" className="provModalPrimary" onClick={addRobot}>
                추가
              </button>
            </div>
          </div>
        </div>
      )}

      {sectorModalOpen && (
        <div className="provModal">
          <div className="provModalCard">
            <div className="provModalTitle">섹터 추가</div>
            <label className="provModalField">
              <span>섹터 이름</span>
              <input value={sectorForm.name} onChange={onSectorChange("name")} />
            </label>
            <label className="provModalField">
              <span>팜 선택</span>
              <select value={sectorForm.farmId} onChange={onSectorChange("farmId")}>
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </label>
            <div className="provModalGrid">
              <label className="provModalField">
                <span>행</span>
                <input type="number" min="1" value={sectorForm.row} onChange={onSectorChange("row")} />
              </label>
              <label className="provModalField">
                <span>열</span>
                <input type="number" min="1" value={sectorForm.column} onChange={onSectorChange("column")} />
              </label>
            </div>

            <div className="provModalActions">
              <button type="button" className="provModalGhost" onClick={() => setSectorModalOpen(false)}>
                취소
              </button>
              <button type="button" className="provModalPrimary" onClick={confirmSectorAdd}>
                추가
              </button>
            </div>
          </div>
        </div>
      )}

      {sectorConfirmOpen && (
        <div className="provModal">
          <div className="provModalCard">
            <div className="provModalTitle">섹터 범위 초과</div>
            <p className="provModalDesc">
              선택한 행/열이 농장 설정을 초과합니다. 농장 행/열을 자동으로 늘리고 추가할까요?
            </p>
            <div className="provModalActions">
              <button type="button" className="provModalGhost" onClick={() => setSectorConfirmOpen(false)}>
                취소
              </button>
              <button type="button" className="provModalPrimary" onClick={proceedSectorAdd}>
                추가
              </button>
            </div>
          </div>
        </div>
      )}

      {uiModal.open && (
        <div className="provModal">
          <div className="provModalCard">
            <div className="provModalTitle">{uiModal.title}</div>
            <p className="provModalDesc">{uiModal.message}</p>
            <div className="provModalActions">
              {uiModal.showCancel && (
                <button type="button" className="provModalGhost" onClick={closeUiModal}>
                  취소
                </button>
              )}
              <button
                type="button"
                className="provModalPrimary"
                onClick={() => {
                  const fn = uiModal.onConfirm;
                  closeUiModal();
                  if (fn) fn();
                }}
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
