import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { REFRESH_COOKIE, hashRefreshToken } from "@/lib/refresh";

const ACCESS_COOKIE = "access_token";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const refreshPlain = cookieStore.get(REFRESH_COOKIE)?.value;

    // 브라우저 쿠키 먼저 삭제
    const isProd = process.env.NODE_ENV === "production";

    cookieStore.set(ACCESS_COOKIE, "", {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
      expires: new Date(0),
    });

    cookieStore.set(REFRESH_COOKIE, "", {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
      expires: new Date(0),
    });

    // refresh 토큰이 없으면 쿠키 삭제만 하고 종료
    if (!refreshPlain) {
      return NextResponse.json({ ok: true, message: "로그아웃 완료" });
    }

    const refreshHash = await hashRefreshToken(refreshPlain);

    await db.refreshToken.updateMany({
      where: {
        tokenHash: refreshHash,
        isRevoked: false,
      },
      data: {
        isRevoked: true,
      },
    });

    return NextResponse.json({ ok: true, message: "로그아웃 완료" });
  } catch (e) {
    console.error("LOGOUT ERROR:", e);
    return NextResponse.json(
      { ok: false, message: "서버 오류" },
      { status: 500 }
    );
  }
}