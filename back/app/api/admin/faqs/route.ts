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
  order: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.coerce.boolean().default(true),
});

export async function OPTIONS() {
  return corsOptions("GET, POST, OPTIONS");
}

export async function GET(req: Request) {
  try {
    const admin = await requireAdmin(req);
    if (!admin.ok) return withCors(admin.response, "GET, POST, OPTIONS");

    const faqs = await db.faq.findMany({
      orderBy: [{ category: { order: "asc" } }, { order: "asc" }, { updatedAt: "desc" }],
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return withCors(
      ok({
        faqs: faqs.map((faq) => ({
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
        })),
      }),
      "GET, POST, OPTIONS",
    );
  } catch (error) {
    console.error("ADMIN_FAQ_LIST_ERROR", error);
    return withCors(serverError(), "GET, POST, OPTIONS");
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin(req);
    if (!admin.ok) return withCors(admin.response, "GET, POST, OPTIONS");

    const parsed = FaqSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return withCors(bad("Invalid FAQ payload.", 400, "BAD_BODY"), "GET, POST, OPTIONS");
    }

    const faq = await db.faq.create({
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
      console.error("ADMIN_FAQ_TRANSLATION_CREATE_ERROR", error);
    });

    return withCors(
      ok(
        {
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
        },
        201,
      ),
      "GET, POST, OPTIONS",
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
      return withCors(bad("Category not found.", 400, "CATEGORY_NOT_FOUND"), "GET, POST, OPTIONS");
    }

    console.error("ADMIN_FAQ_CREATE_ERROR", error);
    return withCors(serverError(), "GET, POST, OPTIONS");
  }
}
