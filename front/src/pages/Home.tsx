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
import { chatApi } from "@/lib/api";

function getGuestSessionId() {
  const key = "guestSessionId";
  let value = localStorage.getItem(key);

  if (!value) {
    value = crypto.randomUUID();
    localStorage.setItem(key, value);
  }

  return value;
}

export default function Home() {
  console.log("HOME_COMPONENT_RENDERED");
  const { accessToken, isLoggedIn, role } = useUserStore();
  const isStudent = isLoggedIn && role === "student";
  const { i18n } = useTranslation();

  const {
    chatRooms,
    activeChatId,
    selectChat,
    createNewChat,
    syncChatRoomId,
    addMessage,
    viewMode,
  } = useChatStore();

  const activeRoom = chatRooms.find(
    (room) => room.id === activeChatId
  );

  const handleSend = async (
    text: string,
    files?: File[],
    language?: string
  ) => {
    if (!text.trim() && (!files || files.length === 0)) return;
    console.log("HOME_HANDLE_SEND_ENTERED", { text, files, language });

    const prevActiveChatId = useChatStore.getState().activeChatId;
    const seedMessages =
      activeRoom?.isSynced === false
        ? activeRoom.messages.map((message) => ({
            role: message.role,
            content: message.content,
          }))
        : [];

    addMessage(text, "user", files);

    const nextActiveChatId = useChatStore.getState().activeChatId;

    try {
      console.log("sending auth header =", accessToken ? `Bearer ${accessToken}` : "none");
      const data = await chatApi({
        message: text,
        language: language ?? i18n.language,
        sessionId: !isStudent ? getGuestSessionId() : undefined,
        accessToken: isStudent ? accessToken ?? undefined : undefined,
        chatRoomId:
          viewMode === "chat" && activeRoom?.isSynced !== false
            ? activeChatId ?? undefined
            : undefined,
        seedMessages,
        files: files ?? [],
      });

      console.log("CHAT_API_RESPONSE", data);

      if (activeRoom?.isSynced === false && nextActiveChatId && data?.chatRoomId) {
        syncChatRoomId(nextActiveChatId, data.chatRoomId);
      } else if (!prevActiveChatId && nextActiveChatId && data?.chatRoomId) {
        syncChatRoomId(nextActiveChatId, data.chatRoomId);
      } else if (data?.chatRoomId) {
        selectChat(data.chatRoomId);
      }

      const botReply =
        data?.answer ??
        data?.reply ??
        data?.message ??
        data?.response ??
        "응답 형식을 확인해주세요.";

      console.log("accessToken =", accessToken);
      console.log("is student request =", !!accessToken);
      addMessage(botReply, "chatbot");
    } catch (err) {
      console.error("AI 요청 실패", err);
      addMessage("오류가 발생했습니다.", "chatbot");
    }
  };

  return (
    <MainLayout
      onNewChat={createNewChat}
      totalCount={chatRooms.length}
    >
      <div className={styles.container}>
        {viewMode === "all" && (
          chatRooms.length > 0 ? (
            <ChatHistory
              chats={chatRooms}
              onSelect={selectChat}
            />
          ) : (
            <ChatContainer
              messages={[]}
              onSend={handleSend}
            />
          )
        )}

        {viewMode === "chat" && (
          <ChatContainer
            messages={activeRoom?.messages ?? []}
            onSend={handleSend}
          />
        )}

        {viewMode === "faq-category" && (
          <FaqCategory />
        )}

        {viewMode === "faq-list" && (
          <FaqListPage />
        )}

        <FaqPanel />
      </div>
    </MainLayout>
  );
}
