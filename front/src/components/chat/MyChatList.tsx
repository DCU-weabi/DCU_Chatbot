import styles from "./MyChatList.module.css";
import { useChatStore } from "@/stores/chatStore";
import { useTranslation } from "react-i18next";

interface Props {
  onClick?: () => void;
}

function getRoomLabel(room: ReturnType<typeof useChatStore.getState>["chatRooms"][number]) {
  const title = room.title.trim();
  if (title) return title;

  const lastMessage = room.messages[room.messages.length - 1];
  const content = lastMessage?.content?.trim();
  if (content) return content;

  const files = lastMessage?.files ?? [];
  if (files.length === 1) return files[0].name;
  if (files.length > 1) return `${files[0].name} 외 ${files.length - 1}개`;

  return "새 채팅";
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
            {getRoomLabel(room)}
          </li>
        ))}
      </ul>
    </aside>
  );
}
