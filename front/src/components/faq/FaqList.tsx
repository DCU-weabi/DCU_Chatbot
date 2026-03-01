import { useChatStore } from "@/stores/chatStore";
import { FaLongArrowAltLeft } from "react-icons/fa";
import styles from "./FaqListPage.module.css";

export default function FaqListPage() {
  const { selectedFaqCategory, showFaqCategory, addMessage } = useChatStore();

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
    selectedFaqCategory 
      ? demoFaq[selectedFaqCategory as keyof typeof demoFaq] ?? []
      : [];

  return (
    <section className={styles.container}>
      <button onClick={showFaqCategory} className={styles.backBtn}>
        <FaLongArrowAltLeft /> 카테고리
      </button>

      <h2 className={styles.heading}>{selectedFaqCategory}</h2>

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