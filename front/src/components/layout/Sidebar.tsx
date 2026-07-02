import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import styles from "./Sidebar.module.css";
import Input from "../common/Input";
import Button from "../common/Button";
import MyChat from "@/components/chat/MyChatList";
import UserProfile from "../auth/UserProfile";
import { useChatStore } from "@/stores/chatStore";
import { useUserStore } from "@/stores/userStore";
import Modal from "../common/Modal";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onNewChat?: () => void;
  totalCount?: number;
}

export default function Sidebar({
  isOpen,
  onClose,
  onNewChat,
  totalCount,
}: Props) {
  const { t } = useTranslation(["sidebar", "auth"]);
  const { isLoggedIn, logout, role } = useUserStore();
  const {
    showAll,
    showFaqCategory,
    viewMode,
    chatRooms,
    selectChat,
    resetToGuestMode,
    hydrateGuestChats,
  } = useChatStore();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const isFaqActive = viewMode === "faq-category" || viewMode === "faq-list";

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

  const handleAuthClick = () => {
    if (isLoggedIn) {
      logout();
      resetToGuestMode();
      hydrateGuestChats();
      navigate("/");
    } else {
      navigate("/login");
    }

    onClose();
  };

  return (
    <>
      <aside className={`${styles.sidebar} ${isOpen ? styles.open : ""}`}>
        <Input
          placeholder={t("search", { ns: "sidebar" })}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && query.trim().length >= 2) {
              setOpen(true);
            }
          }}
        />

        <Button
          className={styles.newChat}
          onClick={() => {
            onNewChat?.();
            onClose();
          }}
        >
          {t("newChat", { ns: "sidebar" })}
        </Button>

        <div className={styles.section}>
          <span className={styles.sectionLabel}>{t("search", { ns: "sidebar" })}</span>

          <div
            className={`${styles.menuItem} ${viewMode === "all" ? styles.active : ""}`}
            onClick={() => {
              showAll();
              onClose();
            }}
          >
            <span>{t("all", { ns: "sidebar" })}</span>
            <span className={styles.count}>{totalCount}</span>
          </div>

          <div
            className={`${styles.menuItem} ${isFaqActive ? styles.active : ""}`}
            onClick={() => {
              showFaqCategory();
              onClose();
            }}
          >
            {t("faq", { ns: "sidebar" })}
          </div>
        </div>

        <div className={`${styles.section} ${styles.myChatSection}`}>
          <span className={styles.sectionLabel}>{t("myChat", { ns: "sidebar" })}</span>
          <div className={styles.myChatList}>
            <MyChat onClick={onClose} />
          </div>
        </div>

        <div className={styles.sidebar_footer}>
          {role === "admin" && (
            <div
              className={styles.adminShortcut}
              onClick={() => {
                navigate("/admin");
                onClose();
              }}
            >
              관리자 대시보드
            </div>
          )}

          {isLoggedIn && (
            <button
              type="button"
              className={styles.profileShortcut}
              onClick={() => {
                navigate("/mypage");
                onClose();
              }}
            >
              {t("myPage", { ns: "sidebar" })}
            </button>
          )}

          <Button onClick={handleAuthClick} className={styles.mobileLogout}>
            {isLoggedIn ? t("logout", { ns: "auth" }) : t("login", { ns: "auth" })}
          </Button>

          <button
            type="button"
            className={styles.profileButton}
            onClick={() => {
              if (!isLoggedIn) return;
              navigate("/mypage");
              onClose();
            }}
            disabled={!isLoggedIn}
          >
            <UserProfile className={styles.userProfile} />
          </button>
        </div>
      </aside>

      {isOpen && <div className={styles.overlay} onClick={onClose} />}

      {open && (
        <Modal open={open} onClose={() => setOpen(false)}>
          <div className={styles.searchModal}>
            <h3>{t("searchResult", { ns: "sidebar" })}</h3>

            {results.length === 0 ? (
              <p>{t("noResult", { ns: "sidebar" })}</p>
            ) : (
              results.map((item, index) => (
                <div
                  key={index}
                  className={styles.searchItem}
                  onClick={() => {
                    selectChat(item.roomId);
                    setOpen(false);
                    setQuery("");
                    onClose();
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
