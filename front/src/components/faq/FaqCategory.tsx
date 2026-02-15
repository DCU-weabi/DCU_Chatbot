import styles from "./FaqCategory.module.css";

export default function FaqCategory({ label }: { label: string }) {
  return <div className={styles.category}>{label}</div>;
}