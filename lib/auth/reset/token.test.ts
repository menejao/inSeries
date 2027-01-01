import { describe, expect, it } from "vitest";
import {
  generatePasswordResetToken,
  hashPasswordResetToken,
  isPasswordResetTokenUsable,
  passwordResetExpiry
} from "@/lib/auth/reset/token";

describe("password reset token", () => {
  it("gera tokens aleatorios e hash estavel", () => {
    const a = generatePasswordResetToken();
    const b = generatePasswordResetToken();
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(40);
    expect(hashPasswordResetToken(a)).toBe(hashPasswordResetToken(a));
    expect(hashPasswordResetToken(a)).not.toContain(a);
  });

  it("expira em 60 minutos e token usado nao serve de novo", () => {
    const now = new Date("2027-01-01T12:00:00Z");
    const expiresAt = passwordResetExpiry(now);
    expect(expiresAt.getTime() - now.getTime()).toBe(60 * 60 * 1000);
    expect(isPasswordResetTokenUsable({ expiresAt, usedAt: null }, now)).toBe(true);
    expect(isPasswordResetTokenUsable({ expiresAt, usedAt: now }, now)).toBe(false);
    expect(isPasswordResetTokenUsable({ expiresAt, usedAt: null }, new Date(expiresAt.getTime() + 1))).toBe(false);
  });
});
