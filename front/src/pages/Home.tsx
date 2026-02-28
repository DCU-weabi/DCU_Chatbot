import { useEffect, useState } from "react";
import MainLayout from "@/components/layout/MainLayout";
import ChatContainer from "@/components/chat/ChatContainer";
import ChatHistory from "@/components/chat/ChatHistory";
import FaqPanel from "@/components/faq/FaqPanel";
import { useUserStore } from "@/stores/userStore";
import type { ChatMessageType } from "@/types/chat";
import styles from "./Home.module.css";

function generateDemoReply(text: string): string {
  if (text.includes("졸업")) {
    return "졸업을 위해서는 전공 60학점 이상을 이수해야 합니다.";
  }

  if (text.includes("기숙사")) {
    return "기숙사 신청은 12월과 6월에 진행됩니다.";
  }

  if (text.includes("학점")) {
    return "한 학기 최대 신청 가능 학점은 18학점입니다.";
  }

  return "문의하신 내용에 대해 확인 중입니다. 조금만 기다려주세요.";
}

export default function Home() {
  const { role } = useUserStore();

  const [selectedChatId, setSelectedChatId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessageType[]>([]);

  const chatList = [
    {
      id: 1,
      title: "졸업학점 관련 질문",
      description: "내 전공이 단일전공인데 졸업하려면 몇학점 들어야해?",
    },
    {
      id: 2,
      title: "기숙사 신청",
      description: "기숙사 신청 일정이 언제인가요?",
    },
  ];

  useEffect(() => {
    if (!selectedChatId) return;

    setMessages([
      {
        id: 1,
        role: "user",
        content: "무엇을 도와드릴까요?",
      },
      {
        id: 2,
        role: "user",
        content: "졸업 학점이 궁금합니다.",
      },
    ]);
  }, [selectedChatId]);

  const handleSend = (text: string) => {
    if (!text.trim()) return;

    const userMessage = {
      id: Date.now(),
      role: "user" as const,
      content: text,
    };

    setMessages((prev) => [...prev, userMessage]);

    setTimeout(() => {
      const botMessage = {
        id: Date.now() + 1,
        role: "chatbot" as const,
        content: generateDemoReply(text),
      };

      setMessages((prev) => [...prev, botMessage]);
    }, 800);
  };

  const handleBackToList = () => {
    setSelectedChatId(null);
    setMessages([]);
  };

  return (
    <MainLayout>
      <div className={styles.container}>

        {role === "guest" && (
          <ChatContainer
            messages={messages}
            onSend={handleSend}
          />
        )}

        {role === "student" && selectedChatId === null && (
          <ChatHistory
            chats={chatList}
            onSelect={setSelectedChatId}
          />
        )}

        {role === "student" && selectedChatId !== null && (
          <ChatContainer
            messages={messages}
            onSend={handleSend}
            onBack={handleBackToList}
          />
        )}

        <FaqPanel />
      </div>
    </MainLayout>
  );
}