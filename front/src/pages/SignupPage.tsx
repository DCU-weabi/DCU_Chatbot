import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import styles from "./SignupPage.module.css";
import { sendCodeApi, signupApi, verifyCodeApi } from "@/lib/api";

const EMAIL_DOMAIN = "@cu.ac.kr";

type MajorDepartment = {
  department: string;
  majors?: string[];
};

type MajorCollege = {
  college: string;
  departments: MajorDepartment[];
};

function normalizeEmailLocalPart(value: string) {
  return value.replace(/@cu\.ac\.kr$/i, "").replace(/\s/g, "");
}

function normalizeStudentId(value: string) {
  return value.replace(/\D/g, "").slice(0, 8);
}

export default function SignupPage() {
  const navigate = useNavigate();
  const [majorsData, setMajorsData] = useState<MajorCollege[]>([]);
  const [name, setName] = useState("");
  const [emailLocalPart, setEmailLocalPart] = useState("");
  const [studentId, setStudentId] = useState("");
  const [college, setCollege] = useState("");
  const [department, setDepartment] = useState("");
  const [major, setMajor] = useState<string | undefined>(undefined);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadMajors() {
      try {
        const res = await fetch("/data/majors.json");
        if (!res.ok) {
          throw new Error("major data load failed");
        }
        const data = (await res.json()) as MajorCollege[];
        setMajorsData(data);
      } catch (loadError) {
        console.error("Major data load failed", loadError);
      }
    }

    loadMajors();
  }, []);

  const departments = useMemo(() => {
    return majorsData.find((item) => item.college === college)?.departments ?? [];
  }, [college, majorsData]);

  const selectedDepartment = useMemo(() => {
    return departments.find((item) => item.department === department);
  }, [department, departments]);

  const majors = selectedDepartment?.majors ?? [];
  const hasMajors = majors.length > 0;

  useEffect(() => {
    setDepartment("");
    setMajor(undefined);
  }, [college]);

  useEffect(() => {
    setMajor(undefined);
  }, [department]);

  async function handleSendCode() {
    if (!emailLocalPart.trim()) {
      setError("이메일 아이디를 입력해 주세요.");
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setMessage(null);
      const email = `${emailLocalPart.trim()}${EMAIL_DOMAIN}`;
      await sendCodeApi(email);
      setCodeSent(true);
      setMessage("인증 코드가 이메일로 전송되었습니다.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "인증 코드 전송에 실패했습니다."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyCode() {
    try {
      setLoading(true);
      setError(null);
      setMessage(null);
      const email = `${emailLocalPart.trim()}${EMAIL_DOMAIN}`;
      await verifyCodeApi(email, code);
      setVerified(true);
      setMessage("이메일 인증이 완료되었습니다.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "인증 코드 확인에 실패했습니다."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSignup() {
    if (!name.trim()) {
      setError("이름을 입력해 주세요.");
      return;
    }

    if (!studentId || studentId.length !== 8) {
      setError("학번은 숫자 8자리여야 합니다.");
      return;
    }

    if (!college || !department) {
      setError("대학과 학과를 선택해 주세요.");
      return;
    }

    if (hasMajors && !major) {
      setError("전공을 선택해 주세요.");
      return;
    }

    if (!verified) {
      setError("이메일 인증을 먼저 완료해 주세요.");
      return;
    }

    if (password !== passwordConfirm) {
      setError("비밀번호가 일치하지 않습니다.");
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setMessage(null);

      await signupApi({
        name: name.trim(),
        email: `${emailLocalPart.trim()}${EMAIL_DOMAIN}`,
        studentId,
        college,
        department,
        ...(major ? { major } : {}),
        password,
      });

      setMessage("회원가입이 완료되었습니다. 로그인해 주세요.");
      setTimeout(() => navigate("/login"), 800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "회원가입에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        <div className={styles.logoArea}>
          <img src="/img/dcu_logo.png" alt="DCU Logo" className={styles.logo} />
          <h1>회원가입</h1>
        </div>

        <div className={styles.formGroup}>
          <label>이름</label>
          <input
            placeholder="이름을 입력해 주세요"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>

        <div className={styles.formGroup}>
          <label>학교 이메일</label>
          <div className={styles.inlineRow}>
            <div className={styles.emailField}>
              <input
                placeholder="이메일 아이디"
                value={emailLocalPart}
                onChange={(event) =>
                  setEmailLocalPart(normalizeEmailLocalPart(event.target.value))
                }
              />
              <span className={styles.emailSuffix}>{EMAIL_DOMAIN}</span>
            </div>
            <button
              type="button"
              className={styles.inlineButton}
              onClick={handleSendCode}
              disabled={loading || !emailLocalPart.trim()}
            >
              인증 요청
            </button>
          </div>
        </div>

        <div className={styles.formGroup}>
          <label>인증 코드</label>
          <div className={styles.inlineRow}>
            <input
              placeholder="6자리 코드"
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              disabled={!codeSent}
            />
            <button
              type="button"
              className={styles.inlineButton}
              onClick={handleVerifyCode}
              disabled={loading || !codeSent || !code.trim() || verified}
            >
              {verified ? "인증 완료" : "코드 확인"}
            </button>
          </div>
        </div>

        <div className={styles.formGroup}>
          <label>학번</label>
          <input
            placeholder="숫자 8자리"
            value={studentId}
            inputMode="numeric"
            maxLength={8}
            onChange={(event) => setStudentId(normalizeStudentId(event.target.value))}
          />
        </div>

        <div className={styles.formGroup}>
          <label>대학</label>
          <select
            value={college}
            onChange={(event) => setCollege(event.target.value)}
          >
            <option value="">대학을 선택해 주세요</option>
            {majorsData.map((item) => (
              <option key={item.college} value={item.college}>
                {item.college}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.formGroup}>
          <label>학과</label>
          <select
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
            disabled={!college}
          >
            <option value="">학과를 선택해 주세요</option>
            {departments.map((item) => (
              <option key={item.department} value={item.department}>
                {item.department}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.formGroup}>
          <label>전공</label>
          <select
            value={major ?? ""}
            onChange={(event) => setMajor(event.target.value || undefined)}
            disabled={!department || !hasMajors}
          >
            <option value="">
              {hasMajors ? "전공을 선택해 주세요" : "전공 없음"}
            </option>
            {majors.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.formGroup}>
          <label>비밀번호</label>
          <input
            type="password"
            placeholder="비밀번호를 입력해 주세요"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>

        <div className={styles.formGroup}>
          <label>비밀번호 확인</label>
          <input
            type="password"
            placeholder="비밀번호를 다시 입력해 주세요"
            value={passwordConfirm}
            onChange={(event) => setPasswordConfirm(event.target.value)}
          />
        </div>

        {message && <p className={styles.messageText}>{message}</p>}
        {error && <p className={styles.errorText}>{error}</p>}

        <button
          className={styles.signupBtn}
          onClick={handleSignup}
          disabled={loading}
        >
          {loading ? "처리 중..." : "회원가입"}
        </button>

        <Link to="/login" className={styles.loginLink}>
          이미 계정이 있나요? 로그인
        </Link>
      </div>
    </div>
  );
}
