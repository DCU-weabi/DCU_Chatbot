import styles from "./UserProfile.module.css";

interface Props {
  name?: string;
  major?: string;
  studentId?: string;
  profileImage?: string;
}

export default function UserProfile({
  name = "게스트",
  major = "전공",
  studentId = "학번",
  profileImage,
}: Props) {
  return (
    <div className={styles.profile}>
      <div className={styles.avatarWrapper}>
        {profileImage ? (
          <img src={profileImage} alt="profile" />
        ) : (
          <img src="/img/student.svg" alt="profile" />
        )}
      </div>

      <div className={styles.info}>
        <strong className={styles.name}>{name}</strong>
        <span className={styles.meta}>
          {major} / {studentId}
        </span>
      </div>
    </div>
  );
}