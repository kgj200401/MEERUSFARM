import "./topbar.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Search,
  Bell,
  ChevronDown,
  User,
  LayoutDashboard,
  Bot,
  Sprout,
  FileText,
  HelpCircle,
  Settings,
  Shield,
  ImageUp,
  ChevronLeft,
  LayoutGrid,
  Circle,
  LogOut,
} from "lucide-react";
import { fetchFarms, fetchRobotsByFarm } from "../../lib/dataApi";
import { logout } from "../../lib/auth";
import EnvironmentThresholdPanel from "../settings/EnvironmentThresholdPanel.jsx";

export default function Topbar({ user }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState(null); // null | "upload" | "farms" | "robots"
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("idle"); // idle | processing | done
  const [farms, setFarms] = useState([]);
  const [robots, setRobots] = useState([]);
  const [loadingFarms, setLoadingFarms] = useState(false);
  const [loadingRobots, setLoadingRobots] = useState(false);
  const wrapRef = useRef(null);
  const settingsRef = useRef(null);
  const searchInputRef = useRef(null);

  const displayName = user?.name || user?.username || "User";
  const roleRaw = String(user?.role || "Admin").toLowerCase();
  const role = roleRaw === "admin" ? "관리자" : "농장주";
  const avatarUrl = user?.profileImageUrl || user?.profile_image || user?.avatarUrl || "";

  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();

  const isStaff = !!(user?.is_staff || user?.isStaff);
  const navItems = useMemo(
    () => [
      { key: "dashboard", label: "대시보드", Icon: LayoutDashboard, path: "/dashboard" },
      { key: "robot", label: "로봇", Icon: Bot, path: "/robot" },
      { key: "farm", label: "농장", Icon: Sprout, path: "/farm" },
      { key: "report", label: "리포트", Icon: FileText, path: "/report" },
      { key: "faq", label: "FAQ", Icon: HelpCircle, path: "/faq" },
      { key: "master", label: "마스터", Icon: Shield, path: "/master", staffOnly: true },
    ].filter((item) => (item.staffOnly ? isStaff : true)).filter((item) => item.key !== "master"),
    [isStaff]
  );

  useEffect(() => {
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
        setPanel(null);
      }
      if (settingsRef.current && !settingsRef.current.contains(e.target)) {
        setSettingsOpen(false);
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

  useEffect(() => {
    if (!open || panel !== "farms") return;
    let mounted = true;
    const load = async () => {
      setLoadingFarms(true);
      try {
        const list = await fetchFarms();
        if (!mounted) return;
        const normalized = list.map((f) => ({
          id: f.farmId || f.id,
          name: f.name || f.address || `Farm ${f.farmId || f.id}`,
          address: f.address || "",
        }));
        setFarms(normalized);
      } catch {
        if (mounted) setFarms([]);
      } finally {
        if (mounted) setLoadingFarms(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [open, panel]);

  useEffect(() => {
    if (!open || panel !== "robots") return;
    let mounted = true;
    const load = async () => {
      setLoadingRobots(true);
      try {
        const farmList = farms.length
          ? farms
          : (await fetchFarms()).map((f) => ({
              id: f.farmId || f.id,
              name: f.name || f.address || `Farm ${f.farmId || f.id}`,
              address: f.address || "",
            }));
        if (mounted && farms.length === 0) setFarms(farmList);
        const robotChunks = await Promise.all(
          farmList.map(async (f) => {
            const res = await fetchRobotsByFarm(f.id);
            const list = res?.robots || [];
            return list.map((r) => ({
              id: r.robotId || r.id,
              name: r.name || r.SN || `Robot ${r.robotId || r.id}`,
              farmName: f.name,
              working: ["RUNNING", "AUTO"].includes((r.status || "").toUpperCase()),
            }));
          })
        );
        if (mounted) setRobots(robotChunks.flat());
      } catch {
        if (mounted) setRobots([]);
      } finally {
        if (mounted) setLoadingRobots(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [open, panel, farms]);

  const onImageUploadChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadStatus("processing");
    console.log("upload image:", file);
  };

  const goAccount = () => {
    setOpen(false);
    setPanel(null);
    navigate("/settings/account");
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
  const onLogout = () => {
    logout();
    setOpen(false);
    setPanel(null);
    navigate("/login");
  };

  return (
    <header className="tb">
      <div className="tbLeft">
        <button type="button" className="tbBrand" onClick={() => navigate("/dashboard")}>
          <span className="tbLogo" aria-hidden="true" />
          <span className="tbBrandText">Meerusfarm</span>
        </button>
      </div>

      <nav className="tbNav">
      {navItems.map(({ key, label, Icon, path }) => (
        <NavLink key={key} to={path} className={({ isActive }) => `tbNavBtn ${isActive ? "active" : ""}`}>
          {({ isActive }) => (
            <>
              <span className="tbNavIcon" aria-hidden="true">
                <Icon size={16} />
              </span>
              {isActive ? <span className="tbNavText">{label}</span> : null}
            </>
          )}
        </NavLink>
      ))}
      </nav>

      <div className="tbRight">
        <div className={`tbSearch ${searchOpen ? "open" : ""}`}>
          <button
            type="button"
            className="tbSearchBtn"
            onClick={() => {
              setSearchOpen(true);
              setTimeout(() => searchInputRef.current?.focus(), 0);
            }}
            aria-label="Search"
          >
            <Search className="tbIcon" />
          </button>
          <input
            ref={searchInputRef}
            className="tbSearchInput"
            placeholder="Search"
            onFocus={() => setSearchOpen(true)}
            onBlur={(e) => {
              if (!e.target.value) setSearchOpen(false);
            }}
          />
        </div>

        <div className="tbSettingsWrap" ref={settingsRef}>
          <button
            className="tbIconBtn tbFaint"
            type="button"
            title="Settings"
            onClick={() => {
              setSettingsOpen((prev) => !prev);
              setOpen(false);
              setPanel(null);
            }}
          >
            <Settings size={18} />
          </button>
          {settingsOpen ? (
            <div className="tbSettingsPanel" role="dialog" aria-label="Alarm settings">
              <EnvironmentThresholdPanel variant="popover" />
            </div>
          ) : null}
        </div>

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

                  <button className="tbMenuItem" type="button" role="menuitem" onClick={onLogout}>
                    <span className="tbMenuIcon"><LogOut size={18} /></span>
                    <span className="tbMenuText">로그아웃</span>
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
                        {loadingFarms ? (
                          <div className="tbEmpty">불러오는 중...</div>
                        ) : farms.length === 0 ? (
                          <div className="tbEmpty">연결된 농장 데이터가 없습니다.</div>
                        ) : (
                          farms.map((f) => (
                            <button
                              key={f.id || f.name}
                              type="button"
                              className="tbListRow tbListRowBtn"
                              onClick={() => goFarmDetail(f.id || f.farmId)}
                            >
                              <div className="tbListMain">
                                <span className="tbListTitle">{f.name || "Farm"}</span>
                                <span className="tbListSub">{f.address || "-"}</span>
                              </div>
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
                        {loadingRobots ? (
                          <div className="tbEmpty">불러오는 중...</div>
                        ) : robots.length === 0 ? (
                          <div className="tbEmpty">등록된 로봇 데이터가 없습니다.</div>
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
                                <span className="tbListSub">{r.farmName || "농장 미지정"}</span>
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
