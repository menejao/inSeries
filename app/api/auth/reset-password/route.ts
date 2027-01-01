import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { hashPassword } from "@/lib/auth/password";
import { withApiObservability } from "@/lib/http/api-handler";
import { checkRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { hashPasswordResetToken, isPasswordResetTokenUsable } from "@/lib/auth/reset/token";
import { trackProductEvent } from "@/lib/product-analytics/track";

const resetSchema = z.object({
  token: z.string().min(20).max(256),
  password: z.string().min(8).max(256)
});

/**
 * Redefine a senha a partir do token do e-mail. Token de uso unico,
 * expira em 60 minutos e so o hash dele fica no banco.
 */
async function resetPasswordHandler(request: Request) {
  const rateLimit = checkRateLimit("password-reset", getClientIdentifier(request));
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  const payload = resetSchema.safeParse(await request.json().catch(() => null));
  if (!payload.success) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashPasswordResetToken(payload.data.token) }
  });

  if (!record || !isPasswordResetTokenUsable(record)) {
    return NextResponse.json({ error: "invalid_or_expired_token" }, { status: 400 });
  }

  const passwordHash = await hashPassword(payload.data.password);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash, mustChangePassword: false }
    }),
    prisma.passwordResetToken.updateMany({
      where: { userId: record.userId, usedAt: null },
      data: { usedAt: new Date() }
    })
  ]);

  await trackProductEvent({ name: "password_reset_completed", userId: record.userId });

  return NextResponse.json({ ok: true, next: "/login" });
}

export const POST = withApiObservability("auth.reset-password", resetPasswordHandler);
