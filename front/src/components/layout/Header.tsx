import styles from "./Header.module.css";

interface HeaderProps {
  isLogin: boolean;
}

export default function Header({ isLogin }: HeaderProps) {
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>대구가톨릭대학교</h1>
      <div className={styles.actions}>
        {isLogin ? "LogOut" : "Login"}
        <select className={styles.select}>
          <option>KO</option>
          <option>EN</option>
        </select>
      </div>
    </header>
  );
}