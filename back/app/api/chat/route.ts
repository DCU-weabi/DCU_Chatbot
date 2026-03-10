import { randomUUID } from "crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { ok, bad, serverError } from "@/lib/http";
import { getUserFromRequest } from "@/lib/auth.server";

const BodySchema = z.object({
  message: z.string().trim().min(1).max(2000),
  sessionId: z.string().trim().min(8).max(128).optional(),
  chatRoomId: z.string().trim().min(8).max(128).optional(),
});

type ChatAnswer = {
  answer: string;
  sources?: Array<{
    title: string;
    url?: string;
    snippet?: string;
  }>;
};

async function callAI(message: string, sessionKey: string): Promise<ChatAnswer> {
  if (process.env.USE_FAKE_AI === "1") {
    return {
      answer: `FAKE_AI(${sessionKey.slice(0, 8)}): ${message}`,
      sources: [{ title: "fake-source", snippet: "local test mode" }],
    };
  }

  const base = process.env.AI_SERVER_URL;
  if (!base) throw new Error("AI_SERVER_URL missing");

  const timeoutMs = Number(process.env.AI_SERVER_TIMEOUT_MS || "15000");
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);

  try {
    const r = await fetch(`${base}/analyze`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message, sessionId: sessionKey }),
      signal: ctrl.signal,
    });

    if (!r.ok) {
      const text = await r.text().catch(() => "");
      throw new Error(`AI server error: ${r.status} ${text}`);
    }

    const data = (await r.json()) as Partial<ChatAnswer>;
    const answer = typeof data.answer === "string" ? data.answer : "";

    if (!answer) {
      throw new Error("AI response missing `answer`");
    }

    return {
      answer,
      sources: Array.isArray(data.sources) ? data.sources : undefined,
    };
  } finally {
    clearTimeout(t);
  }
}

