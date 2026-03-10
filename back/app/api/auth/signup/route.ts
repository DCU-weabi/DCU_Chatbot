import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";

type SignupBody = {
  email?: unknown;
  password?: unknown;
  studentId?: unknown;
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

function validatePassword(pw: string) {
  if (pw.length < 8) return "비밀번호는 8자 이상이어야 합니다.";
  if (pw.length > 72) return "비밀번호가 너무 깁니다.";
  return null;
}

export async function POST(req: Request) {
  try {
    await db.emailVerification.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });

    const body = await readJson<SignupBody>(req);

    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password =
      typeof body?.password === "string" ? body.password : "";
    const studentId =
      typeof body?.studentId === "string" ? body.studentId.trim() : undefined;

    if (!email || !password) return json(false, "email/password 필요", 400);
    if (!isEmailLike(email)) return json(false, "이메일 형식이 올바르지 않습니다.", 400);

    const pwErr = validatePassword(password);
    if (pwErr) return json(false, pwErr, 400);

    const out = await db.$transaction(async (tx) => {
      // 인증 상태 확인
      const ver = await tx.emailVerification.findUnique({ where: { email } });

      if (!ver) {
        return { ok: false as const, status: 403, message: "이메일 인증이 필요합니다." };
      }

      if (ver.expiresAt && ver.expiresAt.getTime() < Date.now()) {
        await tx.emailVerification.deleteMany({ where: { email } });
        return { ok: false as const, status: 410, message: "인증이 만료되었습니다. 코드를 재발급하세요." };
      }

      if (!ver.isVerified) {
        return { ok: false as const, status: 403, message: "이메일 인증이 완료되지 않았습니다." };
      }

      // 이메일 중복 가입 방지
      const exists = await tx.user.findUnique({
        where: { email },
        select: { id: true },
      });
      if (exists) {
        return { ok: false as const, status: 409, message: "이미 가입된 이메일입니다." };
      }

      // 유저 생성
      const passwordHash = await bcrypt.hash(password, 12);

      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          role: "STUDENT",
          ...(studentId ? { studentId } : {}),
        },
        select: { id: true, email: true, role: true, createdAt: true },
      });

      // 인증 레코드 소비(재사용 방지)
      await tx.emailVerification.deleteMany({ where: { email } });

      return { ok: true as const, status: 200, message: "회원가입 완료", user };
    });

    if (!out.ok) return json(false, out.message, out.status);
    return json(true, out.message, 200, { user: out.user });
  } catch (e) {
    console.error("SIGNUP ERROR:", e);
    return json(false, "서버 오류", 500);
  }
}