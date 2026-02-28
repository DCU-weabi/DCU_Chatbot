import styles from "./Header.module.css";
import { useUserStore } from "@/stores/userStore";
import { useNavigate } from "react-router-dom";
import Button from "@/components/common/Button";
import { useTranslation } from "react-i18next";

export default function Header() {
  const { role, setRole } = useUserStore();
  const navigate = useNavigate();

  const isLogin = role === "student";
  const { t, i18n } = useTranslation();
  const handleClick = () => {
    if (isLogin) {
      setRole("guest");
      navigate("/home");
    } else {
      navigate("/login");
    }
  };

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <img src="/img/dcu_logo.png" alt="대구가톨릭대학교 로고" />
        <h1 className={styles.title}>대구가톨릭대학교</h1>
      </div>

      <div className={styles.actions}>
        <Button
          onClick={handleClick}
          variant="outline"
        >
          {isLogin ? t("header.logout") : t("header.login")}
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