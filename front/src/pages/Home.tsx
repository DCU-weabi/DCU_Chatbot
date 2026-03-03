import MainLayout from "@/components/layout/MainLayout";
import ChatContainer from "@/components/chat/ChatContainer";
import ChatHistory from "@/components/chat/ChatHistory";
import FaqPanel from "@/components/faq/FaqPanel";
import FaqCategory from "@/components/faq/FaqCategory";
import FaqListPage from "@/components/faq/FaqList";
import { useUserStore } from "@/stores/userStore";
import { useChatStore } from "@/stores/chatStore";
import { useTranslation } from "react-i18next";
import styles from "./Home.module.css";

export default function Home() {
  const { isLoggedIn, accessToken } = useUserStore();
  const { i18n } = useTranslation();

  const languageMap: Record<string, string> = {
    ko: "Korean",
    en: "English",
    ja: "Japanese",
    "zh-CN": "Simplified Chinese",
    "zh-TW": "Traditional Chinese",
  };

  const {
    chatRooms,
    activeChatId,
    selectChat,
    createNewChat,
    addMessage,
    viewMode,
  } = useChatStore();

  const activeRoom = chatRooms.find(
    (room) => room.id === activeChatId
  );

  const handleSend = async (text: string, files?: File[]) => {
    if (!text.trim() && (!files || files.length === 0)) return;

    addMessage(text, "user", files);

    const { activeChatId: currentRoomId } = useChatStore.getState();

    try {
      const formData = new FormData();
      formData.append("message", text);
      formData.append("roomId", currentRoomId ?? "");
      formData.append(
        "lang",
        languageMap[i18n.language] ?? "Korean"
      );

      if (files && files.length > 0) {
        files.forEach((file) => {
          formData.append("files", file);
        });
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: accessToken
          ? { Authorization: `Bearer ${accessToken}` }
          : {},
        body: formData,
      });

      if (!res.ok) {
        throw new Error("AI 응답 실패");
      }

      const data = await res.json();

      addMessage(data.reply, "chatbot");
    } catch (err) {
      console.error("AI 요청 실패", err);
      addMessage("오류가 발생했습니다.", "chatbot");
    }
  };

  const isAllEmpty =
    isLoggedIn &&
    viewMode === "all" &&
    chatRooms.length === 0;

  return (
    <MainLayout
      onNewChat={createNewChat}
      totalCount={chatRooms.length}
    >
      <div className={styles.container}>
        {!isLoggedIn && (
          <ChatContainer
            messages={activeRoom?.messages ?? []}
            onSend={handleSend}
          />
        )}

        {isAllEmpty && (
          <ChatContainer
            messages={[]}
            onSend={handleSend}
          />
        )}

        {isLoggedIn && viewMode === "all" && chatRooms.length > 0 && (
          <ChatHistory
            chats={chatRooms}
            onSelect={selectChat}
          />
        )}

        {isLoggedIn && viewMode === "chat" && (
          <ChatContainer
            messages={activeRoom?.messages ?? []}
            onSend={handleSend}
          />
        )}

        {isLoggedIn && viewMode === "faq-category" && (
          <FaqCategory />
        )}

        {isLoggedIn && viewMode === "faq-list" && (
          <FaqListPage />
        )}

        <FaqPanel />
      </div>
    </MainLayout>
  );
}