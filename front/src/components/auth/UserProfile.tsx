import { useEffect, useState } from "react";
import styles from "./UserProfile.module.css";
import { useUserStore } from "@/stores/userStore";
import { useTranslation } from "react-i18next";
import { getMeApi } from "@/lib/api";

interface UserInfo {
  name: string;
  email: string | null;
  studentId: string | null;
  profileImage?: string;
}

interface Props {
  className?: string;
}

export default function UserProfile({ className }: Props) {
  const { accessToken, isLoggedIn, role } = useUserStore();
  const { t } = useTranslation("common");

  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchUser() {
      if (!isLoggedIn) {
        setUser(null);
        return;
      }

      try {
        setLoading(true);
        const data = await getMeApi();
        const profile = data?.user;

        setUser({
          name: profile?.name?.trim() || profile?.email || t("profile"),
          email: profile?.email ?? null,
          studentId: profile?.studentId ?? null,
          profileImage: "",
        });
      } catch (error) {
        console.error("User load failed", error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    fetchUser();
  }, [isLoggedIn, accessToken, t]);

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
        <strong className={styles.name}>{user.name}</strong>
        <span className={styles.meta}>
          {role.toUpperCase()} / {user.studentId || user.email || "-"}
        </span>
      </div>
    </div>
  );
}
