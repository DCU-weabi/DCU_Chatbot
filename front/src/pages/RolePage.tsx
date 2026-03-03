import { useNavigate } from "react-router-dom";
import styles from "./RolePage.module.css";
import { useUserStore } from "@/stores/userStore";
import { useChatStore } from "@/stores/chatStore";

export default function RolePage() {
  const navigate = useNavigate();
  const { logout } = useUserStore();
  const { resetToGuestMode, hydrateGuestChats } = useChatStore();

  const handleGuest = () => {
    logout();
    resetToGuestMode();
    hydrateGuestChats();

    navigate("/home");
  };


  const handleStudent = () => {
    navigate("/login");
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.card}>
        <h1 className={styles.title}>대구가톨릭대학교</h1>

        <div className={styles.roles}>
          <div className={styles.roleItem} onClick={handleGuest}>
            <img src="/img/guest.svg" alt="Guest" />
            <span>Guest</span>
          </div>

          <div className={styles.roleItem} onClick={handleStudent}>
            <img src="/img/student.svg" alt="Student" />
            <span>Student</span>
          </div>
        </div>
      </div>
    </div>
  );
}
