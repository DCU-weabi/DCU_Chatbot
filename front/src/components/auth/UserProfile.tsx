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

export default function UserProfile() {
  const { accessToken, isLoggedIn } = useUserStore();
  const { t } = useTranslation("common");

  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchUser() {
      if (!isLoggedIn || !accessToken) return;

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
    <div className={styles.profile}>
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