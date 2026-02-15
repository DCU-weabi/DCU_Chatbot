import styles from "./LoginForm.module.css";

export default function LoginForm() {
  return (
    <form className={styles.form}>
      <input placeholder="아이디" />
      <input type="password" placeholder="비밀번호" />
      <button>Login</button>
    </form>
  );
}