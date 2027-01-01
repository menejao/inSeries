import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata = { title: "Criar nova senha", robots: { index: false, follow: false } };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const params = await searchParams;
  return <ResetPasswordForm token={params.token ?? ""} />;
}
