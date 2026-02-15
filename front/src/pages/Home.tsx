import MainLayout from "@/components/layout/MainLayout";
import ChatContainer from "@/components/chat/ChatContainer";
import FaqPanel from "@/components/faq/FaqPanel";
import type { ChatMessageType } from "@/components/chat/ChatMessage";

import { useState } from "react";

export default function Home() {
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
      <ChatContainer
        messages={messages}
        onSend={handleSend}
      />
      <FaqPanel />
    </MainLayout>
  );
}
