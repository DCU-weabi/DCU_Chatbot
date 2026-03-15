import { verifyAccessToken } from "@/lib/jwt";
import { bad } from "@/lib/http";
import type { Role } from "@prisma/client";

export type AuthedUser = {
  id: string;
  email?: string;
  role: Extract<Role, "STUDENT" | "GUEST" | "ADMIN">;
};

const ACCESS_COOKIE = "access_token";

function toAuthedRole(
  role: Role | undefined | null
): AuthedUser["role"] | null {
  if (!role) return null;
  return role;
}

function getCookieFromHeader(cookieHeader: string, key: string): string {
  const parts = cookieHeader.split(";").map((s) => s.trim());

  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;

    const k = part.slice(0, eq);
    if (k !== key) continue;

    return decodeURIComponent(part.slice(eq + 1));
  }

  return "";
}

function getAccessToken(req: Request): string {
  // Authorization: Bearer 우선
  const auth = req.headers.get("authorization") || "";
  const bearer = auth.startsWith("Bearer ")
    ? auth.slice(7).trim()
    : "";

  if (bearer) return bearer;

  // Cookie 헤더에서 access_token 파싱
  const cookieHeader = req.headers.get("cookie") || "";
  if (!cookieHeader) return "";

  return getCookieFromHeader(cookieHeader, ACCESS_COOKIE);
}

export async function getUserFromRequest(
  req: Request
): Promise<AuthedUser | null> {
  const token = getAccessToken(req);
  if (!token) return null;

  try {
    const payload = await verifyAccessToken(token);

    const role = toAuthedRole(payload.role as Role | undefined);
    if (!role) return null;

    if (!payload.sub) return null;

    return {
      id: payload.sub,
      email: payload.email,
      role,
    };
  } catch {
    return null;
  }
}

export async function requireUser(req: Request): Promise<
  | { ok: true; user: AuthedUser }
  | { ok: false; response: Response }
> {
  const user = await getUserFromRequest(req);

  if (!user) {
    return {
      ok: false,
      response: bad("인증이 필요합니다.", 401, "UNAUTHORIZED"),
    };
  }

  return { ok: true, user };
}

export async function requireAdmin(req: Request): Promise<
  | { ok: true; user: AuthedUser & { role: "ADMIN" } }
  | { ok: false; response: Response }
> {
  const authed = await requireUser(req);

  if (!authed.ok) {
    return authed;
  }

  if (authed.user.role !== "ADMIN") {
    return {
      ok: false,
      response: bad("관리자 권한이 필요합니다.", 403, "FORBIDDEN"),
    };
  }

  return {
    ok: true,
    user: authed.user as AuthedUser & { role: "ADMIN" },
  };
}
