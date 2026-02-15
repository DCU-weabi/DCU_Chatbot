import ChatHeader from "./ChatHeader";
import ChatList from "./ChatList";
import ChatInput from "./ChatInput";
import type { ChatMessageType } from "./ChatMessage";
import styles from "./ChatContainer.module.css";

interface Props {
  messages: ChatMessageType[];
  onSend: (msg: string) => void;
}

export default function ChatContainer({ messages, onSend }: Props) {
  return (
    <section className={styles.container}>
      <ChatHeader />
      <ChatList messages={messages} />
      <ChatInput onSend={onSend} />
    </section>
  );
}