import { useEffect, useMemo, useState } from "react";
import AuthPanel from "../components/auth/AuthPanel";
import "./Login.css";

export default function Login() {
  const [mode, setMode] = useState("signin"); // "signin" | "signup"

  // ✅ /login?reset=1 로 들어오면 localStorage 초기화
  const shouldReset = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("reset") === "1";
  }, []);

  useEffect(() => {
    if (shouldReset) {
      localStorage.clear();
      // reset 파라미터 제거하고 깔끔한 /login으로 다시 진입
      window.history.replaceState({}, "", "/login");
    }
  }, [shouldReset]);

  return (
    <div className="loginPage">
      <div className="loginCard">
        {/* LEFT */}
        <AuthPanel mode={mode} onModeChange={setMode} />

        {/* RIGHT */}
        <aside className="loginRight">
          <div className="loginRightInner">
            <div className="brandLogo" aria-hidden="true">
              <div className="brandLogoRing">
                <div className="brandLogoInner">
                  <svg viewBox="0 0 24 24" width="34" height="34">
                    <path
                      fill="currentColor"
                      d="M12 3c4.4 0 8 3.6 8 8 0 4.9-4.1 9.8-8 10-3.9-.2-8-5.1-8-10 0-4.4 3.6-8 8-8Zm0 2a6 6 0 0 0-6 6c0 3.5 3 7.7 6 8 3-.3 6-4.5 6-8a6 6 0 0 0-6-6Z"
                    />
                  </svg>
                </div>
              </div>
              <span className="brandDot dot1" />
              <span className="brandDot dot2" />
            </div>

            <h2 className="brandName">Meerusfarm</h2>
            <p className="brandTag">Intelligent Agriculture Solutions</p>

            <div className="brandCopy">
              <p>혁신적인 AI 기술로 농업의 미래를 만들어갑니다</p>
              <p className="muted">실시간 모니터링 · 자동화 제어 · 데이터 분석</p>
            </div>

            <div className="brandBottom">
              <p className="small">Learn more about Meerusfarm</p>
              <p className="domain">meerusfarm.io</p>
            </div>

            {/* ✅ 디버그용 안내(원하면 삭제 가능) */}
            {shouldReset ? (
              <p style={{ marginTop: 14, fontSize: 12, opacity: 0.85 }}>
                저장된 로그인 정보가 초기화되었습니다.
              </p>
            ) : null}
          </div>

          <div className="loginRightFooter">
            <a href="#">Marketplace</a>
            <a href="#">License</a>
            <a href="#">Terms of Use</a>
            <a href="#">Blog</a>
          </div>
        </aside>
      </div>
    </div>
  );
}
