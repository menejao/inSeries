import webpush from "web-push";
import { prisma } from "@/lib/db/prisma";
import { logger } from "@/lib/logger";
import type { PushPayload } from "@/lib/push/payload";

/**
 * Web Push com VAPID proprio — protocolo aberto, custo zero, sem provedor.
 * Gere as chaves uma vez (`npx web-push generate-vapid-keys`) e defina:
 * NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY e VAPID_SUBJECT
 * (ex.: "mailto:voce@exemplo.com"). Sem as tres, push fica desligado e
 * nada quebra: a notificacao in-app continua sendo criada normalmente.
 */
export function getVapidPublicKey(): string | null {
  return process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null;
}

export function isPushConfigured(): boolean {
  return Boolean(getVapidPublicKey() && process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT);
}

function configureWebPush(): boolean {
  const publicKey = getVapidPublicKey();
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) {
    return false;
  }
  webpush.setVapidDetails(subject, publicKey, privateKey);
  return true;
}

/**
 * Envia o payload para todos os dispositivos inscritos do usuario.
 * Inscricoes mortas (404/410 do push service) sao apagadas.
 * Retorna quantos envios deram certo; nunca lanca.
 */
export async function sendPushToUser(userId: string, payload: PushPayload): Promise<number> {
  if (!configureWebPush()) {
    return 0;
  }

  const subscriptions = await prisma.pushSubscription.findMany({ where: { userId } });
  let sent = 0;

  for (const subscription of subscriptions) {
    try {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth }
        },
        JSON.stringify(payload),
        { TTL: 60 * 60 * 24 }
      );
      sent += 1;
    } catch (error) {
      const statusCode = (error as { statusCode?: number }).statusCode;
      if (statusCode === 404 || statusCode === 410) {
        await prisma.pushSubscription.delete({ where: { id: subscription.id } }).catch(() => undefined);
      } else {
        logger.warn("push_send_failed", { userId, route: "push.send", metadata: { statusCode: statusCode ?? null } });
      }
    }
  }

  return sent;
}