function makeRoomTitle(firstMessage: string) {
  const s = firstMessage.replace(/\s+/g, " ").trim();
  return s.length > 30 ? `${s.slice(0, 30)}…` : s || "새 대화";
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const roomId = searchParams.get("roomId");
    const sessionId = searchParams.get("sessionId");

    const authed = await getUserFromRequest(req);
    const isMember = authed?.role === "STUDENT";

    let session = null;

    if (isMember) {
      session = await db.chatSession.findFirst({
        where: { userId: authed!.id },
        orderBy: { updatedAt: "desc" },
      });

      if (!session) {
        return ok({
          ok: true,
          mode: "STUDENT",
          rooms: [],
        });
      }
    } else {
      if (!sessionId) {
        return bad("게스트는 sessionId가 필요합니다.", 400, "SESSION_REQUIRED");
      }

      session = await db.chatSession.findUnique({
        where: { guestSessionId: sessionId },
      });

      if (!session) {
        return ok({
          ok: true,
          mode: "GUEST",
          rooms: [],
        });
      }
    }

    if (roomId) {
      const room = await db.chatRoom.findFirst({
        where: {
          id: roomId,
          sessionId: session.id,
          ...(isMember ? { userId: authed!.id } : { userId: null }),
        },
        select: {
          id: true,
          sessionId: true,
          userId: true,
          title: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!room) {
        return bad(
          "채팅방을 찾을 수 없거나 접근 권한이 없습니다.",
          404,
          "ROOM_NOT_FOUND"
        );
      }

      const messages = await db.chatMessage.findMany({
        where: { chatRoomId: room.id },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          sender: true,
          content: true,
          createdAt: true,
        },
      });

      return ok({
        ok: true,
        mode: isMember ? "STUDENT" : "GUEST",
        room: {
          ...room,
          createdAt: room.createdAt.toISOString(),
          updatedAt: room.updatedAt.toISOString(),
        },
        messages: messages.map((m) => ({
          ...m,
          createdAt: m.createdAt.toISOString(),
        })),
      });
    }

    const rooms = await db.chatRoom.findMany({
      where: {
        sessionId: session.id,
        ...(isMember ? { userId: authed!.id } : { userId: null }),
      },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        sessionId: true,
        userId: true,
        title: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return ok({
      ok: true,
      mode: isMember ? "STUDENT" : "GUEST",
      rooms: rooms.map((room) => ({
        ...room,
        createdAt: room.createdAt.toISOString(),
        updatedAt: room.updatedAt.toISOString(),
      })),
    });
  } catch (e) {
    console.error("CHAT_GET_API_ERROR", e);
    return serverError();
  }
}

export async function POST(req: Request) {
  try {
    const jsonBody = await req.json().catch(() => null);
    const parsed = BodySchema.safeParse(jsonBody);

    if (!parsed.success) {
      console.log(parsed.error.flatten());
      return bad("요청 형식이 올바르지 않습니다.", 400, "BAD_BODY");
    }

    const { message, chatRoomId, sessionId } = parsed.data;

    const authed = await getUserFromRequest(req);
    const isMember = authed?.role === "STUDENT";

    const guestSessionId = !isMember ? sessionId : undefined;
    if (!isMember && !guestSessionId) {
      return bad("게스트는 sessionId가 필요합니다.", 400, "SESSION_REQUIRED");
    }

    const session = isMember
      ? await db.chatSession
          .findFirst({
            where: { userId: authed!.id },
            orderBy: { updatedAt: "desc" },
          })
          .then(
            async (s) =>
              s ??
              db.chatSession.create({
                data: {
                  userId: authed!.id,
                  sessionKey: randomUUID(),
                },
              })
          )
      : await db.chatSession.upsert({
          where: { guestSessionId: guestSessionId! },
          update: {},
          create: {
            guestSessionId: guestSessionId!,
            sessionKey: guestSessionId!,
          },
        });

    const sessionKey = session.sessionKey ?? session.id;

    let room = null;

    if (chatRoomId) {
      room = await db.chatRoom.findFirst({
        where: {
          id: chatRoomId,
          sessionId: session.id,
          ...(isMember ? { userId: authed!.id } : {}),
        },
      });

      if (!room) {
        return bad(
          "채팅방을 찾을 수 없거나 접근 권한이 없습니다.",
          404,
          "ROOM_NOT_FOUND"
        );
      }
    } else {
      room = await db.chatRoom.create({
        data: {
          sessionId: session.id,
          userId: isMember ? authed!.id : null,
          title: makeRoomTitle(message),
        },
      });
    }

    await db.chatMessage.create({
      data: {
        chatRoomId: room.id,
        sender: "USER",
        content: message,
      },
    });

    let ai: ChatAnswer;

    try {
      ai = await callAI(message, sessionKey);
    } catch (e) {
      console.error("CHAT_AI_CALL_ERROR", e);

      const fallback = await db.chatMessage.create({
        data: {
          chatRoomId: room.id,
          sender: "AI",
          content:
            "죄송합니다. 답변 생성 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
        },
      });

      await db.chatRoom.update({
        where: { id: room.id },
        data: { updatedAt: new Date() },
      });

      return ok({
        ok: true,
        mode: isMember ? "STUDENT" : "GUEST",
        sessionId: isMember ? session.id : session.guestSessionId,
        chatRoomId: room.id,
        answer: fallback.content,
        createdAt: fallback.createdAt.toISOString(),
        sources: [],
        aiFailed: true,
      });
    }

    const saved = await db.chatMessage.create({
      data: {
        chatRoomId: room.id,
        sender: "AI",
        content: ai.answer,
      },
    });

    await db.chatRoom.update({
      where: { id: room.id },
      data: { updatedAt: new Date() },
    });

    return ok({
      ok: true,
      mode: isMember ? "STUDENT" : "GUEST",
      sessionId: isMember ? session.id : session.guestSessionId,
      chatRoomId: room.id,
      answer: saved.content,
      createdAt: saved.createdAt.toISOString(),
      sources: ai.sources ?? [],
      aiFailed: false,
    });
  } catch (e) {
    console.error("CHAT_API_ERROR", e);
    return serverError();
  }
}