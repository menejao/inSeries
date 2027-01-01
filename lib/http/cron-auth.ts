import { timingSafeEqual } from "node:crypto";

/**
 * Autenticacao dos endpoints de cron (Vercel Cron envia
 * `Authorization: Bearer <CRON_SECRET>`).
 *
 * Fail-closed: sem `CRON_SECRET` definido, NENHUMA requisicao e aceita.
 * Antes, a ausencia da variavel liberava o endpoint para qualquer pessoa
 * disparar sync de catalogo / jobs diarios pela URL publica.
 */
export function isAuthorizedCronRequest(request: Request, secret: string | undefined = process.env.CRON_SECRET): boolean {
  if (!secret) {
    return false;
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader) {
    return false;
  }

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(authHeader);

  if (expected.length !== received.length) {
    return false;
  }

  return timingSafeEqual(expected, received);
}
