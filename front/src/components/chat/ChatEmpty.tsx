import styles from "./ChatEmpty.module.css";

export default function ChatEmpty() {
  return (
    <div className={styles.empty}>
      <h2>대구가톨릭대학교 챗봇</h2>
      <p>무엇이든 물어보세요.</p>
    </div>
  );
}