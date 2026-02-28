import styles from "./ChatHeader.module.css";

interface Props {
  title?: string;
  onBack?: () => void;
}

export default function ChatHeader({ title = "Chat", onBack }: Props) {
  return (
    <div className={styles.header}>
      <div className={styles.left}>
        {onBack && (
          <button onClick={onBack} className={styles.backBtn}>
            ←
          </button>
        )}
        <h1 className={styles.title}>{title}</h1>
      </div>
    </div>
  );
}