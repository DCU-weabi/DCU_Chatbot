import { useTranslation } from "react-i18next";
import ChatHeader from "./ChatHeader";
import ChatList from "./ChatList";
import ChatEmpty from "./ChatEmpty";
import ChatInput from "./ChatInput";
import type { ChatMessage } from "@/types/chat";
import styles from "./ChatContainer.module.css";

interface Props {
  messages: ChatMessage[];
  onSend: (msg: string, files?: File[], language?: string) => void;
  onBack?: () => void;
  isLoading?: boolean;
}

export default function ChatContainer({
  messages,
  onSend,
  onBack,
  isLoading = false,
}: Props) {
  const { t } = useTranslation("common");

  return (
    <section className={styles.container}>
      <ChatHeader onBack={onBack} />

      <div className={styles.body}>
        {isLoading ? (
          <div className={styles.loading}>{t("loading")}</div>
        ) : messages.length === 0 ? (
          <ChatEmpty />
        ) : (
          <ChatList messages={messages} />
        )}
      </div>

      <ChatInput onSend={onSend} />
    </section>

  );
}
