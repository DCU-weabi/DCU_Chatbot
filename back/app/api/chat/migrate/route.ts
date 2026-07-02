import { z } from "zod";
import { db } from "@/lib/db";
import { ok, bad, serverError } from "@/lib/http";
import { getUserFromRequest } from "@/lib/auth.server";

const FRONT_ORIGIN = "http://localhost:5173";
const MAX_MESSAGE_LENGTH = 20000;

function withCors(response: Response) {
  response.headers.set("Access-Control-Allow-Origin", FRONT_ORIGIN);
  response.headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  response.headers.set("Access-Control-Allow-Credentials", "true");
  return response;
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": FRONT_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Credentials": "true",
    },
  });
}

const BodySchema = z.object({
  chatRooms: z.array(
    z.object({
      title: z.string().trim().min(1).max(100),
      createdAt: z.number().int().nonnegative().optional(),
      updatedAt: z.number().int().nonnegative().optional(),
      messages: z
        .array(
          z.object({
            role: z.enum(["user", "chatbot"]),
            content: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH),
            link: z.string().trim().max(1000).nullable().optional(),
          })
        )
        .default([]),
    })
  ),
});

export async function POST(req: Request) {
  try {
    const authed = await getUserFromRequest(req);
    if (!authed || authed.role !== "STUDENT") {
      return withCors(bad("학생 로그인 후 이용 가능합니다.", 401, "UNAUTHORIZED"));
    }

    const jsonBody = await req.json().catch(() => null);
    const parsed = BodySchema.safeParse(jsonBody);
    if (!parsed.success) {
      return withCors(bad("요청 형식이 올바르지 않습니다.", 400, "BAD_BODY"));
    }

    const { chatRooms } = parsed.data;
    if (chatRooms.length === 0) {
      return withCors(ok({ ok: true, migrated: 0 }));
    }

    const session = await db.chatSession
      .findFirst({
        where: { userId: authed.id },
        orderBy: { updatedAt: "desc" },
        select: { id: true },
      })
      .then(
        async (s) =>
          s ??
          db.chatSession.create({
            data: { userId: authed.id },
            select: { id: true },
          })
      );

    const created = await db.$transaction(async (tx) => {
      let migratedRooms = 0;

      for (const room of chatRooms) {
        const createdRoom = await tx.chatRoom.create({
          data: {
            sessionId: session.id,
            userId: authed.id,
            title: room.title,
            createdAt: room.createdAt ? new Date(room.createdAt) : undefined,
            updatedAt: room.updatedAt ? new Date(room.updatedAt) : undefined,
          },
          select: { id: true },
        });

        if (room.messages.length > 0) {
          await tx.chatMessage.createMany({
            data: room.messages.map((m) => ({
              chatRoomId: createdRoom.id,
              sender: m.role === "chatbot" ? "AI" : "USER",
              content: m.content,
              link: m.link?.trim() || null,
            })),
          });
        }

        migratedRooms += 1;
      }

      return migratedRooms;
    });

    return withCors(ok({ ok: true, migrated: created }));
  } catch (e) {
    console.error("CHAT_MIGRATE_API_ERROR", e);
    return withCors(serverError());
  }
}

