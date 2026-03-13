import { db } from "@/lib/db";
import { ok, bad, serverError } from "@/lib/http";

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
    const category = (url.searchParams.get("category") || "").trim();
    const limitRaw = url.searchParams.get("limit");
    const limit = Math.min(Math.max(Number(limitRaw || "50") || 50, 1), 200);

    // lang 파라미터는 프론트에서 보내지만 현재 스키마는 다국어 컬럼이 없어 무시(추후 확장)
    const where = category
      ? {
          isActive: true,
          category: { name: category },
        }
      : { isActive: true };

    const faqs = await db.faq.findMany({
      where,
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
      take: limit,
      select: { id: true, question: true },
    });

    return withCors(
      ok({
        faqs: faqs.map((f) => ({ id: f.id, question: f.question })),
      })
    );
  } catch (e) {
    console.error("FAQ_LIST_API_ERROR", e);
    return withCors(serverError());
  }
}

