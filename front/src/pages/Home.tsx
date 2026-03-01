import MainLayout from "@/components/layout/MainLayout";
import ChatContainer from "@/components/chat/ChatContainer";
import ChatHistory from "@/components/chat/ChatHistory";
import FaqPanel from "@/components/faq/FaqPanel";
import FaqCategory from "@/components/faq/FaqCategory";
import FaqListPage from "@/components/faq/FaqList";
import { useUserStore } from "@/stores/userStore";
import { useChatStore } from "@/stores/chatStore";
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

  const handleSend = (text: string) => {
    if (!text.trim()) return;

    addMessage(text, "user");

    setTimeout(() => {
      addMessage(generateDemoReply(text), "chatbot");
    }, 800);
  };

  const isAllEmpty =
    role === "student" &&
    viewMode === "all" &&
    chatRooms.length === 0;

  return (
    <MainLayout
      onNewChat={createNewChat}
      totalCount={chatRooms.length}
    >
      <div className={styles.container}>
        {role === "guest" && (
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

        {role === "student" && viewMode === "all" && chatRooms.length > 0 && (
          <ChatHistory
            chats={chatRooms}
            onSelect={selectChat}
          />
        )}

        {role === "student" && viewMode === "chat" && (
          <ChatContainer
            messages={activeRoom?.messages ?? []}
            onSend={handleSend}
          />
        )}

        {role === "student" && viewMode === "faq-category" && (
          <FaqCategory />
        )}

        {role === "student" && viewMode === "faq-list" && (
          <FaqListPage />
        )}

        <FaqPanel />
      </div>
    </MainLayout>
  );
}