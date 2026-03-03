//import { useEffect, useState } from "react";
import { useChatStore } from "@/stores/chatStore";
import { FaLongArrowAltLeft } from "react-icons/fa";
import { useTranslation } from "react-i18next";
import styles from "./FaqList.module.css";

// interface FaqItem {
//   id: number;
//   question: string;
// }

export default function FaqListPage() {
  const {
    selectedFaqCategory,
    showFaqCategory,
    addMessage,
  } = useChatStore();

  //const { i18n } = useTranslation();
  const { t } = useTranslation("faq");

  //const [questions, setQuestions] = useState<FaqItem[]>([]);
  //const [loading, setLoading] = useState(false);

  const demoFaq = {
    학사: [
      "졸업 학점은 몇 학점인가요?",
      "전공 필수 과목은 무엇인가요?",
    ],
    기숙사: [
      "기숙사 신청 일정은 언제인가요?",
      "기숙사 비용은 얼마인가요?",
    ],
  };

  const questions =
    selectedFaqCategory ?
      demoFaq[selectedFaqCategory as keyof typeof demoFaq]
      ?? []
      : [];

  // useEffect(() => {
  //   async function fetchFaqList() {
  //     if (!selectedFaqCategory) return;

  //     try {
  //       setLoading(true);

  //       const res = await fetch(
  //         `/api/faq?category=${encodeURIComponent(
  //           selectedFaqCategory
  //         )}&lang=${i18n.language}`
  //       );

  //       if (!res.ok) {
  //         throw new Error("FAQ load failed");
  //       }

  //       const data = await res.json();
  //       setQuestions(data);

  //     } catch (error) {
  //       console.error("FAQ load failed", error);
  //     } finally {
  //       setLoading(false);
  //     }
  //   }

  //   fetchFaqList();
  // }, [selectedFaqCategory, i18n.language]);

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

      {/* {loading ? (
        <div>{t("loading")}</div>
      ) : (
        <div className={styles.list}>
          {questions.map((item) => (
            <div
              key={item.id}
              className={styles.item}
              onClick={() =>
                handleClick(item.question)
              }
            >
              {item.question}
            </div>
          ))}
        </div>
      )} */}

      <div className={styles.list}>
        {questions.map((q) => (
          <div
            key={q}
            className={styles.item}
            onClick={() => {
              addMessage(q, "user");
              addMessage("해당 질문에 대한 답변입니다.", "chatbot");
            }}
          >
            {q}
          </div>
        ))}
      </div>
    </section>
  );
}