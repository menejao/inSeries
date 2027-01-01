"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { STREAMING_PROVIDERS } from "@/lib/onboarding/providers";
import { cn } from "@/lib/utils";

/** Edita os streamings assinados usados pelo filtro "nos meus streamings". */
export function StreamingProvidersForm({ initial }: { initial: string[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set(initial));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggle(provider: string) {
    setSaved(false);
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(provider)) {
        next.delete(provider);
      } else {
        next.add(provider);
      }
      return next;
    });
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/me/streamings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ streamingProviders: [...selected] })
      });
      if (!response.ok) throw new Error("save_failed");
      setSaved(true);
    } catch {
      setError("Não consegui salvar agora. Tente de novo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {STREAMING_PROVIDERS.map((provider) => {
          const isSelected = selected.has(provider);
          return (
            <button
              key={provider}
              type="button"
              aria-pressed={isSelected}
              onClick={() => toggle(provider)}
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
      <div className="flex items-center gap-3">
        <Button size="sm" onClick={save} loading={saving}>
          Salvar streamings
        </Button>
        {saved && <p className="text-sm text-muted">Salvo ✓</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}
