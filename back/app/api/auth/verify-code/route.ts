import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";

type VerifyCodeBody = {
  email?: unknown;
  code?: unknown;
};

function json(ok: boolean, message: string, status = 200, extra?: Record<string, unknown>) {
  return NextResponse.json({ ok, message, ...extra }, { status });
}

async function readJson<T = unknown>(req: Request): Promise<T | null> {
  try {
    return (await req.json()) as T;
  } catch {
    return null;
  }
}

function isEmailLike(s: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

export async function POST(req: Request) {
  try {
    // 만료된 인증 레코드 자동 청소
    await db.emailVerification.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });

    // 바디 파싱 + 정규화
    const body = await readJson<VerifyCodeBody>(req);
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const code =
      typeof body?.code === "string" ? body.code.trim() : "";

    if (!email || !code) return json(false, "email/code 필요", 400);
    if (!isEmailLike(email)) return json(false, "이메일 형식이 올바르지 않습니다.", 400);

    if (!/^\d{6}$/.test(code)) {
      return json(false, "인증코드는 6자리 숫자입니다.", 400);
    }

    // 인증 레코드 조회
    const row = await db.emailVerification.findUnique({
      where: { email },
    });

    if (!row) {
      return json(false, "인증 요청이 없습니다.", 404);
    }

    // 만료 체크
    if (row.expiresAt && row.expiresAt.getTime() < Date.now()) {
      await db.emailVerification.deleteMany({ where: { email } });
      return json(false, "인증코드가 만료되었습니다.", 410);
    }

    // 시도 횟수 제한
    if (row.attempts >= 5) {
      return json(false, "시도 횟수를 초과했습니다. 코드를 재발급하세요.", 429);
    }

    // 코드 검증
    const pepper = process.env.CODE_PEPPER || "";
    const ok = await bcrypt.compare(code + pepper, row.codeHash);

    if (!ok) {
      // 실패 → attempts 증가
      const updated = await db.emailVerification.update({
        where: { email },
        data: { attempts: { increment: 1 } },
        select: { attempts: true },
      });

      // 5회 시도 잠금
      if (updated.attempts >= 5) {
        return json(false, "시도 횟수를 초과했습니다. 코드를 재발급하세요.", 429);
      }

      return json(false, "인증코드가 올바르지 않습니다.", 401);
    }

    // 성공 처리
    await db.emailVerification.update({
      where: { email },
      data: {
        isVerified: true,
        attempts: 0,
      },
    });

    return json(true, "인증 완료");
  } catch (e) {
    console.error("VERIFY-CODE ERROR:", e);
    return json(false, "서버 오류", 500);
  }
}