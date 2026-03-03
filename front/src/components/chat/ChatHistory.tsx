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
  const { deleteChat } = useChatStore();
  const { t } = useTranslation("common");

  return (
    <section className={styles.container}>
      <h1 className={styles.heading}>{t("title")}</h1>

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