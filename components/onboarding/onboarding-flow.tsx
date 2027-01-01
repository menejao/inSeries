"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { PosterImage } from "@/components/media/poster-image";
import { PushOptIn } from "@/components/push/push-opt-in";
import { STREAMING_PROVIDERS } from "@/lib/onboarding/providers";
import { cn } from "@/lib/utils";

export type OnboardingSeries = {
  id: string;
  slug: string;
  title: string;
  year: number | null;
  posterUrl: string | null;
  genres: string[];
};

const MIN_SERIES = 3;

/**
 * Onboarding de 1 minuto em uma tela so: escolher series que ja assiste
 * (entram como "Assistindo"), marcar os streamings que assina e, se quiser,
 * ativar o aviso de episodio novo. Pular e sempre possivel.
 */
export function OnboardingFlow({ series, firstName }: { series: OnboardingSeries[]; firstName: string }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [providers, setProviders] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCount = selected.size;
  const canFinish = selectedCount >= MIN_SERIES;
  const progressLabel = useMemo(
    () =>
      canFinish
        ? `${selectedCount} séries escolhidas. Pronto para começar!`
        : `Escolha pelo menos ${MIN_SERIES} séries que você já assiste (${selectedCount}/${MIN_SERIES})`,
    [canFinish, selectedCount]
  );

  function toggle(setter: React.Dispatch<React.SetStateAction<Set<string>>>, value: string) {
    setter((current) => {
      const next = new Set(current);
      if (next.has(value)) {
        next.delete(value);
      } else {
        next.add(value);
      }
      return next;
    });
  }

  async function finish(skip = false) {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          seriesIds: skip ? [] : [...selected],
          streamingProviders: skip ? [] : [...providers],
          skipped: skip
        })
      });
      if (!response.ok) throw new Error("onboarding_failed");
      router.push("/");
      router.refresh();
    } catch {
      setError("Não consegui salvar agora. Tente de novo em instantes.");
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8">
      <header className="space-y-2">
        <p className="eyebrow">Bem-vindo ao inSeries</p>
        <h1 className="section-title">Vamos montar sua lista, {firstName}?</h1>
        <p className="section-copy">
          Leva menos de um minuto: marque as séries que você já assiste e a gente cuida de avisar quando sair
          episódio novo e de mostrar onde você parou.
        </p>
      </header>

      <section aria-label="Séries que você já assiste" className="space-y-3">
        <h2 className="text-lg font-semibold text-ink">Quais séries você já assiste?</h2>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {series.map((item) => {
            const isSelected = selected.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggle(setSelected, item.id)}
                className={cn(
                  "group overflow-hidden rounded-2xl border text-left transition",
                  isSelected ? "border-primary ring-2 ring-primary" : "border-border hover:border-border-strong"
                )}
              >
                <div className="aspect-[2/3]">
                  <PosterImage src={item.posterUrl} alt={item.title} sizes="(min-width: 1024px) 160px, 33vw" />
                </div>
                <div className="space-y-0.5 p-2">
                  <p className="line-clamp-2 text-sm font-medium text-ink">{item.title}</p>
                  <p className="text-xs text-muted">
                    {item.year ?? ""}
                    {item.genres[0] ? ` · ${item.genres[0]}` : ""}
                  </p>
                  {isSelected && <p className="text-xs font-semibold text-primary">Assistindo ✓</p>}
                </div>
              </button>
            );
          })}
        </div>
        {series.length === 0 && (
          <p className="section-copy">O catálogo ainda está sendo populado. Você pode pular e explorar depois.</p>
        )}
      </section>

      <section aria-label="Streamings que você assina" className="space-y-3">
        <h2 className="text-lg font-semibold text-ink">Quais streamings você assina?</h2>
        <p className="section-copy">Usamos isso para destacar o que está disponível no que você já paga.</p>
        <div className="flex flex-wrap gap-2">
          {STREAMING_PROVIDERS.map((provider) => {
            const isSelected = providers.has(provider);
            return (
              <button
                key={provider}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggle(setProviders, provider)}
                className={cn(
                  "rounded-full border px-4 py-2 text-sm font-medium transition",
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-ink hover:border-border-strong"
                )}
              >
                {provider}
              </button>
            );
          })}
        </div>
      </section>

      <section aria-label="Aviso de episódio novo" className="space-y-2">
        <h2 className="text-lg font-semibold text-ink">Quer aviso quando sair episódio novo?</h2>
        <PushOptIn compact />
      </section>

      <footer className="space-y-3 border-t border-border pt-5">
        <p className="text-sm text-muted" aria-live="polite">
          {progressLabel}
        </p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg" disabled={!canFinish} loading={saving} onClick={() => finish(false)}>
            Começar a acompanhar
          </Button>
          <Button variant="ghost" size="lg" disabled={saving} onClick={() => finish(true)}>
            Pular por agora
          </Button>
        </div>
      </footer>
    </div>
  );
}
