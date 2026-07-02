import { useEffect, useState } from "react";
import { FaPen } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { getMeApi, updateMyPageMetricsApi } from "@/lib/api";
import { useUserStore } from "@/stores/userStore";
import { useChatStore } from "@/stores/chatStore";
import styles from "./MyPage.module.css";

type MeResponse = {
  user?: {
    id: string;
    email: string;
    name: string | null;
    college: string | null;
    department: string | null;
    major: string | null;
    totalCredits: number | null;
    majorCredits: number | null;
    totalVolunteerHours: number | null;
    loveSharingVolunteerHours: number | null;
    role: "GUEST" | "STUDENT" | "ADMIN";
    studentId: string | null;
  };
};

type EditableField =
  | "totalCredits"
  | "majorCredits"
  | "totalVolunteerHours"
  | "loveSharingVolunteerHours";

const TOTAL_CREDITS_TARGET = 130;
const MAJOR_CREDITS_TARGET = 72;
const TOTAL_VOLUNTEER_HOURS_TARGET = 32;
const LOVE_SHARING_VOLUNTEER_HOURS_TARGET = 12;

function formatProgress(value: number | null | undefined, total: number, unit: string) {
  return `${value ?? "-"} / ${total}${unit}`;
}

function getProgressPercent(value: number | null | undefined, total: number) {
  if (value == null || total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((value / total) * 100)));
}

function formatField(value: string | null | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : "-";
}

function toDraftValue(value: number | null | undefined) {
  return value == null ? "" : String(value);
}

