import { useNavigate } from "react-router-dom";
import { useState } from "react";
import styles from "./LoginPage.module.css";

export default function LoginPage() {
  const navigate = useNavigate();

  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [error, setError] = useState<string | null>(null);

  const TEST_ID = "admin";
  const TEST_PW = "1234";

   const handleLogin = () => {
    if (!id.trim() || !pw.trim()) {
      setError("아이디/비밀번호를 입력하세요.");
      return;
    }

    if (id === TEST_ID && pw === TEST_PW) {
      setError(null);
      navigate("/home");
      return;
    }

    setError("아이디 또는 비밀번호가 올바르지 않습니다.");
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        <div className={styles.logoArea}>
          <img src="/img/dcu_logo.png" alt="DCU Logo" className={styles.logo} />
          <h1>대구가톨릭대학교</h1>
        </div>

        <div className={styles.formGroup}>
          <label>아이디</label>
          <input
            placeholder="아이디를 입력하세요."
            value={id}
            onChange={(e) => setId(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleLogin();
            }}
          />
        </div>

        <div className={styles.formGroup}>
          <label>비밀번호</label>
          <input
            type="password"
            placeholder="비밀번호를 입력하세요."
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleLogin();
            }}
          />
        </div>

        {error && <p className={styles.errorText}>{error}</p>}

        <button className={styles.loginBtn} onClick={handleLogin}>
          로그인
        </button>
      </div>
    </div>
  );
}