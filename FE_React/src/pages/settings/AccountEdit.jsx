import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCurrentUser } from "../../lib/auth";
import { api } from "../../lib/api";

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || "http://127.0.0.1:8000";

function normalizeImageUrl(url) {
  if (!url) return "";
  if (typeof url !== "string") return "";

  // ✅ blob URL은 새로고침 후 무조건 깨지므로 "저장된 값"으로는 쓰지 않기
  if (url.startsWith("blob:")) return "";

  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/")) return `${API_ORIGIN}${url}`; // ✅ /media/... 보정
  return url;
}

function isBlobUrl(url) {
  return typeof url === "string" && url.startsWith("blob:");
}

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
function IconCamera() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M9 4 7.2 6H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-2.2L15 4H9Zm3 14a4 4 0 1 1 0-8 4 4 0 0 1 0 8Z"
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
function IconMail() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 3.2-8 5.2-8-5.2V6l8 5.2L20 6v1.2Z"
      />
    </svg>
  );
}
function IconLock() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-2a2 2 0 1 1 4 0v2h-4V7Z"
      />
    </svg>
  );
}

function Field({ label, icon, children, hint }) {
  return (
    <div className="editField">
      <div className="editLabelRow">
        <span className="editLabel">{label}</span>
        {hint ? <span className="editHint">{hint}</span> : null}
      </div>
      <div className="editInputWrap">
        <span className="editIcon">{icon}</span>
        {children}
      </div>
    </div>
  );
}

function isImageFile(file) {
  return !!file && file.type.startsWith("image/");
}

