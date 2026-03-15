import { db } from "@/lib/db";
import { ok, serverError } from "@/lib/http";
import { requireAdmin } from "@/lib/auth.server";
import { corsOptions, withCors } from "@/lib/cors";

export async function OPTIONS() {
  return corsOptions("GET, OPTIONS");
}

export async function GET(req: Request) {
  try {
    const admin = await requireAdmin(req);
    if (!admin.ok) return withCors(admin.response, "GET, OPTIONS");

    const rooms = await db.chatRoom.findMany({
      orderBy: { updatedAt: "desc" },
      take: 30,
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            email: true,
            role: true,
          },
        },
        session: {
          select: {
            guestSessionId: true,
          },
        },
        messages: {
          orderBy: { createdAt: "asc" },
          take: 2,
          select: {
            id: true,
            sender: true,
            content: true,
            createdAt: true,
          },
        },
        _count: {
          select: {
            messages: true,
          },
        },
      },
    });

    return withCors(
      ok({
        chats: rooms.map((room) => ({
          id: room.id,
          title: room.title,
          createdAt: room.createdAt.toISOString(),
          updatedAt: room.updatedAt.toISOString(),
          ownerEmail: room.user?.email ?? null,
          ownerRole: room.user?.role ?? "GUEST",
          guestSessionId: room.session.guestSessionId,
          messageCount: room._count.messages,
          previewMessages: room.messages.map((message) => ({
            id: message.id,
            sender: message.sender,
            content: message.content,
            createdAt: message.createdAt.toISOString(),
          })),
        })),
      }),
      "GET, OPTIONS"
    );
  } catch (error) {
    console.error("ADMIN_CHATS_ERROR", error);
    return withCors(serverError(), "GET, OPTIONS");
  }
}
