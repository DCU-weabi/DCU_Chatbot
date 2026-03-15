import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyAccessToken } from "@/lib/jwt";
import { db } from "@/lib/db";

const ACCESS_COOKIE = "access_token";
const FRONT_ORIGIN = "http://localhost:5173";

function withCors(res: NextResponse) {
  res.headers.set("Access-Control-Allow-Origin", FRONT_ORIGIN);
  res.headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.headers.set("Access-Control-Allow-Credentials", "true");
  return res;
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": FRONT_ORIGIN,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Credentials": "true",
    },
  });
}

function getBearer(req: Request) {
  const auth = req.headers.get("authorization") || "";
  return auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
}

export async function GET(req: Request) {
  try {
    const cookieToken = (await cookies()).get(ACCESS_COOKIE)?.value || "";
    const headerToken = getBearer(req);
    const token = headerToken || cookieToken;

    if (!token) {
      return withCors(
        NextResponse.json({ ok: false, message: "No token" }, { status: 401 })
      );
    }

    const payload = await verifyAccessToken(token);
    const user = await db.user.findUnique({
      where: { id: payload.sub },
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
    });

    if (!user) {
      return withCors(
        NextResponse.json({ ok: false, message: "User not found" }, { status: 404 })
      );
    }

    return withCors(NextResponse.json({ ok: true, user }));
  } catch {
    return withCors(
      NextResponse.json({ ok: false, message: "Invalid token" }, { status: 401 })
    );
  }
}
