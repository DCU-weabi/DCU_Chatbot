import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import styles from "./Modal.module.css";

interface Props {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export default function Modal({ open, onClose, children }: Props) {
  const { t } = useTranslation("common");

  if (!open) return null;

  useEffect(() => {
  const handleEsc = (e: KeyboardEvent) => {
    if (e.key === "Escape") onClose();
  };

  document.addEventListener("keydown", handleEsc);
  return () => document.removeEventListener("keydown", handleEsc);
}, [onClose]);

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <button
          className={styles.close}
          onClick={onClose}
          aria-label={t("close")}
        >
          ✕
        </button>

        {children}
      </div>
    </div>
  );
}
