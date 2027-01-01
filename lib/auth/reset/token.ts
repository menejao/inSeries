import { createHash, randomBytes } from "node:crypto";

/** Validade do link de recuperacao de senha. */
export const PASSWORD_RESET_TTL_MINUTES = 60;

export function generatePasswordResetToken(): string {
  return randomBytes(32).toString("base64url");
}

/** No banco fica so o hash; o token cru vai apenas no link do e-mail. */
export function hashPasswordResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function passwordResetExpiry(now = new Date()): Date {
  return new Date(now.getTime() + PASSWORD_RESET_TTL_MINUTES * 60 * 1000);
}

export function isPasswordResetTokenUsable(
  record: { expiresAt: Date; usedAt: Date | null },
  now = new Date()
): boolean {
  return record.usedAt === null && record.expiresAt.getTime() > now.getTime();
}
