import styles from "./MyChatList.module.css";
import { useChatStore } from "@/stores/chatStore";
import { useTranslation } from "react-i18next";

interface Props {
  onClick?: () => void;
}

export default function MyChatList({ onClick }: Props) {
  const { chatRooms, selectChat, activeChatId } = useChatStore();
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
            className={`${styles.item} ${activeChatId === room.id ? styles.active : ""}`}
            onClick={() => {
              selectChat(room.id);
              onClick?.();
            }}
          >
            {room.title}
          </li>
        ))}
      </ul>
    </aside>
  );
}
