import { Prisma } from "@prisma/client";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth.server";
import { corsOptions, withCors } from "@/lib/cors";
import { db } from "@/lib/db";
import { syncCategoryTranslations } from "@/lib/faq-localization";
import { bad, ok, serverError } from "@/lib/http";

const CategorySchema = z.object({
  name: z.string().trim().min(1).max(100),
  order: z.coerce.number().int().min(0).max(9999).default(0),
});

export async function OPTIONS() {
  return corsOptions("GET, POST, OPTIONS");
}

export async function GET(req: Request) {
  try {
    const admin = await requireAdmin(req);
    if (!admin.ok) return withCors(admin.response, "GET, POST, OPTIONS");

    const categories = await db.faqCategory.findMany({
      orderBy: [{ order: "asc" }, { name: "asc" }],
      include: {
        _count: {
          select: {
            faqs: true,
          },
        },
      },
    });

    return withCors(
      ok({
        categories: categories.map((category) => ({
          id: category.id,
          name: category.name,
          order: category.order,
          createdAt: category.createdAt.toISOString(),
          updatedAt: category.updatedAt.toISOString(),
          faqCount: category._count.faqs,
        })),
      }),
      "GET, POST, OPTIONS",
    );
  } catch (error) {
    console.error("ADMIN_CATEGORY_LIST_ERROR", error);
    return withCors(serverError(), "GET, POST, OPTIONS");
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin(req);
    if (!admin.ok) return withCors(admin.response, "GET, POST, OPTIONS");

    const parsed = CategorySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return withCors(bad("Invalid category payload.", 400, "BAD_BODY"), "GET, POST, OPTIONS");
    }

    const category = await db.faqCategory.create({
      data: parsed.data,
    });

    await syncCategoryTranslations({
      categoryId: category.id,
      title: category.name,
    }).catch((error) => {
      console.error("ADMIN_CATEGORY_TRANSLATION_CREATE_ERROR", error);
    });

    return withCors(
      ok(
        {
          category: {
            id: category.id,
            name: category.name,
            order: category.order,
            createdAt: category.createdAt.toISOString(),
            updatedAt: category.updatedAt.toISOString(),
          },
        },
        201,
      ),
      "GET, POST, OPTIONS",
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return withCors(
        bad("A category with the same name already exists.", 409, "CATEGORY_EXISTS"),
        "GET, POST, OPTIONS",
      );
    }

    console.error("ADMIN_CATEGORY_CREATE_ERROR", error);
    return withCors(serverError(), "GET, POST, OPTIONS");
  }
}
