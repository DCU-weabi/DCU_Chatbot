import "dotenv/config";
import { db } from "../lib/db";
import bcrypt from "bcryptjs";

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();

  if (adminEmail && adminPassword) {
    await db.user.upsert({
      where: { email: adminEmail },
      update: {
        role: "ADMIN",
        passwordHash: await bcrypt.hash(adminPassword, 12),
      },
      create: {
        email: adminEmail,
        passwordHash: await bcrypt.hash(adminPassword, 12),
        role: "ADMIN",
      },
    });
  }

  const categories = [
    { name: "학사", order: 1 },
    { name: "수강신청", order: 2 },
    { name: "휴복학", order: 3 },
    { name: "다전공/전공배정", order: 4 },
    { name: "장학", order: 5 },
    { name: "등록금", order: 6 },
    { name: "기숙사", order: 7 },
    { name: "증명/서류", order: 8 },
    { name: "학점/성적", order: 9 },
  ];

  for (const c of categories) {
    await db.faqCategory.upsert({
      where: { name: c.name },
      update: { order: c.order },
      create: { name: c.name, order: c.order },
    });
  }

  const cat = await db.faqCategory.findMany({
    select: { id: true, name: true },
  });
  const idByName = new Map(cat.map((c) => [c.name, c.id]));

  const faqs = [
    {
      category: "학사",
      order: 1,
      question: "[DEMO] 졸업 학점은 몇 학점인가요?",
      answer:
        "[DEMO] 학과/전공에 따라 다를 수 있으며, 일반적으로 총 이수학점과 전공/교양 최소학점 요건이 있습니다. 정확한 기준은 학과 졸업요건 안내를 확인해 주세요.",
    },
    {
      category: "수강신청",
      order: 1,
      question: "[DEMO] 수강신청 기간과 방법은 어디서 확인하나요?",
      answer:
        "[DEMO] 학사공지(수업/학적)와 수강신청 시스템 안내에서 확인할 수 있습니다. 학년/학과별로 시간이 다를 수 있어 공지의 대상/일정을 꼭 확인해 주세요.",
    },
    {
      category: "휴복학",
      order: 1,
      question: "[DEMO] 일반휴학/복학 신청은 언제, 어디서 하나요?",
      answer:
        "[DEMO] 학기별 신청 기간에 맞춰 학교 포털(학적 메뉴)에서 신청하는 형태가 일반적입니다. 신청 가능 여부·서류는 공지사항을 기준으로 확인해 주세요.",
    },
    {
      category: "다전공/전공배정",
      order: 1,
      question: "[DEMO] 복수전공/부전공/융합전공 신청은 어떻게 하나요?",
      answer:
        "[DEMO] 학사공지에 안내된 기간에 온라인 신청 후, 학과/부서 승인 절차가 진행됩니다. 선발 기준과 제출 서류는 공지문을 확인해 주세요.",
    },
    {
      category: "장학",
      order: 1,
      question: "[DEMO] 장학금 신청/지급 일정은 어디서 확인하나요?",
      answer:
        "[DEMO] 장학공지 게시판에 공지됩니다. 서류 제출/온라인 신청 기간이 짧을 수 있으니 알림 설정을 권장합니다.",
    },
    {
      category: "등록금",
      order: 1,
      question: "[DEMO] 등록금 납부 기간과 납부 방법은?",
      answer:
        "[DEMO] 매 학기 등록금 납부 기간이 공지되며, 가상계좌/은행 납부 등으로 진행되는 경우가 많습니다. 분할납부 가능 여부는 공지사항을 확인해 주세요.",
    },
    {
      category: "기숙사",
      order: 1,
      question: "[DEMO] 기숙사 신청은 언제 진행되나요?",
      answer:
        "[DEMO] 학기 시작 전 별도 공지로 신청 기간/선발 기준이 안내됩니다. 모집 공지에서 대상(재학생/신입생)과 제출서류를 확인해 주세요.",
    },
    {
      category: "증명/서류",
      order: 1,
      question: "[DEMO] 재학/휴학/성적 증명서는 어디서 발급하나요?",
      answer:
        "[DEMO] 학교 포털 또는 증명서 발급 시스템(온라인/무인발급기 등)에서 발급 가능합니다. 수수료/출력 가능 증명서는 학교 안내를 확인해 주세요.",
    },
    {
      category: "학점/성적",
      order: 1,
      question: "[DEMO] 성적 확인과 이의신청은 어떻게 하나요?",
      answer:
        "[DEMO] 성적 공시 기간에 포털에서 확인하고, 정해진 기간 내에 담당 교과목/학과 절차에 따라 이의신청을 진행합니다.",
    },
  ];

  // 기존에 같은 질문(표시 없음) 데이터가 있으면 혼동 방지를 위해 비활성화
  const baseQuestions = faqs
    .map((f) => f.question.trim())
    .filter((q) => q.startsWith("[DEMO]"))
    .map((q) => q.replace(/^\[DEMO\]\s*/, ""));

  if (baseQuestions.length > 0) {
    await db.faq.updateMany({
      where: {
        isActive: true,
        question: { in: baseQuestions },
      },
      data: { isActive: false },
    });
  }

  for (const f of faqs) {
    const categoryId = idByName.get(f.category);
    if (!categoryId) continue;

    // 질문 텍스트 기준으로 upsert(동일 질문이면 업데이트)
    const existing = await db.faq.findFirst({
      where: { question: f.question },
      select: { id: true },
    });

    if (existing) {
      await db.faq.update({
        where: { id: existing.id },
        data: {
          categoryId,
          answer: f.answer,
          order: f.order,
          isActive: true,
        },
      });
      continue;
    }

    await db.faq.create({
      data: {
        categoryId,
        question: f.question,
        answer: f.answer,
        order: f.order,
        isActive: true,
      },
    });
  }
}

main()
  .then(async () => {
    await db.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await db.$disconnect();
    process.exit(1);
  });
