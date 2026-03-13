import nodemailer from "nodemailer";
import { logger } from "@/lib/logger";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 465),
  secure: String(process.env.SMTP_SECURE) === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendVerificationEmail(to: string, code: string) {
  if (!process.env.MAIL_FROM) {
    throw new Error("MAIL_FROM missing");
  }

  if (process.env.NODE_ENV !== "production") {
    console.log("📧 EMAIL VERIFY CODE:", to, code);
    logger.info("EMAIL_VERIFICATION_DEV_MODE", { to, code });
  }

  const subject = "대학교 챗봇 서비스 이메일 인증 코드";

  const text = `인증 코드: ${code}\n\n유효시간은 10분입니다.`;

  const html = `
    <div style="font-family:Arial,sans-serif">
      <h2>이메일 인증</h2>
      <p>아래 인증 코드를 입력하세요 (유효시간 10분)</p>
      <div style="font-size:28px;font-weight:bold;letter-spacing:4px">${code}</div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to,
      subject,
      text,
      html,
    });

    logger.info("EMAIL_SENT", { to });
  } catch (error) {
    logger.error("EMAIL_SEND_FAILED", error);
    throw new Error("이메일 전송 실패");
  }
}