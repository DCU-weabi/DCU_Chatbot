import styles from "./MyChatList.module.css";
import { useChatStore } from "@/stores/chatStore";
import { useTranslation } from "react-i18next";

export default function MyChatList() {
  const { chatRooms, selectChat } = useChatStore();
  const { t } = useTranslation("sidebar");

  if (chatRooms.length === 0) {
    return (
      <div className={styles.empty}>
        {t("empty")}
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
