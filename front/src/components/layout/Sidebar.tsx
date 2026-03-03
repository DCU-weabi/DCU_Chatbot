import { useState } from "react";
import styles from "./Sidebar.module.css";
import Input from "../common/Input";
import Button from "../common/Button";
import MyChat from "@/components/chat/MyChatList";
import UserProfile from "../auth/UserProfile";
import { useChatStore } from "@/stores/chatStore";
import Modal from "../common/Modal";
import { useTranslation } from "react-i18next";

interface Props {
  onNewChat?: () => void;
  totalCount?: number;
}

export default function Sidebar({ onNewChat, totalCount }: Props) {
  const { t } = useTranslation("sidebar");
  const {
    showAll,
    showFaqCategory,
    viewMode,
    chatRooms,
    selectChat,
  } = useChatStore();

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const isFaqActive =
    viewMode === "faq-category" || viewMode === "faq-list";

  const results = query
    ? chatRooms.flatMap((room) =>
      room.messages
        .filter((msg) =>
          msg.content.toLowerCase().includes(query.toLowerCase())
        )
        .map((msg) => ({
          roomId: room.id,
          title: room.title,
          content: msg.content,
        }))
    )
    : [];

  return (
    <>
      <aside className={styles.sidebar}>
        <Input
          placeholder={t("search")}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && query.trim().length >= 2) {
              setOpen(true);
            }
          }}
        />
        <Button 
          className={styles.newChat} 
          onClick={onNewChat}
        >
          {t("newChat")}
        </Button>

        <div className={styles.section}>
          <span className={styles.sectionLabel}>
            {t("search")}
          </span>

          <div
            className={`${styles.menuItem} ${viewMode === "all" ? styles.active : ""
              }`}
            onClick={showAll}
          >
            <span>{t("all")}</span>
            <span className={styles.count}>{totalCount}</span>
          </div>

          <div
            className={`${styles.menuItem} ${isFaqActive ? styles.active : ""
              }`}
            onClick={showFaqCategory}
          >
            {t("faq")}
          </div>
        </div>

        <div className={styles.section}>
          <span className={styles.sectionLabel}>{t("myChat")}</span>
          <MyChat />
        </div>
        <div className={styles.sidebar_footer}>
          <UserProfile />
        </div>
      </aside>
      {open && (
        <Modal
          open={open}
          onClose={() => setOpen(false)}
        >
          <div className={styles.searchModal}>
            <h3>{t("searchResult")}</h3>

            {results.length === 0 ? (
              <p>{t("noResult")}</p>
            ) : (
              results.map((item, index) => (
                <div
                  key={index}
                  className={styles.searchItem}
                  onClick={() => {
                    selectChat(item.roomId);
                    setOpen(false);
                    setQuery("");
                  }}
                >
                  <strong>{item.title}</strong>
                  <p>{item.content.slice(0, 60)}...</p>
                </div>
              ))
            )}
          </div>
        </Modal>
      )}
    </>
  );
}