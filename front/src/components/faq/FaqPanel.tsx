import FaqList from "./FaqList";
import styles from "./FaqPanel.module.css";

export default function FaqPanel() {
  return (
    <aside className={styles.panel}>
      <h3 className={styles.title}>FAQ</h3>
      <FaqList />
    </aside>
  );
}