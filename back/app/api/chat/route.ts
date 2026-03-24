import { randomUUID } from "crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { ok, bad, serverError } from "@/lib/http";
import { getUserFromRequest } from "@/lib/auth.server";

const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_MESSAGE_LENGTH = 20000;

const FRONT_ORIGIN = "http://localhost:5173";

function withCors(response: Response) {
  response.headers.set("Access-Control-Allow-Origin", FRONT_ORIGIN);
  response.headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );
  response.headers.set("Access-Control-Allow-Credentials", "true");
  return response;
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": FRONT_ORIGIN,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Credentials": "true",
    },
  });
}

const BodySchema = z.object({
  message: z.string().trim().max(MAX_MESSAGE_LENGTH),
  sessionId: z.string().trim().min(8).max(128).optional(),
  chatRoomId: z.string().trim().min(8).max(128).optional(),
  language: z.string().trim().min(2).max(50).optional(),
  seedMessages: z
    .array(
      z.object({
        role: z.enum(["user", "chatbot"]),
        content: z.string().trim().max(MAX_MESSAGE_LENGTH),
      })
    )
    .default([]),
});

type Attachment = {
  name: string;
  type: string;
  size: number;
  base64: string;
};

type ChatAnswer = {
  answer: string;
  sources?: Array<{
    title: string;
    url?: string;
    snippet?: string;
  }>;
};

