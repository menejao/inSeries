"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ShareLinkButton } from "@/components/share/share-link-button";

/**
 * Publica/revoga o link publico do recap do periodo. O recap nasce privado;
 * so vira publico com clique explicito aqui, e revogar apaga o link na hora.
 */
export function RecapShareLinkButton({ year, month }: { year: number; month: number | null }) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const query = month === null ? `year=${year}` : `year=${year}&month=${month}`;
    fetch(`/api/recap/share-link?${query}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (!cancelled) setUrl(payload?.data?.url ?? null);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [year, month]);

  async function publish() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/recap/share-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year, month })
      });
      if (!response.ok) throw new Error("publish_failed");
      const payload = await response.json();
      setUrl(payload.data.url);
    } catch {
      setError("Não consegui publicar agora. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  async function revoke() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/recap/share-link", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year, month })
      });
      if (!response.ok) throw new Error("revoke_failed");
      setUrl(null);
    } catch {
      setError("Não consegui revogar agora. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-muted">Carregando compartilhamento…</p>;
  }

  return (
    <div className="space-y-2">
      {url ? (
        <div className="flex flex-wrap items-center gap-2">
          <ShareLinkButton url={url} title="Meu recap no inSeries" label="Compartilhar link do recap" />
          <Button variant="ghost" size="sm" onClick={revoke} loading={busy}>
            Revogar link
          </Button>
        </div>
      ) : (
        <Button variant="secondary" size="sm" onClick={publish} loading={busy}>
          Publicar link do recap
        </Button>
      )}
      <p className="text-xs text-subtle">
        {url
          ? "Quem tiver o link vê este recap. Revogar apaga o acesso na hora."
          : "Seu recap é privado. Publicar gera um link que qualquer pessoa pode abrir."}
      </p>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