export default function AccountEdit() {
  const navigate = useNavigate();

  // ✅ user는 mount 때 다시 읽어서 최신값 반영
  const [user, setUser] = useState(() => getCurrentUser());
  useEffect(() => {
    setUser(getCurrentUser());
  }, []);

  const fileInputRef = useRef(null);

  const [avatarFile, setAvatarFile] = useState(null);

  // ✅ 초기값은 "저장 가능한 URL(서버/절대경로)"만
  const initialName =
    user?.name || user?.full_name || user?.nickname || user?.username || "";
  const initialEmail =
    user?.email || user?.userEmail || user?.username || "";
  const initialAvatarUrl = normalizeImageUrl(
    user?.profile_image || user?.profileImage || user?.avatar || user?.avatarUrl || ""
  );

  const [name, setName] = useState(initialName);
  const [email] = useState(initialEmail);
  const [avatarPreview, setAvatarPreview] = useState(initialAvatarUrl);

  // ✅ user가 바뀌면(예: 저장 후 재진입) input/preview도 동기화
  // 단, 지금 파일 선택 중(avatarFile 있음)이면 미리보기 유지
  useEffect(() => {
    if (avatarFile) return;

    const nextName =
      user?.name || user?.full_name || user?.nickname || user?.username || "";
    const nextAvatar = normalizeImageUrl(
      user?.profile_image || user?.profileImage || user?.avatar || user?.avatarUrl || ""
    );

    setName(nextName);
    setAvatarPreview(nextAvatar);
  }, [user, avatarFile]);

  // ✅ avatarFile이 바뀌면 blob 미리보기 생성 + cleanup에서 revoke
  useEffect(() => {
    if (!avatarFile) return;

    const url = URL.createObjectURL(avatarFile);
    setAvatarPreview(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [avatarFile]);

  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [newPw2, setNewPw2] = useState("");
  const [error, setError] = useState("");

  const onPickAvatar = () => fileInputRef.current?.click();

  const onAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isImageFile(file)) return setError("이미지 파일만 업로드할 수 있어요.");
    if (file.size > 3 * 1024 * 1024) return setError("이미지는 3MB 이하로 업로드해 주세요.");

    setError("");
    setAvatarFile(file); // ✅ 미리보기는 useEffect에서 생성
  };

  const onRemoveAvatar = () => {
    setAvatarFile(null);

    // ✅ blob이면 제거 시점에 img src를 즉시 끊어주면 깔끔
    setAvatarPreview("");

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const onSave = async () => {
    setError("");

    if (!name.trim()) return setError("이름을 입력해주세요.");

    const wantsPwChange = currentPw || newPw || newPw2;
    if (wantsPwChange) {
      if (!currentPw || !newPw || !newPw2) return setError("비밀번호 항목을 모두 입력해주세요.");
      if (newPw.length < 8) return setError("새 비밀번호는 8자 이상이어야 합니다.");
      if (newPw !== newPw2) return setError("새 비밀번호가 일치하지 않습니다.");
    }

    const formData = new FormData();
    formData.append("name", name);

    if (avatarFile) formData.append("profile_image", avatarFile);

    if (wantsPwChange) {
      formData.append("currentPassword", currentPw);
      formData.append("newPassword", newPw);
    }

    try {
      const res = await api.patch("/api/me/", formData); // ✅ multipart 자동

      // ✅ 서버가 내려준 user 반영 + localStorage 저장(여기에 blob 저장 금지)
      if (res.data?.user) {
        const next = {
          ...res.data.user,
          profile_image: normalizeImageUrl(res.data.user.profile_image),
        };

        localStorage.setItem("user", JSON.stringify(next));
        setUser(next);

        // ✅ 저장 직후: 파일 선택 상태 해제(이때 blob revoke는 useEffect cleanup이 처리)
        setAvatarFile(null);
        setAvatarPreview(next.profile_image || "");
      }

      navigate("/settings/account");
    } catch (err) {
      console.log("ME PATCH ERROR:", err?.response?.status, err?.response?.data);
      setError(err?.response?.data?.error || "저장에 실패했습니다.");
    }
  };

  return (
    <div className="acctPage">
      <div className="acctCard">
        <div className="acctHeader">
          <button
            type="button"
            className="acctBackBtn"
            onClick={() => navigate("/settings/account")}
            aria-label="Back to account"
          >
            <IconBack />
          </button>

          <div>
            <h2 className="acctTitle">개인정보 수정</h2>
            <p className="acctSub">이름, 이메일, 비밀번호, 프로필 이미지 변경</p>
          </div>
        </div>

        <div className="acctDivider" />

        <div className="editSectionTitle">프로필 이미지</div>

        <div className="editAvatarRow">
          <div className="editAvatar">
            {avatarPreview ? (
              <img
                className="editAvatarImg"
                src={avatarPreview}
                alt="profile preview"
                onError={() => {
                  console.log("IMG LOAD FAILED:", avatarPreview);
                }}
              />
            ) : (
              <div className="editAvatarFallback" aria-hidden="true">
                <IconUser />
              </div>
            )}

            <button type="button" className="editAvatarBtn" onClick={onPickAvatar}>
              <IconCamera />
              <span>사진 변경</span>
            </button>
          </div>

          <div className="editAvatarActions">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={onAvatarChange}
              style={{ display: "none" }}
            />

            <button type="button" className="editGhostBtn" onClick={onPickAvatar}>
              파일 선택
            </button>

            <button
              type="button"
              className="editGhostBtn danger"
              onClick={onRemoveAvatar}
              disabled={!avatarPreview && !avatarFile}
            >
              제거
            </button>

            <p className="editAvatarHelp">JPG/PNG 권장 · 최대 3MB</p>
          </div>
        </div>

        <div className="acctDivider" />

        <div className="editSectionTitle">기본 정보</div>

        <Field label="이름" icon={<IconUser />}>
          <input
            className="editInput"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="이름을 입력하세요"
          />
        </Field>

        <Field label="이메일" icon={<IconMail />} hint="읽기 전용">
          <input className="editInput isReadOnly" value={email} readOnly />
        </Field>

        <div className="acctDivider" />

        <div className="editSectionTitle">비밀번호 변경</div>

        <Field label="현재 비밀번호" icon={<IconLock />}>
          <input
            className="editInput"
            type="password"
            value={currentPw}
            onChange={(e) => setCurrentPw(e.target.value)}
            placeholder="현재 비밀번호"
          />
        </Field>

        <Field label="새 비밀번호" icon={<IconLock />} hint="8자 이상">
          <input
            className="editInput"
            type="password"
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            placeholder="새 비밀번호"
          />
        </Field>

        <Field label="새 비밀번호 확인" icon={<IconLock />}>
          <input
            className="editInput"
            type="password"
            value={newPw2}
            onChange={(e) => setNewPw2(e.target.value)}
            placeholder="새 비밀번호 확인"
          />
        </Field>

        {error ? <p className="editError">{error}</p> : null}

        <button type="button" className="acctSave" onClick={onSave}>
          설정 저장
        </button>
      </div>
    </div>
  );
}
