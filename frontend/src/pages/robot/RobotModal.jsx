import { useEffect, useMemo, useState } from "react";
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
  modeFilter,
  setModeFilter,
  stopFilter,
  setStopFilter,
  returnFilter,
  setReturnFilter,
  onToggleOne,
  onToggleAll,
  onClose,
  onNext,
  onBack,
  onConfirmFinal,
  onAddRobot,
}) {
  const open = !!modalType;

  const isAdd = modalType === "ADD";
  const isSelect =
    modalType === "AUTO_SELECT" ||
    modalType === "RETURN_SELECT" ||
    modalType === "STOP_SELECT";

  const isConfirm =
    modalType === "AUTO_CONFIRM" ||
    modalType === "RETURN_CONFIRM" ||
    modalType === "STOP_CONFIRM";

  const { theme, title, icon } = themeByType(modalType);

  const availableFarms = (farms || []).filter((f) => String(f.id) !== "ALL");
  const [form, setForm] = useState({ name: "", serial: "", farmId: "", mode: "Auto" });
  const [error, setError] = useState("");
  const safeRobots = useMemo(() => robots || [], [robots]);
  const safeSelectedIds = useMemo(() => selectedIds || [], [selectedIds]);
  const safeSelectedRobots = useMemo(() => selectedRobots || [], [selectedRobots]);
  const allIds = useMemo(() => safeRobots.map((r) => r.id), [safeRobots]);
  const allSelected = allIds.length > 0 && allIds.every((id) => safeSelectedIds.includes(id));
  const hasAutoSelected = safeSelectedRobots.some((r) => (r.mode || r.status || "").toUpperCase() === "AUTO");
  const allAutoSelected =
    safeSelectedRobots.length > 0
    && safeSelectedRobots.every((r) => (r.mode || r.status || "").toUpperCase() === "AUTO");

  useEffect(() => {
    if (!isAdd) return;
    const timer = window.setTimeout(() => {
      setError("");
      setForm((prev) => ({
        name: "",
        serial: "",
        farmId: prev.farmId || availableFarms[0]?.id || "",
        mode: "Auto",
      }));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isAdd, availableFarms]);

  if (!open) return null;

  if (isAdd) {
    return (
      <div className="provModal">
        <div className="provModalCard">
          <div className="provModalTitle">로봇 추가</div>
          <label className="provModalField">
            <span>로봇 이름</span>
            <input
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            />
          </label>
          <label className="provModalField">
            <span>시리얼 넘버</span>
            <input
              value={form.serial}
              onChange={(e) => setForm((prev) => ({ ...prev, serial: e.target.value }))}
            />
          </label>
          <label className="provModalField">
            <span>농장 선택</span>
            <select
              value={form.farmId}
              onChange={(e) => setForm((prev) => ({ ...prev, farmId: e.target.value }))}
            >
              {availableFarms.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </label>
          <label className="provModalField">
            <span>모드</span>
            <select
              value={form.mode}
              onChange={(e) => setForm((prev) => ({ ...prev, mode: e.target.value }))}
            >
              <option value="Auto">Auto</option>
              <option value="Manual">Manual</option>
            </select>
          </label>
          {error ? <div className="provModalError">{error}</div> : null}
          <div className="provModalActions">
            <button type="button" className="provModalGhost" onClick={onClose}>
              취소
            </button>
            <button
              type="button"
              className="provModalPrimary"
              onClick={async () => {
                const result = await onAddRobot?.(form);
                if (result?.ok === false) setError(result.message || "로봇 추가에 실패했습니다.");
              }}
            >
              추가
            </button>
          </div>
        </div>
      </div>
    );
  }

  const confirmTitle =
    modalType === "AUTO_CONFIRM"
      ? (allAutoSelected ? "\uc218\ub3d9 \ubaa8\ub4dc \uc804\ud658" : "\uc790\ub3d9 \ubaa8\ub4dc \ud65c\uc131\ud654")
      : modalType === "RETURN_CONFIRM" ? "\ub85c\ubd07 \uadc0\ud658"
      : modalType === "STOP_CONFIRM" ? "\uae34\uae09 \uc815\uc9c0" : "";

  const confirmSub =
    modalType === "AUTO_CONFIRM"
      ? (allAutoSelected
        ? "\uc120\ud0dd\ud55c \ub85c\ubd07\ub4e4\uc744 \uc218\ub3d9 \ubaa8\ub4dc\ub85c \uc804\ud658\ud558\uc2dc\uaca0\uc2b5\ub2c8\uae4c?"
        : "\uc120\ud0dd\ud55c \ub85c\ubd07\ub4e4\uc744 \uc790\ub3d9 \ubaa8\ub4dc\ub85c \uc804\ud658\ud558\uc2dc\uaca0\uc2b5\ub2c8\uae4c?")
      : modalType === "RETURN_CONFIRM"
      ? "\uc120\ud0dd\ud55c \ub85c\ubd07\ub4e4\uc744 \uadc0\ud658\uc2dc\ud0a4\uc2dc\uaca0\uc2b5\ub2c8\uae4c?"
      : "\uc120\ud0dd\ud55c \ub85c\ubd07\ub4e4\uc744 \uae34\uae09 \uc815\uc9c0\ud558\uc2dc\uaca0\uc2b5\ub2c8\uae4c?";

  const confirmHint =
    modalType === "AUTO_CONFIRM"
      ? (allAutoSelected
        ? "\uc218\ub3d9 \ubaa8\ub4dc\ub85c \uc804\ud658\ub418\uba74 \ub85c\ubd07\uc744 \uc9c1\uc811 \uc870\uc791\ud560 \uc218 \uc788\uc2b5\ub2c8\ub2e4."
        : (hasAutoSelected
          ? "\uc120\ud0dd \uc911 \uc790\ub3d9 \ubaa8\ub4dc\uc778 \ub85c\ubd07\uc740 \uc218\ub3d9\uc73c\ub85c, \uc218\ub3d9 \ub85c\ubd07\uc740 \uc790\ub3d9\uc73c\ub85c \uc804\ud658\ub429\ub2c8\ub2e4."
          : "\uc790\ub3d9 \ubaa8\ub4dc\uac00 \ud65c\uc131\ud654\ub418\uba74 \ub85c\ubd07\uc774 \uc790\ub3d9\uc73c\ub85c \uc791\uc5c5\uc744 \uc218\ud589\ud569\ub2c8\ub2e4."))
      : modalType === "RETURN_CONFIRM"
      ? "\ub85c\ubd07\uc774 \ud604\uc7ac \uc704\uce58\uc5d0\uc11c \ucda9\uc804 \uc2a4\ud14c\uc774\uc158\uc73c\ub85c \uc774\ub3d9\ud569\ub2c8\ub2e4."
      : "\uae34\uae09 \uc815\uc9c0 \uc2dc \ubaa8\ub4e0 \uc791\uc5c5\uc774 \uc989\uc2dc \uc911\ub2e8\ub429\ub2c8\ub2e4.";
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
              <div className="rmSelectedTitle">선택된 로봇 ({safeSelectedRobots.length}개)</div>
              <div className="rmChips">
                {safeSelectedRobots.map((r) => (
                  <div key={r.id} className="rmChip">{r.name}</div>
                ))}

              </div>
            </div>

            {modalType === "STOP_CONFIRM" ? (
              <div className="rmWarn">
                ⚠️ 권한정지는 모든 작업을 즉시 중단합니다. 진행 중인 작업이 있다면 저장되지 않을 수 있습니다.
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

              {modalType === "AUTO_SELECT" ? (
                <button
                  type="button"
                  className="rmFilterBtn"
                  onClick={() => {
                    const next = modeFilter === "ALL" ? "AUTO" : modeFilter === "AUTO" ? "MANUAL" : "ALL";
                    setModeFilter?.(next);
                  }}
                >
                  {modeFilter === "ALL" ? "\uc804\uccb4" : modeFilter === "AUTO" ? "\uc790\ub3d9 \ubaa8\ub4dc" : "\uc218\ub3d9 \ubaa8\ub4dc"}
                </button>
              ) : null}

              {modalType === "STOP_SELECT" ? (
                <button
                  type="button"
                  className="rmFilterBtn"
                  onClick={() => {
                    const next = stopFilter === "ALL" ? "WORKING" : stopFilter === "WORKING" ? "IDLE" : "ALL";
                    setStopFilter?.(next);
                  }}
                >
                  {stopFilter === "ALL" ? "\uc804\uccb4" : stopFilter === "WORKING" ? "\uc791\uc5c5 \uc911" : "\ub300\uae30 \uc911"}
                </button>
              ) : null}

              {modalType === "RETURN_SELECT" ? (
                <button
                  type="button"
                  className="rmFilterBtn"
                  onClick={() => {
                    const next = returnFilter === "ALL" ? "WORKING" : returnFilter === "WORKING" ? "IDLE" : "ALL";
                    setReturnFilter?.(next);
                  }}
                >
                  {returnFilter === "ALL" ? "\uc804\uccb4" : returnFilter === "WORKING" ? "\uc791\uc5c5 \uc911" : "\ub300\uae30 \uc911"}
                </button>
              ) : null}
            </div>

            <div className="rmList">
              {safeRobots.map((r) => {
                const checked = safeSelectedIds.includes(r.id);
                const isAuto = (r.mode || r.status || "").toUpperCase() === "AUTO";
                const statusCls = isAuto ? "sGreen" : "sOrange";
                const modeText = isAuto ? "\uc790\ub3d9 \ubaa8\ub4dc" : "\uc218\ub3d9 \ubaa8\ub4dc";
                const isWorking = r.status === "AUTO" || r.status === "RUNNING";
                const workText = isWorking ? "\uc791\uc5c5 \uc911" : "\ub300\uae30 \uc911";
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
                          <span className={`rmRowStatus ${statusCls}`}>{(modalType === "STOP_SELECT" || modalType === "RETURN_SELECT") ? workText : modeText}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rmSelectedCount">{safeSelectedIds.length}개의 로봇이 선택되었습니다</div>

            <div className="rmFooter">
              <button type="button" className="rmBtn ghost" onClick={onClose}>취소</button>
              <button
                type="button"
                className={`rmBtn solid solid-${theme}`}
                onClick={onNext}
                disabled={!safeSelectedIds.length}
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





