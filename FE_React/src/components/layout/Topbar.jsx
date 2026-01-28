import "./topbar.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Bell, ChevronDown, User, LayoutGrid, Circle, ImageUp, ChevronLeft } from "lucide-react";
import { api } from "../../lib/api";

export default function Topbar({ user }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState(null); // null | "upload" | "farms" | "robots"
  const [uploadStatus, setUploadStatus] = useState("idle"); // idle | processing | done
  const [farmList, setFarmList] = useState(null);
  const wrapRef = useRef(null);

  const displayName = user?.name || user?.username || "User";
  const role = user?.role || "Admin";
  const avatarUrl = user?.profileImageUrl || user?.profile_image || user?.avatarUrl || "";

  useEffect(() => {
    let alive = true;
    const loadFarms = async () => {
      try {
        const res = await api.get("/api/farms");
        const list = (res.data?.farms || []).map((f) => ({
          id: f.farmId ?? f.id,
          name: f.name || f.address || `Farm ${f.farmId ?? f.id}`,
        }));
        if (alive) setFarmList(list);
      } catch (err) {
        if (alive) setFarmList([]);
      }
    };
    loadFarms();
    return () => { alive = false; };
  }, []);

  const farms = useMemo(
    () => (farmList ?? user?.farms ?? user?.farmList ?? user?.farm_list ?? []),
    [farmList, user]
  );

  const robots = useMemo(
    () => user?.robots || user?.robotList || user?.robot_list || [
      { id: "R1", name: "로봇 1", farmName: "Farm 1", working: true },
      { id: "R2", name: "로봇 2", farmName: "Farm 2", working: false },
    ],
    [user]
  );

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();

  useEffect(() => {
    const onDown = (e) => {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(e.target)) {
        setOpen(false);
        setPanel(null);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        setPanel(null);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const onImageUploadChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadStatus("processing");
    // TODO: 병해충 확률 분석용 업로드 로직 연결
    // 예: uploadPestImage(file)
    console.log("upload image:", file);
  };

  const goAccount = () => {
    setOpen(false);
    setPanel(null);
    navigate("/settings/account"); // ✅ http://localhost:5173/settings/account
  };

  const goFarmDetail = (farmId) => {
    if (!farmId) return;
    setOpen(false);
    setPanel(null);
    navigate(`/farm/${farmId}`);
  };

  const goRobotDetail = (robotId) => {
    if (!robotId) return;
    setOpen(false);
    setPanel(null);
    navigate(`/robot/${robotId}`);
  };

  return (
    <header className="tb">
      <div />

      <div className="tbSearch">
        <Search size={18} className="tbIcon" />
        <input className="tbSearchInput" placeholder="Search" />
      </div>

      <div className="tbRight">
        <button className="tbNoti tbFaint" type="button" title="Notifications">
          <Bell size={20} className="tbNotiIcon" />
          <span className="tbDot" aria-hidden="true" />
        </button>

        <div className="tbProfileWrap" ref={wrapRef}>
          <button
            type="button"
            className={`tbProfileBtn tbFaint ${open ? "isOpen" : ""}`}
            onClick={() => setOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={open}
          >
            {avatarUrl ? (
              <img className="tbAvatarImg" src={avatarUrl} alt={`${displayName} avatar`} />
            ) : (
              <div className="tbAvatarFallback" aria-hidden="true">
                {initials || "U"}
              </div>
            )}

            <div className="tbMeta">
              <div className="tbName">{displayName}</div>
              <div className="tbRole">{role}</div>
            </div>

            <ChevronDown size={18} className={`tbChevIcon ${open ? "rot" : ""}`} />
          </button>

          {open && (
            <div className="tbMenu" role="menu">
              {!panel && (
                <>
                  <button className="tbMenuItem" type="button" role="menuitem" onClick={goAccount}>
                    <span className="tbMenuIcon"><User size={18} /></span>
                    <span className="tbMenuText">마이페이지</span>
                  </button>

                  <button
                    className="tbMenuItem"
                    type="button"
                    role="menuitem"
                    onClick={() => setPanel("upload")}
                  >
                    <span className="tbMenuIcon"><ImageUp size={18} /></span>
                    <span className="tbMenuText">이미지 업로드</span>
                  </button>

                  <button
                    className="tbMenuItem"
                    type="button"
                    role="menuitem"
                    onClick={() => setPanel("farms")}
                  >
                    <span className="tbMenuIcon"><LayoutGrid size={18} /></span>
                    <span className="tbMenuText">농장 목록</span>
                  </button>

                  <button
                    className="tbMenuItem"
                    type="button"
                    role="menuitem"
                    onClick={() => setPanel("robots")}
                  >
                    <span className="tbMenuIcon"><Circle size={18} /></span>
                    <span className="tbMenuText">로봇 목록</span>
                  </button>
                </>
              )}

              {panel && (
                <div className="tbPanel">
                  <button
                    type="button"
                    className="tbPanelBack"
                    onClick={() => setPanel(null)}
                  >
                    <ChevronLeft size={16} />
                    <span>뒤로</span>
                  </button>

                  {panel === "upload" && (
                    <div className="tbPanelBody">
                      <div className="tbPanelTitle">이미지 업로드</div>
                      <p className="tbPanelDesc">
                        사용자가 직접 촬영한 사진을 업로드하면 AI가 병해충 확률을 분석합니다.
                        분석 중에는 종료하지 말고 잠시만 기다려 주세요.
                      </p>
                      <label className="tbUploadBtn" htmlFor="tbPestImageUpload">
                        이미지 선택
                      </label>
                      <input
                        id="tbPestImageUpload"
                        className="tbFileInput"
                        type="file"
                        accept="image/*"
                        onChange={onImageUploadChange}
                      />
                      {uploadStatus === "processing" && (
                        <div className="tbUploadStatus">
                          <span className="tbSpinner" aria-hidden="true" />
                          AI 분석 중입니다. 잠시만 기다려 주세요.
                        </div>
                      )}
                    </div>
                  )}

                  {panel === "farms" && (
                    <div className="tbPanelBody">
                      <div className="tbPanelTitle">농장 목록</div>
                      <div className="tbList">
                        {farms.length === 0 ? (
                          <div className="tbEmpty">연결된 농장이 없습니다.</div>
                        ) : (
                          farms.map((f) => (
                            <button
                              key={f.id || f.name}
                              type="button"
                              className="tbListRow tbListRowBtn"
                              onClick={() => goFarmDetail(f.id || f.farmId)}
                            >
                              <span className="tbListTitle">{f.name || "Farm"}</span>
                              <span className="tbListSub">{f.id || f.farmId || "-"}</span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}

                  {panel === "robots" && (
                    <div className="tbPanelBody">
                      <div className="tbPanelTitle">로봇 목록</div>
                      <div className="tbList">
                        {robots.length === 0 ? (
                          <div className="tbEmpty">등록된 로봇이 없습니다.</div>
                        ) : (
                          robots.map((r) => (
                            <button
                              key={r.id || r.name}
                              type="button"
                              className="tbListRow tbListRowBtn"
                              onClick={() => goRobotDetail(r.id || r.robotId)}
                            >
                              <div className="tbListMain">
                                <span className="tbListTitle">{r.name || "로봇"}</span>
                                <span className="tbListSub">{r.farmName || r.farm || "농장 미지정"}</span>
                              </div>
                              <span className={`tbBadge ${r.working ? "isOn" : "isOff"}`}>
                                {r.working ? "작업중" : "대기중"}
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
