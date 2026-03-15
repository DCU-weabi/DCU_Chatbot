import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { corsOptions, withCors } from "@/lib/cors";

type VerifyCodeBody = {
  email?: unknown;
  code?: unknown;
};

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

function isEmailLike(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function OPTIONS() {
  return corsOptions("POST, OPTIONS");
}

export async function POST(req: Request) {
  try {
    await db.emailVerification.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });

    const body = await readJson<VerifyCodeBody>(req);
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body?.code === "string" ? body.code.trim() : "";

    if (!email || !code) {
      return withCors(json(false, "이메일과 인증 코드를 입력해 주세요.", 400), "POST, OPTIONS");
    }

    if (!isEmailLike(email)) {
      return withCors(json(false, "이메일 형식이 올바르지 않습니다.", 400), "POST, OPTIONS");
    }

    if (!/^\d{6}$/.test(code)) {
      return withCors(json(false, "인증 코드는 6자리 숫자입니다.", 400), "POST, OPTIONS");
    }

    const row = await db.emailVerification.findUnique({
      where: { email },
    });

    if (!row) {
      return withCors(json(false, "인증 요청을 먼저 진행해 주세요.", 404), "POST, OPTIONS");
    }

    if (row.expiresAt.getTime() < Date.now()) {
      await db.emailVerification.deleteMany({ where: { email } });
      return withCors(json(false, "인증 코드가 만료되었습니다.", 410), "POST, OPTIONS");
    }

    if (row.attempts >= 5) {
      return withCors(
        json(false, "인증 시도 횟수를 초과했습니다. 코드를 다시 받아 주세요.", 429),
        "POST, OPTIONS"
      );
    }

    const pepper = process.env.CODE_PEPPER || "";
    const ok = await bcrypt.compare(code + pepper, row.codeHash);

    if (!ok) {
      const updated = await db.emailVerification.update({
        where: { email },
        data: { attempts: { increment: 1 } },
        select: { attempts: true },
      });

      if (updated.attempts >= 5) {
        return withCors(
          json(false, "인증 시도 횟수를 초과했습니다. 코드를 다시 받아 주세요.", 429),
          "POST, OPTIONS"
        );
      }

      return withCors(json(false, "인증 코드가 올바르지 않습니다.", 401), "POST, OPTIONS");
    }

    await db.emailVerification.update({
      where: { email },
      data: {
        isVerified: true,
        attempts: 0,
      },
    });

    return withCors(json(true, "이메일 인증이 완료되었습니다."), "POST, OPTIONS");
  } catch (error) {
    console.error("VERIFY-CODE ERROR:", error);
    return withCors(json(false, "서버 오류가 발생했습니다.", 500), "POST, OPTIONS");
  }
}
