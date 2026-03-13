import { useEffect, useState } from "react";
import { useChatStore } from "@/stores/chatStore";
import { FaLongArrowAltLeft } from "react-icons/fa";
import { useTranslation } from "react-i18next";
import styles from "./FaqList.module.css";
import { faqListApi } from "@/lib/api";

interface FaqItem {
  id: string;
  question: string;
}

function splitDemoTag(question: string) {
  const trimmed = question.trim();
  if (trimmed.startsWith("[DEMO]")) {
    return { isDemo: true, text: trimmed.replace(/^\[DEMO\]\s*/, "") };
  }
  return { isDemo: false, text: trimmed };
}

export default function FaqListPage() {
  const {
    selectedFaqCategory,
    showFaqCategory,
    startFaqChat,
  } = useChatStore();

  const { t, i18n } = useTranslation("faq");

  const [questions, setQuestions] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchFaqList() {
      if (!selectedFaqCategory) return;

      try {
        setLoading(true);
        const data = await faqListApi({
          category: selectedFaqCategory,
          lang: i18n.language,
          limit: 200,
        });

        const faqs: any[] = Array.isArray(data?.faqs) ? data.faqs : [];
        setQuestions(
          faqs.map((f) => ({
            id: f.id,
            question: f.question,
          }))
        );
      } catch (error) {
        console.error("FAQ load failed", error);
        setQuestions([]);
      } finally {
        setLoading(false);
      }
    }

    fetchFaqList();
  }, [selectedFaqCategory, i18n.language]);

  // const handleClick = async (q: string) => {
  //   addMessage(q, "user");

  //   try {
  //     const res = await fetch("/api/faq/answer", {
  //       method: "POST",
  //       headers: {
  //         "Content-Type": "application/json",
  //       },
  //       body: JSON.stringify({
  //         question: q,
  //         lang: i18n.language,
  //       }),
  //     });

  //     if (!res.ok) {
  //       throw new Error("FAQ answer failed");
  //     }

  //     const data = await res.json();

  //     addMessage(data.answer, "chatbot");

  //   } catch (error) {
  //     addMessage("Error occurred.", "chatbot");
  //   }
  // };

  return (
    <section className={styles.container}>
      <button onClick={showFaqCategory} className={styles.backBtn}>
        <FaLongArrowAltLeft />
        {t("category")}
      </button>

      <h2 className={styles.heading}>{selectedFaqCategory}</h2>
      <p className={styles.subheading}>
        질문을 선택하면 채팅창에 답변이 표시됩니다.
      </p>

      {loading ? (
        <div>{t("loading")}</div>
      ) : (
        <div className={styles.list}>
          {questions.length === 0 ? (
            <div className={styles.empty}>해당 카테고리에 등록된 질문이 없습니다.</div>
          ) : (
            questions.map((item) => (
              <div
                key={item.id}
                className={styles.item}
                onClick={() => startFaqChat(item.question, i18n.language)}
              >
                {splitDemoTag(item.question).isDemo && (
                  <span className={styles.badge}>DEMO</span>
                )}
                <span className={styles.qText}>
                  {splitDemoTag(item.question).text}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}