export default function MyPage() {
  const navigate = useNavigate();
  const { role, logout } = useUserStore();
  const { resetToGuestMode, hydrateGuestChats } = useChatStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<MeResponse["user"] | null>(null);
  const [editingField, setEditingField] = useState<EditableField | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null,
  );
  const [drafts, setDrafts] = useState<Record<EditableField, string>>({
    totalCredits: "",
    majorCredits: "",
    totalVolunteerHours: "",
    loveSharingVolunteerHours: "",
  });

  useEffect(() => {
    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, []);

  useEffect(() => {
    async function loadUser() {
      try {
        setLoading(true);
        setError(null);
        const data = (await getMeApi()) as MeResponse;
        const nextUser = data.user ?? null;
        setUser(nextUser);
        setDrafts({
          totalCredits: toDraftValue(nextUser?.totalCredits),
          majorCredits: toDraftValue(nextUser?.majorCredits),
          totalVolunteerHours: toDraftValue(nextUser?.totalVolunteerHours),
          loveSharingVolunteerHours: toDraftValue(nextUser?.loveSharingVolunteerHours),
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "회원 정보를 불러오지 못했습니다.");
      } finally {
        setLoading(false);
      }
    }

    void loadUser();
  }, []);

  const displayName = user?.name?.trim() || user?.email || "사용자";
  const roleLabel =
    user?.role === "ADMIN" ? "관리자" : user?.role === "STUDENT" ? "학생" : "게스트";

  const totalCreditsPercent = getProgressPercent(user?.totalCredits, TOTAL_CREDITS_TARGET);
  const majorCreditsPercent = getProgressPercent(user?.majorCredits, MAJOR_CREDITS_TARGET);
  const totalVolunteerPercent = getProgressPercent(
    user?.totalVolunteerHours,
    TOTAL_VOLUNTEER_HOURS_TARGET,
  );
  const loveSharingVolunteerPercent = getProgressPercent(
    user?.loveSharingVolunteerHours,
    LOVE_SHARING_VOLUNTEER_HOURS_TARGET,
  );

  const summaryItems = [
    { label: "학번", value: user?.studentId || "-" },
    { label: "권한", value: roleLabel },
    { label: "단과대", value: formatField(user?.college) },
    { label: "전공", value: formatField(user?.major) },
  ];

  const overviewItems: Array<{
    key: EditableField;
    label: string;
    value: string;
    percent: number;
    editable?: boolean;
    unit: string;
  }> = [
    {
      key: "totalCredits",
      label: "총 취득 학점",
      value: formatProgress(user?.totalCredits, TOTAL_CREDITS_TARGET, "학점"),
      percent: totalCreditsPercent,
      editable: true,
      unit: "학점",
    },
    {
      key: "majorCredits",
      label: "전공 학점",
      value: formatProgress(user?.majorCredits, MAJOR_CREDITS_TARGET, "학점"),
      percent: majorCreditsPercent,
      editable: true,
      unit: "학점",
    },
    {
      key: "totalVolunteerHours",
      label: "총 봉사활동 시간",
      value: formatProgress(user?.totalVolunteerHours, TOTAL_VOLUNTEER_HOURS_TARGET, "시간"),
      percent: totalVolunteerPercent,
      editable: true,
      unit: "시간",
    },
    {
      key: "loveSharingVolunteerHours",
      label: "사랑나눔 봉사",
      value: formatProgress(
        user?.loveSharingVolunteerHours,
        LOVE_SHARING_VOLUNTEER_HOURS_TARGET,
        "시간",
      ),
      percent: loveSharingVolunteerPercent,
      editable: true,
      unit: "시간",
    },
  ];

  const accountFields = [
    { label: "이름", value: formatField(user?.name) },
    { label: "이메일", value: formatField(user?.email) },
    { label: "학번", value: user?.studentId || "-" },
    { label: "역할", value: roleLabel },
  ];

  const affiliationFields = [
    { label: "단과대", value: formatField(user?.college) },
    { label: "학부 / 학과", value: formatField(user?.department) },
    { label: "전공", value: formatField(user?.major) },
  ];

  const profileDetails = [
    { label: "학부 / 학과", value: formatField(user?.department) },
    { label: "전체 학점 진행률", value: `${totalCreditsPercent}%` },
    { label: "전공 학점 진행률", value: `${majorCreditsPercent}%` },
    { label: "봉사 진행률", value: `${totalVolunteerPercent}%` },
  ];

  function handleLogout() {
    logout();
    resetToGuestMode();
    hydrateGuestChats();
    navigate("/");
  }

  function handleBack() {
    navigate(role === "admin" ? "/admin" : "/home");
  }

  function startEditing(field: EditableField) {
    setEditingField(field);
    setFeedback(null);
    setDrafts((prev) => ({
      ...prev,
      [field]: toDraftValue(user?.[field]),
    }));
  }

  function cancelEditing() {
    setEditingField(null);
    setFeedback(null);
    setDrafts((prev) => ({
      ...prev,
      totalCredits: toDraftValue(user?.totalCredits),
      majorCredits: toDraftValue(user?.majorCredits),
      totalVolunteerHours: toDraftValue(user?.totalVolunteerHours),
      loveSharingVolunteerHours: toDraftValue(user?.loveSharingVolunteerHours),
    }));
  }

  function handleDraftChange(field: EditableField, value: string) {
    if (!/^\d*$/.test(value)) return;

    setDrafts((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  async function handleSaveField(field: EditableField) {
    const raw = drafts[field].trim();

    if (raw === "") {
      setFeedback({ type: "error", message: "값을 입력해 주세요." });
      return;
    }

    const nextValue = Number(raw);
    if (!Number.isInteger(nextValue) || nextValue < 0) {
      setFeedback({ type: "error", message: "0 이상의 정수를 입력해 주세요." });
      return;
    }

    try {
      setIsSaving(true);
      setFeedback(null);

      const data = (await updateMyPageMetricsApi({
        [field]: nextValue,
      })) as MeResponse;

      const nextUser = data.user ?? null;
      setUser(nextUser);
      setDrafts({
        totalCredits: toDraftValue(nextUser?.totalCredits),
        majorCredits: toDraftValue(nextUser?.majorCredits),
        totalVolunteerHours: toDraftValue(nextUser?.totalVolunteerHours),
        loveSharingVolunteerHours: toDraftValue(nextUser?.loveSharingVolunteerHours),
      });
      setEditingField(null);
      setFeedback({ type: "success", message: "내 정보를 수정했어요." });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "수정 중 오류가 발생했습니다.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>My Page</p>
            <h1>내 정보</h1>
            <p className={styles.heroText}>
              계정 정보와 학사 현황을 한 화면에서 확인할 수 있도록 정리했습니다.<br/>
              자주 보는 정보는 왼쪽에서 바로 보고, 상세 현황은 오른쪽에서 이어서 확인할 수 있어요.
            </p>
          </div>
          <div className={styles.heroActions}>
            <button className={styles.secondaryButton} onClick={handleBack} type="button">
              홈으로 돌아가기
            </button>
            <button className={styles.primaryButton} onClick={handleLogout} type="button">
              로그아웃
            </button>
          </div>
        </header>

        {loading ? (
          <section className={styles.feedbackPanel}>
            <div className={styles.loading}>회원 정보를 불러오는 중입니다.</div>
          </section>
        ) : error ? (
          <section className={styles.feedbackPanel}>
            <div className={styles.errorBox}>{error}</div>
          </section>
        ) : (
          <div className={styles.dashboard}>
            <aside className={styles.sidebarColumn}>
              <section className={`${styles.panel} ${styles.profilePanel}`}>
                <div className={styles.profileTop}>
                  <div className={styles.avatar}>
                    <img src="/img/student.svg" alt="학생 프로필 이미지" />
                  </div>
                  <div className={styles.profileIdentity}>
                    <p className={styles.roleBadge}>{roleLabel}</p>
                    <h2>{displayName}</h2>
                    <p className={styles.email}>{user?.email ?? "-"}</p>
                  </div>
                </div>

                <div className={styles.summaryGrid}>
                  {summaryItems.map((item) => (
                    <div key={item.label} className={styles.summaryCard}>
                      <span>{item.label}</span>
                      <strong>{item.value}</strong>
                    </div>
                  ))}
                </div>

                <section className={styles.profileDetailSection}>
                  <div className={styles.profileDetailHeader}>
                    <strong>학생 기본 정보</strong>
                    <span>빠르게 확인하는 요약</span>
                  </div>
                  <div className={styles.profileDetailList}>
                    {profileDetails.map((item) => (
                      <div key={item.label} className={styles.profileDetailRow}>
                        <span>{item.label}</span>
                        <strong>{item.value}</strong>
                      </div>
                    ))}
                  </div>
                </section>
              </section>
            </aside>

            <div className={styles.mainColumn}>
              {feedback ? (
                <div
                  className={feedback.type === "success" ? styles.successBox : styles.errorBox}
                >
                  {feedback.message}
                </div>
              ) : null}

              <section className={`${styles.panel} ${styles.overviewPanel}`}>
                <div className={styles.sectionHeader}>
                  <div>
                    <p className={styles.sectionEyebrow}>Overview</p>
                    <h3>주요 현황</h3>
                  </div>
                </div>

                <div className={styles.overviewGrid}>
                  {overviewItems.map((item) => {
                    const isEditing = item.editable && editingField === item.key;

                    return (
                      <article key={item.key} className={styles.metricCard}>
                        <div className={styles.metricHeader}>
                          <span>{item.label}</span>
                          <div className={styles.metricActions}>
                            <strong>{item.percent}%</strong>
                            {item.editable ? (
                              <button
                                aria-label={`${item.label} 수정`}
                                className={styles.editButton}
                                disabled={isSaving}
                                onClick={() =>
                                  isEditing
                                    ? cancelEditing()
                                    : startEditing(item.key as EditableField)
                                }
                                type="button"
                              >
                                <FaPen />
                              </button>
                            ) : null}
                          </div>
                        </div>

                        {isEditing ? (
                          <div className={styles.editPanel}>
                            <label className={styles.editLabel} htmlFor={`edit-${item.key}`}>
                              현재 값
                            </label>
                            <div className={styles.editInputRow}>
                              <input
                                className={styles.editInput}
                                id={`edit-${item.key}`}
                                inputMode="numeric"
                                onChange={(event) =>
                                  handleDraftChange(item.key as EditableField, event.target.value)
                                }
                                value={drafts[item.key as EditableField]}
                              />
                              <span className={styles.editUnit}>{item.unit}</span>
                            </div>
                            <div className={styles.editButtons}>
                              <button
                                className={styles.saveButton}
                                disabled={isSaving}
                                onClick={() => handleSaveField(item.key as EditableField)}
                                type="button"
                              >
                                {isSaving ? "저장 중..." : "저장"}
                              </button>
                              <button
                                className={styles.cancelButton}
                                disabled={isSaving}
                                onClick={cancelEditing}
                                type="button"
                              >
                                취소
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p>{item.value}</p>
                            <div className={styles.progressTrack} aria-hidden="true">
                              <div
                                className={styles.progressFill}
                                style={{ width: `${item.percent}%` }}
                              />
                            </div>
                          </>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>

              <div className={styles.doubleColumn}>
                <section className={`${styles.panel} ${styles.detailPanel}`}>
                  <div className={styles.sectionHeader}>
                    <div>
                      <p className={styles.sectionEyebrow}>Account</p>
                      <h3>계정 정보</h3>
                    </div>
                  </div>

                  <div className={styles.infoList}>
                    {accountFields.map((field) => (
                      <div key={field.label} className={styles.infoRow}>
                        <span>{field.label}</span>
                        <strong>{field.value}</strong>
                      </div>
                    ))}
                  </div>
                </section>

                <section className={`${styles.panel} ${styles.detailPanel}`}>
                  <div className={styles.sectionHeader}>
                    <div>
                      <p className={styles.sectionEyebrow}>Affiliation</p>
                      <h3>소속 정보</h3>
                    </div>
                  </div>

                  <div className={styles.infoList}>
                    {affiliationFields.map((field) => (
                      <div key={field.label} className={styles.infoRow}>
                        <span>{field.label}</span>
                        <strong>{field.value}</strong>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
