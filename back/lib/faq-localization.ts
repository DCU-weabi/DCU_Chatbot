import { db } from "@/lib/db";

export const FAQ_LANGUAGES = ["ko", "en", "ja", "zh-CN", "zh-TW"] as const;
export type FaqLanguage = (typeof FAQ_LANGUAGES)[number];
type NonDefaultFaqLanguage = Exclude<FaqLanguage, "ko">;

export const DEFAULT_FAQ_LANGUAGE: FaqLanguage = "ko";

const LANGUAGE_LABELS: Record<FaqLanguage, string> = {
  ko: "Korean",
  en: "English",
  ja: "Japanese",
  "zh-CN": "Simplified Chinese",
  "zh-TW": "Traditional Chinese",
};

const NON_DEFAULT_FAQ_LANGUAGES: NonDefaultFaqLanguage[] = ["en", "ja", "zh-CN", "zh-TW"];

type FaqTranslationShape = {
  lang: string;
  question: string;
  answer: string;
};

type CategoryTranslationShape = {
  lang: string;
  title: string;
};

export function normalizeFaqLang(lang?: string | null): FaqLanguage {
  if (!lang) return DEFAULT_FAQ_LANGUAGE;

  const normalized = lang.trim().toLowerCase();

  if (normalized.startsWith("ko")) return "ko";
  if (normalized.startsWith("en")) return "en";
  if (normalized.startsWith("ja")) return "ja";
  if (normalized === "zh-tw" || normalized === "zh-hk" || normalized === "zh-mo") {
    return "zh-TW";
  }
  if (normalized.startsWith("zh")) return "zh-CN";

  return DEFAULT_FAQ_LANGUAGE;
}

export function normalizeFaqText(text: string) {
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

export function localizeCategory<
  T extends { name: string; translations?: CategoryTranslationShape[] },
>(category: T, lang?: string | null) {
  const normalizedLang = normalizeFaqLang(lang);
  const translation = category.translations?.find((item) => item.lang === normalizedLang);

  return {
    title: translation?.title ?? category.name,
    lang: translation ? normalizedLang : DEFAULT_FAQ_LANGUAGE,
  };
}

export function localizeFaq<
  T extends { question: string; answer: string; translations?: FaqTranslationShape[] },
>(faq: T, lang?: string | null) {
  const normalizedLang = normalizeFaqLang(lang);
  const translation = faq.translations?.find((item) => item.lang === normalizedLang);

  return {
    question: translation?.question ?? faq.question,
    answer: translation?.answer ?? faq.answer,
    lang: translation ? normalizedLang : DEFAULT_FAQ_LANGUAGE,
  };
}

export async function syncFaqTranslations(params: {
  faqId: string;
  question: string;
  answer: string;
}) {
  const { faqId, question, answer } = params;

  await db.faqTranslation.upsert({
    where: {
      faqId_lang: {
        faqId,
        lang: DEFAULT_FAQ_LANGUAGE,
      },
    },
    update: {
      question,
      answer,
    },
    create: {
      faqId,
      lang: DEFAULT_FAQ_LANGUAGE,
      question,
      answer,
    },
  });

  await db.faqTranslation.deleteMany({
    where: {
      faqId,
      lang: {
        in: NON_DEFAULT_FAQ_LANGUAGES,
      },
    },
  });
}

export async function replaceFaqTranslations(params: {
  faqId: string;
  translations: Partial<Record<FaqLanguage, { question: string; answer: string }>>;
}) {
  const { faqId, translations } = params;

  const defaultTranslation = translations[DEFAULT_FAQ_LANGUAGE];
  if (!defaultTranslation) {
    throw new Error("FAQ translations must include a default Korean translation.");
  }

  await db.faqTranslation.upsert({
    where: {
      faqId_lang: {
        faqId,
        lang: DEFAULT_FAQ_LANGUAGE,
      },
    },
    update: {
      question: defaultTranslation.question,
      answer: defaultTranslation.answer,
    },
    create: {
      faqId,
      lang: DEFAULT_FAQ_LANGUAGE,
      question: defaultTranslation.question,
      answer: defaultTranslation.answer,
    },
  });

  for (const lang of NON_DEFAULT_FAQ_LANGUAGES) {
    const translation = translations[lang];

    if (!translation) {
      await db.faqTranslation.deleteMany({
        where: {
          faqId,
          lang,
        },
      });
      continue;
    }

    await db.faqTranslation.upsert({
      where: {
        faqId_lang: {
          faqId,
          lang,
        },
      },
      update: {
        question: translation.question,
        answer: translation.answer,
      },
      create: {
        faqId,
        lang,
        question: translation.question,
        answer: translation.answer,
      },
    });
  }
}

export async function syncCategoryTranslations(params: { categoryId: string; title: string }) {
  const { categoryId, title } = params;

  await db.faqCategoryTranslation.upsert({
    where: {
      categoryId_lang: {
        categoryId,
        lang: DEFAULT_FAQ_LANGUAGE,
      },
    },
    update: {
      title,
    },
    create: {
      categoryId,
      lang: DEFAULT_FAQ_LANGUAGE,
      title,
    },
  });

  await db.faqCategoryTranslation.deleteMany({
    where: {
      categoryId,
      lang: {
        in: NON_DEFAULT_FAQ_LANGUAGES,
      },
    },
  });
}

export async function replaceCategoryTranslations(params: {
  categoryId: string;
  titles: Partial<Record<FaqLanguage, string>>;
}) {
  const { categoryId, titles } = params;

  const defaultTitle = titles[DEFAULT_FAQ_LANGUAGE];
  if (!defaultTitle) {
    throw new Error("Category translations must include a default Korean title.");
  }

  await db.faqCategoryTranslation.upsert({
    where: {
      categoryId_lang: {
        categoryId,
        lang: DEFAULT_FAQ_LANGUAGE,
      },
    },
    update: {
      title: defaultTitle,
    },
    create: {
      categoryId,
      lang: DEFAULT_FAQ_LANGUAGE,
      title: defaultTitle,
    },
  });

  for (const lang of NON_DEFAULT_FAQ_LANGUAGES) {
    const title = titles[lang];

    if (!title) {
      await db.faqCategoryTranslation.deleteMany({
        where: {
          categoryId,
          lang,
        },
      });
      continue;
    }

    await db.faqCategoryTranslation.upsert({
      where: {
        categoryId_lang: {
          categoryId,
          lang,
        },
      },
      update: {
        title,
      },
      create: {
        categoryId,
        lang,
        title,
      },
    });
  }
}

export function getLanguageLabel(lang: FaqLanguage) {
  return LANGUAGE_LABELS[lang];
}
