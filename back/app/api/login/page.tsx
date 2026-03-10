// app/login/page.tsx
"use client";

import { useState } from "react";

type JsonValue =
  | string
  | number
  | boolean
  | null
  | { [key: string]: JsonValue }
  | JsonValue[];

type ApiResult = {
  status: number;
  ok: boolean;
  json: JsonValue;
};

type LoginResponse = {
  ok?: boolean;
  accessToken?: string;
  user?: { id: string; email: string; role: string; studentId: string | null };
  message?: string;
};

type RefreshResponse = {
  ok?: boolean;
  accessToken?: string;
  user?: { id: string; email: string; role: string; studentId: string | null };
  message?: string;
};

export default function LoginPage() {
  const [email, setEmail] = useState("lnag123@naver.com");
  const [password, setPassword] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [result, setResult] = useState<ApiResult | null>(null);
  const [loading, setLoading] = useState(false);

  async function callApi(path: string, init?: RequestInit) {
    const res = await fetch(path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers || {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      credentials: "include",
    });

    const text = await res.text();

    let json: JsonValue = null;
    try {
      json = JSON.parse(text) as JsonValue;
    } catch {
      json = { raw: text } as unknown as JsonValue;
    }

    setResult({ status: res.status, ok: res.ok, json });
    return { res, json };
  }

  async function onLogin() {
    setLoading(true);
    try {
      const { json } = await callApi("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      const parsed = json as unknown as LoginResponse;
      if (typeof parsed.accessToken === "string") setAccessToken(parsed.accessToken);
    } finally {
      setLoading(false);
    }
  }

  async function onMe() {
    setLoading(true);
    try {
      await callApi("/api/auth/me", { method: "GET" });
    } finally {
      setLoading(false);
    }
  }

  async function onRefresh() {
    setLoading(true);
    try {
      const { json } = await callApi("/api/auth/refresh", { method: "POST" });
      const parsed = json as unknown as RefreshResponse;
      if (typeof parsed.accessToken === "string") setAccessToken(parsed.accessToken);
    } finally {
      setLoading(false);
    }
  }

  async function onLogout() {
    setLoading(true);
    try {
      await callApi("/api/auth/logout", { method: "POST" });
      setAccessToken("");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 520, margin: "40px auto", padding: 16, fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>임시 로그인 테스트</h1>

      <label style={{ display: "block", marginBottom: 8 }}>
        이메일
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ width: "100%", padding: 10, marginTop: 6, border: "1px solid #ccc", borderRadius: 8 }}
          placeholder="email@example.com"
        />
      </label>

      <label style={{ display: "block", marginBottom: 12 }}>
        비밀번호
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ width: "100%", padding: 10, marginTop: 6, border: "1px solid #ccc", borderRadius: 8 }}
          placeholder="password"
        />
      </label>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        <button onClick={onLogin} disabled={loading} style={btnStyle}>
          로그인 (POST /api/auth/login)
        </button>
        <button onClick={onMe} disabled={loading} style={btnStyle}>
          내정보 (GET /api/auth/me)
        </button>
        <button onClick={onRefresh} disabled={loading} style={btnStyle}>
          재발급 (POST /api/auth/refresh)
        </button>
        <button onClick={onLogout} disabled={loading} style={btnStyle}>
          로그아웃 (POST /api/auth/logout)
        </button>
      </div>

      <div style={{ marginBottom: 10 }}>
        <div style={{ fontSize: 13, color: "#555" }}>현재 accessToken</div>
        <textarea
          value={accessToken}
          onChange={(e) => setAccessToken(e.target.value)}
          rows={3}
          style={{ width: "100%", padding: 10, border: "1px solid #ccc", borderRadius: 8 }}
          placeholder="로그인 성공 시 자동으로 채워짐"
        />
      </div>

      <div style={{ fontSize: 13, color: "#555", marginBottom: 6 }}>결과</div>
      <pre style={{ background: "#f6f6f6", padding: 12, borderRadius: 8, overflowX: "auto" }}>
        {result ? JSON.stringify(result, null, 2) : "아직 호출한 API가 없습니다."}
      </pre>
    </main>
  );
}

const btnStyle: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 10,
  border: "1px solid #ccc",
  background: "white",
  cursor: "pointer",
};