import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  createAdminCategoryApi,
  createAdminFaqApi,
  deleteAdminCategoryApi,
  deleteAdminFaqApi,
  deleteAdminUserApi,
  getAdminCategoriesApi,
  getAdminChatsApi,
  getAdminFaqsApi,
  getAdminOverviewApi,
  getAdminUsersApi,
  updateAdminCategoryApi,
  updateAdminFaqApi,
  updateAdminUserApi,
} from "@/lib/api";
import { useUserStore } from "@/stores/userStore";
import styles from "./AdminPage.module.css";

type AdminStats = {
  totalUsers: number;
  totalStudents: number;
  totalAdmins: number;
  totalChatRooms: number;
  totalMessages: number;
  totalCategories: number;
  totalFaqs: number;
  activeFaqs: number;
};

type AdminCategory = {
  id: string;
  name: string;
  order: number;
  faqCount: number;
};

type AdminFaq = {
  id: string;
  categoryId: string;
  categoryName: string;
  question: string;
  answer: string;
  link: string | null;
  order: number;
  isActive: boolean;
};

type AdminUser = {
  id: string;
  name: string | null;
  email: string;
  college: string | null;
  department: string | null;
  major: string | null;
  totalCredits: number | null;
  majorCredits: number | null;
  totalVolunteerHours: number | null;
  loveSharingVolunteerHours: number | null;
  studentId: string | null;
  role: "GUEST" | "STUDENT" | "ADMIN";
  createdAt: string;
  chatRoomCount: number;
  tokenCount: number;
};

type AdminChat = {
  id: string;
  title: string;
  updatedAt: string;
  ownerEmail: string | null;
  ownerRole: string;
  guestSessionId: string | null;
  messageCount: number;
  previewMessages: Array<{
    id: string;
    sender: string;
    content: string;
    createdAt: string;
  }>;
};

type OverviewResponse = {
  stats: AdminStats;
};

type UsersResponse = {
  users: AdminUser[];
};

type ChatsResponse = {
  chats: AdminChat[];
};

type CategoriesResponse = {
  categories: AdminCategory[];
};

type FaqsResponse = {
  faqs: AdminFaq[];
};

const EMPTY_STATS: AdminStats = {
  totalUsers: 0,
  totalStudents: 0,
  totalAdmins: 0,
  totalChatRooms: 0,
  totalMessages: 0,
  totalCategories: 0,
  totalFaqs: 0,
  activeFaqs: 0,
};

const EMPTY_CATEGORY_FORM = {
  id: "",
  name: "",
  order: "0",
};

const EMPTY_FAQ_FORM = {
  id: "",
  categoryId: "",
  question: "",
  answer: "",
  link: "",
  order: "0",
  isActive: true,
};

const EMPTY_USER_FORM = {
  id: "",
  name: "",
  email: "",
  studentId: "",
  college: "",
  department: "",
  major: "",
  totalCredits: "",
  majorCredits: "",
  totalVolunteerHours: "",
  loveSharingVolunteerHours: "",
  role: "STUDENT" as AdminUser["role"],
};

function matchesChatSearch(chat: AdminChat, query: string) {
  if (!query) return true;

  const targets = [
    chat.title,
    chat.ownerEmail ?? "",
    chat.ownerRole,
    chat.guestSessionId ?? "",
    ...chat.previewMessages.flatMap((message) => [message.sender, message.content]),
  ];

  return targets.some((value) => value.toLowerCase().includes(query));
}

