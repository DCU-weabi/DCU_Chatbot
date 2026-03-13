import styles from "./ChatMessage.module.css";
import type { ChatMessage } from "@/types/chat";

export default function ChatMessage({ role, content }: ChatMessage) {
  return (
    <div className={`${styles.message} ${styles[role]}`}>
      {content}
    </div>
  );
}