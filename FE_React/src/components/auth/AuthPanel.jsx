import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../../lib/auth"; // AuthPanel.jsx 기준 경로: src/lib/auth.js
import { api } from "../../lib/api";

function IconMail(props) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...props}>
      <path
        fill="currentColor"
        d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 3.2-8 5.2-8-5.2V6l8 5.2L20 6v1.2Z"
      />
    </svg>
  );
}

function IconLock(props) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...props}>
      <path
        fill="currentColor"
        d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-2a2 2 0 1 1 4 0v2h-4V7Z"
      />
    </svg>
  );
}

function IconUser(props) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...props}>
      <path
        fill="currentColor"
        d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2c-4 0-7.5 2.2-8.5 5.5A1 1 0 0 0 4.5 21h15a1 1 0 0 0 1-1.5C19.5 16.2 16 14 12 14Z"
      />
    </svg>
  );
}

function IconPhone(props) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...props}>
      <path
        fill="currentColor"
        d="M17 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2Zm-5 19a1.5 1.5 0 1 1 0-3a1.5 1.5 0 0 1 0 3Zm4-5H8V6h8Z"
      />
    </svg>
  );
}

function IconEye({ open }) {
  return open ? (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 5c5.5 0 9.8 4.2 11 7-1.2 2.8-5.5 7-11 7S2.2 14.8 1 12c1.2-2.8 5.5-7 11-7Zm0 2C7.7 7 4.3 10.1 3.2 12 4.3 13.9 7.7 17 12 17s7.7-3.1 8.8-5C19.7 10.1 16.3 7 12 7Zm0 2.5A2.5 2.5 0 1 1 12 14a2.5 2.5 0 0 1 0-5Z"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M2.1 3.5 3.5 2.1 21.9 20.5 20.5 21.9l-3-3c-1.6.7-3.4 1.1-5.5 1.1-5.5 0-9.8-4.2-11-7 .7-1.7 2.3-3.7 4.5-5.2l-3.4-3.3Zm5.1 5.1c-1.8 1.2-3.2 2.8-4 3.4 1.1 1.9 4.5 5 8.8 5 1.5 0 2.9-.4 4.1-.9l-1.7-1.7a3.5 3.5 0 0 1-4.8-4.8L7.2 8.6Zm4.8 4.8 2.8 2.8a2.5 2.5 0 0 0-2.8-2.8ZM12 5c5.5 0 9.8 4.2 11 7-.5 1.2-1.5 2.5-2.8 3.8l-2.2-2.2c1.3-1.1 2.3-2.3 2.8-3.1C19.7 10.1 16.3 7 12 7c-1 0-2 .2-2.9.5L7.4 5.8C8.8 5.3 10.3 5 12 5Z"
      />
    </svg>
  );
}

function Field({ label, required, leftIcon, right, children }) {
  return (
    <div className="authField">
      <label className="authLabel">
        {label}
        {required ? <span className="authReq">*</span> : null}
      </label>
      <div className="authInputWrap">
        <span className="authIcon">{leftIcon}</span>
        {children}
        {right}
      </div>
    </div>
  );
}

