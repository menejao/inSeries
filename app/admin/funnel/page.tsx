import { Card } from "@/components/ui/card";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { requireAdminUser } from "@/lib/admin/rbac";
import { prisma } from "@/lib/db/prisma";
import { FUNNEL_STEPS, type ProductEventName } from "@/lib/product-analytics/events";
import { buildFunnel } from "@/lib/product-analytics/funnel";
import { computeRetention } from "@/lib/product-analytics/retention";

const PERIOD_DAYS = 30;

function formatPercent(value: number | null): string {
  if (value === null) return "—";
  return `${(value * 100).toFixed(1).replace(".", ",")}%`;
}

/**
 * Funil de ativacao dos ultimos 30 dias, com pessoas distintas por etapa
 * (usuario logado ou id anonimo do navegador). Analytics proprio, sem
 * provedor externo e sem PII.
 */
export default async function AdminFunnelPage() {
  await requireAdminUser("admin.read");

  const since = new Date(Date.now() - PERIOD_DAYS * 24 * 60 * 60 * 1000);
  const stepNames = FUNNEL_STEPS.map((step) => step.name);

  const rows = await prisma.productEvent.findMany({
    where: { name: { in: stepNames }, createdAt: { gte: since } },
    select: { name: true, userId: true, anonymousId: true }
  });

  const peopleByEvent: Partial<Record<ProductEventName, number>> = {};
  for (const step of FUNNEL_STEPS) {
    const people = new Set<string>();
    for (const row of rows) {
      if (row.name !== step.name) continue;
      const person = row.userId ?? row.anonymousId;
      if (person) people.add(person);
    }
    peopleByEvent[step.name] = people.size;
  }

  const funnel = buildFunnel(peopleByEvent);
  const maxPeople = Math.max(1, ...funnel.map((step) => step.people));

  const [cohortUsers, activityEvents] = await Promise.all([
    prisma.user.findMany({ select: { id: true, createdAt: true } }),
    prisma.productEvent.findMany({
      where: { name: { in: ["login_completed", "episode_marked"] }, userId: { not: null } },
      select: { userId: true, createdAt: true }
    })
  ]);

  const activityByUser = new Map<string, Date[]>();
  for (const event of activityEvents) {
    if (!event.userId) continue;
    const list = activityByUser.get(event.userId) ?? [];
    list.push(event.createdAt);
    activityByUser.set(event.userId, list);
  }

  const retention = computeRetention(
    cohortUsers.map((user: { id: string; createdAt: Date }) => ({
      userId: user.id,
      signedUpAt: user.createdAt,
      activityAt: activityByUser.get(user.id) ?? []
    }))
  );

  const [signups, onboardingSkipped, episodesMarked, logins] = await Promise.all([
    prisma.productEvent.count({ where: { name: "signup_completed", createdAt: { gte: since } } }),
    prisma.productEvent.count({ where: { name: "onboarding_skipped", createdAt: { gte: since } } }),
    prisma.productEvent.count({ where: { name: "episode_marked", createdAt: { gte: since } } }),
    prisma.productEvent.count({ where: { name: "login_completed", createdAt: { gte: since } } })
  ]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Funil de ativacao"
        description={`Pessoas distintas por etapa nos ultimos ${PERIOD_DAYS} dias. A maior queda entre etapas e onde o produto perde usuario.`}
      />

      <Card className="space-y-4">
        {funnel.map((step) => (
          <div key={step.name} className="space-y-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-ink">{step.label}</p>
              <p className="text-sm text-muted">
                <span className="font-semibold text-ink">{step.people}</span> pessoas
                {step.conversionFromPrevious !== null && <> · {formatPercent(step.conversionFromPrevious)} da etapa anterior</>}
                {step.conversionFromStart !== null && step.name !== FUNNEL_STEPS[0].name && (
                  <> · {formatPercent(step.conversionFromStart)} do inicio</>
                )}
              </p>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-surface-strong" aria-hidden="true">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${Math.round((step.people / maxPeople) * 100)}%` }}
              />
            </div>
          </div>
        ))}
        {rows.length === 0 && (
          <p className="section-copy">
            Nenhum evento ainda neste periodo. O funil comeca a encher com as primeiras visitas apos o deploy.
          </p>
        )}
      </Card>

      <Card className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Retencao</h2>
          <p className="mt-1 section-copy">
            Quem voltou (login ou episodio marcado) 1, 7 e 30 dias depois de criar a conta. So entra na conta quem
            ja teve tempo de voltar.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {retention.map((item) => (
            <div key={item.day} className="rounded-2xl border border-border p-4">
              <p className="eyebrow">D{item.day}</p>
              <p className="mt-2 text-3xl font-semibold text-ink">{formatPercent(item.rate)}</p>
              <p className="mt-1 text-sm text-muted">
                {item.retained} de {item.cohortSize} usuarios
              </p>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="eyebrow">Cadastros ({PERIOD_DAYS}d)</p>
          <p className="mt-2 text-3xl font-semibold text-ink">{signups}</p>
        </Card>
        <Card>
          <p className="eyebrow">Onboarding pulado</p>
          <p className="mt-2 text-3xl font-semibold text-ink">{onboardingSkipped}</p>
        </Card>
        <Card>
          <p className="eyebrow">Episodios marcados</p>
          <p className="mt-2 text-3xl font-semibold text-ink">{episodesMarked}</p>
        </Card>
        <Card>
          <p className="eyebrow">Logins</p>
          <p className="mt-2 text-3xl font-semibold text-ink">{logins}</p>
        </Card>
      </div>
    </div>
  );
}
