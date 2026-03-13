import ChatMessage from "./ChatMessage";
import ChatEmpty from "./ChatEmpty";
import type { ChatMessage as ChatMessageType } from "@/types/chat";
import styles from "./ChatList.module.css";
import { useTranslation } from "react-i18next";

interface Props {
  messages: ChatMessageType[];
}

export default function ChatList({ messages }: Props) {
  const { t } = useTranslation("sidebar");

  if (messages.length === 0) {
    return <ChatEmpty />;
  }

  return (
    <div className={styles.list}>
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`${styles.messageWrapper} ${styles[msg.role]}`}
        >
          <ChatMessage
            id={msg.id}
            role={msg.role}
            content={msg.content}
          />

          {msg.files && msg.files.length > 0 && (
            <div className={styles.fileArea}>
              {msg.files.map((file, idx) => (
                <div key={idx} className={styles.fileItem}>
                  {file.type.startsWith("image/") && file.url ? (
                    <img
                      src={file.url}
                      alt={file.name}
                      className={styles.image}
                    />
                  ) : (
                    <div className={styles.fileBox}>
                      <img src="/icon/file_icon.svg" alt={t("file")} /> {file.name}
                      {file.name}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}