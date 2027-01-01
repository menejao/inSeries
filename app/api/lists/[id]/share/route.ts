import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";
import { withApiObservability } from "@/lib/http/api-handler";
import { trackProductEvent } from "@/lib/product-analytics/track";

/** Registra o compartilhamento de uma lista publica no funil. */
async function shareHandler(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const list = await prisma.list.findUnique({
    where: { id },
    select: { visibility: true, hiddenByAdminAt: true }
  });

  if (!list || list.visibility !== "PUBLIC" || list.hiddenByAdminAt) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const user = await getApiUser();
  await trackProductEvent({ name: "list_shared", userId: user?.id ?? null, properties: { listId: id } });
  return NextResponse.json({ ok: true });
}

export const POST = withApiObservability("lists.share", shareHandler);
