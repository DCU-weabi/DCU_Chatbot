import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { corsOptions, withCors } from "@/lib/cors";

type SignupBody = {
  email?: unknown;
  name?: unknown;
  password?: unknown;
  studentId?: unknown;
  college?: unknown;
  department?: unknown;
  major?: unknown;
};

const REQUIRED_EMAIL_DOMAIN = "cu.ac.kr";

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

function validatePassword(password: string) {
  if (password.length < 8) return "비밀번호는 8자 이상이어야 합니다.";
  if (password.length > 72) return "비밀번호가 너무 깁니다.";
  return null;
}

function isStudentId(value: string) {
  return /^\d{8}$/.test(value);
}

export async function OPTIONS() {
  return corsOptions("POST, OPTIONS");
}

export async function POST(req: Request) {
  try {
    await db.emailVerification.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });

    const body = await readJson<SignupBody>(req);
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const studentId =
      typeof body?.studentId === "string" ? body.studentId.trim() : "";
    const college =
      typeof body?.college === "string" ? body.college.trim() : "";
    const department =
      typeof body?.department === "string" ? body.department.trim() : "";
    const major =
      typeof body?.major === "string" && body.major.trim()
        ? body.major.trim()
        : undefined;

    if (!email || !name || !password || !studentId || !college || !department) {
      return withCors(
        json(false, "이름, 이메일, 학번, 대학, 학과, 비밀번호는 필수입니다.", 400),
        "POST, OPTIONS"
      );
    }

    if (!isEmailLike(email)) {
      return withCors(
        json(false, "이메일 형식이 올바르지 않습니다.", 400),
        "POST, OPTIONS"
      );
    }

    if (!email.endsWith(`@${REQUIRED_EMAIL_DOMAIN}`)) {
      return withCors(
        json(false, "@cu.ac.kr 이메일만 사용할 수 있습니다.", 400),
        "POST, OPTIONS"
      );
    }

    if (!isStudentId(studentId)) {
      return withCors(
        json(false, "학번은 숫자 8자리여야 합니다.", 400),
        "POST, OPTIONS"
      );
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return withCors(json(false, passwordError, 400), "POST, OPTIONS");
    }

    const out = await db.$transaction(async (tx) => {
      const verification = await tx.emailVerification.findUnique({
        where: { email },
      });

      if (!verification) {
        return {
          ok: false as const,
          status: 403,
          message: "이메일 인증이 필요합니다.",
        };
      }

      if (verification.expiresAt.getTime() < Date.now()) {
        await tx.emailVerification.deleteMany({ where: { email } });
        return {
          ok: false as const,
          status: 410,
          message: "인증이 만료되었습니다. 인증 코드를 다시 요청해 주세요.",
        };
      }

      if (!verification.isVerified) {
        return {
          ok: false as const,
          status: 403,
          message: "이메일 인증이 완료되지 않았습니다.",
        };
      }

      const exists = await tx.user.findUnique({
        where: { email },
        select: { id: true },
      });

      if (exists) {
        return {
          ok: false as const,
          status: 409,
          message: "이미 가입한 이메일입니다.",
        };
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const user = await tx.user.create({
        data: {
          email,
          name,
          college,
          department,
          ...(major ? { major } : {}),
          studentId,
          passwordHash,
          role: "STUDENT",
        },
        select: {
          id: true,
          email: true,
          name: true,
          college: true,
          department: true,
          major: true,
          role: true,
          studentId: true,
          createdAt: true,
        },
      });

      await tx.emailVerification.deleteMany({ where: { email } });

      return {
        ok: true as const,
        status: 200,
        message: "회원가입이 완료되었습니다.",
        user,
      };
    });

    if (!out.ok) {
      return withCors(json(false, out.message, out.status), "POST, OPTIONS");
    }

    return withCors(
      json(true, out.message, 200, { user: out.user }),
      "POST, OPTIONS"
    );
  } catch (error) {
    console.error("SIGNUP ERROR:", error);
    return withCors(
      json(false, "서버 오류가 발생했습니다.", 500),
      "POST, OPTIONS"
    );
  }
}
