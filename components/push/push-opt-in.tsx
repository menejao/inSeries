"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

type PushState = "loading" | "unsupported" | "not-configured" | "denied" | "subscribed" | "idle" | "error";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Opt-in de Web Push neste dispositivo. Sem provedor pago: a inscricao vai
 * para /api/push/subscribe e o envio e feito pelo servidor com VAPID proprio.
 * Se o servidor nao tiver VAPID configurado, o componente se esconde.
 */
export function PushOptIn({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<PushState>("loading");
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function check() {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        if (!cancelled) setState("unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        if (!cancelled) setState("denied");
        return;
      }

      try {
        const response = await fetch("/api/push/subscribe");
        if (!response.ok) throw new Error("status_failed");
        const { data } = (await response.json()) as { data: { configured: boolean; publicKey: string | null } };
        if (cancelled) return;
        if (!data.configured || !data.publicKey) {
          setState("not-configured");
          return;
        }
        setPublicKey(data.publicKey);

        const registration = await navigator.serviceWorker.ready;
        const existing = await registration.pushManager.getSubscription();
        if (!cancelled) setState(existing ? "subscribed" : "idle");
      } catch {
        if (!cancelled) setState("error");
      }
    }

    check();
    return () => {
      cancelled = true;
    };
  }, []);

  async function subscribe() {
    if (!publicKey) return;
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "idle");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource
      });
      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON())
      });
      if (!response.ok) throw new Error("subscribe_failed");
      setState("subscribed");
    } catch {
      setState("error");
    } finally {
      setBusy(false);
    }
  }

  async function unsubscribe() {
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint })
        });
        await subscription.unsubscribe();
      }
      setState("idle");
    } catch {
      setState("error");
    } finally {
      setBusy(false);
    }
  }

  if (state === "loading" || state === "not-configured" || state === "unsupported") {
    return null;
  }

  if (state === "denied") {
    return (
      <p className="section-copy">
        As notificações estão bloqueadas neste navegador. Para receber aviso de episódio novo, libere as
        notificações do site nas configurações do navegador.
      </p>
    );
  }

  return (
    <div className={compact ? "" : "space-y-2"}>
      {!compact && (
        <p className="section-copy">
          Receba um aviso neste dispositivo quando sair episódio novo de uma série que você acompanha.
        </p>
      )}
      {state === "subscribed" ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium text-ink">Avisos de episódio novo ativados neste dispositivo.</span>
          <Button variant="secondary" size="sm" onClick={unsubscribe} loading={busy}>
            Desativar
          </Button>
        </div>
      ) : (
        <Button size={compact ? "sm" : "md"} onClick={subscribe} loading={busy}>
          Ativar aviso de episódio novo
        </Button>
      )}
      {state === "error" && <p className="text-sm text-red-600">Não consegui ativar agora. Tente de novo em instantes.</p>}
    </div>
  );
}
