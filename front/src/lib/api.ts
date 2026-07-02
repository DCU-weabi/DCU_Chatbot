const BASE_URL = import.meta.env.VITE_BACKEND_URL;

async function refreshAuthSession() {
  const res = await fetch(`${BASE_URL}/api/auth/refresh`, {
    method: "POST",
    credentials: "include",
  });

  return res.ok;
}

export async function authFetch(input: string, init: RequestInit = {}, allowRefresh = true) {
  const response = await fetch(input, {
    ...init,
    credentials: "include",
  });

  if (response.status !== 401 || !allowRefresh) {
    return response;
  }

  const refreshed = await refreshAuthSession();
  if (!refreshed) {
    return response;
  }

  return fetch(input, {
    ...init,
    credentials: "include",
  });
}

type ChatApiParams = {
  message: string;
  language?: string;
  sessionId?: string;
  chatRoomId?: string;
  files?: File[];
  accessToken?: string;
  seedMessages?: Array<{
    role: "user" | "chatbot";
    content: string;
    link?: string | null;
  }>;
};

export async function chatApi({
  message,
  language,
  sessionId,
  chatRoomId,
  files = [],
  seedMessages = [],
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

  if (seedMessages.length > 0) {
    formData.append("seedMessages", JSON.stringify(seedMessages));
  }

  files.forEach((file) => {
    formData.append("files", file);
  });

  const res = await authFetch(`${BASE_URL}/api/chat`, {
    method: "POST",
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
  const res = await authFetch(`${BASE_URL}/api/auth/me`, {
    method: "GET",
  });

  if (!res.ok) {
    throw new Error("사용자 정보 조회 실패");
  }

  return res.json();
}

export async function updateMyPageMetricsApi(body: {
  totalCredits?: number;
  majorCredits?: number;
  totalVolunteerHours?: number;
  loveSharingVolunteerHours?: number;
}) {
  const res = await authFetch(`${BASE_URL}/api/auth/me`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.message ?? "내 정보 수정에 실패했습니다.");
  }

  return data;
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

export async function faqCategoriesApi(params?: { lang?: string }) {
  const url = new URL(`${BASE_URL}/api/faq/categories`);
  if (params?.lang) url.searchParams.set("lang", params.lang);

  const res = await fetch(url.toString(), {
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
  categoryId?: string;
  lang?: string;
  limit?: number;
}) {
  const url = new URL(`${BASE_URL}/api/faq`);

  if (params.category) url.searchParams.set("category", params.category);
  if (params.categoryId) url.searchParams.set("categoryId", params.categoryId);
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

export async function faqAnswerApi(params: { faqId?: string; question?: string; lang?: string }) {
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

export async function sendCodeApi(email: string) {
  const res = await fetch(`${BASE_URL}/api/auth/send-code`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ email }),
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.message ?? "인증 코드 발송에 실패했습니다.");
  }

  return data;
}

export async function verifyCodeApi(email: string, code: string) {
  const res = await fetch(`${BASE_URL}/api/auth/verify-code`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ email, code }),
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.message ?? "인증 코드 확인에 실패했습니다.");
  }

  return data;
}

export async function signupApi(params: {
  name: string;
  email: string;
  college: string;
  department: string;
  major?: string;
  password: string;
  studentId?: string;
}) {
  const res = await fetch(`${BASE_URL}/api/auth/signup`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(params),
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.message ?? "회원가입에 실패했습니다.");
  }

  return data;
}

async function adminRequest<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string | null,
): Promise<T> {
  void accessToken;

  const res = await authFetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(data?.message ?? "관리자 요청에 실패했습니다.");
  }

  return data as T;
}

export function getAdminOverviewApi(accessToken?: string | null) {
  return adminRequest("/api/admin/overview", { method: "GET" }, accessToken);
}

export function getAdminUsersApi(accessToken?: string | null) {
  return adminRequest("/api/admin/users", { method: "GET" }, accessToken);
}

export function updateAdminUserApi(
  id: string,
  body: {
    name: string;
    email: string;
    studentId: string;
    college?: string;
    department?: string;
    major?: string;
    totalCredits?: number;
    majorCredits?: number;
    totalVolunteerHours?: number;
    loveSharingVolunteerHours?: number;
    role: "GUEST" | "STUDENT" | "ADMIN";
  },
  accessToken?: string | null,
) {
  return adminRequest(
    `/api/admin/users/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
    },
    accessToken,
  );
}

export function deleteAdminUserApi(id: string, accessToken?: string | null) {
  return adminRequest(
    `/api/admin/users/${id}`,
    {
      method: "DELETE",
    },
    accessToken,
  );
}

export function getAdminChatsApi(accessToken?: string | null) {
  return adminRequest("/api/admin/chats", { method: "GET" }, accessToken);
}

export function getAdminCategoriesApi(accessToken?: string | null) {
  return adminRequest("/api/admin/categories", { method: "GET" }, accessToken);
}

export function createAdminCategoryApi(
  body: { name: string; order: number },
  accessToken?: string | null,
) {
  return adminRequest(
    "/api/admin/categories",
    {
      method: "POST",
      body: JSON.stringify(body),
    },
    accessToken,
  );
}

export function updateAdminCategoryApi(
  id: string,
  body: { name: string; order: number },
  accessToken?: string | null,
) {
  return adminRequest(
    `/api/admin/categories/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
    },
    accessToken,
  );
}

export function deleteAdminCategoryApi(id: string, accessToken?: string | null) {
  return adminRequest(
    `/api/admin/categories/${id}`,
    {
      method: "DELETE",
    },
    accessToken,
  );
}

export function getAdminFaqsApi(accessToken?: string | null) {
  return adminRequest("/api/admin/faqs", { method: "GET" }, accessToken);
}

export function createAdminFaqApi(
  body: {
    categoryId: string;
    question: string;
    answer: string;
    link?: string | null;
    order: number;
    isActive: boolean;
  },
  accessToken?: string | null,
) {
  return adminRequest(
    "/api/admin/faqs",
    {
      method: "POST",
      body: JSON.stringify(body),
    },
    accessToken,
  );
}

export function updateAdminFaqApi(
  id: string,
  body: {
    categoryId: string;
    question: string;
    answer: string;
    link?: string | null;
    order: number;
    isActive: boolean;
  },
  accessToken?: string | null,
) {
  return adminRequest(
    `/api/admin/faqs/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
    },
    accessToken,
  );
}

export function deleteAdminFaqApi(id: string, accessToken?: string | null) {
  return adminRequest(
    `/api/admin/faqs/${id}`,
    {
      method: "DELETE",
    },
    accessToken,
  );
}
