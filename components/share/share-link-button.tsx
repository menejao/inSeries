"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

/**
 * Compartilha um link publico: share sheet nativo quando existe, senao copia
 * para a area de transferencia. `trackEndpoint` opcional registra o evento
 * de funil no servidor (best-effort).
 */
export function ShareLinkButton({
  url,
  title,
  text,
  label = "Compartilhar",
  trackEndpoint
}: {
  url: string;
  title: string;
  text?: string;
  label?: string;
  trackEndpoint?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function share() {
    if (trackEndpoint) {
      fetch(trackEndpoint, { method: "POST", keepalive: true }).catch(() => undefined);
    }
    const absoluteUrl = new URL(url, window.location.origin).toString();
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: absoluteUrl });
        return;
      } catch {
        // usuario cancelou ou navegador recusou: cai para copiar
      }
    }
    try {
      await navigator.clipboard.writeText(absoluteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copie o link:", absoluteUrl);
    }
  }

  return (
    <Button variant="secondary" size="sm" onClick={share}>
      {copied ? "Link copiado ✓" : label}
    </Button>
  );
}
