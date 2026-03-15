import { NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/mail";
import { corsOptions, withCors } from "@/lib/cors";

type SendCodeBody = { email?: unknown };

const REQUIRED_EMAIL_DOMAIN = "cu.ac.kr";

function isAllowedEmail(email: string) {
  return email.toLowerCase().endsWith(`@${REQUIRED_EMAIL_DOMAIN}`);
}

function isEmailLike(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function json(
  ok: boolean,
  message: string,
  status = 200,
  extra?: Record<string, unknown>
) {
  return NextResponse.json({ ok, message, ...extra }, { status });
}

async function readJson<T = unknown>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}

export async function OPTIONS() {
  return corsOptions("POST, OPTIONS");
}

export async function POST(req: Request) {
  try {
    await db.emailVerification.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });

    const body = await readJson<SendCodeBody>(req);
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!email) {
      return withCors(json(false, "이메일을 입력해 주세요.", 400), "POST, OPTIONS");
    }

    if (!isEmailLike(email)) {
      return withCors(
        json(false, "이메일 형식이 올바르지 않습니다.", 400),
        "POST, OPTIONS"
      );
    }

    if (!isAllowedEmail(email)) {
      return withCors(
        json(false, "@cu.ac.kr 이메일만 사용할 수 있습니다.", 403),
        "POST, OPTIONS"
      );
    }

    const existing = await db.emailVerification.findUnique({
      where: { email },
      select: { expiresAt: true },
    });

    if (existing?.expiresAt) {
      const remainingMs = existing.expiresAt.getTime() - Date.now();
      if (remainingMs > 9 * 60 * 1000) {
        return withCors(
          json(false, "요청이 너무 빠릅니다. 잠시 후 다시 시도해 주세요.", 429),
          "POST, OPTIONS"
        );
      }
    }

    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    const pepper = process.env.CODE_PEPPER || "";
    const codeHash = await bcrypt.hash(code + pepper, 12);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await db.emailVerification.upsert({
      where: { email },
      create: { email, codeHash, attempts: 0, isVerified: false, expiresAt },
      update: { codeHash, attempts: 0, isVerified: false, expiresAt },
    });

    try {
      await sendVerificationEmail(email, code);
    } catch (mailErr) {
      await db.emailVerification.deleteMany({ where: { email } });
      console.error("SEND-CODE MAIL ERROR:", mailErr);
      return withCors(
        json(false, "인증 메일 발송에 실패했습니다. 잠시 후 다시 시도해 주세요.", 502),
        "POST, OPTIONS"
      );
    }

    return withCors(json(true, "인증 코드가 발송되었습니다."), "POST, OPTIONS");
  } catch (error) {
    console.error("SEND-CODE ERROR:", error);
    return withCors(
      json(false, "인증 코드 발송에 실패했습니다.", 500),
      "POST, OPTIONS"
    );
  }
}
