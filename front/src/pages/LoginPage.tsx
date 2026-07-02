import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useUserStore } from "@/stores/userStore";
import { useChatStore } from "@/stores/chatStore";
import { useTranslation } from "react-i18next";
import styles from "./LoginPage.module.css";
import { loginApi } from "@/lib/api";

const EMAIL_DOMAIN = "@cu.ac.kr";

function normalizeEmailLocalPart(value: string) {
  return value.replace(/@cu\.ac\.kr$/i, "").replace(/\s/g, "");
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const isStaffLogin = location.pathname === "/staff-login";

  const {
    migrateGuestChats,
    fetchStudentChats,
    clearGuestLocal,
  } = useChatStore();

  const { login } = useUserStore();
  const { t } = useTranslation("auth");

  const [emailLocalPart, setEmailLocalPart] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!emailLocalPart.trim() || !password.trim()) {
      setError(t("required"));
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const email = `${emailLocalPart.trim()}${EMAIL_DOMAIN}`;
      const data = await loginApi(email, password);
      const userRole =
        data.user.role === "ADMIN"
          ? "admin"
          : data.user.role === "STUDENT"
            ? "student"
            : "guest";

      if (isStaffLogin && userRole !== "admin") {
        setError(t("staffOnlyError"));
        return;
      }

      login({
        accessToken: data.accessToken,
        refreshToken: null,
        userId: data.user.id,
        role: userRole,
      });

      if (data.user.role === "STUDENT") {
        await migrateGuestChats();
        clearGuestLocal();
        await fetchStudentChats();
      }

      navigate(data.user.role === "ADMIN" ? "/admin" : "/home");
    } catch (err) {
      console.error("로그인 오류:", err);
      const msg =
        err instanceof Error && err.message ? err.message : t("loginError");
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        <div className={styles.logoArea}>
          <img
            src="/img/dcu_logo.png"
            alt="DCU Logo"
            className={styles.logo}
          />
          <h1>DCU 컴퓨터소프트웨어학부</h1>
        </div>

        <p className={styles.subtitle}>
          {isStaffLogin ? t("staffLogin") : t("login")}
        </p>

        <div className={styles.formGroup}>
          <label>{t("email")}</label>
          <div className={styles.emailField}>
            <input
              placeholder="이메일 아이디"
              value={emailLocalPart}
              onChange={(e) => setEmailLocalPart(normalizeEmailLocalPart(e.target.value))}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleLogin();
              }}
            />
            <span className={styles.emailSuffix}>{EMAIL_DOMAIN}</span>
          </div>
        </div>

        <div className={styles.formGroup}>
          <label>{t("password")}</label>
          <input
            type="password"
            placeholder={t("passwordPlaceholder")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleLogin();
            }}
          />
        </div>

        {error && <p className={styles.errorText}>{error}</p>}

        <button
          className={styles.loginBtn}
          onClick={handleLogin}
          disabled={loading}
        >
          {loading ? t("loggingIn") : t("login")}
        </button>

        {!isStaffLogin && (
          <Link to="/signup" className={styles.signupLink}>
            회원가입
          </Link>
        )}
      </div>
    </div>
  );
}
