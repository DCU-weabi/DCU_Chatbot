import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { bad, ok, serverError } from "@/lib/http";
import { requireAdmin } from "@/lib/auth.server";
import { corsOptions, withCors } from "@/lib/cors";

const CategorySchema = z.object({
  name: z.string().trim().min(1).max(100),
  order: z.coerce.number().int().min(0).max(9999),
});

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
    const parsed = CategorySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return withCors(
        bad("카테고리 입력값이 올바르지 않습니다.", 400, "BAD_BODY"),
        "PATCH, DELETE, OPTIONS"
      );
    }

    const category = await db.faqCategory.update({
      where: { id },
      data: parsed.data,
    });

    return withCors(
      ok({
        category: {
          id: category.id,
          name: category.name,
          order: category.order,
          createdAt: category.createdAt.toISOString(),
          updatedAt: category.updatedAt.toISOString(),
        },
      }),
      "PATCH, DELETE, OPTIONS"
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return withCors(
          bad("이미 같은 이름의 카테고리가 있습니다.", 409, "CATEGORY_EXISTS"),
          "PATCH, DELETE, OPTIONS"
        );
      }

      if (error.code === "P2025") {
        return withCors(
          bad("카테고리를 찾을 수 없습니다.", 404, "CATEGORY_NOT_FOUND"),
          "PATCH, DELETE, OPTIONS"
        );
      }
    }

    console.error("ADMIN_CATEGORY_UPDATE_ERROR", error);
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
    await db.faqCategory.delete({
      where: { id },
    });

    return withCors(ok({ deleted: true }), "PATCH, DELETE, OPTIONS");
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return withCors(
        bad("카테고리를 찾을 수 없습니다.", 404, "CATEGORY_NOT_FOUND"),
        "PATCH, DELETE, OPTIONS"
      );
    }

    console.error("ADMIN_CATEGORY_DELETE_ERROR", error);
    return withCors(serverError(), "PATCH, DELETE, OPTIONS");
  }
}
