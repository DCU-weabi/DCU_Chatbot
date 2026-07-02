import { randomUUID } from "crypto";
import { z } from "zod";
import {
  localizeCategory,
  localizeFaq,
  normalizeFaqLang,
  normalizeFaqText,
} from "@/lib/faq-localization";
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
  response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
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
        link: z.string().trim().max(1000).nullable().optional(),
      }),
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

type BodyParseResult =
  | {
      success: true;
      data: z.infer<typeof BodySchema>;
    }
  | {
      success: false;
      error: {
        flatten: () => {
          formErrors: string[];
          fieldErrors: Record<string, string[]>;
        };
      };
    };

function getPrimarySourceLink(answer: ChatAnswer | null | undefined) {
  const url = answer?.sources?.find(
    (source) => typeof source.url === "string" && source.url.trim().length > 0,
  )?.url;

  return typeof url === "string" ? url.trim() : null;
}

let aiServerUnavailableUntil = 0;

function getAiServerRetryCooldownMs() {
  const cooldownMs = Number(process.env.AI_SERVER_RETRY_COOLDOWN_MS || "30000");
  return Number.isFinite(cooldownMs) && cooldownMs > 0 ? cooldownMs : 30000;
}

function getAiServerRetryDelayMs() {
  const retryDelayMs = Number(process.env.AI_SERVER_RETRY_DELAY_MS || "300");
  return Number.isFinite(retryDelayMs) && retryDelayMs >= 0 ? retryDelayMs : 300;
}

function getErrorCode(error: unknown): string | null {
  const seen = new Set<unknown>();
  const queue: unknown[] = [error];

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current || typeof current !== "object" || seen.has(current)) continue;

    seen.add(current);

    const maybeCode = (current as { code?: unknown }).code;
    if (typeof maybeCode === "string" && maybeCode.length > 0) {
      return maybeCode;
    }

    const cause = (current as { cause?: unknown }).cause;
    if (cause) {
      queue.push(cause);
    }
  }

  return null;
}

const AI_SERVER_RETRYABLE_ERROR_CODES = new Set(["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT"]);

function isAiServerConnectionRefused(error: unknown) {
  return getErrorCode(error) === "ECONNREFUSED";
}

function isAiServerRetryableNetworkError(error: unknown) {
  const code = getErrorCode(error);
  return typeof code === "string" && AI_SERVER_RETRYABLE_ERROR_CODES.has(code);
}

function describeAiServerNetworkError(error: unknown) {
  const code = getErrorCode(error);

  if (code === "ECONNREFUSED") return "connection refused";
  if (code === "ECONNRESET") return "connection reset";
  if (code === "ETIMEDOUT") return "timed out";
  if (code) return `network error (${code})`;

  return "network error";
}

function isAiServerTemporarilyUnavailable() {
  return aiServerUnavailableUntil > Date.now();
}

function markAiServerUnavailable() {
  aiServerUnavailableUntil = Date.now() + getAiServerRetryCooldownMs();
}

