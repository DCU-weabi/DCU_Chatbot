import { db } from "@/lib/db";
import { ok, bad, serverError } from "@/lib/http";
import { getUserFromRequest } from "@/lib/auth.server";

function toInt(v: string | null, def: number) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : def;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: roomId } = await context.params;
    const url = new URL(req.url);
    const sessionId = url.searchParams.get("sessionId");
    const limit = toInt(url.searchParams.get("limit"), 200);

    const authed = await getUserFromRequest(req);
    const isMember = authed?.role === "STUDENT";

    const room = await db.chatRoom.findUnique({
      where: { id: roomId },
      select: {
        id: true,
        title: true,
        sessionId: true,
        userId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!room) {
      return bad("채팅방을 찾을 수 없습니다.", 404, "ROOM_NOT_FOUND");
    }

    if (isMember) {
      if (!authed || room.userId !== authed.id) {
        return bad("접근 권한이 없습니다.", 403, "FORBIDDEN");
      }
    } else {
      if (!sessionId) {
        return bad("게스트는 sessionId가 필요합니다.", 400, "SESSION_REQUIRED");
      }

      const session = await db.chatSession.findUnique({
        where: { guestSessionId: sessionId },
        select: { id: true },
      });

      if (!session || session.id !== room.sessionId) {
        return bad("접근 권한이 없습니다.", 403, "FORBIDDEN");
      }
    }

    const messages = await db.chatMessage.findMany({
      where: { chatRoomId: roomId },
      orderBy: { createdAt: "asc" },
      take: Math.min(limit, 500),
      select: {
        id: true,
        sender: true,
        content: true,
        link: true,
        createdAt: true,
      },
    });

    return ok({
      ok: true,
      room: {
        ...room,
        createdAt: room.createdAt.toISOString(),
        updatedAt: room.updatedAt.toISOString(),
      },
      messages: messages.map((m) => ({
        ...m,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  } catch (e) {
    console.error("CHAT_ROOM_MESSAGES_API_ERROR", e);
    return serverError();
  }
}
