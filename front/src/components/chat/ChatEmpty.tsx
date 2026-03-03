import styles from "./ChatEmpty.module.css";
import { useTranslation } from "react-i18next";

export default function ChatEmpty() {
  const { t } = useTranslation("chat");

  return (
    <div className={styles.empty}>
      <h2>{t("title")}</h2>
    </div>
  );
}