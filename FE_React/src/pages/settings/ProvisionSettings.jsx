import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Bot, Scissors, Plus } from "lucide-react";

function sendSerialWarning(serial) {
  // TODO: 실제 경고 로그 API 엔드포인트로 교체
  fetch("/api/logs/warn", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "DUPLICATE_SERIAL",
      message: "중복 시리얼 넘버 입력",
      serial,
    }),
  }).catch(() => {});
}

function makeId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function ProvisionSettings() {
  const navigate = useNavigate();

  const [addressInput, setAddressInput] = useState("");
  const [farms, setFarms] = useState([]);
  const [robots, setRobots] = useState([]);
  const [sectors, setSectors] = useState([]);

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

  const currentFarm = useMemo(
    () => farms.find((f) => f.id === sectorForm.farmId),
    [farms, sectorForm.farmId]
  );

  const openFarmModal = () => {
    setFarmForm((prev) => ({
      ...prev,
      address: addressInput || prev.address,
    }));
    setFarmModalOpen(true);
  };

  const openRobotModal = () => {
    if (farms.length === 0) {
      openAlert("농장을 먼저 추가해 주세요.");
      return;
    }
    setRobotForm((prev) => ({
      ...prev,
      farmId: prev.farmId || farms[0]?.id || "",
    }));
    setRobotModalOpen(true);
  };

  const openSectorModal = () => {
    if (farms.length === 0) {
      openAlert("농장을 먼저 추가해 주세요.");
      return;
    }
    setSectorForm((prev) => ({
      ...prev,
      farmId: prev.farmId || farms[0]?.id || "",
    }));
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

  const addFarm = () => {
    if (!farmForm.name || !farmForm.address) return;
    setFarms((prev) => [
      ...prev,
      {
        id: makeId("F"),
        name: farmForm.name,
        address: farmForm.address,
        row: farmForm.row,
        column: farmForm.column,
      },
    ]);
    setFarmForm({ name: "", address: "", row: 3, column: 4 });
    setAddressInput("");
    setFarmModalOpen(false);
  };

  const addRobot = () => {
    const serial = robotForm.serial.trim();
    if (!robotForm.name || !serial || !robotForm.farmId) return;

    const dup = robots.some((r) => r.serial.toLowerCase() === serial.toLowerCase());
    if (dup) {
      openAlert("중복되는 시리얼 넘버입니다.");
      sendSerialWarning(serial);
      return;
    }

    setRobots((prev) => [
      ...prev,
      {
        id: makeId("R"),
        name: robotForm.name,
        serial,
        farmId: robotForm.farmId,
        mode: robotForm.mode,
      },
    ]);
    setRobotForm({ name: "", serial: "", farmId: farms[0]?.id || "", mode: "Auto" });
    setRobotModalOpen(false);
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

    setSectors((prev) => [
      ...prev,
      {
        id: makeId("S"),
        name: sectorForm.name,
        farmId: sectorForm.farmId,
        row: sectorForm.row,
        column: sectorForm.column,
      },
    ]);
    setSectorForm({ name: "", farmId: farms[0]?.id || "", row: 1, column: 1 });
    setSectorModalOpen(false);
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

    setSectors((prev) => [
      ...prev,
      {
        id: makeId("S"),
        name: sectorForm.name,
        farmId: sectorForm.farmId,
        row: sectorForm.row,
        column: sectorForm.column,
      },
    ]);
    setSectorConfirmOpen(false);
    setSectorModalOpen(false);
    setSectorForm({ name: "", farmId: farms[0]?.id || "", row: 1, column: 1 });
  };

  const sectorTags = useMemo(
    () => sectors.map((s) => s.name),
    [sectors]
  );

  const mapFarm = currentFarm || farms[0];
  const sectorRows = sectors
    .filter((s) => s.farmId === mapFarm?.id)
    .map((s) => Number(s.row) || 1);
  const sectorCols = sectors
    .filter((s) => s.farmId === mapFarm?.id)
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

        {robots.length === 0 ? (
          <div className="provInfoBox">등록된 로봇이 없습니다. 로봇을 추가해 주세요.</div>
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
                .filter((s) => s.farmId === mapFarm?.id)
                .map((s, idx) => (
                  <div
                    key={s.id}
                    className={`provSector ${["provSectorGreen", "provSectorBlue", "provSectorYellow"][idx % 3]}`}
                    style={{
                      gridRow: s.row,
                      gridColumn: s.column,
                    }}
                    onClick={() => {
                      openConfirm(`"${s.name}" 섹터를 삭제할까요?`, () => {
                        setSectors((prev) => prev.filter((x) => x.id !== s.id));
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
              <span className="provTag">등록된 섹터가 없습니다.</span>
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
