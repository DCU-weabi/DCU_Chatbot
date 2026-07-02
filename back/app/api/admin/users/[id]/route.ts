import { Prisma, Role } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { bad, ok, serverError } from "@/lib/http";
import { requireAdmin } from "@/lib/auth.server";
import { corsOptions, withCors } from "@/lib/cors";

const UserSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
  studentId: z
    .string()
    .trim()
    .regex(/^\d{8}$/)
    .or(z.literal("")),
  college: z.string().trim().max(100).optional().or(z.literal("")),
  department: z.string().trim().max(100).optional().or(z.literal("")),
  major: z.string().trim().max(100).optional().or(z.literal("")),
  totalCredits: z.coerce.number().int().min(0).optional(),
  majorCredits: z.coerce.number().int().min(0).optional(),
  totalVolunteerHours: z.coerce.number().int().min(0).optional(),
  loveSharingVolunteerHours: z.coerce.number().int().min(0).optional(),
  role: z.nativeEnum(Role),
});

function toNullable(value: string | undefined) {
  return value && value.trim() ? value.trim() : null;
}

export async function OPTIONS() {
  return corsOptions("PATCH, DELETE, OPTIONS");
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin.ok) return withCors(admin.response, "PATCH, DELETE, OPTIONS");

    const { id } = await context.params;
    const parsed = UserSchema.safeParse(await req.json().catch(() => null));

    if (!parsed.success) {
      return withCors(
        bad("사용자 입력값이 올바르지 않습니다.", 400, "BAD_BODY"),
        "PATCH, DELETE, OPTIONS"
      );
    }

    const data = parsed.data;
    const updated = await db.user.update({
      where: { id },
      data: {
        name: data.name,
        email: data.email.toLowerCase(),
        studentId: data.studentId || null,
        college: toNullable(data.college),
        department: toNullable(data.department),
        major: toNullable(data.major),
        totalCredits: data.totalCredits ?? null,
        majorCredits: data.majorCredits ?? null,
        totalVolunteerHours: data.totalVolunteerHours ?? null,
        loveSharingVolunteerHours: data.loveSharingVolunteerHours ?? null,
        role: data.role,
      },
      select: {
        id: true,
        name: true,
        email: true,
        studentId: true,
        college: true,
        department: true,
        major: true,
        totalCredits: true,
        majorCredits: true,
        totalVolunteerHours: true,
        loveSharingVolunteerHours: true,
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
        user: {
          id: updated.id,
          name: updated.name,
          email: updated.email,
          studentId: updated.studentId,
          college: updated.college,
          department: updated.department,
          major: updated.major,
          totalCredits: updated.totalCredits,
          majorCredits: updated.majorCredits,
          totalVolunteerHours: updated.totalVolunteerHours,
          loveSharingVolunteerHours: updated.loveSharingVolunteerHours,
          role: updated.role,
          createdAt: updated.createdAt.toISOString(),
          chatRoomCount: updated._count.chatRooms,
          tokenCount: updated._count.refreshTokens,
        },
      }),
      "PATCH, DELETE, OPTIONS"
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return withCors(
          bad("이미 사용 중인 이메일입니다.", 409, "EMAIL_EXISTS"),
          "PATCH, DELETE, OPTIONS"
        );
      }

      if (error.code === "P2025") {
        return withCors(
          bad("사용자를 찾을 수 없습니다.", 404, "USER_NOT_FOUND"),
          "PATCH, DELETE, OPTIONS"
        );
      }
    }

    console.error("ADMIN_USER_UPDATE_ERROR", error);
    return withCors(serverError(), "PATCH, DELETE, OPTIONS");
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(req);
    if (!admin.ok) return withCors(admin.response, "PATCH, DELETE, OPTIONS");

    const { id } = await context.params;

    if (admin.user.id === id) {
      return withCors(
        bad("현재 로그인한 관리자 계정은 삭제할 수 없습니다.", 400, "SELF_DELETE"),
        "PATCH, DELETE, OPTIONS"
      );
    }

    await db.user.delete({
      where: { id },
    });

    return withCors(ok({ deleted: true }), "PATCH, DELETE, OPTIONS");
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return withCors(
        bad("사용자를 찾을 수 없습니다.", 404, "USER_NOT_FOUND"),
        "PATCH, DELETE, OPTIONS"
      );
    }

    console.error("ADMIN_USER_DELETE_ERROR", error);
    return withCors(serverError(), "PATCH, DELETE, OPTIONS");
  }
}
