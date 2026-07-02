import { useEffect, useEffectEvent, useState } from "react";
import { FaLongArrowAltLeft } from "react-icons/fa";
import { useTranslation } from "react-i18next";
import { faqListApi } from "@/lib/api";
import styles from "./FaqList.module.css";
import { useChatStore } from "@/stores/chatStore";

interface FaqItem {
  id: string;
  question: string;
}

type FaqListResponse = {
  faqs?: FaqItem[];
};

export default function FaqListPage() {
  const { selectedFaqCategory, showFaqCategory, startFaqChat } = useChatStore();
  const { t, i18n } = useTranslation("faq");
  const [questions, setQuestions] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchFaqList = useEffectEvent(async () => {
    if (!selectedFaqCategory) return;

    try {
      setLoading(true);
      const data = (await faqListApi({
        categoryId: selectedFaqCategory.id,
        lang: i18n.language,
        limit: 200,
      })) as FaqListResponse;

      setQuestions(Array.isArray(data?.faqs) ? data.faqs : []);
    } catch (error) {
      console.error("FAQ load failed", error);
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  });

  useEffect(() => {
    void fetchFaqList();
  }, [selectedFaqCategory?.id, i18n.language]);

  return (
    <section className={styles.container}>
      <div className={styles.header}>
        <button onClick={showFaqCategory} className={styles.backBtn}>
          <FaLongArrowAltLeft />
          {t("category")}
        </button>

        <h2 className={styles.heading}>{selectedFaqCategory?.title}</h2>
        <p className={styles.subheading}>{t("listDescription")}</p>
      </div>

      {loading ? (
        <div className={styles.status}>{t("loading")}</div>
      ) : (
        <div className={styles.list}>
          {questions.length === 0 ? (
            <div className={styles.empty}>{t("listEmpty")}</div>
          ) : (
            questions.map((item) => (
              <div
                key={item.id}
                className={styles.item}
                onClick={() => startFaqChat(item.id, item.question, i18n.language)}
              >
                <span className={styles.qText}>{item.question}</span>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
