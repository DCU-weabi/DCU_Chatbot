import ChatMessage from "./ChatMessage";
import ChatEmpty from "./ChatEmpty";
import type { ChatMessageType } from "./ChatMessage";
import styles from "./ChatList.module.css";

interface Props {
  messages: ChatMessageType[];
}

export default function ChatList({ messages }: Props) {
  if (messages.length === 0) {
    return <ChatEmpty />;
  }

  return (
    <div className={styles.list}>
      {messages.map((msg) => (
        <ChatMessage
          role={msg.role}
          content={msg.content}
        />
      ))}
    </div>
  );
}