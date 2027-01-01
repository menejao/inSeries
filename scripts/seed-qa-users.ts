/**
 * DEV/QA ONLY — never wired into build/deploy/startup (no package.json script points here on
 * purpose). Seeds two fixed, throwaway local accounts (MODERATOR/USER) so a human or agent can
 * manually verify role-gated admin access without touching real user data.
 *
 * A senha vem de `QA_SEED_PASSWORD` no ambiente (minimo 12 caracteres) — nenhuma
 * credencial fica no codigo, mesmo sendo conta descartavel de dev.
 *
 * Run manually only: `QA_SEED_PASSWORD='...' npx tsx scripts/seed-qa-users.ts`.
 * Refuses to run when NODE_ENV=production.
 */
import { prisma } from "@/lib/db/prisma";
import { hashPassword } from "@/lib/auth/password";

async function main() {
  if (process.env.NODE_ENV === "production") {
    console.error("seed-qa-users: recusado — NODE_ENV=production. Este script e so para ambiente local/dev.");
    process.exitCode = 1;
    return;
  }

  const qaPassword = process.env.QA_SEED_PASSWORD;
  if (!qaPassword || qaPassword.length < 12) {
    console.error("seed-qa-users: abortado — defina QA_SEED_PASSWORD no ambiente com pelo menos 12 caracteres.");
    process.exitCode = 1;
    return;
  }

  const passwordHash = await hashPassword(qaPassword);

  const moderator = await prisma.user.upsert({
    where: { email: "moderator-qa@inseries.dev" },
    update: { role: "MODERATOR", passwordHash },
    create: { name: "QA Moderator", username: "qa_moderator", email: "moderator-qa@inseries.dev", passwordHash, role: "MODERATOR" }
  });

  const user = await prisma.user.upsert({
    where: { email: "user-qa@inseries.dev" },
    update: { role: "USER", passwordHash },
    create: { name: "QA User", username: "qa_user", email: "user-qa@inseries.dev", passwordHash, role: "USER" }
  });

  console.log(`moderator: ${moderator.email} (senha = QA_SEED_PASSWORD)`);
  console.log(`user: ${user.email} (senha = QA_SEED_PASSWORD)`);
}

main().finally(() => prisma.$disconnect());
