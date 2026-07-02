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

    const users = await db.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        college: true,
        department: true,
        major: true,
        totalCredits: true,
        majorCredits: true,
        totalVolunteerHours: true,
        loveSharingVolunteerHours: true,
        studentId: true,
        role: true,
        createdAt: true,
        _count: {
          select: {
            chatRooms: true,
            refreshTokens: true,
          },
        },
      },
    });

    return withCors(
      ok({
        users: users.map((user) => ({
          id: user.id,
          name: user.name,
          email: user.email,
          college: user.college,
          department: user.department,
          major: user.major,
          totalCredits: user.totalCredits,
          majorCredits: user.majorCredits,
          totalVolunteerHours: user.totalVolunteerHours,
          loveSharingVolunteerHours: user.loveSharingVolunteerHours,
          studentId: user.studentId,
          role: user.role,
          createdAt: user.createdAt.toISOString(),
          chatRoomCount: user._count.chatRooms,
          tokenCount: user._count.refreshTokens,
        })),
      }),
      "GET, OPTIONS"
    );
  } catch (error) {
    console.error("ADMIN_USERS_ERROR", error);
    return withCors(serverError(), "GET, OPTIONS");
  }
}
