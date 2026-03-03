import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useUserStore } from "@/stores/userStore";
import { useChatStore } from "@/stores/chatStore";
import { useTranslation } from "react-i18next";
import styles from "./LoginPage.module.css";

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
      if (email === "admin" && password === "1234") {
        login({
          accessToken: "demo-token",
          refreshToken: "demo-refresh",
          userId: "admin",
          role: "student",
        });

        await migrateGuestChats();
        clearGuestLocal();
        await fetchStudentChats();

        navigate("/home");
        return;
      }

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      if (!res.ok) {
        throw new Error("로그인 실패");
      }

      const data = await res.json();

      login({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        userId: data.user.id,
        role: data.user.role,
      });

      await migrateGuestChats();

      clearGuestLocal();

      await fetchStudentChats();

      navigate("/home");
    } catch (err) {
      console.error("로그인 오류:", err);
      setError(t("loginError"));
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