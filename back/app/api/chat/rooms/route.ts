import { db } from "@/lib/db";
import { ok, bad, serverError } from "@/lib/http";
import { getUserFromRequest } from "@/lib/auth.server";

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

function toInt(v: string | null, def: number) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : def;
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const sessionId = url.searchParams.get("sessionId");
    const limit = toInt(url.searchParams.get("limit"), 30);
    const recentTake = toInt(url.searchParams.get("recentTake"), 2);

    const authed = await getUserFromRequest(req);
    const isMember = authed?.role === "STUDENT";

    if (isMember) {
      if (!authed) {
        return withCors(bad("인증 정보가 올바르지 않습니다.", 401, "UNAUTHORIZED"));
      }

      const rooms = await db.chatRoom.findMany({
        where: { userId: authed.id },
        orderBy: { updatedAt: "desc" },
        take: Math.min(limit, 100),
        include: {
          messages: {
            orderBy: { createdAt: "desc" },
            take: Math.min(recentTake, 20),
            select: {
              id: true,
              sender: true,
              content: true,
              link: true,
              createdAt: true,
            },
          },
        },
      });

      return withCors(
        ok({
        ok: true,
        mode: "STUDENT",
        user: { id: authed.id, role: authed.role },
        rooms: rooms.map((r) => ({
          id: r.id,
          sessionId: r.sessionId,
          title: r.title,
          createdAt: r.createdAt.toISOString(),
          updatedAt: r.updatedAt.toISOString(),
          recentMessages: r.messages
            .slice()
            .reverse()
            .map((m) => ({
              id: m.id,
              sender: m.sender,
              content: m.content,
              link: m.link,
              createdAt: m.createdAt.toISOString(),
            })),
        })),
        })
      );
    }

    if (!sessionId) {
      return withCors(bad("게스트는 sessionId가 필요합니다.", 400, "SESSION_REQUIRED"));
    }

    const session = await db.chatSession.findUnique({
      where: { guestSessionId: sessionId },
      select: { id: true },
    });

    if (!session) {
      return withCors(ok({ ok: true, mode: "GUEST", sessionId, rooms: [] }));
    }

    const rooms = await db.chatRoom.findMany({
      where: { sessionId: session.id },
      orderBy: { updatedAt: "desc" },
      take: Math.min(limit, 100),
      include: {
        messages: {
          orderBy: { createdAt: "desc" },
          take: Math.min(recentTake, 20),
          select: {
            id: true,
            sender: true,
            content: true,
            link: true,
            createdAt: true,
          },
        },
      },
    });

    return withCors(
      ok({
      ok: true,
      mode: "GUEST",
      sessionId,
      rooms: rooms.map((r) => ({
        id: r.id,
        sessionId: r.sessionId,
        title: r.title,
        createdAt: r.createdAt.toISOString(),
        updatedAt: r.updatedAt.toISOString(),
        recentMessages: r.messages
          .slice()
          .reverse()
          .map((m) => ({
            id: m.id,
            sender: m.sender,
            content: m.content,
            link: m.link,
            createdAt: m.createdAt.toISOString(),
          })),
      })),
      })
    );
  } catch (e) {
    console.error("CHAT_ROOMS_API_ERROR", e);
    return withCors(serverError());
  }
}
