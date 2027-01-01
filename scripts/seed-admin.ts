/**
 * Cria/atualiza o usuario admin a partir de variaveis de ambiente.
 *
 * A senha NUNCA fica no codigo (o repositorio e publico): defina
 * `ADMIN_SEED_PASSWORD` (minimo 12 caracteres) no ambiente antes de rodar.
 * Opcionalmente, `ADMIN_SEED_EMAIL` e `ADMIN_SEED_USERNAME` sobrescrevem os
 * valores padrao de desenvolvimento.
 *
 * Rodar de novo tambem funciona como reset: atualiza a senha para a do
 * ambiente e marca `mustChangePassword`, forcando a troca no proximo login.
 *
 * Uso: `ADMIN_SEED_PASSWORD='...' npm run seed:admin`
 */
import { prisma } from "@/lib/db/prisma";
import { canUseDatabase } from "@/lib/db/health";
import { hashPassword } from "@/lib/auth/password";

const ADMIN_EMAIL = process.env.ADMIN_SEED_EMAIL ?? "admin@inseries.dev";
const ADMIN_USERNAME = process.env.ADMIN_SEED_USERNAME ?? "admin";
const ADMIN_PASSWORD = process.env.ADMIN_SEED_PASSWORD;

async function main() {
  if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
    console.error(
      "Seed admin abortado: defina ADMIN_SEED_PASSWORD no ambiente com pelo menos 12 caracteres. " +
        "Nenhuma senha padrao existe no codigo."
    );
    process.exitCode = 1;
    return;
  }

  if (!(await canUseDatabase())) {
    console.error("Seed admin abortado: banco indisponivel. Verifique DATABASE_URL e rode as migrations.");
    process.exitCode = 1;
    return;
  }

  const passwordHash = await hashPassword(ADMIN_PASSWORD);

  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: { role: "ADMIN", passwordHash, mustChangePassword: true },
    create: {
      name: "Admin inSeries",
      username: ADMIN_USERNAME,
      email: ADMIN_EMAIL,
      passwordHash,
      role: "ADMIN",
      mustChangePassword: true
    }
  });

  console.log(`Admin seedado: ${admin.email} (role=${admin.role}). Troca de senha forcada no proximo login.`);
}

main()
  .catch((error) => {
    console.error("Falha no seed admin.");
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
