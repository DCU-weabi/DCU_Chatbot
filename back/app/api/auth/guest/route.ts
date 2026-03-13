import { NextResponse } from "next/server";
import { signAccessToken, signRefreshToken } from "@/lib/jwt";
import { setAuthCookies } from "@/lib/cookies";
import { randomUUID } from "crypto";

export async function POST() {
  const guestId = `guest_${randomUUID()}`;

  const access = await signAccessToken({ sub: guestId, role: "GUEST" });
  const refresh = await signRefreshToken(guestId);

  const res = NextResponse.json({ ok: true, role: "GUEST" });

  setAuthCookies(res, access, refresh);

  return res;
}