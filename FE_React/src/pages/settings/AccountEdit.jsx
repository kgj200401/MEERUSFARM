import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCurrentUser } from "../../lib/auth";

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

function safeParseUser() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function AccountEdit() {
  const navigate = useNavigate();
  const user = useMemo(() => getCurrentUser(), []);

  const initialName =
    user?.name || user?.full_name || user?.nickname || user?.username || "";

  const initialEmail =
    user?.email || user?.userEmail || user?.username || "";

  // 백엔드가 프로필 이미지 URL을 내려주면 여기서 사용
  const initialAvatarUrl =
    user?.profile_image ||
    user?.profileImage ||
    user?.avatar ||
    user?.avatarUrl ||
    "";

  const [name, setName] = useState(initialName);
  const [email] = useState(initialEmail); // 읽기전용 추천

  // ✅ 프로필 이미지 상태
  const fileInputRef = useRef(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(initialAvatarUrl);
  const [removedAvatar, setRemovedAvatar] = useState(false); // 제거 버튼 누른 상태 추적

  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [newPw2, setNewPw2] = useState("");
  const [error, setError] = useState("");

  const onPickAvatar = () => fileInputRef.current?.click();

  // ✅ blob url 정리(메모리 누수 방지)
  const revokeIfBlob = (url) => {
    if (url && typeof url === "string" && url.startsWith("blob:")) {
      URL.revokeObjectURL(url);
    }
  };

  useEffect(() => {
    return () => {
      // 언마운트 시 blob 정리
      revokeIfBlob(avatarPreview);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isImageFile(file)) {
      setError("이미지 파일만 업로드할 수 있어요.");
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      setError("이미지는 3MB 이하로 업로드해 주세요.");
      return;
    }

    setError("");
    setRemovedAvatar(false);
    setAvatarFile(file);

    // 이전 blob preview면 정리
    revokeIfBlob(avatarPreview);

    // 새 미리보기 생성
    const url = URL.createObjectURL(file);
    setAvatarPreview(url);
  };

  const onRemoveAvatar = () => {
    // 이전 blob preview면 정리
    revokeIfBlob(avatarPreview);

    setAvatarFile(null);
    setAvatarPreview("");
    setRemovedAvatar(true);

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const onSave = async () => {
    setError("");

    if (!name.trim()) {
      setError("이름을 입력해주세요.");
      return;
    }

    const wantsPwChange = currentPw || newPw || newPw2;
    if (wantsPwChange) {
      if (!currentPw || !newPw || !newPw2) {
        setError("비밀번호 변경을 위해 모든 비밀번호 항목을 입력해주세요.");
        return;
      }
      if (newPw.length < 8) {
        setError("새 비밀번호는 8자 이상이어야 합니다.");
        return;
      }
      if (newPw !== newPw2) {
        setError("새 비밀번호가 일치하지 않습니다.");
        return;
      }
    }

    // ✅ 나중에 Django로 보내기 좋은 FormData 형태
    const formData = new FormData();
    formData.append("name", name);
    formData.append("email", email);

    // 프로필 이미지 업로드 키(백엔드에 맞춰 필요 시 변경)
    if (avatarFile) formData.append("profile_image", avatarFile);

    // ✅ 백엔드 patch 코드가 currentPassword/newPassword를 받으므로 맞춤
    if (wantsPwChange) {
      formData.append("currentPassword", currentPw);
      formData.append("newPassword", newPw);
    }

    // TODO: Django API 연결 (예: PATCH /api/me/ with multipart/form-data)
    // await api.patch("/api/me/", formData, { headers: { "Content-Type": "multipart/form-data" } });

    // ✅ (중요) 저장(데모)라도 계정 화면에서 바로 보이게 localStorage.user 업데이트
    const prevUser = safeParseUser();

    const nextUser = {
      ...prevUser,
      name,
      email,
      // 파일 선택했다면 blob preview를 저장(데모용)
      // 실제 서버 연결 후엔 서버가 내려준 이미지 URL로 업데이트해야 함
      profile_image: removedAvatar ? "" : (avatarPreview || prevUser.profile_image || ""),
    };

    localStorage.setItem("user", JSON.stringify(nextUser));

    alert(
      `저장(데모)\n이름:${name}\n이메일:${email}\n프로필이미지:${avatarFile ? avatarFile.name : removedAvatar ? "제거" : "변경없음"}\n비밀번호변경:${wantsPwChange ? "Y" : "N"}`
    );

    navigate("/settings/account");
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

        {/* ✅ 프로필 이미지 섹션 */}
        <div className="editSectionTitle">프로필 이미지</div>

        <div className="editAvatarRow">
          <div className="editAvatar">
            {avatarPreview ? (
              <img className="editAvatarImg" src={avatarPreview} alt="profile preview" />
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
              title="미리보기/선택 제거"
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