export default function AuthPanel({ mode, onModeChange }) {
  const navigate = useNavigate();
  const isSignUp = mode === "signup";

  // ✅ 충돌 방지: setError 대신 setAuthError 사용
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [keep, setKeep] = useState(true);

  const pwMismatch = useMemo(() => {
    if (!isSignUp) return false;
    if (!password || !password2) return false;
    return password !== password2;
  }, [isSignUp, password, password2]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");

    if (isSignUp) {
      if (pwMismatch) {
        setAuthError("Passwords do not match.");
        return;
      }
      try {
        setLoading(true);
        await api.post("/api/auth/signup/", {
          name,
          email,
          phone,
          password,
        });
        onModeChange("signin");
      } catch (err) {
        setAuthError(
          err?.response?.data?.error ||
            "회원가입에 실패했습니다. 입력값을 확인하세요."
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    // ✅ 로그인
    try {
      setLoading(true);

      // 백엔드가 username을 받는다면 username: email 형태로
      // 백엔드가 email을 받는다면 login({ email, password })로 바꿔줘.
      await login({ email, password });

      // keep me logged in 체크를 반영하고 싶으면:
      // - 체크 해제 시 sessionStorage에 저장하도록 auth.js 수정 가능
      // 지금은 localStorage 고정

      navigate("/dashboard");
    } catch (err) {
      setAuthError(
        err?.response?.data?.detail ||
          "로그인에 실패했습니다. 아이디/비밀번호를 확인하세요."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="loginLeft">
      {/* ✅ Sign Up 화면에서는 Back to dashboard 제거 */}
      {!isSignUp ? (
        <a className="authBack" href="#">
          ← Back to dashboard
        </a>
      ) : null}

      <div className="authHead">
        <h1 className="authTitle">{isSignUp ? "Sign Up" : "Sign In"}</h1>
        <p className="authSub">
          {isSignUp
            ? "Create your account with your details"
            : "Enter your email and password to sign in"}
        </p>
      </div>

      <form className="authForm" onSubmit={onSubmit}>
        {isSignUp ? (
          <Field label="Name" required leftIcon={<IconUser />}>
            <input
              className="authInput"
              type="text"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </Field>
        ) : null}

        {isSignUp ? (
          <Field label="Phone" required leftIcon={<IconPhone />}>
            <input
              className="authInput"
              type="tel"
              placeholder="01012345678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </Field>
        ) : null}

        <Field label="Email" required leftIcon={<IconMail />}>
          <input
            className="authInput"
            type="email"
            placeholder="mail@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>

        <Field
          label="Password"
          required
          leftIcon={<IconLock />}
          right={
            <button
              type="button"
              className="authIconBtn"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? "Hide password" : "Show password"}
            >
              <IconEye open={showPw} />
            </button>
          }
        >
          <input
            className="authInput"
            type={showPw ? "text" : "password"}
            placeholder="Min. 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
        </Field>

        {isSignUp ? (
          <>
            <Field label="Confirm Password" required leftIcon={<IconLock />}>
              <input
                className="authInput"
                type={showPw ? "text" : "password"}
                placeholder="Re-enter password"
                value={password2}
                onChange={(e) => setPassword2(e.target.value)}
                minLength={8}
                required
              />
            </Field>
          </>
        ) : null}

        {!isSignUp ? (
          <div className="authRow">
            <label className="authCheck">
              <input
                type="checkbox"
                checked={keep}
                onChange={(e) => setKeep(e.target.checked)}
              />
              <span>Keep me logged in</span>
            </label>

            <a className="authLink" href="#">
              Forgot password?
            </a>
          </div>
        ) : (
          <div className="authRow" style={{ justifyContent: "flex-end" }}>
            <span className="authHint">Already have an account?</span>
          </div>
        )}

        {/* ✅ 에러 표시 */}
        {authError ? <p className="authError">{authError}</p> : null}

        <button
          className="authPrimary"
          type="submit"
          disabled={(isSignUp && pwMismatch) || loading}
        >
          {loading ? "Signing in..." : isSignUp ? "Create Account" : "Sign In"}
        </button>

        <p className="authFoot">
          {isSignUp ? (
            <>
              Already have an account?{" "}
              <button
                type="button"
                className="authLinkBtn"
                onClick={() => {
                  setAuthError("");
                  onModeChange("signin");
                }}
              >
                Sign In
              </button>
            </>
          ) : (
            <>
              Not registered yet?{" "}
              <button
                type="button"
                className="authLinkBtn"
                onClick={() => {
                  setAuthError("");
                  onModeChange("signup");
                }}
              >
                Create an Account
              </button>
            </>
          )}
        </p>

        <p className="authCopyright">© 2025 Meerusfarm. All Rights Reserved.</p>
      </form>
    </section>
  );
}
