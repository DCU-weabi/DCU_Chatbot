import bcrypt from "bcryptjs";

export async function hashText(text: string) {
  return bcrypt.hash(text, 12);
}

export async function verifyHash(text: string, hash: string) {
  return bcrypt.compare(text, hash);
}

export function random6Digits() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}