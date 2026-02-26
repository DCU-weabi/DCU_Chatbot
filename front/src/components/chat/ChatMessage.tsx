import styles from "./ChatMessage.module.css";
import type { ChatMessageType } from "@/types/chat";

export default function ChatMessage({ role, content }: ChatMessageType) {
  return (
    <div className={`${styles.message} ${styles[role]}`}>
      {content}
    </div>
  );
}