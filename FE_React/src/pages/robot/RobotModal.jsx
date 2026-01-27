import { useMemo } from "react";
import { X, Bot, ToggleLeft, Home, OctagonAlert, Plus } from "lucide-react";

function themeByType(modalType) {
  if (modalType?.startsWith("AUTO")) return { theme: "green", title: "자동 모드", icon: <ToggleLeft size={22} /> };
  if (modalType?.startsWith("RETURN")) return { theme: "yellow", title: "로봇 귀환", icon: <Home size={22} /> };
  if (modalType?.startsWith("STOP")) return { theme: "red", title: "긴급 정지", icon: <OctagonAlert size={22} /> };
  return { theme: "green", title: "", icon: null };
}

export default function RobotModal({
  modalType,
  farms,
  robots,
  selectedIds,
  selectedRobots,
  farmFilter,
  setFarmFilter,
  onlyWorking,
  setOnlyWorking,
  onlyInWork,
  setOnlyInWork,
  onToggleOne,
  onToggleAll,
  onClose,
  onNext,
  onBack,
  onConfirmFinal,
}) {
  const open = !!modalType;
  if (!open) return null;

  const isSelect =
    modalType === "AUTO_SELECT" ||
    modalType === "RETURN_SELECT" ||
    modalType === "STOP_SELECT";

  const isConfirm =
    modalType === "AUTO_CONFIRM" ||
    modalType === "RETURN_CONFIRM" ||
    modalType === "STOP_CONFIRM";

  const { theme, title, icon } = themeByType(modalType);

  const allIds = useMemo(() => robots.map((r) => r.id), [robots]);
  const allSelected = allIds.length > 0 && allIds.every((id) => selectedIds.includes(id));

  const confirmTitle =
    modalType === "AUTO_CONFIRM" ? "자동 모드 활성화" :
    modalType === "RETURN_CONFIRM" ? "로봇 귀환" :
    modalType === "STOP_CONFIRM" ? "긴급 정지" : "";

  const confirmSub =
    modalType === "AUTO_CONFIRM"
      ? "선택한 로봇들을 자동 모드로 전환하시겠습니까?"
      : modalType === "RETURN_CONFIRM"
      ? "선택한 로봇들을 귀환시키시겠습니까?"
      : "선택한 로봇들을 긴급 정지하시겠습니까?";

  const confirmHint =
    modalType === "AUTO_CONFIRM"
      ? "자동 모드가 활성화되면 로봇이 자동으로 작업을 수행합니다."
      : modalType === "RETURN_CONFIRM"
      ? "로봇이 현재 위치에서 충전 스테이션으로 이동합니다."
      : "긴급 정지 시 모든 작업이 즉시 중단됩니다.";

  return (
    <div className="rmOverlay" role="dialog" aria-modal="true">
      <div className={`rmCard ${isConfirm ? "rmConfirm" : ""}`}>
        {/* ===== Header ===== */}
        <div className={`rmHeader rmHeader-${theme}`}>
          <div className="rmHeaderLeft">
            <div className="rmHeaderTitle">{isSelect ? title : ""}</div>
            {isSelect ? <div className="rmHeaderSub">작업을 수행할 로봇을 선택해주세요</div> : null}
          </div>
          <button type="button" className="rmClose" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* ===== Confirm (image 3/5/7) ===== */}
        {isConfirm ? (
          <div className="rmBody rmCenter">
            <div className={`rmBigIcon rmBigIcon-${theme}`}>{icon}</div>
            <div className="rmConfirmTitle">{confirmTitle}</div>
            <div className="rmConfirmSub">{confirmSub}</div>
            <div className="rmConfirmHint">{confirmHint}</div>

            <div className="rmSelectedBox">
              <div className="rmSelectedTitle">선택된 로봇 ({selectedRobots.length}개)</div>
              <div className="rmChips">
                {selectedRobots.map((r) => (
                  <div key={r.id} className="rmChip">{r.name}</div>
                ))}
                {modalType === "STOP_CONFIRM" ? (
                  <button type="button" className="rmChipAdd" onClick={onBack}>
                    <Plus size={16} /> 추가
                  </button>
                ) : null}
              </div>
            </div>

            {modalType === "STOP_CONFIRM" ? (
              <div className="rmWarn">
                ⚠️ 권한·정지는 모든 작업을 즉시 중단합니다. 진행 중인 작업이 있다면 저장되지 않을 수 있습니다.
              </div>
            ) : null}

            <div className="rmFooter rmFooterConfirm">
              <button type="button" className="rmBtn ghost" onClick={onBack}>취소</button>
              <button type="button" className={`rmBtn solid solid-${theme}`} onClick={onConfirmFinal}>확인</button>
            </div>
          </div>
        ) : null}

        {/* ===== Select (image 2/4/6) ===== */}
        {isSelect ? (
          <div className="rmBody">
            <div className="rmTools">
              <label className="rmCheck">
                <input type="checkbox" checked={allSelected} onChange={onToggleAll} />
                <span>전체 선택</span>
              </label>

              <div className="rmFarmSelect">
                <span>농장 선택:</span>
                <select value={farmFilter} onChange={(e) => setFarmFilter(e.target.value)}>
                  {farms.map((f) => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>

              {/* AUTO / STOP -> 자동 작업중만 */}
              {(modalType === "AUTO_SELECT" || modalType === "STOP_SELECT") ? (
                <label className="rmCheck">
                  <input type="checkbox" checked={onlyWorking} onChange={(e) => setOnlyWorking(e.target.checked)} />
                  <span>자동 작업중만</span>
                </label>
              ) : null}

              {/* RETURN -> 작업중만 */}
              {modalType === "RETURN_SELECT" ? (
                <label className="rmCheck">
                  <input type="checkbox" checked={onlyInWork} onChange={(e) => setOnlyInWork(e.target.checked)} />
                  <span>작업중만</span>
                </label>
              ) : null}
            </div>

            <div className="rmList">
              {robots.map((r) => {
                const checked = selectedIds.includes(r.id);
                const statusCls = r.status === "AUTO" ? "sGreen" : "sOrange";
                return (
                  <div key={r.id} className="rmRow">
                    <label className="rmRowCheck">
                      <input type="checkbox" checked={checked} onChange={() => onToggleOne(r.id)} />
                    </label>

                    <div className="rmRowCard">
                      <div className="rmRowIcon">
                        <Bot size={20} />
                      </div>
                      <div className="rmRowText">
                        <div className="rmRowName">{r.name}</div>
                        <div className="rmRowMeta">
                          <span className="rmRowFarm">{r.farmName}</span>
                          <span className={`rmRowStatus ${statusCls}`}>{r.statusLabel}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rmSelectedCount">{selectedIds.length}개의 로봇이 선택되었습니다</div>

            <div className="rmFooter">
              <button type="button" className="rmBtn ghost" onClick={onClose}>취소</button>
              <button
                type="button"
                className={`rmBtn solid solid-${theme}`}
                onClick={onNext}
                disabled={!selectedIds.length}
              >
                확인
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
