import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/mail";
import crypto from "crypto";
import bcrypt from "bcryptjs";

type SendCodeBody = { email?: unknown };

function isAllowedEmail(email: string) {
  const domain = process.env.ALLOWED_EMAIL_DOMAIN;
  if (!domain) return true;
  return email.toLowerCase().endsWith(`@${domain.toLowerCase()}`);
}

function isEmailLike(s: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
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

export async function POST(req: Request) {
  try {
    // 만료된 인증 레코드 자동 청소
    await db.emailVerification.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });

    // 바디 파싱 + 이메일 정규화
    const body = await readJson<SendCodeBody>(req);
    const rawEmail = body?.email;

    const email =
      typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";

    if (!email) return json(false, "이메일을 입력해주세요.", 400);
    if (!isEmailLike(email)) return json(false, "이메일 형식이 올바르지 않습니다.", 400);

    // 도메인 제한(로컬이면 env 비워두면 통과)
    if (!isAllowedEmail(email)) {
      return json(false, "허용된 이메일 도메인만 사용할 수 있습니다.", 403);
    }

    // 재발급 과다 방지
    const existing = await db.emailVerification.findUnique({
      where: { email },
      select: { expiresAt: true },
    });

    if (existing?.expiresAt) {
      const remainingMs = existing.expiresAt.getTime() - Date.now();

      if (remainingMs > 9 * 60 * 1000) {
        return json(false, "요청이 너무 빠릅니다. 잠시 후 다시 시도해주세요.", 429);
      }
    }

    // 코드 생성 + 해시 저장
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    const pepper = process.env.CODE_PEPPER || "";
    const codeHash = await bcrypt.hash(code + pepper, 12);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // DB 저장 (upsert)
    await db.emailVerification.upsert({
      where: { email },
      create: { email, codeHash, attempts: 0, isVerified: false, expiresAt },
      update: { codeHash, attempts: 0, isVerified: false, expiresAt },
    });

    // 메일 발송
    try {
      await sendVerificationEmail(email, code);
    } catch (mailErr) {
      // 메일 발송이 실패하면 DB에 코드만 남는 문제 방지
      await db.emailVerification.deleteMany({ where: { email } });
      console.error("SEND-CODE MAIL ERROR:", mailErr);
      return json(false, "메일 발송에 실패했습니다. 잠시 후 다시 시도해주세요.", 502);
    }

    return json(true, "인증 코드가 발송되었습니다.");
  } catch (e) {
    console.error("SEND-CODE ERROR:", e);
    return json(false, "인증 코드 발송에 실패했습니다.", 500);
  }
}