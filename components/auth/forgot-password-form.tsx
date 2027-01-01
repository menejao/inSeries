"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

export function ForgotPasswordForm() {
  const [isPending, startTransition] = useTransition();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <Card className="mx-auto max-w-md space-y-5 animate-fade-in-up">
      <div className="space-y-1 text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-lg font-black text-primary-foreground">
          in
        </span>
        <h1 className="pt-2 text-2xl font-bold text-ink">Esqueci minha senha</h1>
        <p className="text-sm text-muted">Informe o e-mail da conta e enviamos um link para criar uma nova senha.</p>
      </div>

      {sent ? (
        <Alert variant="success" title="Confira seu e-mail">
          Se esse e-mail tiver conta no inSeries, o link de recuperação chega em instantes. Ele vale por 60 minutos.
        </Alert>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setError(null);
            const formData = new FormData(event.currentTarget);
            startTransition(async () => {
              const response = await fetch("/api/auth/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: formData.get("email") })
              });
              if (!response.ok) {
                const result = (await response.json().catch(() => ({}))) as { error?: string };
                setError(
                  result.error === "rate_limited"
                    ? "Muitas tentativas. Tente novamente em alguns instantes."
                    : "Preencha um e-mail válido."
                );
                return;
              }
              setSent(true);
            });
          }}
        >
          <div className="space-y-1.5">
            <label htmlFor="forgot-email" className="text-sm font-medium text-ink">
              Email
            </label>
            <Input id="forgot-email" name="email" type="email" placeholder="voce@email.com" autoComplete="email" required />
          </div>
          <Button className="w-full" size="lg" disabled={isPending} loading={isPending}>
            Enviar link de recuperação
          </Button>
        </form>
      )}

      {error ? (
        <Alert variant="danger" title="Não foi possível continuar">
          {error}
        </Alert>
      ) : null}

      <p className="text-center text-sm text-muted">
        Lembrou a senha?{" "}
        <Link href="/login" className="link-accent">
          Entrar
        </Link>
      </p>
    </Card>
  );
}
