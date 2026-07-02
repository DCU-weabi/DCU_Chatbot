import "dotenv/config";
import { readFile } from "fs/promises";
import path from "path";
import { pathToFileURL } from "url";
import { db } from "../lib/db";
import {
  DEFAULT_FAQ_LANGUAGE,
  FAQ_LANGUAGES,
  FaqLanguage,
  replaceCategoryTranslations,
  replaceFaqTranslations,
  syncCategoryTranslations,
  syncFaqTranslations,
} from "../lib/faq-localization";

type CsvFaqRow = {
  category: string;
  categoryOrder: number;
  faqOrder: number;
  question: string;
  answer: string;
  link: string | null;
  isActive: boolean;
  categoryTranslations: Partial<Record<FaqLanguage, string>>;
  faqTranslations: Partial<Record<FaqLanguage, { question: string; answer: string }>>;
};

const LEGACY_REQUIRED_HEADERS = [
  "category",
  "categoryOrder",
  "faqOrder",
  "question",
  "answer",
  "link",
  "isActive",
] as const;

const MULTILINGUAL_REQUIRED_HEADERS = [
  "category_ko",
  "categoryOrder",
  "faqOrder",
  "question_ko",
  "answer_ko",
  "link",
  "isActive",
] as const;

const CSV_LANGUAGE_HEADERS: ReadonlyArray<{
  lang: FaqLanguage;
  suffix: string;
}> = [
  { lang: "ko", suffix: "ko" },
  { lang: "en", suffix: "en" },
  { lang: "ja", suffix: "ja" },
  { lang: "zh-CN", suffix: "zh_CN" },
  { lang: "zh-TW", suffix: "zh_TW" },
];

export function parseCsv(content: string) {
  const rows: string[][] = [];
  let currentCell = "";
  let currentRow: string[] = [];
  let inQuotes = false;

  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];
    const nextChar = content[index + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentCell += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "," && !inQuotes) {
      currentRow.push(currentCell);
      currentCell = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && nextChar === "\n") {
        index += 1;
      }

      currentRow.push(currentCell);
      rows.push(currentRow);
      currentCell = "";
      currentRow = [];
      continue;
    }

    currentCell += char;
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  return rows
    .map((row) => row.map((cell) => cell.replace(/^\uFEFF/, "").trim()))
    .filter((row) => row.some((cell) => cell.length > 0));
}

function parseBoolean(value: string, rowNumber: number) {
  const normalized = value.trim().toLowerCase();

  if (["true", "1", "yes", "y"].includes(normalized)) return true;
  if (["false", "0", "no", "n", ""].includes(normalized)) return false;

  throw new Error(`Row ${rowNumber}: invalid isActive value "${value}"`);
}

function parseInteger(value: string, fieldName: string, rowNumber: number) {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`Row ${rowNumber}: invalid ${fieldName} value "${value}"`);
  }

  return parsed;
}

function hasHeaders(headers: string[], requiredHeaders: readonly string[]) {
  return requiredHeaders.every((header) => headers.includes(header));
}

function buildTranslationColumns(prefix: "category" | "question" | "answer") {
  return Object.fromEntries(
    CSV_LANGUAGE_HEADERS.map(({ lang, suffix }) => [lang, `${prefix}_${suffix}`]),
  ) as Record<FaqLanguage, string>;
}

const CATEGORY_COLUMNS = buildTranslationColumns("category");
const QUESTION_COLUMNS = buildTranslationColumns("question");
const ANSWER_COLUMNS = buildTranslationColumns("answer");

function getTrimmedValue(data: Record<string, string>, key: string) {
  return data[key]?.trim() ?? "";
}

function toLegacyRowObject(headers: string[], row: string[], rowNumber: number): CsvFaqRow {
  const data = Object.fromEntries(headers.map((header, index) => [header, row[index] ?? ""]));

  const category = data.category?.trim();
  const question = data.question?.trim();
  const answer = data.answer?.trim();

  if (!category) {
    throw new Error(`Row ${rowNumber}: category is required`);
  }

  if (!question) {
    throw new Error(`Row ${rowNumber}: question is required`);
  }

  if (!answer) {
    throw new Error(`Row ${rowNumber}: answer is required`);
  }

  return {
    category,
    categoryOrder: parseInteger(data.categoryOrder ?? "0", "categoryOrder", rowNumber),
    faqOrder: parseInteger(data.faqOrder ?? "0", "faqOrder", rowNumber),
    question,
    answer,
    link: data.link?.trim() ? data.link.trim() : null,
    isActive: parseBoolean(data.isActive ?? "", rowNumber),
    categoryTranslations: {
      [DEFAULT_FAQ_LANGUAGE]: category,
    },
    faqTranslations: {
      [DEFAULT_FAQ_LANGUAGE]: {
        question,
        answer,
      },
    },
  };
}

