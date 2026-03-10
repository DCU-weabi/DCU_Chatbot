import { db } from "@/lib/db";
import { ok, bad, serverError } from "@/lib/http";
import { getUserFromRequest } from "@/lib/auth.server";

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const roomId = params.id;
    const url = new URL(req.url);
    const guestSessionId = url.searchParams.get("sessionId");

    const authed = await getUserFromRequest(req);
    const isMember = authed?.role === "STUDENT";

    const room = await db.chatRoom.findUnique({
      where: { id: roomId },
      select: { id: true, userId: true, sessionId: true },
    });

    if (!room) {
      return bad("채팅방을 찾을 수 없습니다.", 404, "ROOM_NOT_FOUND");
    }

    if (isMember) {
      if (!authed || room.userId !== authed.id) {
        return bad("접근 권한이 없습니다.", 403, "FORBIDDEN");
      }
    } else {
      if (!guestSessionId) {
        return bad("게스트는 sessionId가 필요합니다.", 400, "SESSION_REQUIRED");
      }

      const session = await db.chatSession.findUnique({
        where: { guestSessionId },
        select: { id: true },
      });

      if (!session || session.id !== room.sessionId) {
        return bad("접근 권한이 없습니다.", 403, "FORBIDDEN");
      }
    }

    await db.$transaction([
      db.chatMessage.deleteMany({ where: { chatRoomId: roomId } }),
      db.chatRoom.delete({ where: { id: roomId } }),
    ]);

    return ok({
      ok: true,
      message: "채팅방이 삭제되었습니다.",
      deletedRoomId: roomId,
    });
  } catch (e) {
    console.error("CHAT_ROOM_DELETE_ERROR", e);
    return serverError();
  }
}