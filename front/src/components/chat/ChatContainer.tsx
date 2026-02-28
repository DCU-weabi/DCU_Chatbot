import { useEffect, useRef } from "react";
import ChatHeader from "./ChatHeader";
import ChatList from "./ChatList";
import ChatEmpty from "./ChatEmpty";
import ChatInput from "./ChatInput";
import type { ChatMessageType } from "@/types/chat";
import styles from "./ChatContainer.module.css";

interface Props {
  messages: ChatMessageType[];
  onSend: (msg: string) => void;
  onBack?: () => void;
  isLoading?: boolean;
}

export default function ChatContainer({ 
  messages, 
  onSend, 
  onBack,
  isLoading = false,
}: Props) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <section className={styles.container}>
      <ChatHeader onBack={onBack} />

      <div className={styles.body}>
        {isLoading ? (
          <div className={styles.loading}>로딩중...</div>
        ) : messages.length === 0 ? (
          <ChatEmpty />
        ) : (
          <>
            <ChatList messages={messages} />
            <div ref={bottomRef} />
          </>
        )}
      </div>

      <ChatInput onSend={onSend} />
    </section>

  );
}