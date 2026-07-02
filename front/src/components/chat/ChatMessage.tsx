import styles from "./ChatMessage.module.css";
import type { ChatMessage } from "@/types/chat";

function normalizeHref(link: string) {
  return /^https?:\/\//i.test(link) ? link : `https://${link}`;
}

export default function ChatMessage({ role, content, link, isPending }: ChatMessage) {
  const trimmedLink = link?.trim();

  return (
    <div className={`${styles.message} ${styles[role]} ${isPending ? styles.pending : ""}`}>
      {isPending ? (
        <div className={styles.pendingContent} aria-label="Generating response">
          <span className={styles.pendingDots} aria-hidden="true">
            <span className={styles.dot} />
            <span className={styles.dot} />
            <span className={styles.dot} />
          </span>
        </div>
      ) : (
        <div className={styles.content}>
          {content}
        </div>
      )}
      {trimmedLink && (
        <a
          className={styles.link}
          href={normalizeHref(trimmedLink)}
          target="_blank"
          rel="noreferrer"
        >
          {trimmedLink}
        </a>
      )}
    </div>
  );
}
