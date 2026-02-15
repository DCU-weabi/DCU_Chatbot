import styles from "./UserProfile.module.css";

export default function UserProfile() {
  return (
    <div className={styles.profile}>
      <strong>홍길동</strong>
      <span>컴퓨터공학전공 / 12345678</span>
    </div>
  );
}