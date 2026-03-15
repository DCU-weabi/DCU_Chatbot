import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { signAccessToken } from "@/lib/jwt";
import {
  REFRESH_COOKIE,
  newRefreshTokenPlain,
  hashRefreshToken,
  refreshExpiresAt,
} from "@/lib/refresh";

const ACCESS_COOKIE = "access_token";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const refreshPlain = cookieStore.get(REFRESH_COOKIE)?.value;

    if (!refreshPlain) {
      return NextResponse.json(
        { ok: false, message: "리프레시 토큰이 없습니다." },
        { status: 401 }
      );
    }

    const refreshHash = await hashRefreshToken(refreshPlain);

    const tokenRow = await db.refreshToken.findUnique({
      where: { tokenHash: refreshHash },
      select: {
        id: true,
        userId: true,
        isRevoked: true,
        expiresAt: true,
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            college: true,
            department: true,
            major: true,
            role: true,
            studentId: true,
          },
        },
      },
    });

    if (!tokenRow || tokenRow.isRevoked) {
      return NextResponse.json(
        { ok: false, message: "리프레시 토큰이 유효하지 않습니다." },
        { status: 401 }
      );
    }

    if (tokenRow.expiresAt.getTime() < Date.now()) {
      return NextResponse.json(
        { ok: false, message: "리프레시 토큰이 만료되었습니다." },
        { status: 401 }
      );
    }

    await db.refreshToken.update({
      where: { id: tokenRow.id },
      data: { isRevoked: true },
    });

    const newPlain = newRefreshTokenPlain();
    const newHash = await hashRefreshToken(newPlain);
    const newExpiresAt = refreshExpiresAt(30);

    await db.refreshToken.create({
      data: {
        userId: tokenRow.userId,
        tokenHash: newHash,
        expiresAt: newExpiresAt,
      },
    });

    const accessToken = await signAccessToken({
      sub: tokenRow.user.id,
      email: tokenRow.user.email,
      role: tokenRow.user.role,
    });

    const res = NextResponse.json({
      ok: true,
      message: "토큰 재발급 완료",
      user: tokenRow.user,
    });

    const isProd = process.env.NODE_ENV === "production";

    res.cookies.set(ACCESS_COOKIE, accessToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
    });

    res.cookies.set(REFRESH_COOKIE, newPlain, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
      expires: newExpiresAt,
    });

    return res;
  } catch (e) {
    console.error("REFRESH ERROR:", e);
    return NextResponse.json(
      { ok: false, message: "서버 오류" },
      { status: 500 }
    );
  }
}
