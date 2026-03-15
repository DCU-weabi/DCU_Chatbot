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
            전체 삭제
          </button>
        )}
      </div>

      <div className={styles.list}>
        {chats.map((chat) => {
          const lastMessage =
            chat.messages[chat.messages.length - 1]?.content ?? "";

          return (
            <Card
              key={chat.id}
              onClick={() => onSelect(chat.id)}
            >
              <div className={styles.headerRow}>
                <h3 className={styles.title}>{chat.title}</h3>

                <button
                  className={styles.deleteBtn}
                  onClick={async (e) => {
                    e.stopPropagation();

                    const confirmed = window.confirm(
                      t("deleteConfirm", { title: chat.title })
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
