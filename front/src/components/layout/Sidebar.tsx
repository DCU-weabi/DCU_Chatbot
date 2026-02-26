import styles from "./Sidebar.module.css";
import Input from "../common/Input";
import Button from "../common/Button";
import MyChat from "@/components/chat/MyChatList";
import UserProfile from "../auth/UserProfile";

export default function Sidebar() {
  return (
    <aside className={styles.sidebar}>
      <Input placeholder="Search chat" />
      <Button className={styles.newChat}>새 채팅</Button>

      <div className={styles.section}>
        <MyChat />
      </div>
      <div className={styles.sidebar_footer}>
        <UserProfile />
      </div>
    </aside>
  );
}