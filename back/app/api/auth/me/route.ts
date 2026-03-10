import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAccessToken } from "@/lib/jwt";

const ACCESS_COOKIE = "access_token";

function getBearer(req: Request) {
  const auth = req.headers.get("authorization") || "";
  return auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
}

export async function GET(req: Request) {
  try {
    const cookieToken = (await cookies()).get(ACCESS_COOKIE)?.value || "";
    const headerToken = getBearer(req);

    // Bearer 우선, 없으면 쿠키
    const token = headerToken || cookieToken;

    if (!token) {
      return NextResponse.json({ ok: false, message: "No token" }, { status: 401 });
    }

    const payload = await verifyAccessToken(token);

    return NextResponse.json({
      ok: true,
      user: {
        id: payload.sub,
        role: payload.role,
        email: payload.email ?? null,
      },
    });
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid token" }, { status: 401 });
  }
}