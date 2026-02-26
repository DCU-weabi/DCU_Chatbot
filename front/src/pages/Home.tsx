import MainLayout from "@/components/layout/MainLayout";
import ChatContainer from "@/components/chat/ChatContainer";
import FaqPanel from "@/components/faq/FaqPanel";
import MyChatList from "@/components/chat/MyChatList";
import ChatHistory from "@/components/chat/ChatHistory";
import { useUserStore } from "@/stores/userStore";
import { useState } from "react";
import type { ChatMessageType } from "@/types/chat";
import styles from "./Home.module.css";

export default function Home() {
  const { role } = useUserStore();

  const [messages, setMessages] = useState<ChatMessageType[]>([
    {
      role: "guest",
      content: "대구가톨릭대학교 챗봇입니다.",
    },
  ]);

  const handleSend = (text: string) => {
    if (!text.trim()) return;

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        role: "user",
        content: text,
      },
    ]);
  };

  return (
    <MainLayout>
      <div className={styles.container}>
        {role === "student" && <MyChatList />}

        {role === "guest" ? (
          <ChatContainer
            messages={messages}
            onSend={handleSend}
          />
        ) : (
          <ChatHistory
            chats={[
              {
                id: 1,
                content: "졸업학점 관련 질문\n내 전공이 단일전공인데 졸업하려면 몇학점 들어야해?",
              },
            ]}
          />
        )}

        <FaqPanel />
      </div>
    </MainLayout>
  );
}
