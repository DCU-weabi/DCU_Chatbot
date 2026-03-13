import crypto from "crypto";

export const REFRESH_COOKIE = "refresh_token";

function getRefreshSecret() {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) throw new Error("JWT_REFRESH_SECRET missing");
  return secret;
}

export function newRefreshTokenPlain() {
  return crypto.randomBytes(48).toString("base64url");
}

export function hashRefreshToken(tokenPlain: string) {
  return crypto
    .createHash("sha256")
    .update(tokenPlain + getRefreshSecret())
    .digest("hex");
}

export function refreshExpiresAt(days = 30) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}