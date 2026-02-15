import styles from "./ChatMessage.module.css";

export interface ChatMessageType {
  role: "user" | "guest";
  content: string;
}

export default function ChatMessage({ role, content }: ChatMessageType) {
  return (
    <div className={`${styles.message} ${styles[role]}`}>
      {content}
    </div>
  );
}