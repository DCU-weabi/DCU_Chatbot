import { Prisma } from "@prisma/client";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth.server";
import { corsOptions, withCors } from "@/lib/cors";
import { db } from "@/lib/db";
import { syncCategoryTranslations } from "@/lib/faq-localization";
import { bad, ok, serverError } from "@/lib/http";

const CategorySchema = z.object({
  name: z.string().trim().min(1).max(100),
  order: z.coerce.number().int().min(0).max(9999),
});

export async function OPTIONS() {
  return corsOptions("PATCH, DELETE, OPTIONS");
}

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(req);
    if (!admin.ok) return withCors(admin.response, "PATCH, DELETE, OPTIONS");

    const { id } = await context.params;
    const parsed = CategorySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return withCors(bad("Invalid category payload.", 400, "BAD_BODY"), "PATCH, DELETE, OPTIONS");
    }

    const category = await db.faqCategory.update({
      where: { id },
      data: parsed.data,
    });

    await syncCategoryTranslations({
      categoryId: category.id,
      title: category.name,
    }).catch((error) => {
      console.error("ADMIN_CATEGORY_TRANSLATION_UPDATE_ERROR", error);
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
      "PATCH, DELETE, OPTIONS",
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return withCors(
          bad("A category with the same name already exists.", 409, "CATEGORY_EXISTS"),
          "PATCH, DELETE, OPTIONS",
        );
      }

      if (error.code === "P2025") {
        return withCors(
          bad("Category not found.", 404, "CATEGORY_NOT_FOUND"),
          "PATCH, DELETE, OPTIONS",
        );
      }
    }

    console.error("ADMIN_CATEGORY_UPDATE_ERROR", error);
    return withCors(serverError(), "PATCH, DELETE, OPTIONS");
  }
}

export async function DELETE(req: Request, context: { params: Promise<{ id: string }> }) {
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
        bad("Category not found.", 404, "CATEGORY_NOT_FOUND"),
        "PATCH, DELETE, OPTIONS",
      );
    }

    console.error("ADMIN_CATEGORY_DELETE_ERROR", error);
    return withCors(serverError(), "PATCH, DELETE, OPTIONS");
  }
}
