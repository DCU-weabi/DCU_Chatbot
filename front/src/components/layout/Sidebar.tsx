import styles from "./Sidebar.module.css";
import Input from "../common/Input";
import Button from "../common/Button";

export default function Sidebar() {
  return (
    <aside className={styles.sidebar}>
      <Input placeholder="Search chat" />
      <Button className={styles.newChat}>새 채팅</Button>

      <div className={styles.section}>
        <span className={styles.label}>내 채팅</span>
        <ul className={styles.list}>
          <li>입학 관련 질문</li>
          <li>면접 일정 안내</li>
        </ul>
      </div>
    </aside>
  );
}