function normalizeFaqText(text: string) {
  return text
    .replace(/^\[DEMO\]\s*/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

async function findFaqFallbackAnswer(message: string): Promise<ChatAnswer | null> {
  const normalizedMessage = normalizeFaqText(message);
  if (!normalizedMessage) return null;

  const faqs = await db.faq.findMany({
    where: { isActive: true },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    select: {
      question: true,
      answer: true,
      category: {
        select: {
          name: true,
        },
      },
    },
  });

  const exact = faqs.find(
    (faq) => normalizeFaqText(faq.question) === normalizedMessage
  );

  if (exact) {
    return {
      answer: exact.answer,
      sources: [
        {
          title: exact.category?.name || "faq",
          snippet: exact.question,
        },
      ],
    };
  }

  const partial = faqs.find((faq) => {
    const normalizedQuestion = normalizeFaqText(faq.question);
    return (
      normalizedQuestion.includes(normalizedMessage) ||
      normalizedMessage.includes(normalizedQuestion)
    );
  });

  if (!partial) return null;

  return {
    answer: partial.answer,
    sources: [
      {
        title: partial.category?.name || "faq",
        snippet: partial.question,
      },
    ],
  };
}

function makeRoomTitle(firstMessage: string) {
  const s = firstMessage.replace(/\s+/g, " ").trim();
  return s.length > 30 ? `${s.slice(0, 30)}…` : s || "새 대화";
}

async function fileToAttachment(file: File): Promise<Attachment> {
  const arrayBuffer = await file.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");

  return {
    name: file.name,
    type: file.type || "application/octet-stream",
    size: file.size,
    base64,
  };
}

async function parseRequestBody(req: Request): Promise<{
  parsed:
  | {
    success: true;
    data: z.infer<typeof BodySchema>;
  }
  | {
    success: false;
    error: ReturnType<(typeof BodySchema)["safeParse"]>["error"];
  };
  attachments: Attachment[];
}> {
  const contentType = req.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData();

    const rawBody = {
      message: String(formData.get("message") ?? ""),
      sessionId: formData.get("sessionId")
        ? String(formData.get("sessionId"))
        : undefined,
      chatRoomId: formData.get("chatRoomId")
        ? String(formData.get("chatRoomId"))
        : undefined,
      language: formData.get("language")
        ? String(formData.get("language"))
        : undefined,
      seedMessages: (() => {
        const raw = formData.get("seedMessages");
        if (!raw || typeof raw !== "string") return [];

        try {
          const parsed = JSON.parse(raw);
          return Array.isArray(parsed) ? parsed : [];
        } catch {
          return [];
        }
      })(),
    };

    const parsed = BodySchema.safeParse(rawBody);

    const fileEntries = formData
      .getAll("files")
      .filter((item): item is File => item instanceof File);

    if (fileEntries.length > MAX_FILES) {
      return {
        parsed: {
          success: false,
          error: {
            flatten: () => ({
              formErrors: [`파일은 최대 ${MAX_FILES}개까지 업로드할 수 있습니다.`],
              fieldErrors: { files: [`최대 ${MAX_FILES}개`] },
            }),
          } as any,
        },
        attachments: [],
      };
    }

    for (const file of fileEntries) {
      if (file.size > MAX_FILE_SIZE) {
        return {
          parsed: {
            success: false,
            error: {
              flatten: () => ({
                formErrors: [
                  `${file.name}: 파일 크기는 최대 ${MAX_FILE_SIZE / 1024 / 1024}MB까지 가능합니다.`,
                ],
                fieldErrors: { files: [`${file.name} 용량 초과`] },
              }),
            } as any,
          },
          attachments: [],
        };
      }
    }

    const attachments = await Promise.all(fileEntries.map(fileToAttachment));

    return { parsed, attachments };
  }

  const jsonBody = await req.json().catch(() => null);
  const parsed = BodySchema.safeParse(jsonBody);

  return {
    parsed,
    attachments: [],
  };
}

async function callAI(
  message: string,
  sessionKey: string,
  language?: string,
  attachments: Attachment[] = []
): Promise<ChatAnswer> {
  if (process.env.USE_FAKE_AI === "1") {
    console.log("FAKE_AI branch entered");
    const fileInfo =
      attachments.length > 0
        ? ` / files=${attachments.map((f) => f.name).join(", ")}`
        : "";

    return {
      answer: `FAKE_AI(${sessionKey.slice(0, 8)})[${language ?? "unknown"}]: ${message}${fileInfo}`,
      sources: [{ title: "fake-source", snippet: "local test mode" }],
    };
  }

  const base = process.env.AI_SERVER_URL;
  if (!base) throw new Error("AI_SERVER_URL missing");
  const normalizedBase = base.replace(/\/+$/, "");
  const topK = Number(process.env.AI_SERVER_TOP_K || "5");

  const timeoutMs = Number(process.env.AI_SERVER_TIMEOUT_MS || "15000");
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);

  try {
    const query = attachments.length > 0
      ? `${message}\n\n[attachments] ${attachments.map((file) => file.name).join(", ")}`
      : message;

    const r = await fetch(`${normalizedBase}/answer`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        query,
        top_k: Number.isFinite(topK) && topK > 0 ? topK : 5,
      }),
      signal: ctrl.signal,
    });

    if (!r.ok) {
      const text = await r.text().catch(() => "");
      throw new Error(`AI server error: ${r.status} ${text}`);
    }

    const data = (await r.json()) as {
      answer?: string;
      sources?: Array<{
        title?: string;
        source_file?: string;
        url?: string;
        text_preview?: string;
      }>;
    };
    const answer = typeof data.answer === "string" ? data.answer : "";

    if (!answer) {
      throw new Error("AI response missing `answer`");
    }

    return {
      answer,
      sources: Array.isArray(data.sources)
        ? data.sources.map((source) => ({
            title: source.title || source.source_file || "source",
            url: source.url,
            snippet: source.text_preview,
          }))
        : undefined,
    };
  } finally {
    clearTimeout(t);
  }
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
        return withCors(
          ok({
            ok: true,
            mode: "STUDENT",
            rooms: [],
          })
        );
      }
    } else {
      if (!sessionId) {
        return withCors(
          bad("게스트는 sessionId가 필요합니다.", 400, "SESSION_REQUIRED")
        );
      }

      session = await db.chatSession.findUnique({
        where: { guestSessionId: sessionId },
      });

      if (!session) {
        return withCors(
          ok({
            ok: true,
            mode: "GUEST",
            rooms: [],
          })
        );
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
        return withCors(
          bad(
            "채팅방을 찾을 수 없거나 접근 권한이 없습니다.",
            404,
            "ROOM_NOT_FOUND"
          )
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

      return withCors(
        ok({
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
        })
      );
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
        messages: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            sender: true,
            content: true,
            createdAt: true,
          },
        },
      },
    });

    return withCors(
      ok({
        ok: true,
        mode: isMember ? "STUDENT" : "GUEST",
        rooms: rooms.map((room) => ({
          ...room,
          createdAt: room.createdAt.toISOString(),
          updatedAt: room.updatedAt.toISOString(),
          recentMessages: room.messages.map((message) => ({
            ...message,
            createdAt: message.createdAt.toISOString(),
          })),
        })),
      })
    );
  } catch (e) {
    console.error("CHAT_GET_API_ERROR", e);
    return withCors(serverError());
  }
}

