import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { faqListApi } from "@/lib/api";
import styles from "./FaqPanel.module.css";
import { useChatStore } from "@/stores/chatStore";
import type { FaqItemType } from "@/types/faq";

type FaqListResponse = {
  faqs?: Array<{
    id: string;
    question: string;
  }>;
};

async function getFaqItems(language: string) {
  const data = (await faqListApi({
    lang: language,
    limit: 10,
  })) as FaqListResponse;

  const faqs = Array.isArray(data?.faqs) ? data.faqs : [];

  return faqs.map<FaqItemType>((faq) => ({
    id: faq.id,
    question: faq.question,
    answer: "",
  }));
}

export default function FaqPanel() {
  const { startFaqChat } = useChatStore();
  const { i18n, t } = useTranslation("faq");
  const [faqList, setFaqList] = useState<FaqItemType[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialFaq() {
      try {
        setLoading(true);
        const nextFaqs = await getFaqItems(i18n.language);
        if (!cancelled) {
          setFaqList(nextFaqs);
        }
      } catch (error) {
        console.error("FAQ load failed", error);
        if (!cancelled) {
          setFaqList([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadInitialFaq();

    return () => {
      cancelled = true;
    };
  }, [i18n.language]);

  return (
    <aside className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>{t("title")}</h3>
        <div className={styles.hint}>{t("hint")}</div>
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
              {t("panelEmpty")}
              <div>
                <button
                  className={styles.question}
                  onClick={async () => {
                    try {
                      setLoading(true);
                      setFaqList(await getFaqItems(i18n.language));
                    } catch (error) {
                      console.error("FAQ load failed", error);
                      setFaqList([]);
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  {t("reload")}
                </button>
              </div>
            </div>
          ) : (
            faqList.map((item) => (
              <button
                key={item.id}
                type="button"
                className={styles.question}
                onClick={() => startFaqChat(item.id, item.question, i18n.language)}
              >
                <span className={styles.qText}>{item.question}</span>
              </button>
            ))
          )}
        </div>
      )}
    </aside>
  );
}