function toMultilingualRowObject(headers: string[], row: string[], rowNumber: number): CsvFaqRow {
  const data = Object.fromEntries(headers.map((header, index) => [header, row[index] ?? ""]));
  const category = getTrimmedValue(data, CATEGORY_COLUMNS[DEFAULT_FAQ_LANGUAGE]);
  const question = getTrimmedValue(data, QUESTION_COLUMNS[DEFAULT_FAQ_LANGUAGE]);
  const answer = getTrimmedValue(data, ANSWER_COLUMNS[DEFAULT_FAQ_LANGUAGE]);

  if (!category) {
    throw new Error(`Row ${rowNumber}: ${CATEGORY_COLUMNS[DEFAULT_FAQ_LANGUAGE]} is required`);
  }

  if (!question) {
    throw new Error(`Row ${rowNumber}: ${QUESTION_COLUMNS[DEFAULT_FAQ_LANGUAGE]} is required`);
  }

  if (!answer) {
    throw new Error(`Row ${rowNumber}: ${ANSWER_COLUMNS[DEFAULT_FAQ_LANGUAGE]} is required`);
  }

  const categoryTranslations: Partial<Record<FaqLanguage, string>> = {
    [DEFAULT_FAQ_LANGUAGE]: category,
  };
  const faqTranslations: Partial<Record<FaqLanguage, { question: string; answer: string }>> = {
    [DEFAULT_FAQ_LANGUAGE]: {
      question,
      answer,
    },
  };

  for (const lang of FAQ_LANGUAGES) {
    if (lang !== DEFAULT_FAQ_LANGUAGE) {
      const categoryValue = getTrimmedValue(data, CATEGORY_COLUMNS[lang]);
      if (categoryValue) {
        categoryTranslations[lang] = categoryValue;
      }
    }

    const translatedQuestion = getTrimmedValue(data, QUESTION_COLUMNS[lang]);
    const translatedAnswer = getTrimmedValue(data, ANSWER_COLUMNS[lang]);

    if (!translatedQuestion && !translatedAnswer) {
      continue;
    }

    if (!translatedQuestion || !translatedAnswer) {
      throw new Error(
        `Row ${rowNumber}: ${QUESTION_COLUMNS[lang]} and ${ANSWER_COLUMNS[lang]} must both be provided`,
      );
    }

    faqTranslations[lang] = {
      question: translatedQuestion,
      answer: translatedAnswer,
    };
  }

  return {
    category,
    categoryOrder: parseInteger(data.categoryOrder ?? "0", "categoryOrder", rowNumber),
    faqOrder: parseInteger(data.faqOrder ?? "0", "faqOrder", rowNumber),
    question,
    answer,
    link: data.link?.trim() ? data.link.trim() : null,
    isActive: parseBoolean(data.isActive ?? "", rowNumber),
    categoryTranslations,
    faqTranslations,
  };
}

function toRowObject(headers: string[], row: string[], rowNumber: number): CsvFaqRow {
  if (hasHeaders(headers, MULTILINGUAL_REQUIRED_HEADERS)) {
    return toMultilingualRowObject(headers, row, rowNumber);
  }

  return toLegacyRowObject(headers, row, rowNumber);
}

