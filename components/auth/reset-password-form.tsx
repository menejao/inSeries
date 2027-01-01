"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <Card className="mx-auto max-w-md space-y-5 animate-fade-in-up">
      <div className="space-y-1 text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-lg font-black text-primary-foreground">
          in
        </span>
        <h1 className="pt-2 text-2xl font-bold text-ink">Criar nova senha</h1>
        <p className="text-sm text-muted">Escolha uma senha nova para voltar a acompanhar suas séries.</p>
      </div>

      {!token ? (
        <Alert variant="danger" title="Link inválido">
          Este link de recuperação está incompleto. Peça um novo em{" "}
          <Link href="/forgot-password" className="link-accent">
            esqueci minha senha
          </Link>
          .
        </Alert>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setError(null);
            const formData = new FormData(event.currentTarget);
            const password = String(formData.get("password") ?? "");
            const confirmation = String(formData.get("confirmation") ?? "");
            if (password !== confirmation) {
              setError("As senhas não conferem.");
              return;
            }
            startTransition(async () => {
              const response = await fetch("/api/auth/reset-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token, password })
              });
              if (!response.ok) {
                const result = (await response.json().catch(() => ({}))) as { error?: string };
                setError(
                  result.error === "invalid_or_expired_token"
                    ? "Este link expirou ou já foi usado. Peça um novo."
                    : "Não foi possível redefinir agora. Tente novamente."
                );
                return;
              }
              router.push("/login");
              router.refresh();
            });
          }}
        >
          <div className="space-y-1.5">
            <label htmlFor="reset-password" className="text-sm font-medium text-ink">
              Nova senha
            </label>
            <Input
              id="reset-password"
              name="password"
              type="password"
              placeholder="Mínimo 8 caracteres"
              minLength={8}
              autoComplete="new-password"
              required
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="reset-confirmation" className="text-sm font-medium text-ink">
              Confirmar nova senha
            </label>
            <Input
              id="reset-confirmation"
              name="confirmation"
              type="password"
              placeholder="Repita a nova senha"
              minLength={8}
              autoComplete="new-password"
              required
            />
          </div>
          <Button className="w-full" size="lg" disabled={isPending} loading={isPending}>
            Salvar nova senha
          </Button>
        </form>
      )}

      {error ? (
        <Alert variant="danger" title="Não foi possível continuar">
          {error}
        </Alert>
      ) : null}

      <p className="text-center text-sm text-muted">
        <Link href="/login" className="link-accent">
          Voltar para entrar
        </Link>
      </p>
    </Card>
  );
}
