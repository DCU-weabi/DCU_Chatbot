import { useLayoutEffect, useRef } from "react";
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
  const listRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    list.scrollTo({
      top: list.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  if (messages.length === 0) {
    return <ChatEmpty />;
  }

  return (
    <div ref={listRef} className={styles.list}>
      {messages.map((msg) => {
        const hasText = msg.content.trim().length > 0;

        return (
          <div
            key={msg.id}
            className={`${styles.messageWrapper} ${styles[msg.role]}`}
          >
            {hasText && (
              <ChatMessage
                id={msg.id}
                role={msg.role}
                content={msg.content}
                link={msg.link}
                isPending={msg.isPending}
              />
            )}

            {msg.files && msg.files.length > 0 && (
              <div
                className={`${styles.fileArea} ${styles[`${msg.role}FileArea`]} ${!hasText ? styles.fileAreaOnly : ""}`}
              >
              {msg.files.map((file, idx) => (
                <div key={idx} className={styles.fileItem}>
                  {file.type.startsWith("image/") && file.url ? (
                    <img
                      src={file.url}
                      alt={file.name}
                      className={`${styles.image} ${styles[`${msg.role}Image`]}`}
                    />
                  ) : (
                    <div className={`${styles.fileBox} ${styles[`${msg.role}FileBox`]}`}>
                      <img src="/icon/file_icon.svg" alt={t("file")} />
                      {file.name}
                    </div>
                  )}
                </div>
              ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
