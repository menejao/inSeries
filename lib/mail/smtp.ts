import nodemailer from "nodemailer";
import { logger } from "@/lib/logger";

/**
 * Envio de e-mail via SMTP proprio — pensado para o Gmail do operador
 * (smtp.gmail.com:587 com senha de app, custo zero). Variaveis:
 * SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM.
 * Sem SMTP_USER/SMTP_PASS o envio fica desligado e retorna false.
 */
export function isMailConfigured(): boolean {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendMail(input: { to: string; subject: string; text: string; html?: string }): Promise<boolean> {
  if (!isMailConfigured()) {
    logger.warn("mail_not_configured", { route: "mail.send", metadata: { subject: input.subject } });
    return false;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT ?? 587) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  await transporter.sendMail({
    from: process.env.MAIL_FROM ?? `inSeries <${process.env.SMTP_USER}>`,
    to: input.to,
    subject: input.subject,
    text: input.text,
    html: input.html
  });

  return true;
}
