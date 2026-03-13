import { useEffect, useState } from "react";
import styles from "./FaqPanel.module.css";
import { useChatStore } from "@/stores/chatStore";
import type { FaqItemType } from "@/types/faq";
import { useTranslation } from "react-i18next";
import { faqListApi } from "@/lib/api";

function splitDemoTag(question: string) {
  const trimmed = question.trim();
  if (trimmed.startsWith("[DEMO]")) {
    return { isDemo: true, text: trimmed.replace(/^\[DEMO\]\s*/, "") };
  }
  return { isDemo: false, text: trimmed };
}

export default function FaqPanel() {
  const { startFaqChat } = useChatStore();
  const { i18n } = useTranslation();
  const { t } = useTranslation("faq");
  const [faqList, setFaqList] = useState<FaqItemType[]>([]);
  const [loading, setLoading] = useState(false);

  async function fetchFaq() {
      try {
        setLoading(true);
        const data = await faqListApi({ lang: i18n.language, limit: 10 });
        const faqs: any[] = Array.isArray(data?.faqs) ? data.faqs : [];

        setFaqList(
          faqs.map((f) => ({
            id: f.id,
            question: f.question,
            answer: "",
          }))
        );

      } catch (error) {
        console.error("FAQ load failed", error);
        setFaqList([]);
      } finally {
        setLoading(false);
      }
  }

  useEffect(() => {
    fetchFaq();
  }, [i18n.language]);

  return (
    <aside className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>{t("title")}</h3>
        <div className={styles.hint}>자주 묻는 질문</div>
      </div>

      {loading ? (
        <div className={styles.list} aria-label={t("loading")}>
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className={styles.skeleton} />
          ))}
        </div>
      ) : (
        <div className={styles.list}>
          {faqList.length === 0 ? (
            <div className={styles.empty}>
              등록된 FAQ가 없습니다.
              <div>
                <button className={styles.question} onClick={fetchFaq}>
                  다시 불러오기
                </button>
              </div>
            </div>
          ) : (
            faqList.map((item) => (
              <button
                key={item.id}
                type="button"
                className={styles.question}
                onClick={() => startFaqChat(item.question, i18n.language)}
              >
                {splitDemoTag(item.question).isDemo && (
                  <span className={styles.badge}>DEMO</span>
                )}
                <span className={styles.qText}>
                  {splitDemoTag(item.question).text}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </aside>
  );
}