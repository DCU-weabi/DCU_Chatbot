import { Prisma } from "@prisma/client";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth.server";
import { corsOptions, withCors } from "@/lib/cors";
import { db } from "@/lib/db";
import { syncFaqTranslations } from "@/lib/faq-localization";
import { bad, ok, serverError } from "@/lib/http";

const FaqSchema = z.object({
  categoryId: z.string().trim().min(1),
  question: z.string().trim().min(1).max(500),
  answer: z.string().trim().min(1).max(5000),
  link: z
    .union([z.string().trim().max(1000), z.null()])
    .optional()
    .transform((value) => value || null),
  order: z.coerce.number().int().min(0).max(9999),
  isActive: z.coerce.boolean(),
});

export async function OPTIONS() {
  return corsOptions("PATCH, DELETE, OPTIONS");
}

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(req);
    if (!admin.ok) return withCors(admin.response, "PATCH, DELETE, OPTIONS");

    const { id } = await context.params;
    const parsed = FaqSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return withCors(bad("Invalid FAQ payload.", 400, "BAD_BODY"), "PATCH, DELETE, OPTIONS");
    }

    const faq = await db.faq.update({
      where: { id },
      data: parsed.data,
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    await syncFaqTranslations({
      faqId: faq.id,
      question: faq.question,
      answer: faq.answer,
    }).catch((error) => {
      console.error("ADMIN_FAQ_TRANSLATION_UPDATE_ERROR", error);
    });

    return withCors(
      ok({
        faq: {
          id: faq.id,
          categoryId: faq.categoryId,
          categoryName: faq.category.name,
          question: faq.question,
          answer: faq.answer,
          link: faq.link,
          order: faq.order,
          isActive: faq.isActive,
          createdAt: faq.createdAt.toISOString(),
          updatedAt: faq.updatedAt.toISOString(),
        },
      }),
      "PATCH, DELETE, OPTIONS",
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2003") {
        return withCors(
          bad("Category not found.", 400, "CATEGORY_NOT_FOUND"),
          "PATCH, DELETE, OPTIONS",
        );
      }

      if (error.code === "P2025") {
        return withCors(bad("FAQ not found.", 404, "FAQ_NOT_FOUND"), "PATCH, DELETE, OPTIONS");
      }
    }

    console.error("ADMIN_FAQ_UPDATE_ERROR", error);
    return withCors(serverError(), "PATCH, DELETE, OPTIONS");
  }
}

export async function DELETE(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin(req);
    if (!admin.ok) return withCors(admin.response, "PATCH, DELETE, OPTIONS");

    const { id } = await context.params;
    await db.faq.delete({
      where: { id },
    });

    return withCors(ok({ deleted: true }), "PATCH, DELETE, OPTIONS");
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      return withCors(bad("FAQ not found.", 404, "FAQ_NOT_FOUND"), "PATCH, DELETE, OPTIONS");
    }

    console.error("ADMIN_FAQ_DELETE_ERROR", error);
    return withCors(serverError(), "PATCH, DELETE, OPTIONS");
  }
}