export async function POST(req: Request) {
  try {
    const { parsed, attachments } = await parseRequestBody(req);

    if (!parsed.success) {
      return withCors(
        bad("요청 형식이 올바르지 않습니다.", 400, "BAD_BODY")
      );
    }

    const message = parsed.data.message.trim();
    const { chatRoomId, sessionId, language } = parsed.data;
    const seedMessages = parsed.data.seedMessages.filter(
      (seed) => seed.content.trim().length > 0
    );

    if (!message && attachments.length === 0) {
      return withCors(
        bad("메시지나 파일 중 하나는 필요합니다.", 400, "EMPTY_MESSAGE")
      );
    }

    const authed = await getUserFromRequest(req);
    const isMember = authed?.role === "STUDENT";

    console.log("AUTH_HEADER =", req.headers.get("authorization"));
    console.log("AUTH_USER =", authed);
    console.log("IS_MEMBER =", isMember);

    const guestSessionId = !isMember ? sessionId : undefined;
    if (!isMember && !guestSessionId) {
      return withCors(
        bad("게스트는 sessionId가 필요합니다.", 400, "SESSION_REQUIRED")
      );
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

    let room: {
      id: string;
      sessionId: string;
      userId: string | null;
      title: string;
      createdAt: Date;
      updatedAt: Date;
    } | null = null;

    if (chatRoomId) {
      room = await db.chatRoom.findFirst({
        where: {
          id: chatRoomId,
          sessionId: session.id,
          ...(isMember ? { userId: authed!.id } : {}),
        },
      });

      if (!room) {
        return withCors(
          bad(
            "채팅방을 찾을 수 없거나 접근 권한이 없습니다.",
            404,
            "ROOM_NOT_FOUND"
          )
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

      if (room && seedMessages.length > 0) {
        const roomId = room.id;
        await db.chatMessage.createMany({
          data: seedMessages.map((seed) => ({
            chatRoomId: roomId,
            sender: seed.role === "chatbot" ? "AI" : "USER",
            content: seed.content,
          })),
        });
      }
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
      ai = await callAI(message, sessionKey, language, attachments);
    } catch (e) {
      console.error("CHAT_AI_CALL_ERROR", e);

      const faqFallback = await findFaqFallbackAnswer(message);
      if (faqFallback) {
        const savedFaq = await db.chatMessage.create({
          data: {
            chatRoomId: room.id,
            sender: "AI",
            content: faqFallback.answer,
          },
        });

        await db.chatRoom.update({
          where: { id: room.id },
          data: { updatedAt: new Date() },
        });

        return withCors(
          ok({
            ok: true,
            mode: isMember ? "STUDENT" : "GUEST",
            sessionId: isMember ? session.id : session.guestSessionId,
            chatRoomId: room.id,
            language: language ?? null,
            answer: savedFaq.content,
            createdAt: savedFaq.createdAt.toISOString(),
            sources: faqFallback.sources ?? [],
            attachments: attachments.map((f) => ({
              name: f.name,
              type: f.type,
              size: f.size,
            })),
            aiFailed: true,
            fallbackMode: "FAQ",
          })
        );
      }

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

      return withCors(
        ok({
          ok: true,
          mode: isMember ? "STUDENT" : "GUEST",
          sessionId: isMember ? session.id : session.guestSessionId,
          chatRoomId: room.id,
          language: language ?? null,
          answer: fallback.content,
          createdAt: fallback.createdAt.toISOString(),
          sources: [],
          attachments: attachments.map((f) => ({
            name: f.name,
            type: f.type,
            size: f.size,
          })),
          aiFailed: true,
        })
      );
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

    return withCors(
      ok({
        ok: true,
        mode: isMember ? "STUDENT" : "GUEST",
        sessionId: isMember ? session.id : session.guestSessionId,
        chatRoomId: room.id,
        language: language ?? null,
        answer: saved.content,
        createdAt: saved.createdAt.toISOString(),
        sources: ai.sources ?? [],
        attachments: attachments.map((f) => ({
          name: f.name,
          type: f.type,
          size: f.size,
        })),
        aiFailed: false,
      })
    );
  } catch (e) {
    console.error("CHAT_API_ERROR", e);
    return withCors(serverError());
  }
}
