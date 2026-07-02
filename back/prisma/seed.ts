import "dotenv/config";
import bcrypt from "bcryptjs";
import path from "path";
import { db } from "../lib/db";
import { importFaqCsvFile } from "../scripts/import-faq-csv";

async function seedUsers() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  const testStudentEmail = process.env.STUDENT_EMAIL?.trim().toLowerCase();
  const testStudentPassword = process.env.STUDENT_PASSWORD?.trim();

  if (adminEmail && adminPassword) {
    const adminPasswordHash = await bcrypt.hash(adminPassword, 12);

    await db.user.upsert({
      where: { email: adminEmail },
      update: {
        name: "관리자",
        role: "ADMIN",
        passwordHash: adminPasswordHash,
      },
      create: {
        email: adminEmail,
        name: "관리자",
        passwordHash: adminPasswordHash,
        role: "ADMIN",
      },
    });
  }

  if (!testStudentEmail || !testStudentPassword) {
    throw new Error("STUDENT_EMAIL and STUDENT_PASSWORD must be set for seeding.");
  }

  const studentPasswordHash = await bcrypt.hash(testStudentPassword, 12);

  await db.user.upsert({
    where: { email: testStudentEmail },
    update: {
      name: "\ud559\uc0dd",
      college: "\uc18c\ud504\ud2b8\uc6e8\uc5b4\uc735\ud569\ub300\ud559",
      department: "\ucef4\ud4e8\ud130\uc18c\ud504\ud2b8\uc6e8\uc5b4\ud559\ubd80",
      major: "\ucef4\ud4e8\ud130\uacf5\ud559\uc804\uacf5",
      totalCredits: 78,
      majorCredits: 32,
      totalVolunteerHours: 21,
      loveSharingVolunteerHours: 6,
      studentId: "20260001",
      role: "STUDENT",
      passwordHash: studentPasswordHash,
    },
    create: {
      email: testStudentEmail,
      name: "\ud559\uc0dd",
      college: "\uc18c\ud504\ud2b8\uc6e8\uc5b4\uc735\ud569\ub300\ud559",
      department: "\ucef4\ud4e8\ud130\uc18c\ud504\ud2b8\uc6e8\uc5b4\ud559\ubd80",
      major: "\ucef4\ud4e8\ud130\uacf5\ud559\uc804\uacf5",
      totalCredits: 98,
      majorCredits: 56,
      totalVolunteerHours: 21,
      loveSharingVolunteerHours: 6,
      studentId: "20260001",
      role: "STUDENT",
      passwordHash: studentPasswordHash,
    },
  });
}

async function seedFaqsFromCsv() {
  const csvPath = path.join(process.cwd(), "data", "faq.csv");
  const result = await importFaqCsvFile(csvPath);
  console.log(
    `FAQ seed from CSV complete. categories=${result.categories}, created=${result.createdCount}, updated=${result.updatedCount}`,
  );
}

async function main() {
  await seedUsers();
  await seedFaqsFromCsv();
}

main()
  .then(async () => {
    await db.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await db.$disconnect();
    process.exit(1);
  });
