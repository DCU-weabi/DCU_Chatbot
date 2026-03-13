const BASE_URL = import.meta.env.VITE_BACKEND_URL;

type ChatApiParams = {
 message: string;
  language?: string;
  sessionId?: string;
  chatRoomId?: string;
  files?: File[];
  accessToken?: string;
};

export async function chatApi({
  message,
  language,
  sessionId,
  chatRoomId,
  files = [],
  accessToken,
}: ChatApiParams) {
  const formData = new FormData();
  formData.append("message", message);

  if (language) {
    formData.append("language", language);
  }

  if (sessionId) {
    formData.append("sessionId", sessionId);
  }

  if (chatRoomId) {
    formData.append("chatRoomId", chatRoomId);
  }

  files.forEach((file) => {
    formData.append("files", file);
  });

  const res = await fetch(`${BASE_URL}/api/chat`, {
    method: "POST",
    headers: {
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: formData,
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.message ?? "채팅 요청 실패");
  }

  return data;
}

export async function loginApi(email: string, password: string) {
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.message ?? "로그인 실패");
  }

  return data;
}

export async function guestLoginApi() {
  const res = await fetch(`${BASE_URL}/api/auth/guest`, {
    method: "POST",
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("게스트 로그인 실패");
  }

  return res.json();
}

export async function getMeApi() {
  const res = await fetch(`${BASE_URL}/api/auth/me`, {
    method: "GET",
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("사용자 정보 조회 실패");
  }

  return res.json();
}

export async function logoutApi() {
  const res = await fetch(`${BASE_URL}/api/auth/logout`, {
    method: "POST",
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error("로그아웃 실패");
  }

  return res.json();
}

export async function faqCategoriesApi() {
  const res = await fetch(`${BASE_URL}/api/faq/categories`, {
    method: "GET",
    credentials: "include",
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.message ?? "FAQ 카테고리 조회 실패");
  }

  return data;
}

export async function faqListApi(params: {
  category?: string;
  lang?: string;
  limit?: number;
}) {
  const url = new URL(`${BASE_URL}/api/faq`);

  if (params.category) url.searchParams.set("category", params.category);
  if (params.lang) url.searchParams.set("lang", params.lang);
  if (typeof params.limit === "number") url.searchParams.set("limit", String(params.limit));

  const res = await fetch(url.toString(), {
    method: "GET",
    credentials: "include",
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.message ?? "FAQ 목록 조회 실패");
  }

  return data;
}

export async function faqAnswerApi(params: { question: string; lang?: string }) {
  const res = await fetch(`${BASE_URL}/api/faq/answer`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(params),
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.message ?? "FAQ 답변 조회 실패");
  }

  return data;
}