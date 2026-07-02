import styles from "./ChatHistory.module.css";
import type { ChatRoom } from "@/types/chat";
import { useChatStore } from "@/stores/chatStore";
import { FaTrash } from "react-icons/fa";
import Card from "@/components/common/Card";
import { useTranslation } from "react-i18next";

interface Props {
  chats?: ChatRoom[];
  onSelect: (id: string) => void;
}

function getRoomTitle(chat: ChatRoom) {
  const title = chat.title.trim();
  if (title) return title;

  const lastMessage = chat.messages[chat.messages.length - 1];
  const content = lastMessage?.content?.trim();
  if (content) return content;

  const files = lastMessage?.files ?? [];
  if (files.length === 1) return files[0].name;
  if (files.length > 1) return `${files[0].name} 외 ${files.length - 1}개`;

  return "새 채팅";
}

function getLastMessagePreview(chat: ChatRoom) {
  const lastMessage = chat.messages[chat.messages.length - 1];
  const content = lastMessage?.content?.trim();
  if (content) return content;

  const files = lastMessage?.files ?? [];
  if (files.length === 1) return files[0].name;
  if (files.length > 1) return `${files[0].name} 외 ${files.length - 1}개`;

  return "";
}

export default function ChatHistory({ chats = [], onSelect }: Props) {
  const { deleteChat, clearAllChats } = useChatStore();
  const { t } = useTranslation("common");

  return (
    <section className={styles.container}>
      <div className={styles.topRow}>
        <h1 className={styles.heading}>{t("title")}</h1>
        {chats.length > 0 && (
          <button
            className={styles.clearAllBtn}
            onClick={async () => {
              const confirmed = window.confirm("전체 채팅을 삭제하시겠습니까?");
              if (!confirmed) return;
              await clearAllChats();
            }}
          >
            {t("deleteAll")}
          </button>
        )}
      </div>

      <div className={styles.list}>
        {chats.map((chat) => {
          const title = getRoomTitle(chat);
          const lastMessage = getLastMessagePreview(chat);

          return (
            <Card
              key={chat.id}
              onClick={() => onSelect(chat.id)}
            >
              <div className={styles.headerRow}>
                <h3 className={styles.title}>{title}</h3>

                <button
                  className={styles.deleteBtn}
                  onClick={async (e) => {
                    e.stopPropagation();

                    const confirmed = window.confirm(
                      t("deleteConfirm", { title })
                    );

                    if (!confirmed) return;

                    await deleteChat(chat.id);
                  }}
                >
                  <FaTrash />
                </button>
              </div>

              <p className={styles.description}>
                {lastMessage.slice(0, 40)}
              </p>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
