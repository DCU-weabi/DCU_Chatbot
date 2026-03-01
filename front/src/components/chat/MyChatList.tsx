import styles from "./MyChatList.module.css";
import { useChatStore } from "@/stores/chatStore";

export default function MyChatList() {
  const { chatRooms, selectChat } = useChatStore();

  if (chatRooms.length === 0) {
    return (
      <div className={styles.empty}>
        아직 채팅 기록이 없습니다.
      </div>
    );
  }
  return (
    <aside className={styles.panel}>
      <ul className={styles.list}>
      {chatRooms.map((room) => (
        <li
          key={room.id}
          className={styles.item}
          onClick={() => selectChat(room.id)}
        >
          {room.title}
        </li>
      ))}
    </ul>
    </aside>
  );
}
