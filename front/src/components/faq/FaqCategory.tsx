import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { faqCategoriesApi } from "@/lib/api";
import styles from "./FaqCategory.module.css";
import { useChatStore } from "@/stores/chatStore";
import type { FaqCategory as FaqCategoryItem } from "@/types/faq";

export default function FaqCategory() {
  const { showFaqList } = useChatStore();
  const { t, i18n } = useTranslation("faq");
  const [categories, setCategories] = useState<FaqCategoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchCategories() {
      try {
        setLoading(true);
        const data = await faqCategoriesApi({ lang: i18n.language });
        setCategories(Array.isArray(data?.categories) ? data.categories : []);
      } catch (error) {
        console.error("FAQ category load failed", error);
        setCategories([]);
      } finally {
        setLoading(false);
      }
    }

    void fetchCategories();
  }, [i18n.language]);

  return (
    <section className={styles.container}>
      <h1 className={styles.heading}>{t("title")}</h1>
      <p className={styles.subheading}>{t("categoryDescription")}</p>

      {loading ? (
        <div>{t("loading")}</div>
      ) : (
        <div className={styles.grid}>
          {categories.length === 0 ? (
            <div className={styles.empty}>{t("categoryEmpty")}</div>
          ) : (
            categories.map((cat) => (
              <div
                key={cat.id}
                className={styles.card}
                onClick={() => showFaqList({ id: cat.id, title: cat.title })}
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
