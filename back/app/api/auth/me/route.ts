import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { bad, ok, serverError } from "@/lib/http";
import { requireUser } from "@/lib/auth.server";
import { corsOptions, withCors } from "@/lib/cors";

const USER_SELECT = {
  id: true,
  email: true,
  name: true,
  college: true,
  department: true,
  major: true,
  totalCredits: true,
  majorCredits: true,
  totalVolunteerHours: true,
  loveSharingVolunteerHours: true,
  role: true,
  studentId: true,
} as const;

const MyPageUpdateSchema = z.object({
  totalCredits: z.coerce.number().int().min(0).optional(),
  majorCredits: z.coerce.number().int().min(0).optional(),
  totalVolunteerHours: z.coerce.number().int().min(0).optional(),
  loveSharingVolunteerHours: z.coerce.number().int().min(0).optional(),
});

export async function OPTIONS() {
  return corsOptions("GET, PATCH, OPTIONS");
}

export async function GET(req: Request) {
  try {
    const authed = await requireUser(req);
    if (!authed.ok) return withCors(authed.response, "GET, PATCH, OPTIONS");

    const user = await db.user.findUnique({
      where: { id: authed.user.id },
      select: USER_SELECT,
    });

    if (!user) {
      return withCors(bad("사용자를 찾을 수 없습니다.", 404, "USER_NOT_FOUND"), "GET, PATCH, OPTIONS");
    }

    return withCors(ok({ user }), "GET, PATCH, OPTIONS");
  } catch (error) {
    console.error("ME_GET_ERROR", error);
    return withCors(bad("인증 정보가 유효하지 않습니다.", 401, "UNAUTHORIZED"), "GET, PATCH, OPTIONS");
  }
}

export async function PATCH(req: Request) {
  try {
    const authed = await requireUser(req);
    if (!authed.ok) return withCors(authed.response, "GET, PATCH, OPTIONS");

    const parsed = MyPageUpdateSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return withCors(bad("수정할 값이 올바르지 않습니다.", 400, "BAD_BODY"), "GET, PATCH, OPTIONS");
    }

    const data = parsed.data;
    if (
      data.totalCredits === undefined &&
      data.majorCredits === undefined &&
      data.totalVolunteerHours === undefined &&
      data.loveSharingVolunteerHours === undefined
    ) {
      return withCors(bad("수정할 항목이 없습니다.", 400, "EMPTY_UPDATE"), "GET, PATCH, OPTIONS");
    }

    const user = await db.user.update({
      where: { id: authed.user.id },
      data: {
        ...(data.totalCredits !== undefined ? { totalCredits: data.totalCredits } : {}),
        ...(data.majorCredits !== undefined ? { majorCredits: data.majorCredits } : {}),
        ...(data.totalVolunteerHours !== undefined
          ? { totalVolunteerHours: data.totalVolunteerHours }
          : {}),
        ...(data.loveSharingVolunteerHours !== undefined
          ? { loveSharingVolunteerHours: data.loveSharingVolunteerHours }
          : {}),
      },
      select: USER_SELECT,
    });

    return withCors(ok({ user }), "GET, PATCH, OPTIONS");
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return withCors(bad("사용자를 찾을 수 없습니다.", 404, "USER_NOT_FOUND"), "GET, PATCH, OPTIONS");
    }

    console.error("ME_PATCH_ERROR", error);
    return withCors(serverError("회원 정보를 수정하지 못했습니다."), "GET, PATCH, OPTIONS");
  }
}
