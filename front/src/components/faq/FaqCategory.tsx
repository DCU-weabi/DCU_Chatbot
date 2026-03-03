import { useEffect, useState } from "react";
import styles from "./FaqCategory.module.css";
import { useChatStore } from "@/stores/chatStore";
import { useTranslation } from "react-i18next";

interface FaqCategoryItem {
  id: number;
  title: string;
}

export default function FaqCategory() {
  const { showFaqList } = useChatStore();
  //const { i18n } = useTranslation();
  const { t } = useTranslation("faq");
  const [categories, setCategories] = useState<FaqCategoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchCategories() {
      try {
        setLoading(true);

        const demo = [
          { id: 1, title: "학사" },
          { id: 2, title: "기숙사" },
          { id: 3, title: "장학" },
          { id: 4, title: "수강신청" },
          { id: 5, title: "졸업" },
          { id: 6, title: "등록" },
        ];

        setCategories(demo);

        // const res = await fetch(
        //   `/api/faq/categories?lang=${i18n.language}`
        // );

        // if (!res.ok) {
        //   throw new Error("Category load failed");
        // }

        // const data = await res.json();
        // setCategories(data);
      } catch (error) {
        console.error("FAQ 카테고리 불러오기 실패", error);
      } finally {
        setLoading(false);
      }
    }

    fetchCategories();
  }, []); //api연결시 [i18n.language]

  return (
    <section className={styles.container}>
      <h1 className={styles.heading}>{t("title")}</h1>

      {loading ? (
        <div>{t("loading")}</div>
      ) : (
        <div className={styles.grid}>
          {categories.map((cat) => (
            <div
              key={cat.id}
              className={styles.card}
              onClick={() => showFaqList(cat.title)}
            >
              {cat.title}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}