export default function AdminPage() {
  const navigate = useNavigate();
  const { accessToken, userId, logout } = useUserStore();
  const [stats, setStats] = useState<AdminStats>(EMPTY_STATS);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [chats, setChats] = useState<AdminChat[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [faqs, setFaqs] = useState<AdminFaq[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [categoryForm, setCategoryForm] = useState(EMPTY_CATEGORY_FORM);
  const [faqForm, setFaqForm] = useState(EMPTY_FAQ_FORM);
  const [userForm, setUserForm] = useState(EMPTY_USER_FORM);
  const [chatSearch, setChatSearch] = useState("");

  const isEditingCategory = Boolean(categoryForm.id);
  const isEditingFaq = Boolean(faqForm.id);
  const isEditingUser = Boolean(userForm.id);
  const normalizedChatSearch = chatSearch.trim().toLowerCase();
  const filteredChats = chats.filter((chat) => matchesChatSearch(chat, normalizedChatSearch));

  function resetCategoryForm() {
    setCategoryForm(EMPTY_CATEGORY_FORM);
  }

  function resetFaqForm(nextCategoryId?: string) {
    setFaqForm({
      ...EMPTY_FAQ_FORM,
      categoryId: nextCategoryId ?? categories[0]?.id ?? "",
    });
  }

  function resetUserForm() {
    setUserForm(EMPTY_USER_FORM);
  }

  async function loadAdminData() {
    if (!accessToken) return;

    setLoading(true);
    setError(null);

    try {
      const [overview, userData, chatData, categoryData, faqData] =
        (await Promise.all([
          getAdminOverviewApi(accessToken),
          getAdminUsersApi(accessToken),
          getAdminChatsApi(accessToken),
          getAdminCategoriesApi(accessToken),
          getAdminFaqsApi(accessToken),
        ])) as [
          OverviewResponse,
          UsersResponse,
          ChatsResponse,
          CategoriesResponse,
          FaqsResponse,
        ];

      setStats(overview.stats);
      setUsers(userData.users);
      setChats(chatData.chats);
      setCategories(categoryData.categories);
      setFaqs(faqData.faqs);
      setFaqForm((prev) => ({
        ...prev,
        categoryId: prev.categoryId || categoryData.categories[0]?.id || "",
      }));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "관리자 데이터를 불러오지 못했습니다.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAdminData();
  }, [accessToken]);

  async function handleCategorySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken) return;

    const name = categoryForm.name.trim();
    if (!name) {
      setError("카테고리 이름을 입력해 주세요.");
      setSuccess(null);
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const payload = {
        name,
        order: Number(categoryForm.order) || 0,
      };

      if (categoryForm.id) {
        await updateAdminCategoryApi(categoryForm.id, payload, accessToken);
        setSuccess("카테고리를 수정했습니다.");
      } else {
        await createAdminCategoryApi(payload, accessToken);
        setSuccess("카테고리를 추가했습니다.");
      }

      resetCategoryForm();
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "카테고리 저장에 실패했습니다.");
    } finally {
      setSaving(false);
    }
  }

  async function handleFaqSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken) return;

    const categoryId = faqForm.categoryId.trim();
    const question = faqForm.question.trim();
    const answer = faqForm.answer.trim();

    if (!categoryId) {
      setError("FAQ 카테고리를 선택해 주세요.");
      setSuccess(null);
      return;
    }

    if (!question || !answer) {
      setError("질문과 답변을 모두 입력해 주세요.");
      setSuccess(null);
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const payload = {
        categoryId,
        question,
        answer,
        link: faqForm.link.trim() || null,
        order: Number(faqForm.order) || 0,
        isActive: faqForm.isActive,
      };

      if (faqForm.id) {
        await updateAdminFaqApi(faqForm.id, payload, accessToken);
        setSuccess("FAQ를 수정했습니다.");
      } else {
        await createAdminFaqApi(payload, accessToken);
        setSuccess("FAQ를 추가했습니다.");
      }

      resetFaqForm(categoryId);
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "FAQ 저장에 실패했습니다.");
    } finally {
      setSaving(false);
    }
  }

  async function handleUserSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accessToken || !userForm.id) return;

    if (!userForm.name.trim() || !userForm.email.trim()) {
      setError("이름과 이메일은 필수입니다.");
      setSuccess(null);
      return;
    }

    if (userForm.studentId && !/^\d{8}$/.test(userForm.studentId)) {
      setError("학번은 숫자 8자리여야 합니다.");
      setSuccess(null);
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      await updateAdminUserApi(
        userForm.id,
        {
          name: userForm.name.trim(),
          email: userForm.email.trim().toLowerCase(),
          studentId: userForm.studentId.trim(),
          college: userForm.college.trim(),
          department: userForm.department.trim(),
          major: userForm.major.trim(),
          totalCredits: Number(userForm.totalCredits) || 0,
          majorCredits: Number(userForm.majorCredits) || 0,
          totalVolunteerHours: Number(userForm.totalVolunteerHours) || 0,
          loveSharingVolunteerHours: Number(userForm.loveSharingVolunteerHours) || 0,
          role: userForm.role,
        },
        accessToken
      );

      setSuccess("사용자 정보를 수정했습니다.");
      resetUserForm();
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "사용자 수정에 실패했습니다.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCategoryDelete(id: string) {
    if (!accessToken) return;
    if (!window.confirm("이 카테고리를 삭제할까요? 연결된 FAQ도 함께 삭제됩니다.")) {
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      await deleteAdminCategoryApi(id, accessToken);
      if (categoryForm.id === id) {
        resetCategoryForm();
      }
      if (faqForm.categoryId === id) {
        resetFaqForm();
      }
      setSuccess("카테고리를 삭제했습니다.");
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "카테고리 삭제에 실패했습니다.");
    }
  }

  async function handleFaqDelete(id: string) {
    if (!accessToken) return;
    if (!window.confirm("이 FAQ를 삭제할까요?")) return;

    setError(null);
    setSuccess(null);

    try {
      await deleteAdminFaqApi(id, accessToken);
      if (faqForm.id === id) {
        resetFaqForm();
      }
      setSuccess("FAQ를 삭제했습니다.");
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "FAQ 삭제에 실패했습니다.");
    }
  }

  async function handleUserDelete(id: string) {
    if (!accessToken) return;
    if (!window.confirm("이 사용자를 삭제할까요? 관련 토큰과 채팅 연결에 영향이 있을 수 있습니다.")) {
      return;
    }

    setError(null);
    setSuccess(null);

    try {
      await deleteAdminUserApi(id, accessToken);
      if (userForm.id === id) {
        resetUserForm();
      }
      setSuccess("사용자를 삭제했습니다.");
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "사용자 삭제에 실패했습니다.");
    }
  }

  function startUserEdit(user: AdminUser) {
    setUserForm({
      id: user.id,
      name: user.name ?? "",
      email: user.email,
      studentId: user.studentId ?? "",
      college: user.college ?? "",
      department: user.department ?? "",
      major: user.major ?? "",
      totalCredits: user.totalCredits?.toString() ?? "",
      majorCredits: user.majorCredits?.toString() ?? "",
      totalVolunteerHours: user.totalVolunteerHours?.toString() ?? "",
      loveSharingVolunteerHours: user.loveSharingVolunteerHours?.toString() ?? "",
      role: user.role,
    });
  }

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.hero}>
          <div>
            <p className={styles.eyebrow}>DCU Admin Console</p>
            <h1>관리자 운영 페이지</h1>
            <p className={styles.heroText}>
              사용자, FAQ, 카테고리, 최근 채팅 흐름을 한 화면에서 관리할 수 있습니다.
            </p>
          </div>
          <div className={styles.heroActions}>
            <button className={styles.secondaryButton} onClick={() => navigate("/")}>
              홈으로
            </button>
            <button
              className={styles.primaryButton}
              onClick={() => {
                logout();
                navigate("/login");
              }}
            >
              로그아웃
            </button>
          </div>
        </header>

        {error && <div className={styles.errorBox}>{error}</div>}
        {success && <div className={styles.successBox}>{success}</div>}

        <section className={styles.statsGrid}>
          <article className={styles.statCard}>
            <span>전체 사용자</span>
            <strong>{stats.totalUsers}</strong>
            <small>학생 {stats.totalStudents} / 관리자 {stats.totalAdmins}</small>
          </article>
          <article className={styles.statCard}>
            <span>채팅방</span>
            <strong>{stats.totalChatRooms}</strong>
            <small>누적 메시지 {stats.totalMessages}</small>
          </article>
          <article className={styles.statCard}>
            <span>FAQ 카테고리</span>
            <strong>{stats.totalCategories}</strong>
            <small>전체 FAQ {stats.totalFaqs}</small>
          </article>
          <article className={styles.statCard}>
            <span>활성 FAQ</span>
            <strong>{stats.activeFaqs}</strong>
            <small>현재 노출 중인 항목</small>
          </article>
        </section>

        <section className={`${styles.grid} ${styles.managementGrid}`}>
          <article className={`${styles.panel} ${styles.dashboardPanel} ${styles.managementPanel}`}>
            <div className={styles.panelHeader}>
              <h2>카테고리 관리</h2>
              <div className={styles.headerActions}>
                {isEditingCategory && (
                  <button className={styles.textButton} onClick={resetCategoryForm} type="button">
                    편집 취소
                  </button>
                )}
                <button className={styles.textButton} onClick={resetCategoryForm} type="button">
                  새로 작성
                </button>
              </div>
            </div>
            <form className={styles.form} onSubmit={handleCategorySubmit}>
              <input
                value={categoryForm.name}
                onChange={(event) =>
                  setCategoryForm((prev) => ({ ...prev, name: event.target.value }))
                }
                placeholder="카테고리 이름"
              />
              <input
                type="number"
                value={categoryForm.order}
                onChange={(event) =>
                  setCategoryForm((prev) => ({ ...prev, order: event.target.value }))
                }
                placeholder="정렬 순서"
              />
              <button className={styles.primaryButton} disabled={saving}>
                {isEditingCategory ? "카테고리 수정" : "카테고리 추가"}
              </button>
            </form>
            <div className={`${styles.list} ${styles.categoryList}`}>
              {!loading && categories.length === 0 && (
                <div className={styles.emptyState}>등록된 카테고리가 없습니다.</div>
              )}
              {categories.map((category) => (
                <div key={category.id} className={styles.listRow}>
                  <div>
                    <strong>{category.name}</strong>
                    <p>정렬 {category.order} / FAQ {category.faqCount}개</p>
                  </div>
                  <div className={styles.rowActions}>
                    <button
                      className={styles.textButton}
                      onClick={() =>
                        setCategoryForm({
                          id: category.id,
                          name: category.name,
                          order: String(category.order),
                        })
                      }
                      type="button"
                    >
                      수정
                    </button>
                    <button
                      className={styles.dangerButton}
                      onClick={() => handleCategoryDelete(category.id)}
                      type="button"
                    >
                      삭제
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className={`${styles.panel} ${styles.dashboardPanel} ${styles.managementPanel}`}>
            <div className={styles.panelHeader}>
              <h2>FAQ 관리</h2>
              <div className={styles.headerActions}>
                {isEditingFaq && (
                  <button className={styles.textButton} onClick={() => resetFaqForm()} type="button">
                    편집 취소
                  </button>
                )}
                <button className={styles.textButton} onClick={() => resetFaqForm()} type="button">
                  새로 작성
                </button>
              </div>
            </div>
            <form className={styles.form} onSubmit={handleFaqSubmit}>
              <select
                value={faqForm.categoryId}
                onChange={(event) =>
                  setFaqForm((prev) => ({ ...prev, categoryId: event.target.value }))
                }
              >
                <option value="">카테고리 선택</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <input
                value={faqForm.question}
                onChange={(event) =>
                  setFaqForm((prev) => ({ ...prev, question: event.target.value }))
                }
                placeholder="질문"
              />
              <textarea
                rows={4}
                value={faqForm.answer}
                onChange={(event) =>
                  setFaqForm((prev) => ({ ...prev, answer: event.target.value }))
                }
                placeholder="답변"
              />
              <input
                value={faqForm.link}
                onChange={(event) =>
                  setFaqForm((prev) => ({ ...prev, link: event.target.value }))
                }
                placeholder="Link"
              />
              <div className={styles.inlineFields}>
                <input
                  type="number"
                  value={faqForm.order}
                  onChange={(event) =>
                    setFaqForm((prev) => ({ ...prev, order: event.target.value }))
                  }
                  placeholder="정렬 순서"
                />
                <label className={styles.checkbox}>
                  <input
                    type="checkbox"
                    checked={faqForm.isActive}
                    onChange={(event) =>
                      setFaqForm((prev) => ({ ...prev, isActive: event.target.checked }))
                    }
                  />
                  활성 상태
                </label>
              </div>
              <button className={styles.primaryButton} disabled={saving || categories.length === 0}>
                {isEditingFaq ? "FAQ 수정" : "FAQ 추가"}
              </button>
            </form>
            <div className={`${styles.list} ${styles.faqList}`}>
              {!loading && faqs.length === 0 && (
                <div className={styles.emptyState}>등록된 FAQ가 없습니다.</div>
              )}
              {faqs.map((faq) => (
                <div key={faq.id} className={styles.listRowWide}>
                  <div>
                    <strong>{faq.question}</strong>
                    <p>
                      {faq.categoryName} / 정렬 {faq.order} / {faq.isActive ? "활성" : "비활성"}
                    </p>
                  </div>
                  <div className={styles.rowActions}>
                    <button
                      className={styles.textButton}
                      onClick={() =>
                        setFaqForm({
                          id: faq.id,
                          categoryId: faq.categoryId,
                          question: faq.question,
                          answer: faq.answer,
                          link: faq.link ?? "",
                          order: String(faq.order),
                          isActive: faq.isActive,
                        })
                      }
                      type="button"
                    >
                      수정
                    </button>
                    <button
                      className={styles.dangerButton}
                      onClick={() => handleFaqDelete(faq.id)}
                      type="button"
                    >
                      삭제
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </article>
        </section>

        <section className={`${styles.grid} ${styles.activityGrid}`}>
          <article className={`${styles.panel} ${styles.dashboardPanel} ${styles.activityPanel}`}>
            <div className={styles.panelHeader}>
              <h2>사용자 관리</h2>
              <div className={styles.headerActions}>
                {isEditingUser && (
                  <button className={styles.textButton} onClick={resetUserForm} type="button">
                    편집 취소
                  </button>
                )}
                <button className={styles.textButton} onClick={loadAdminData} type="button">
                  새로고침
                </button>
              </div>
            </div>

            <form className={styles.form} onSubmit={handleUserSubmit}>
              <input
                value={userForm.name}
                onChange={(event) =>
                  setUserForm((prev) => ({ ...prev, name: event.target.value }))
                }
                placeholder="이름"
                disabled={!isEditingUser}
              />
              <input
                value={userForm.email}
                onChange={(event) =>
                  setUserForm((prev) => ({ ...prev, email: event.target.value }))
                }
                placeholder="이메일"
                disabled={!isEditingUser}
              />
              <div className={styles.inlineFieldsWide}>
                <input
                  value={userForm.studentId}
                  onChange={(event) =>
                    setUserForm((prev) => ({
                      ...prev,
                      studentId: event.target.value.replace(/\D/g, "").slice(0, 8),
                    }))
                  }
                  placeholder="학번"
                  disabled={!isEditingUser}
                />
                <select
                  value={userForm.role}
                  onChange={(event) =>
                    setUserForm((prev) => ({
                      ...prev,
                      role: event.target.value as AdminUser["role"],
                    }))
                  }
                  disabled={!isEditingUser}
                >
                  <option value="STUDENT">STUDENT</option>
                  <option value="ADMIN">ADMIN</option>
                  <option value="GUEST">GUEST</option>
                </select>
              </div>
              <input
                value={userForm.college}
                onChange={(event) =>
                  setUserForm((prev) => ({ ...prev, college: event.target.value }))
                }
                placeholder="대학"
                disabled={!isEditingUser}
              />
              <div className={styles.inlineFieldsWide}>
                <input
                  value={userForm.department}
                  onChange={(event) =>
                    setUserForm((prev) => ({ ...prev, department: event.target.value }))
                  }
                  placeholder="학과"
                  disabled={!isEditingUser}
                />
                <input
                  value={userForm.major}
                  onChange={(event) =>
                    setUserForm((prev) => ({ ...prev, major: event.target.value }))
                  }
                  placeholder="전공"
                  disabled={!isEditingUser}
                />
              </div>
              <div className={styles.inlineFieldsWide}>
                <input
                  type="number"
                  min="0"
                  value={userForm.totalCredits}
                  onChange={(event) =>
                    setUserForm((prev) => ({ ...prev, totalCredits: event.target.value }))
                  }
                  placeholder="전체 학점"
                  disabled={!isEditingUser}
                />
                <input
                  type="number"
                  min="0"
                  value={userForm.majorCredits}
                  onChange={(event) =>
                    setUserForm((prev) => ({ ...prev, majorCredits: event.target.value }))
                  }
                  placeholder="전공 학점"
                  disabled={!isEditingUser}
                />
              </div>
              <div className={styles.inlineFieldsWide}>
                <input
                  type="number"
                  min="0"
                  value={userForm.totalVolunteerHours}
                  onChange={(event) =>
                    setUserForm((prev) => ({
                      ...prev,
                      totalVolunteerHours: event.target.value,
                    }))
                  }
                  placeholder="총 봉사시간"
                  disabled={!isEditingUser}
                />
                <input
                  type="number"
                  min="0"
                  value={userForm.loveSharingVolunteerHours}
                  onChange={(event) =>
                    setUserForm((prev) => ({
                      ...prev,
                      loveSharingVolunteerHours: event.target.value,
                    }))
                  }
                  placeholder="사랑나눔봉사시간"
                  disabled={!isEditingUser}
                />
              </div>
              <button className={styles.primaryButton} disabled={saving || !isEditingUser}>
                사용자 정보 저장
              </button>
            </form>

            <div className={styles.userList}>
              {users.map((user) => (
                <div key={user.id} className={styles.userCard}>
                  <div className={styles.userHeader}>
                    <div>
                      <strong>{user.name || "(이름 없음)"}</strong>
                      <p>{user.email}</p>
                    </div>
                    <span className={styles.userRole}>{user.role}</span>
                  </div>
                  <div className={styles.userMeta}>
                    <span>학번 {user.studentId ?? "-"}</span>
                    <span>대학 {user.college ?? "-"}</span>
                    <span>학과 {user.department ?? "-"}</span>
                    <span>전공 {user.major ?? "-"}</span>
                    <span>채팅 {user.chatRoomCount}</span>
                    <span>토큰 {user.tokenCount}</span>
                    <span>가입 {new Date(user.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className={styles.rowActions}>
                    <button
                      className={styles.textButton}
                      onClick={() => startUserEdit(user)}
                      type="button"
                    >
                      수정
                    </button>
                    <button
                      className={styles.dangerButton}
                      onClick={() => handleUserDelete(user.id)}
                      type="button"
                      disabled={user.id === userId}
                    >
                      삭제
                    </button>
                  </div>
                </div>
              ))}
              {!loading && users.length === 0 && (
                <div className={styles.emptyState}>등록된 사용자가 없습니다.</div>
              )}
            </div>
          </article>

          <article className={`${styles.panel} ${styles.dashboardPanel} ${styles.activityPanel}`}>
            <div className={styles.panelHeader}>
              <h2>최근 채팅 내역</h2>
              <div className={styles.chatTools}>
                <span className={styles.muted}>최신 30개</span>
                <input
                  className={styles.searchInput}
                  value={chatSearch}
                  onChange={(event) => setChatSearch(event.target.value)}
                  placeholder="채팅 검색"
                  type="search"
                />
              </div>
            </div>
            <div className={styles.chatList}>
              {filteredChats.map((chat) => (
                <div key={chat.id} className={styles.chatCard}>
                  <div className={styles.chatTop}>
                    <strong>{chat.title}</strong>
                    <span>{new Date(chat.updatedAt).toLocaleString()}</span>
                  </div>
                  <p>
                    {chat.ownerEmail ?? "Guest"} / {chat.ownerRole} / 메시지 {chat.messageCount}
                  </p>
                  {chat.previewMessages.map((message) => (
                    <div key={message.id} className={styles.previewLine}>
                      <span>{message.sender}</span>
                      <span>{message.content}</span>
                    </div>
                  ))}
                </div>
              ))}
              {!loading && chats.length > 0 && filteredChats.length === 0 && (
                <div className={styles.emptyState}>검색 결과가 없습니다.</div>
              )}
              {!loading && chats.length === 0 && (
                <div className={styles.emptyState}>최근 채팅 내역이 없습니다.</div>
              )}
            </div>
          </article>
        </section>
      </div>
    </div>
  );
}
