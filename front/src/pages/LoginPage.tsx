import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useUserStore } from "@/stores/userStore";
import { useChatStore } from "@/stores/chatStore";
import { useTranslation } from "react-i18next";
import styles from "./LoginPage.module.css";
import { loginApi } from "@/lib/api";

export default function LoginPage() {
  const navigate = useNavigate();

  const {
    migrateGuestChats,
    fetchStudentChats,
    clearGuestLocal,
  } = useChatStore();

  const { login } = useUserStore();
  const { t } = useTranslation("auth");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError(t("required"));
      return;
    }

    try {
      setLoading(true);
      setError(null);
      //데모 계정 
      // if (email === "admin" && password === "1234") {
      //   login({
      //     accessToken: "demo-token",
      //     refreshToken: "demo-refresh",
      //     userId: "admin",
      //     role: "student",
      //   });

      //   await migrateGuestChats();
      //   clearGuestLocal();
      //   await fetchStudentChats();

      //   navigate("/home");
      //   return;
      // }

      const data = await loginApi(email, password);

      // refresh token은 백엔드에서 httpOnly cookie로만 관리
      login({
        accessToken: data.accessToken,
        refreshToken: null,
        userId: data.user.id,
        role: data.user.role === "STUDENT" ? "student" : "guest",
      });

      await migrateGuestChats();

      clearGuestLocal();

      await fetchStudentChats();

      navigate("/home");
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
          <h1>대구가톨릭대학교</h1>
        </div>

        <div className={styles.formGroup}>
          <label>{t("email")}</label>
          <input
            placeholder={t("emailPlaceholder")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleLogin();
            }}
          />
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
      </div>
    </div>
  );
}