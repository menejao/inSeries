import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/server";
import { LandingPage } from "@/components/landing/landing-page";
import { DashboardHome } from "@/components/dashboard/dashboard-home";

/** Fase 3/4 — "/" is two completely different products depending on auth: full marketing Landing, or the Dashboard Home. */
export default async function RootPage() {
  const user = await getCurrentUser();

  // Conta nova (ou antiga sem nenhuma serie) passa pelo onboarding de 1 minuto
  // antes do dashboard vazio. Quem ja acompanha series foi marcado como
  // concluido no backfill da migration.
  if (user && !user.onboardingCompletedAt) {
    redirect("/onboarding");
  }

  return user ? <DashboardHome user={user} /> : <LandingPage />;
}
