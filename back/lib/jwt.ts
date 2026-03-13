import { SignJWT, jwtVerify, JWTPayload } from "jose";

const enc = new TextEncoder();

function getAccessSecret() {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) throw new Error("JWT_ACCESS_SECRET missing");
  return enc.encode(secret);
}

function getRefreshSecret() {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) throw new Error("JWT_REFRESH_SECRET missing");
  return enc.encode(secret);
}

export type JwtRole = "GUEST" | "STUDENT" | "ADMIN";

export type AccessPayload =
  | { sub: string; role: "GUEST" }
  | { sub: string; role: "STUDENT" | "ADMIN"; email: string };

export type VerifiedAccess = {
  sub: string;
  role: JwtRole;
  email?: string;
  iat?: number;
  exp?: number;
};

function isRole(x: unknown): x is JwtRole {
  return x === "GUEST" || x === "STUDENT" || x === "ADMIN";
}

export async function signAccessToken(payload: AccessPayload) {
  const claims: Record<string, unknown> = { role: payload.role };
  if ("email" in payload) claims.email = payload.email;

  return await new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(getAccessSecret());
}

export async function verifyAccessToken(token: string): Promise<VerifiedAccess> {
  const { payload } = await jwtVerify(token, getAccessSecret());

  const sub = payload.sub;
  const role = (payload as JWTPayload & { role?: unknown }).role;
  const email = (payload as JWTPayload & { email?: unknown }).email;

  if (typeof sub !== "string") {
    throw new Error("Invalid access token: sub");
  }

  if (!isRole(role)) {
    throw new Error("Invalid access token: role");
  }

  if ((role === "STUDENT" || role === "ADMIN") && typeof email !== "string") {
    throw new Error("Invalid access token: email required");
  }

  return {
    sub,
    role,
    email: typeof email === "string" ? email : undefined,
    iat: typeof payload.iat === "number" ? payload.iat : undefined,
    exp: typeof payload.exp === "number" ? payload.exp : undefined,
  };
}

export async function signRefreshToken(sub: string) {
  return await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(sub)
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getRefreshSecret());
}

export async function verifyRefreshToken(
  token: string
): Promise<{ sub: string; iat?: number; exp?: number }> {
  const { payload } = await jwtVerify(token, getRefreshSecret());

  if (typeof payload.sub !== "string") {
    throw new Error("Invalid refresh token: sub");
  }

  return {
    sub: payload.sub,
    iat: typeof payload.iat === "number" ? payload.iat : undefined,
    exp: typeof payload.exp === "number" ? payload.exp : undefined,
  };
}