export async function importFaqRows(rows: CsvFaqRow[]) {
  const categoryOrderMap = new Map<string, number>();
  const categoryTranslationsMap = new Map<string, Partial<Record<FaqLanguage, string>>>();

  for (const row of rows) {
    if (!categoryOrderMap.has(row.category)) {
      categoryOrderMap.set(row.category, row.categoryOrder);
      categoryTranslationsMap.set(row.category, { ...row.categoryTranslations });
    } else {
      const existingOrder = categoryOrderMap.get(row.category);
      if (existingOrder !== row.categoryOrder) {
        console.warn(
          `Category "${row.category}" has multiple categoryOrder values. Using first value: ${existingOrder}`,
        );
      }

      const existingTranslations = categoryTranslationsMap.get(row.category) ?? {};
      for (const lang of FAQ_LANGUAGES) {
        const incomingTitle = row.categoryTranslations[lang];
        const existingTitle = existingTranslations[lang];

        if (!incomingTitle) continue;

        if (existingTitle && existingTitle !== incomingTitle) {
          console.warn(
            `Category "${row.category}" has multiple ${lang} titles. Using first value: ${existingTitle}`,
          );
          continue;
        }

        existingTranslations[lang] = incomingTitle;
      }
      categoryTranslationsMap.set(row.category, existingTranslations);
    }
  }

  const categoryIdMap = new Map<string, string>();

  for (const [categoryName, categoryOrder] of categoryOrderMap.entries()) {
    const category = await db.faqCategory.upsert({
      where: { name: categoryName },
      update: { order: categoryOrder },
      create: { name: categoryName, order: categoryOrder },
    });

    categoryIdMap.set(categoryName, category.id);

    const translations = categoryTranslationsMap.get(categoryName);
    if (translations && Object.keys(translations).length > 0) {
      await replaceCategoryTranslations({
        categoryId: category.id,
        titles: translations,
      });
    } else {
      await syncCategoryTranslations({
        categoryId: category.id,
        title: category.name,
      });
    }
  }

  let createdCount = 0;
  let updatedCount = 0;

  for (const row of rows) {
    const categoryId = categoryIdMap.get(row.category);
    if (!categoryId) {
      throw new Error(`Category "${row.category}" was not created correctly`);
    }

    const existing = await db.faq.findFirst({
      where: {
        categoryId,
        question: row.question,
      },
      select: { id: true },
    });

    const savedFaq = existing
      ? await db.faq.update({
          where: { id: existing.id },
          data: {
            categoryId,
            question: row.question,
            answer: row.answer,
            link: row.link,
            order: row.faqOrder,
            isActive: row.isActive,
          },
        })
      : await db.faq.create({
          data: {
            categoryId,
            question: row.question,
            answer: row.answer,
            link: row.link,
            order: row.faqOrder,
            isActive: row.isActive,
          },
        });

    if (existing) {
      updatedCount += 1;
    } else {
      createdCount += 1;
    }

    if (Object.keys(row.faqTranslations).length > 0) {
      await replaceFaqTranslations({
        faqId: savedFaq.id,
        translations: row.faqTranslations,
      });
    } else {
      await syncFaqTranslations({
        faqId: savedFaq.id,
        question: row.question,
        answer: row.answer,
      });
    }
  }

  return {
    categories: categoryOrderMap.size,
    createdCount,
    updatedCount,
  };
}

export async function importFaqCsvFile(csvPathArg: string) {
  const csvPath = path.resolve(process.cwd(), csvPathArg);
  const rawContent = await readFile(csvPath, "utf8");
  const parsedRows = parseCsv(rawContent);

  if (parsedRows.length < 2) {
    throw new Error("CSV must contain a header row and at least one data row");
  }

  const headers = parsedRows[0];
  const supportsLegacy = hasHeaders(headers, LEGACY_REQUIRED_HEADERS);
  const supportsMultilingual = hasHeaders(headers, MULTILINGUAL_REQUIRED_HEADERS);

  if (!supportsLegacy && !supportsMultilingual) {
    throw new Error(
      `CSV is missing required headers. Legacy format needs: ${LEGACY_REQUIRED_HEADERS.join(", ")}. Multilingual format needs: ${MULTILINGUAL_REQUIRED_HEADERS.join(", ")}`,
    );
  }

  const dataRows = parsedRows
    .slice(1)
    .map((row, index) => toRowObject(headers, row, index + 2));

  return importFaqRows(dataRows);
}

async function main() {
  const csvPathArg = process.argv[2];

  if (!csvPathArg) {
    throw new Error("Usage: npm run import:faq -- <path-to-csv>");
  }

  const result = await importFaqCsvFile(csvPathArg);

  console.log(
    `FAQ CSV import complete. categories=${result.categories}, created=${result.createdCount}, updated=${result.updatedCount}`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
    .then(async () => {
      await db.$disconnect();
    })
    .catch(async (error) => {
      console.error("FAQ_CSV_IMPORT_ERROR", error);
      await db.$disconnect();
      process.exit(1);
    });
}
