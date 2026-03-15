import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { signAccessToken } from "@/lib/jwt";
import {
  newRefreshTokenPlain,
  hashRefreshToken,
  refreshExpiresAt,
} from "@/lib/refresh";
import { setAuthCookies } from "@/lib/cookies";

const FRONT_ORIGIN = "http://localhost:5173";

function withCors(res: NextResponse) {
  res.headers.set("Access-Control-Allow-Origin", FRONT_ORIGIN);
  res.headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );
  res.headers.set("Access-Control-Allow-Credentials", "true");
  return res;
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": FRONT_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Credentials": "true",
    },
  });
}

type LoginBody = {
  email?: unknown;
  password?: unknown;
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

function isEmailLike(s: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

export async function POST(req: Request) {
  try {
    const body = await readJson<LoginBody>(req);

    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return withCors(
        json(false, "이메일과 비밀번호를 입력해 주세요.", 400)
      );
    }
    if (!isEmailLike(email)) {
      return withCors(json(false, "이메일 형식이 올바르지 않습니다.", 400));
    }

    const user = await db.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        college: true,
        department: true,
        major: true,
        role: true,
        passwordHash: true,
        studentId: true,
      },
    });

    if (!user) {
      return withCors(
        json(false, "이메일 또는 비밀번호가 올바르지 않습니다.", 401)
      );
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return withCors(
        json(false, "이메일 또는 비밀번호가 올바르지 않습니다.", 401)
      );
    }

    const accessToken =
      user.role === "GUEST"
        ? await signAccessToken({
            sub: user.id,
            role: "GUEST",
          })
        : await signAccessToken({
            sub: user.id,
            email: user.email,
            role: user.role,
          });

    const refreshPlain = newRefreshTokenPlain();
    const refreshHash = await hashRefreshToken(refreshPlain);

    await db.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: refreshHash,
        expiresAt: refreshExpiresAt(),
      },
      select: { id: true },
    });

    const res = NextResponse.json(
      {
        ok: true,
        message: "로그인 성공",
        accessToken,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          college: user.college,
          department: user.department,
          major: user.major,
          role: user.role,
          studentId: user.studentId,
        },
      },
      { status: 200 }
    );

    setAuthCookies(res, accessToken, refreshPlain);

    return withCors(res);
  } catch (e) {
    console.error("LOGIN ERROR:", e);
    return withCors(json(false, "서버 오류", 500));
  }
}
