import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";
import { withApiObservability } from "@/lib/http/api-handler";
import { isStreamingProvider } from "@/lib/onboarding/providers";

const streamingsSchema = z.object({
  streamingProviders: z.array(z.string()).max(20)
});

/** Atualiza os streamings que o usuario assina (filtro "nos meus streamings"). */
async function streamingsHandler(request: Request) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const payload = streamingsSchema.safeParse(await request.json().catch(() => null));
  if (!payload.success) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  const streamingProviders = [...new Set(payload.data.streamingProviders.filter(isStreamingProvider))];

  await prisma.user.update({
    where: { id: user.id },
    data: { streamingProviders }
  });

  return NextResponse.json({ ok: true, streamingProviders });
}

export const PUT = withApiObservability("me.streamings.update", streamingsHandler);
