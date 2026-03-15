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

    const [
      totalUsers,
      totalStudents,
      totalAdmins,
      totalChatRooms,
      totalMessages,
      totalCategories,
      totalFaqs,
      activeFaqs,
      recentChats,
    ] = await Promise.all([
      db.user.count(),
      db.user.count({ where: { role: "STUDENT" } }),
      db.user.count({ where: { role: "ADMIN" } }),
      db.chatRoom.count(),
      db.chatMessage.count(),
      db.faqCategory.count(),
      db.faq.count(),
      db.faq.count({ where: { isActive: true } }),
      db.chatRoom.findMany({
        orderBy: { updatedAt: "desc" },
        take: 8,
        select: {
          id: true,
          title: true,
          updatedAt: true,
          user: {
            select: {
              email: true,
              role: true,
            },
          },
          messages: {
            select: { id: true },
          },
        },
      }),
    ]);

    return withCors(
      ok({
        stats: {
          totalUsers,
          totalStudents,
          totalAdmins,
          totalChatRooms,
          totalMessages,
          totalCategories,
          totalFaqs,
          activeFaqs,
        },
        recentChats: recentChats.map((room) => ({
          id: room.id,
          title: room.title,
          updatedAt: room.updatedAt.toISOString(),
          ownerEmail: room.user?.email ?? "Guest",
          ownerRole: room.user?.role ?? "GUEST",
          messageCount: room.messages.length,
        })),
      }),
      "GET, OPTIONS"
    );
  } catch (error) {
    console.error("ADMIN_OVERVIEW_ERROR", error);
    return withCors(serverError(), "GET, OPTIONS");
  }
}
