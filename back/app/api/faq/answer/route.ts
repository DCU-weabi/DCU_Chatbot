import { z } from "zod";
import { db } from "@/lib/db";
import { localizeFaq, normalizeFaqLang, normalizeFaqText } from "@/lib/faq-localization";
import { bad, ok, serverError } from "@/lib/http";

const FRONT_ORIGIN = "http://localhost:5173";

function withCors(res: Response) {
  res.headers.set("Access-Control-Allow-Origin", FRONT_ORIGIN);
  res.headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.headers.set("Access-Control-Allow-Credentials", "true");
  return res;
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": FRONT_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Credentials": "true",
    },
  });
}

const BodySchema = z
  .object({
    faqId: z.string().trim().min(1).optional(),
    question: z.string().trim().min(1).max(2000).optional(),
    lang: z.string().trim().min(2).max(50).optional(),
  })
  .refine((value) => Boolean(value.faqId || value.question), {
    message: "faqId or question is required",
    path: ["faqId"],
  });

export async function POST(req: Request) {
  try {
    const jsonBody = await req.json().catch(() => null);
    const parsed = BodySchema.safeParse(jsonBody);
    if (!parsed.success) {
      return withCors(bad("Invalid FAQ answer request body.", 400, "BAD_BODY"));
    }

    const lang = normalizeFaqLang(parsed.data.lang);

    if (parsed.data.faqId) {
      const faq = await db.faq.findFirst({
        where: {
          id: parsed.data.faqId,
          isActive: true,
        },
        select: {
          id: true,
          question: true,
          answer: true,
          link: true,
          translations: {
            where: {
              lang,
            },
            select: {
              lang: true,
              question: true,
              answer: true,
            },
          },
        },
      });

      if (!faq) {
        return withCors(bad("FAQ not found.", 404, "FAQ_NOT_FOUND"));
      }

      const localized = localizeFaq(faq, lang);
      return withCors(
        ok({
          id: faq.id,
          question: localized.question,
          answer: localized.answer,
          link: faq.link,
        }),
      );
    }

    const question = parsed.data.question?.trim() ?? "";
    const normalizedQuestion = normalizeFaqText(question);

    const faqs = await db.faq.findMany({
      where: {
        isActive: true,
      },
      orderBy: [{ order: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        question: true,
        answer: true,
        link: true,
        translations: {
          where: {
            lang,
          },
          select: {
            lang: true,
            question: true,
            answer: true,
          },
        },
      },
    });

    const exact = faqs.find((faq) => {
      const localized = localizeFaq(faq, lang);
      return normalizeFaqText(localized.question) === normalizedQuestion;
    });

    if (exact) {
      const localized = localizeFaq(exact, lang);
      return withCors(
        ok({
          id: exact.id,
          question: localized.question,
          answer: localized.answer,
          link: exact.link,
        }),
      );
    }

    const partial = faqs.find((faq) => {
      const localized = localizeFaq(faq, lang);
      const normalizedFaqQuestion = normalizeFaqText(localized.question);

      return (
        normalizedFaqQuestion.includes(normalizedQuestion) ||
        normalizedQuestion.includes(normalizedFaqQuestion)
      );
    });

    if (!partial) {
      return withCors(bad("FAQ not found.", 404, "FAQ_NOT_FOUND"));
    }

    const localized = localizeFaq(partial, lang);
    return withCors(
      ok({
        id: partial.id,
        question: localized.question,
        answer: localized.answer,
        link: partial.link,
      }),
    );
  } catch (error) {
    console.error("FAQ_ANSWER_API_ERROR", error);
    return withCors(serverError());
  }
}
