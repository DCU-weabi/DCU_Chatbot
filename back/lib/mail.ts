import { Resend } from "resend";
import { logger } from "@/lib/logger";

function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    throw new Error("RESEND_API_KEY missing");
  }

  return new Resend(apiKey);
}

function getFromAddress() {
  const emailFrom = process.env.EMAIL_FROM || process.env.MAIL_FROM;

  if (!emailFrom) {
    throw new Error("EMAIL_FROM or MAIL_FROM missing");
  }

  const emailFromName = process.env.EMAIL_FROM_NAME?.trim();
  return emailFromName ? `${emailFromName} <${emailFrom}>` : emailFrom;
}

export async function sendVerificationEmail(to: string, code: string) {
  const isProduction = process.env.NODE_ENV === "production";

  if (!isProduction) {
    console.log("EMAIL VERIFY CODE:", to, code);
    logger.info("EMAIL_VERIFICATION_DEV_MODE", { to, code });
    return;
  }

  const resend = getResendClient();
  const from = getFromAddress();

  const subject = "이메일 인증 코드";
  const text = [
    "이메일 인증",
    "",
    `인증 코드: ${code}`,
    "",
    "이 코드는 10분 동안 유효합니다.",
    "본인이 요청하지 않은 경우, 이 이메일을 무시하셔도 됩니다.",
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">이메일 인증</h2>
      <p>안녕하세요.</p>
      <p>대구가톨릭대학교 챗봇 이메일 인증 코드입니다.</p>
      <div style="background-color: #f4f4f4; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 5px; margin: 20px 0;">
        ${code}
      </div>
      <p>이 코드는 <strong>10분</strong> 동안 유효합니다.</p>
      <p>본인이 요청하지 않은 경우, 이 이메일을 무시하셔도 됩니다.</p>
      <hr style="margin-top: 30px; border: none; border-top: 1px solid #ddd;">
      <p style="color: #999; font-size: 12px;">이 이메일은 자동으로 발송되었습니다. 회신하지 마세요.</p>
    </div>
  `;

  try {
    const { error } = await resend.emails.send({
      from,
      to: [to],
      subject,
      text,
      html,
    });

    if (error) {
      logger.error("EMAIL_SEND_FAILED", error);
      throw new Error(error.message);
    }

    logger.info("EMAIL_SENT", { to });
  } catch (error) {
    logger.error("EMAIL_SEND_FAILED", error);
    throw new Error("이메일 전송 실패");
  }
}