function wrapAiError(message: string, cause: unknown) {
  const error = new Error(message) as Error & { cause?: unknown };
  error.cause = cause;
  return error;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function findFaqFallbackAnswer(
  message: string,
  language?: string,
): Promise<ChatAnswer | null> {
  const normalizedMessage = normalizeFaqText(message);
  const normalizedLanguage = language ? normalizeFaqLang(language) : undefined;
  if (!normalizedMessage) return null;

  const faqs = await db.faq.findMany({
    where: { isActive: true },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    select: {
      question: true,
      answer: true,
      link: true,
      translations: {
        where: normalizedLanguage
          ? {
              lang: normalizedLanguage,
            }
          : undefined,
        select: {
          lang: true,
          question: true,
          answer: true,
        },
      },
      category: {
        select: {
          name: true,
          translations: {
            where: normalizedLanguage
              ? {
                  lang: normalizedLanguage,
                }
              : undefined,
            select: {
              lang: true,
              title: true,
            },
          },
        },
      },
    },
  });

  const exact = faqs.find((faq) => {
    const localized = localizeFaq(faq, normalizedLanguage);
    return normalizeFaqText(localized.question) === normalizedMessage;
  });

  if (exact) {
    const localizedFaq = localizeFaq(exact, normalizedLanguage);
    const localizedCategory = exact.category
      ? localizeCategory(exact.category, normalizedLanguage)
      : null;

    return {
      answer: localizedFaq.answer,
      sources: [
        {
          title: localizedCategory?.title || "faq",
          url: exact.link ?? undefined,
          snippet: localizedFaq.question,
        },
      ],
    };
  }

  const partial = faqs.find((faq) => {
    const localized = localizeFaq(faq, normalizedLanguage);
    const normalizedQuestion = normalizeFaqText(localized.question);
    return (
      normalizedQuestion.includes(normalizedMessage) ||
      normalizedMessage.includes(normalizedQuestion)
    );
  });

  if (!partial) return null;

  const localizedFaq = localizeFaq(partial, normalizedLanguage);
  const localizedCategory = partial.category
    ? localizeCategory(partial.category, normalizedLanguage)
    : null;

  return {
    answer: localizedFaq.answer,
    sources: [
      {
        title: localizedCategory?.title || "faq",
        url: partial.link ?? undefined,
        snippet: localizedFaq.question,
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
  parsed: BodyParseResult;
  attachments: Attachment[];
}> {
  const contentType = req.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData();

    const rawBody = {
      message: String(formData.get("message") ?? ""),
      sessionId: formData.get("sessionId") ? String(formData.get("sessionId")) : undefined,
      chatRoomId: formData.get("chatRoomId") ? String(formData.get("chatRoomId")) : undefined,
      language: formData.get("language") ? String(formData.get("language")) : undefined,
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
          },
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
            },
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
  attachments: Attachment[] = [],
): Promise<ChatAnswer> {
  if (process.env.USE_FAKE_AI === "1") {
    console.log("FAKE_AI branch entered");
    const fileInfo =
      attachments.length > 0 ? ` / files=${attachments.map((f) => f.name).join(", ")}` : "";

    return {
      answer: `FAKE_AI(${sessionKey.slice(0, 8)})[${language ?? "unknown"}]: ${message}${fileInfo}`,
      sources: [{ title: "fake-source", snippet: "local test mode" }],
    };
  }

  return {
    answer: "AI server connection is disabled. Turn on USE_FAKE_AI=1 to use fake responses.",
    sources: [{ title: "fake-source", snippet: "ai connection disabled" }],
  };
}

async function callLiveAI(message: string): Promise<ChatAnswer> {
  const base = process.env.AI_SERVER_URL;
  if (!base) throw new Error("AI_SERVER_URL missing");

  if (isAiServerTemporarilyUnavailable()) {
    throw new Error("AI server is temporarily unavailable");
  }

  const normalizedBase = base.replace(/\/+$/, "");
  const topK = Number(process.env.AI_SERVER_TOP_K || "5");
  const timeoutMs = Number(process.env.AI_SERVER_TIMEOUT_MS || "15000");
  const retryDelayMs = getAiServerRetryDelayMs();

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);

    try {
      const response = await fetch(`${normalizedBase}/answer`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          query: message,
          top_k: Number.isFinite(topK) && topK > 0 ? topK : 5,
          answer_language: "auto",
        }),
        signal: ctrl.signal,
      });

      if (!response.ok) {
        const text = await response.text().catch(() => "");
        throw new Error(`AI server error: ${response.status} ${text}`);
      }

      const data = (await response.json()) as {
        answer?: string;
        sources?: Array<{
          title?: string;
          source_file?: string;
          url?: string;
          text_preview?: string;
        }>;
      };
      const answer = typeof data.answer === "string" ? data.answer.trim() : "";

      if (!answer) {
        throw new Error("AI response missing `answer`");
      }

      return {
        answer,
        sources: Array.isArray(data.sources)
          ? data.sources.map((source) => ({
              title: source.title || source.source_file || source.url || "source",
              url: source.url,
              snippet: source.text_preview,
            }))
          : undefined,
      };
    } catch (error) {
      const shouldRetry = attempt === 0 && isAiServerRetryableNetworkError(error);

      if (shouldRetry) {
        if (retryDelayMs > 0) {
          await sleep(retryDelayMs);
        }
        continue;
      }

      if (isAiServerRetryableNetworkError(error)) {
        markAiServerUnavailable();
        throw wrapAiError(
          `AI server ${describeAiServerNetworkError(error)} at ${normalizedBase}/answer`,
          error,
        );
      }

      if (error instanceof DOMException && error.name === "AbortError") {
        throw wrapAiError(`AI server request timed out after ${timeoutMs}ms`, error);
      }

      throw error;
    } finally {
      clearTimeout(t);
    }
  }

  throw new Error("AI server request failed after retry");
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
          }),
        );
      }
    } else {
      if (!sessionId) {
        return withCors(bad("게스트는 sessionId가 필요합니다.", 400, "SESSION_REQUIRED"));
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
          }),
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
          bad("채팅방을 찾을 수 없거나 접근 권한이 없습니다.", 404, "ROOM_NOT_FOUND"),
        );
      }

      const messages = await db.chatMessage.findMany({
        where: { chatRoomId: room.id },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          sender: true,
          content: true,
          link: true,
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
        }),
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
            link: true,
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
      }),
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
      return withCors(bad("요청 형식이 올바르지 않습니다.", 400, "BAD_BODY"));
    }

    const message = parsed.data.message.trim();
    const { chatRoomId, sessionId, language } = parsed.data;
    const seedMessages = parsed.data.seedMessages.filter((seed) => seed.content.trim().length > 0);

    if (!message && attachments.length === 0) {
      return withCors(bad("메시지나 파일 중 하나는 필요합니다.", 400, "EMPTY_MESSAGE"));
    }

    const authed = await getUserFromRequest(req);
    const isMember = authed?.role === "STUDENT";

    console.log("AUTH_HEADER =", req.headers.get("authorization"));
    console.log("AUTH_USER =", authed);
    console.log("IS_MEMBER =", isMember);

    const guestSessionId = !isMember ? sessionId : undefined;
    if (!isMember && !guestSessionId) {
      return withCors(bad("게스트는 sessionId가 필요합니다.", 400, "SESSION_REQUIRED"));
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
              }),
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
          bad("채팅방을 찾을 수 없거나 접근 권한이 없습니다.", 404, "ROOM_NOT_FOUND"),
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
            link: seed.link?.trim() || null,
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

    const faqFallbackCandidate = await findFaqFallbackAnswer(message, language);
    let ai: ChatAnswer;

    try {
      ai =
        faqFallbackCandidate ??
        (process.env.USE_FAKE_AI === "1"
          ? await callAI(message, sessionKey, language, attachments)
          : await callLiveAI(message));
    } catch (e) {
      const isUnavailable =
        isAiServerRetryableNetworkError(e) ||
        (e instanceof Error && e.message.includes("temporarily unavailable"));

      if (isUnavailable) {
        console.warn("CHAT_AI_UNAVAILABLE", e);
      } else {
        console.error("CHAT_AI_CALL_ERROR", e);
      }

      const faqFallback = faqFallbackCandidate ?? (await findFaqFallbackAnswer(message, language));
      if (faqFallback) {
        const savedFaq = await db.chatMessage.create({
          data: {
            chatRoomId: room.id,
            sender: "AI",
            content: faqFallback.answer,
            link: getPrimarySourceLink(faqFallback),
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
            link: savedFaq.link,
            createdAt: savedFaq.createdAt.toISOString(),
            sources: faqFallback.sources ?? [],
            attachments: attachments.map((f) => ({
              name: f.name,
              type: f.type,
              size: f.size,
            })),
            aiFailed: true,
            fallbackMode: "FAQ",
          }),
        );
      }

      const fallback = await db.chatMessage.create({
        data: {
          chatRoomId: room.id,
          sender: "AI",
          content: "죄송합니다. 답변 생성 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.",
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
        }),
      );
    }

    const saved = await db.chatMessage.create({
      data: {
        chatRoomId: room.id,
        sender: "AI",
        content: ai.answer,
        link: null,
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
        link: saved.link,
        createdAt: saved.createdAt.toISOString(),
        sources: ai.sources ?? [],
        attachments: attachments.map((f) => ({
          name: f.name,
          type: f.type,
          size: f.size,
        })),
        aiFailed: false,
      }),
    );
  } catch (e) {
    console.error("CHAT_API_ERROR", e);
    return withCors(serverError());
  }
}
