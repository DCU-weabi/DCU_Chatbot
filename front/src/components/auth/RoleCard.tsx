import styles from "./RoleSelect.module.css";

interface Props {
  label: string;
  imageSrc: string;
  onClick: () => void;
}

export default function RoleCard({ label, imageSrc, onClick }: Props) {
  return (
    <button className={styles.card} onClick={onClick}>
      <div className={styles.avatarWrapper}>
        <img src={imageSrc} alt={label} />
      </div>
      <span className={styles.label}>{label}</span>
    </button>
  );
}