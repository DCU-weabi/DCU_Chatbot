import { useEffect, useState } from "react";
import styles from "./UserProfile.module.css";
import { useUserStore } from "@/stores/userStore";
import { useTranslation } from "react-i18next";

interface UserInfo {
  name: string;
  major: string;
  studentId: string;
  profileImage?: string;
}

interface Props {
  className?: string;
}

/* 데모 데이터 */
const DEMO_USER: UserInfo = {
  name: "홍길동",
  major: "컴퓨터소프트웨어학부",
  studentId: "20201234",
  profileImage: "",
};

export default function UserProfile(className: Props) {
  const { accessToken, isLoggedIn } = useUserStore();
  const { t } = useTranslation("common");

  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchUser() {
      if (!isLoggedIn || !accessToken) return;

      if (!accessToken) {
        setUser(DEMO_USER);
        return;
      }

      try {
        setLoading(true);

        const res = await fetch("/api/users/me", {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        if (!res.ok) {
          throw new Error("User fetch failed");
        }

        const data = await res.json();
        setUser(data);

      } catch (error) {
        console.error("User load failed", error);
        /* API 실패 시 데모 데이터 */
        setUser(DEMO_USER);
      } finally {
        setLoading(false);
      }
    }

    fetchUser();
  }, [isLoggedIn, accessToken]);

  if (!isLoggedIn) {
    return (
      <div className={styles.profile}>
        <div className={styles.avatarWrapper}>
          <img src="/img/student.svg" alt={t("profile")} />
        </div>
        <div className={styles.info}>
          <strong className={styles.name}>{t("guest")}</strong>
          <span className={styles.meta}>-</span>
        </div>
      </div>
    );
  }

  if (loading || !user) return null;

  return (
    <div className={`${styles.profile} ${className ?? ""}`}>
      <div className={styles.avatarWrapper}>
        {user.profileImage ? (
          <img src={user.profileImage} alt={t("profile")} />
        ) : (
          <img src="/img/student.svg" alt={t("profile")} />
        )}
      </div>

      <div className={styles.info}>
        <strong className={styles.name}>
          {user.name}
        </strong>
        <span className={styles.meta}>
          {user.major} / {user.studentId}
        </span>
      </div>
    </div>
  );
}