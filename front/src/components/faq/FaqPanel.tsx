import { useEffect, useState } from "react";
import styles from "./FaqPanel.module.css";
import { useChatStore } from "@/stores/chatStore";
import type { FaqItemType } from "@/types/faq";

export default function FaqPanel() {
  const { startFaqChat } = useChatStore();
  const [faqList, setFaqList] = useState<FaqItemType[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchFaq() {
      try {
        setLoading(true);

        const demo: FaqItemType[] = [
          {
            id: 1,
            question: "졸업 학점은 몇 학점인가요?",
            answer: "전공 60학점 이상 포함 총 130학점 이상 이수해야 합니다.",
          },
          {
            id: 2,
            question: "기숙사 신청 일정은 언제인가요?",
            answer: "기숙사 신청은 6월과 12월에 진행됩니다.",
          },
        ];

        setFaqList(demo);

        // 실제 API 사용 시
        // const res = await fetch("/api/faq");
        // const data = await res.json();
        // setFaqList(data);

      } catch (error) {
        console.error("FAQ 불러오기 실패", error);
      } finally {
        setLoading(false);
      }
    }

    fetchFaq();
  }, []);

  return (
    <aside className={styles.panel}>
      <h3 className={styles.title}>FAQ</h3>

      {loading ? (
        <div className={styles.loading}>로딩중...</div>
      ) : (
        <div className={styles.list}>
        {faqList.map((item) => (
          <div
            key={item.id}
            className={styles.question}
            onClick={() => startFaqChat(item.question)}
          >
            {item.question}
          </div>
        ))}
      </div>
      )}
    </aside>
  );
}