"use client";

import { useEffect } from "react";
import type { ProductEventName } from "@/lib/product-analytics/events";

const ANONYMOUS_ID_KEY = "inseries-anonymous-id";

function getAnonymousId(): string {
  try {
    const existing = window.localStorage.getItem(ANONYMOUS_ID_KEY);
    if (existing) return existing;
    const created = crypto.randomUUID();
    window.localStorage.setItem(ANONYMOUS_ID_KEY, created);
    return created;
  } catch {
    return crypto.randomUUID();
  }
}

/**
 * Dispara um evento de funil do navegador (allowlist em /api/events).
 * Uma vez por montagem; falha de rede e ignorada de proposito.
 */
export function TrackEvent({ name }: { name: ProductEventName }) {
  useEffect(() => {
    const anonymousId = getAnonymousId();
    fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, anonymousId }),
      keepalive: true
    }).catch(() => undefined);
  }, [name]);

  return null;
}
