import { db } from "@/lib/db";
import { ok, bad, serverError } from "@/lib/http";
import { getUserFromRequest } from "@/lib/auth.server";

const FRONT_ORIGIN = "http://localhost:5173";

function withCors(res: Response) {
  res.headers.set("Access-Control-Allow-Origin", FRONT_ORIGIN);
  res.headers.set("Access-Control-Allow-Methods", "DELETE, OPTIONS");
  res.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.headers.set("Access-Control-Allow-Credentials", "true");
  return res;
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": FRONT_ORIGIN,
      "Access-Control-Allow-Methods": "DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Credentials": "true",
    },
  });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: roomId } = await context.params;
    const url = new URL(req.url);
    const guestSessionId = url.searchParams.get("sessionId");

    const authed = await getUserFromRequest(req);
    const isMember = authed?.role === "STUDENT";

    const room = await db.chatRoom.findUnique({
      where: { id: roomId },
      select: { id: true, userId: true, sessionId: true },
    });

    if (!room) {
      return withCors(bad("채팅방을 찾을 수 없습니다.", 404, "ROOM_NOT_FOUND"));
    }

    if (isMember) {
      if (!authed || room.userId !== authed.id) {
        return withCors(bad("접근 권한이 없습니다.", 403, "FORBIDDEN"));
      }
    } else {
      if (!guestSessionId) {
        return withCors(bad("게스트는 sessionId가 필요합니다.", 400, "SESSION_REQUIRED"));
      }

      const session = await db.chatSession.findUnique({
        where: { guestSessionId },
        select: { id: true },
      });

      if (!session || session.id !== room.sessionId) {
        return withCors(bad("접근 권한이 없습니다.", 403, "FORBIDDEN"));
      }
    }

    await db.$transaction([
      db.chatMessage.deleteMany({ where: { chatRoomId: roomId } }),
      db.chatRoom.delete({ where: { id: roomId } }),
    ]);

    return withCors(
      ok({
      ok: true,
      message: "채팅방이 삭제되었습니다.",
      deletedRoomId: roomId,
      })
    );
  } catch (e) {
    console.error("CHAT_ROOM_DELETE_ERROR", e);
    return withCors(serverError());
  }
}
