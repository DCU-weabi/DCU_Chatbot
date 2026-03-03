import styles from "./Header.module.css";
import { useUserStore } from "@/stores/userStore";
import { useChatStore } from "@/stores/chatStore";
import { useNavigate } from "react-router-dom";
import Button from "@/components/common/Button";
import { useTranslation } from "react-i18next";

export default function Header() {
  const { isLoggedIn, logout } = useUserStore();
  const {
    resetToGuestMode,
    hydrateGuestChats,
  } = useChatStore();

  const navigate = useNavigate();

  const { t, i18n } = useTranslation(["common", "auth"]);
  const handleClick = () => {
    if (isLoggedIn) {
      logout();
      resetToGuestMode();
      hydrateGuestChats();
      navigate("/");
    } else {
      navigate("/login");
    }
  };

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <img
          src="/img/dcu_logo.png"
          alt={t("logoAlt", { ns: "common" })}
        />
        <h1 className={styles.title}>{t("universityName", { ns: "common" })}</h1>
      </div>

      <div className={styles.actions}>
        <Button
          onClick={handleClick}
          variant="outline"
        >
          {isLoggedIn
            ? t("logout", { ns: "auth" })
            : t("login", { ns: "auth" })}
        </Button>

        <select
          className={styles.select}
          value={i18n.language}
          onChange={(e) => {
            const lang = e.target.value;
            i18n.changeLanguage(lang);
            localStorage.setItem("lang", lang);
          }}
        >
          <option value="ko">KO</option>
          <option value="en">EN</option>
          <option value="ja">JA</option>
          <option value="zh-CN">CN</option>
          <option value="zh-TW">TW</option>
        </select>
      </div>
    </header>
  );
}