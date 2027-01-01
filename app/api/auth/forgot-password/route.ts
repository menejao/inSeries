import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { canUseDatabase } from "@/lib/db/health";
import { withApiObservability } from "@/lib/http/api-handler";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { config } from "@/lib/config";
import { sendMail } from "@/lib/mail/smtp";
import {
  generatePasswordResetToken,
  hashPasswordResetToken,
  passwordResetExpiry,
  PASSWORD_RESET_TTL_MINUTES
} from "@/lib/auth/reset/token";
import { trackProductEvent } from "@/lib/product-analytics/track";

const forgotSchema = z.object({ email: z.string().email() });

/**
 * Pede recuperacao de senha. Resposta sempre generica (nao revela se o
 * e-mail existe). O link vai por SMTP (Gmail do operador) e expira em
 * 60 minutos; pedir de novo invalida os links anteriores.
 */
async function forgotPasswordHandler(request: Request) {
  const rateLimit = checkRateLimit("password-reset", getClientIdentifier(request));
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const payload = forgotSchema.safeParse(await request.json().catch(() => null));
  if (!payload.success) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  const genericResponse = NextResponse.json({
    ok: true,
    message: "Se esse e-mail tiver conta no inSeries, o link de recuperação chega em instantes."
  });

  if (!(await canUseDatabase())) {
    return genericResponse;
  }

  const user = await prisma.user.findUnique({
    where: { email: payload.data.email },
    select: { id: true, name: true, email: true }
  });
  if (!user) {
    return genericResponse;
  }

  await prisma.passwordResetToken.updateMany({
    where: { userId: user.id, usedAt: null },
    data: { usedAt: new Date() }
  });

  const token = generatePasswordResetToken();
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashPasswordResetToken(token),
      expiresAt: passwordResetExpiry()
    }
  });

  const resetUrl = `${config.urls.appUrl.replace(/\/$/, "")}/reset-password?token=${encodeURIComponent(token)}`;
  const firstName = user.name.trim().split(/\s+/)[0] || "Olá";

  await sendMail({
    to: user.email,
    subject: "Recuperação de senha do inSeries",
    text: [
      `${firstName},`,
      "",
      "Recebemos um pedido para redefinir a senha da sua conta no inSeries.",
      `Abra este link em até ${PASSWORD_RESET_TTL_MINUTES} minutos para criar uma nova senha:`,
      resetUrl,
      "",
      "Se não foi você, ignore este e-mail: sua senha continua a mesma."
    ].join("\n"),
    html: `<p>${firstName},</p><p>Recebemos um pedido para redefinir a senha da sua conta no inSeries.</p><p><a href="${resetUrl}">Criar nova senha</a> (válido por ${PASSWORD_RESET_TTL_MINUTES} minutos).</p><p>Se não foi você, ignore este e-mail: sua senha continua a mesma.</p>`
  }).catch(() => false);

  await trackProductEvent({ name: "password_reset_requested", userId: user.id });

  return genericResponse;
}

export const POST = withApiObservability("auth.forgot-password", forgotPasswordHandler);
