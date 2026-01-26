import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCurrentUser, logout } from "../../lib/auth";

function IconBack() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M15.5 19a1 1 0 0 1-.7-.3l-6-6a1 1 0 0 1 0-1.4l6-6a1 1 0 1 1 1.4 1.4L10.9 12l5.3 5.3A1 1 0 0 1 15.5 19Z"
      />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M9 18a1 1 0 0 1-.7-1.7l4.6-4.6-4.6-4.6A1 1 0 1 1 9.7 5.7l5.3 5.3a1 1 0 0 1 0 1.4l-5.3 5.3A1 1 0 0 1 9 18Z"
      />
    </svg>
  );
}

function IconUser() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2c-4 0-7.5 2.2-8.5 5.5A1 1 0 0 0 4.5 21h15a1 1 0 0 0 1-1.5C19.5 16.2 16 14 12 14Z"
      />
    </svg>
  );
}

function IconEdit() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25Zm2.92 2.83H5v-.92l9.06-9.06.92.92L5.92 20.08ZM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.13 1.13 3.75 3.75 1.13-1.13Z"
      />
    </svg>
  );
}

function IconLogout() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M10 17a1 1 0 0 1-1-1v-2H5a1 1 0 0 1 0-2h4V10a1 1 0 0 1 2 0v6a1 1 0 0 1-1 1Zm2-14h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7a1 1 0 0 1 0-2h7V5h-7a1 1 0 0 1 0-2Z"
      />
    </svg>
  );
}

function IconTrash() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M9 3h6l1 2h4a1 1 0 0 1 0 2h-1v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7H4a1 1 0 0 1 0-2h4l1-2Zm8 4H7v13h10V7Zm-6 2a1 1 0 0 1 1 1v7a1 1 0 0 1-2 0v-7a1 1 0 0 1 1-1Zm4 0a1 1 0 0 1 1 1v7a1 1 0 0 1-2 0v-7a1 1 0 0 1 1-1Z"
      />
    </svg>
  );
}

function safeDateLabel(raw) {
  if (!raw) return null;

  const d = new Date(raw);
  if (!Number.isNaN(d.getTime())) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}년 ${m}월 ${day}일`;
  }
  return String(raw);
}

function ListRow({ icon, iconClass, title, desc, danger, onClick }) {
  return (
    <button
      type="button"
      className={`acctRow ${danger ? "isDanger" : ""}`}
      onClick={onClick}
    >
      <span className={`acctRowIcon ${iconClass || ""}`}>{icon}</span>

      <span className="acctRowText">
        <span className="acctRowTitle">{title}</span>
        {desc ? <span className="acctRowDesc">{desc}</span> : null}
      </span>

      <span className="acctRowRight" aria-hidden="true">
        <ChevronRight />
      </span>
    </button>
  );
}

export default function AccountSettings() {
  const navigate = useNavigate();

  // ✅ 저장 후 돌아왔을 때 반영되도록 state로 관리
  const [user, setUser] = useState(() => getCurrentUser());

  // ✅ 다른 탭/페이지에서 localStorage user가 바뀌면 반영
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === "user") setUser(getCurrentUser());
    };
    window.addEventListener("storage", onStorage);

    // 같은 탭에서 navigate로 돌아오는 경우 대비: 마운트 시 한 번 갱신
    setUser(getCurrentUser());

    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const name =
    user?.name ||
    user?.full_name ||
    user?.nickname ||
    user?.username ||
    "사용자";

  const email =
    user?.email ||
    user?.userEmail ||
    user?.username ||
    "—";

  const joinedRaw =
    user?.joined ||
    user?.date_joined ||
    user?.created_at ||
    user?.createdAt ||
    user?.signup_date ||
    user?.signupDate;

  const joined = safeDateLabel(joinedRaw) || "—";

  // ✅ 프로필 이미지 URL
  const avatarUrl =
    user?.profile_image ||
    user?.profileImage ||
    user?.avatarUrl ||
    user?.avatar ||
    "";

  const onClickLogout = () => {
    const ok = confirm("로그아웃 하시겠습니까?");
    if (!ok) return;
    logout();
    navigate("/login", { replace: true });
  };

  const onClickWithdraw = () => {
    const ok = confirm("회원 탈퇴를 진행하시겠습니까?\n(데모: 실제 삭제는 백엔드 연결 필요)");
    if (!ok) return;
    alert("회원 탈퇴 처리 (데모)");
  };

  return (
    <div className="acctPage">
      <div className="acctCard">
        <div className="acctHeader">
          <button
            type="button"
            className="acctBackBtn"
            onClick={() => navigate("/settings")}
            aria-label="Back to settings"
          >
            <IconBack />
          </button>

          <div>
            <h2 className="acctTitle">계정</h2>
            <p className="acctSub">프로필 및 계정 관리</p>
          </div>
        </div>

        <div className="acctDivider" />

        <div className="acctProfile">
          <div className="acctAvatar" aria-hidden="true">
            {avatarUrl ? (
              <img className="acctAvatarImg" src={avatarUrl} alt="profile" />
            ) : (
              <IconUser />
            )}
          </div>

          <div className="acctProfileText">
            <div className="acctName">{name}</div>
            <div className="acctEmail">{email}</div>
            <div className="acctJoined">가입일: {joined}</div>
          </div>
        </div>

        <div className="acctDivider" />

        <div className="acctList">
          <ListRow
            icon={<IconEdit />}
            iconClass="isBlue"
            title="개인정보 수정"
            desc="이름, 이메일, 비밀번호 등 변경"
            onClick={() => navigate("/settings/account/edit")}
          />

          <div className="acctDivider" />

          <ListRow
            icon={<IconLogout />}
            iconClass="isOrange"
            title="로그아웃"
            desc="모든 기기에서 로그아웃"
            onClick={onClickLogout}
          />

          <div className="acctDivider" />

          <ListRow
            icon={<IconTrash />}
            iconClass="isRed"
            title="회원 탈퇴"
            desc="계정 및 모든 데이터 삭제"
            danger
            onClick={onClickWithdraw}
          />
        </div>

        <button
          type="button"
          className="acctSave"
          onClick={() => alert("설정 저장 (데모)")}
        >
          설정 저장
        </button>
      </div>
    </div>
  );
}
