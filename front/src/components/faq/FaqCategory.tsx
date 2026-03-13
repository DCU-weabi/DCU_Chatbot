import { useEffect, useState } from "react";
import styles from "./FaqCategory.module.css";
import { useChatStore } from "@/stores/chatStore";
import { useTranslation } from "react-i18next";
import { faqCategoriesApi } from "@/lib/api";

interface FaqCategoryItem {
  id: string;
  title: string;
}

export default function FaqCategory() {
  const { showFaqList } = useChatStore();
  const { t, i18n } = useTranslation("faq");

  const [categories, setCategories] = useState<FaqCategoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchCategories() {
      try {
        setLoading(true);
        const data = await faqCategoriesApi();
        setCategories(Array.isArray(data?.categories) ? data.categories : []);

      } catch (error) {
        console.error("FAQ 카테고리 불러오기 실패", error);
        setCategories([]);
      } finally {
        setLoading(false);
      }
    }

    fetchCategories();
  }, [i18n.language]);

  return (
    <section className={styles.container}>
      <h1 className={styles.heading}>{t("title")}</h1>
      <p className={styles.subheading}>
        카테고리를 선택하면 관련 질문을 볼 수 있어요.
      </p>

      {loading ? (
        <div>{t("loading")}</div>
      ) : (
        <div className={styles.grid}>
          {categories.length === 0 ? (
            <div className={styles.empty}>
              아직 등록된 카테고리가 없습니다.
            </div>
          ) : (
            categories.map((cat) => (
              <div
                key={cat.id}
                className={styles.card}
                onClick={() => showFaqList(cat.title)}
              >
                {cat.title}
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}