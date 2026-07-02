import { db } from "@/lib/db";
import { localizeFaq, normalizeFaqLang } from "@/lib/faq-localization";
import { bad, ok, serverError } from "@/lib/http";

const FRONT_ORIGIN = "http://localhost:5173";

function withCors(res: Response) {
  res.headers.set("Access-Control-Allow-Origin", FRONT_ORIGIN);
  res.headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.headers.set("Access-Control-Allow-Credentials", "true");
  return res;
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": FRONT_ORIGIN,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Credentials": "true",
    },
  });
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const lang = normalizeFaqLang(url.searchParams.get("lang"));
    const category = (url.searchParams.get("category") || "").trim();
    const categoryId = (url.searchParams.get("categoryId") || "").trim();
    const limitRaw = url.searchParams.get("limit");
    const limit = Math.min(Math.max(Number(limitRaw || "50") || 50, 1), 200);

    if (category && categoryId) {
      return withCors(bad("category and categoryId cannot be used together", 400, "BAD_QUERY"));
    }

    const where = categoryId
      ? {
          isActive: true,
          categoryId,
        }
      : category
        ? {
            isActive: true,
            category: {
              OR: [
                { name: category },
                {
                  translations: {
                    some: {
                      lang,
                      title: category,
                    },
                  },
                },
              ],
            },
          }
        : { isActive: true };

    const faqs = await db.faq.findMany({
      where,
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
      take: limit,
      select: {
        id: true,
        question: true,
        answer: true,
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

    return withCors(
      ok({
        faqs: faqs.map((faq) => ({
          id: faq.id,
          question: localizeFaq(faq, lang).question,
        })),
      }),
    );
  } catch (error) {
    console.error("FAQ_LIST_API_ERROR", error);
    return withCors(serverError());
  }
}
