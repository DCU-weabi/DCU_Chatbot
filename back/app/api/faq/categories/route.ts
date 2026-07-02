import { db } from "@/lib/db";
import { localizeCategory, normalizeFaqLang } from "@/lib/faq-localization";
import { ok, serverError } from "@/lib/http";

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

    const categories = await db.faqCategory.findMany({
      orderBy: [{ order: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        translations: {
          where: {
            lang,
          },
          select: {
            lang: true,
            title: true,
          },
        },
      },
    });

    return withCors(
      ok({
        categories: categories.map((category) => ({
          id: category.id,
          title: localizeCategory(category, lang).title,
        })),
      }),
    );
  } catch (error) {
    console.error("FAQ_CATEGORIES_API_ERROR", error);
    return withCors(serverError());
  }
}
