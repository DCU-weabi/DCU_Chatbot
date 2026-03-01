import styles from "./ChatHistory.module.css";
import type { ChatRoom } from "@/types/chat";

interface Props {
  chats?: ChatRoom[];
  onSelect: (id: number) => void;
}

export default function ChatHistory({ chats = [], onSelect }: Props) {
  return (
    <section className={styles.container}>
      <h1 className={styles.heading}>Chat</h1>

      <div className={styles.list}>
        {chats.map((chat) => {
          const lastMessage =
            chat.messages[chat.messages.length - 1]?.content ?? "";

          return (
            <div
              key={chat.id}
              className={styles.box}
              onClick={() => onSelect(chat.id)}
            >
              <h3 className={styles.title}>{chat.title}</h3>
              <p className={styles.description}>
                {lastMessage.slice(0, 40)}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}