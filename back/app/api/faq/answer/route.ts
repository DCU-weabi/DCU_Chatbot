import { z } from "zod";
import { db } from "@/lib/db";
import { ok, bad, serverError } from "@/lib/http";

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

const BodySchema = z.object({
  question: z.string().trim().min(1).max(2000),
  // lang 파라미터는 프론트에서 보내지만 현재 스키마는 다국어 컬럼이 없어 무시(추후 확장)
  lang: z.string().trim().min(2).max(50).optional(),
});

export async function POST(req: Request) {
  try {
    const jsonBody = await req.json().catch(() => null);
    const parsed = BodySchema.safeParse(jsonBody);
    if (!parsed.success) {
      return withCors(bad("요청 형식이 올바르지 않습니다.", 400, "BAD_BODY"));
    }

    const q = parsed.data.question;

    const exact = await db.faq.findFirst({
      where: { isActive: true, question: q },
      select: { id: true, question: true, answer: true },
    });

    if (exact) {
      return withCors(ok({ id: exact.id, question: exact.question, answer: exact.answer }));
    }

    // 간단한 부분일치(질문 포함) fallback
    const partial = await db.faq.findFirst({
      where: { isActive: true, question: { contains: q } },
      orderBy: { order: "asc" },
      select: { id: true, question: true, answer: true },
    });

    if (!partial) {
      return withCors(bad("해당 질문에 대한 FAQ를 찾을 수 없습니다.", 404, "FAQ_NOT_FOUND"));
    }

    return withCors(ok({ id: partial.id, question: partial.question, answer: partial.answer }));
  } catch (e) {
    console.error("FAQ_ANSWER_API_ERROR", e);
    return withCors(serverError());
  }
}

