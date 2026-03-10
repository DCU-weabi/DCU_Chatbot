import { NextResponse } from "next/server";

export type ApiOk<T> = { ok: true } & T;
export type ApiErr = { ok: false; message: string; code?: string };

export function ok<T extends Record<string, unknown>>(data: T, status = 200) {
  return NextResponse.json({ ok: true, ...data } satisfies ApiOk<T>, { status });
}

export function bad(message: string, status = 400, code?: string) {
  return NextResponse.json({ ok: false, message, code } satisfies ApiErr, { status });
}

export function serverError(
  message = "서버 오류가 발생했습니다.",
  code = "SERVER_ERROR"
) {
  return NextResponse.json(
    { ok: false, message, code } satisfies ApiErr,
    { status: 500 }
  );
}