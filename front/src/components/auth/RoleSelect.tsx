import RoleCard from "./RoleCard";
import styles from "./RoleSelect.module.css";
import { useTranslation } from "react-i18next";

interface Props {
  onSelect: (role: "guest" | "student") => void;
}

export default function RoleSelect({ onSelect }: Props) {
  const { t } = useTranslation("auth");
  
  return (
    <div className={styles.container}>
      <RoleCard
        label={t("roleGuest")}
        imageSrc="/img/guest.svg"
        onClick={() => onSelect("guest")}
      />
      <RoleCard
        label={t("roleStudent")}
        imageSrc="/img/student.svg"
        onClick={() => onSelect("student")}
      />
    </div>
  );
}