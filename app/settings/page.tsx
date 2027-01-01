import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";
import { LogoutButton } from "@/components/auth/logout-button";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { InstallAppButton } from "@/components/pwa/install-app-button";
import { PushOptIn } from "@/components/push/push-opt-in";
import { StreamingProvidersForm } from "@/components/settings/streaming-providers-form";
import { ProfileDetailsForm } from "@/components/social/profile-details-form";
import { ProfilePrivacyForm } from "@/components/social/profile-privacy-form";
import { AutoPauseForm } from "@/components/social/auto-pause-form";
import { requireUser } from "@/lib/auth/server";
import { prisma } from "@/lib/db/prisma";

type SettingsTab = "perfil" | "privacidade" | "notificacoes" | "aparencia" | "conta";
const VALID_TABS: SettingsTab[] = ["perfil", "privacidade", "notificacoes", "aparencia", "conta"];

/**
 * Fase 19 (INSERIES-PRODUCT-EXPERIENCE-REVOLUTION-01) — "Não criar uma única página longa com
 * todos os campos. Utilizar navegação interna adequada." Agrupado por dominio real (so os que
 * ja tem dado por tras — Notificacoes/Seguranca/Dados/Integracoes nao existem como feature
 * ainda, criar aba vazia pra eles seria interface desonesta). `Tabs` com `?tab=`, mesmo padrao
 * ja usado por /feed e /calendar.
 */
export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const params = await searchParams;
  const tab: SettingsTab = VALID_TABS.includes(params.tab as SettingsTab) ? (params.tab as SettingsTab) : "perfil";

  const user = await requireUser();
  const fullUser = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: {
      name: true,
      username: true,
      bio: true,
      avatarUrl: true,
      isProfilePrivate: true,
      showWatchedSeries: true,
      showWatchingSeries: true,
      showLists: true,
      showReviews: true,
      showActivity: true,
      autoPauseInactiveSeries: true,
      autoPauseInactiveDays: true,
      streamingProviders: true
    }
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Configuracoes</p>
        <h1 className="section-title">Configuracoes</h1>
      </div>

      <Tabs
        label="Secoes de configuracoes"
        items={[
          { href: "/settings", label: "Perfil" },
          { href: "/settings?tab=privacidade", label: "Privacidade" },
          { href: "/settings?tab=notificacoes", label: "Notificacoes" },
          { href: "/settings?tab=aparencia", label: "Aparencia" },
          { href: "/settings/data", label: "Dados" },
          { href: "/settings?tab=conta", label: "Conta" }
        ]}
        active={tab === "perfil" ? "/settings" : `/settings?tab=${tab}`}
      />

      {tab === "perfil" ? (
        <div className="space-y-4">
          <Card>
            <h2 className="text-lg font-semibold text-ink">Editar perfil</h2>
            <p className="mt-1 section-copy">Nome, username, bio e avatar sao aplicados ao seu perfil publico.</p>
            <div className="mt-5">
              <ProfileDetailsForm initial={fullUser} />
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-ink">Meus streamings</h2>
            <p className="mt-1 section-copy">
              Marque os streamings que voce assina para filtrar o catalogo pelo que esta disponivel neles.
            </p>
            <div className="mt-5">
              <StreamingProvidersForm initial={fullUser.streamingProviders} />
            </div>
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-ink">Acompanhamento</h2>
            <p className="mt-1 section-copy">
              Series marcadas como Assistindo sem nenhum episodio novo por um tempo podem ser pausadas automaticamente — nunca abandonadas.
            </p>
            <div className="mt-5">
              <AutoPauseForm
                initial={{ autoPauseInactiveSeries: fullUser.autoPauseInactiveSeries, autoPauseInactiveDays: fullUser.autoPauseInactiveDays }}
              />
            </div>
          </Card>
        </div>
      ) : null}

      {tab === "privacidade" ? (
        <Card>
          <h2 className="text-lg font-semibold text-ink">Privacidade</h2>
          <p className="mt-1 section-copy">Controle o que aparece no seu perfil publico.</p>
          <div className="mt-5">
            <ProfilePrivacyForm initial={fullUser} />
          </div>
        </Card>
      ) : null}

      {tab === "notificacoes" ? (
        <Card>
          <h2 className="text-lg font-semibold text-ink">Aviso de episodio novo</h2>
          <p className="mt-1 section-copy">
            Um aviso por dia, no maximo, quando sair episodio novo de uma serie que voce acompanha. A inscricao e
            por dispositivo: ative em cada aparelho que quiser receber.
          </p>
          <div className="mt-5">
            <PushOptIn />
          </div>
        </Card>
      ) : null}

      {tab === "aparencia" ? (
        <div className="space-y-4">
          <Card className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-ink">Aparencia</h2>
              <p className="mt-1 text-sm text-muted">Alterne entre tema claro e escuro.</p>
            </div>
            <ThemeToggle />
          </Card>

          <Card className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-ink">Atalho na tela inicial</h2>
              <p className="mt-1 text-sm text-muted">Instale o inSeries como app no seu celular, com icone proprio.</p>
            </div>
            <InstallAppButton />
          </Card>
        </div>
      ) : null}

      {tab === "conta" ? (
        <Card>
          <h2 className="text-lg font-semibold text-ink">Conta</h2>
          <p className="mt-1 text-sm text-muted">Sessao segura por cookie, senha com hash e alteracoes restritas ao proprio usuario.</p>
          <div className="mt-4">
            <LogoutButton />
          </div>
        </Card>
      ) : null}
    </div>
  );
}
