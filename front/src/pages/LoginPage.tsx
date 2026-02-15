import { useNavigate } from "react-router-dom";
import { useState } from "react";
import styles from "./LoginPage.module.css";

export default function LoginPage() {
  const navigate = useNavigate();

  const [id, setId] = useState("");
  const [pw, setPw] = useState("");

  const handleLogin = () => {
    if (!id || !pw) return;
    navigate("/home");
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        <div className={styles.logoArea}>
          <img
            src="/images/logo.png"
            alt="DCU Logo"
            className={styles.logo}
          />
          <h1>대구가톨릭대학교</h1>
        </div>

        <div className={styles.formGroup}>
          <label>아이디</label>
          <input
            placeholder="아이디를 입력하세요."
            value={id}
            onChange={(e) => setId(e.target.value)}
          />
        </div>

        <div className={styles.formGroup}>
          <label>비밀번호</label>
          <input
            type="password"
            placeholder="비밀번호를 입력하세요."
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
        </div>

        <button className={styles.loginBtn} onClick={handleLogin}>
          로그인
        </button>
      </div>
    </div>
  );
}
