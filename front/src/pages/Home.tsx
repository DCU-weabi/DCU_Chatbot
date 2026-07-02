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
    updateMessage,
    viewMode,
  } = useChatStore();

  const activeRoom = chatRooms.find((room) => room.id === activeChatId);

  const handleSend = async (text: string, files?: File[], language?: string) => {
    if (!text.trim() && (!files || files.length === 0)) return;

    const prevActiveChatId = useChatStore.getState().activeChatId;
    const seedMessages =
      activeRoom?.isSynced === false
        ? activeRoom.messages
            .filter((message) => !message.isPending)
            .map((message) => ({
              role: message.role,
              content: message.content,
              link: message.link ?? null,
            }))
            .filter((message) => message.content.trim().length > 0)
        : [];

    addMessage(text, "user", files);

    const nextActiveChatId = useChatStore.getState().activeChatId;
    const pendingMessageId = addMessage("...", "chatbot");
    if (nextActiveChatId && pendingMessageId) {
      updateMessage(nextActiveChatId, pendingMessageId, { isPending: true });
    }

    try {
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

      const botLink =
        typeof data?.link === "string"
          ? data.link
          : null;

      const responseRoomId =
        data?.chatRoomId ??
        useChatStore.getState().activeChatId ??
        nextActiveChatId;

      if (responseRoomId && pendingMessageId) {
        updateMessage(responseRoomId, pendingMessageId, {
          content: botReply,
          link: botLink,
          isPending: false,
        });
      } else {
        addMessage(botReply, "chatbot", undefined, botLink);
      }
    } catch (err) {
      console.error("AI request failed", err);
      const responseRoomId = useChatStore.getState().activeChatId ?? nextActiveChatId;

      if (responseRoomId && pendingMessageId) {
        updateMessage(responseRoomId, pendingMessageId, {
          content: "오류가 발생했습니다.",
          isPending: false,
        });
      } else {
        addMessage("오류가 발생했습니다.", "chatbot");
      }
    }
  };

  return (
    <MainLayout onNewChat={createNewChat} totalCount={chatRooms.length}>
      <div className={styles.container}>
        {viewMode === "all" &&
          (chatRooms.length > 0 ? (
            <ChatHistory chats={chatRooms} onSelect={selectChat} />
          ) : (
            <ChatContainer messages={[]} onSend={handleSend} />
          ))}

        {viewMode === "chat" && (
          <ChatContainer messages={activeRoom?.messages ?? []} onSend={handleSend} />
        )}

        {viewMode === "faq-category" && <FaqCategory />}

        {viewMode === "faq-list" && <FaqListPage />}

        <FaqPanel />
      </div>
    </MainLayout>
  );
}
