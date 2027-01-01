/**
 * Eventos de funil do inSeries — analytics proprio, sem provedor externo e
 * sem PII. Nome novo so entra aqui (allowlist), para o funil nao virar lixo.
 */
export const PRODUCT_EVENTS = [
  "landing_viewed",
  "register_started",
  "signup_completed",
  "login_completed",
  "onboarding_completed",
  "onboarding_skipped",
  "first_series_added",
  "first_episode_marked",
  "episode_marked",
  "push_subscribed",
  "list_shared",
  "recap_shared",
  "password_reset_requested",
  "password_reset_completed"
] as const;

export type ProductEventName = (typeof PRODUCT_EVENTS)[number];

/** Eventos que o navegador pode enviar via /api/events (o resto e so servidor). */
export const CLIENT_PRODUCT_EVENTS: readonly ProductEventName[] = ["landing_viewed", "register_started"];

export function isProductEventName(value: string): value is ProductEventName {
  return (PRODUCT_EVENTS as readonly string[]).includes(value);
}

export function isClientProductEventName(value: string): value is ProductEventName {
  return CLIENT_PRODUCT_EVENTS.includes(value as ProductEventName);
}

/** Etapas do funil principal, na ordem, com rotulo para o painel admin. */
export const FUNNEL_STEPS: { name: ProductEventName; label: string }[] = [
  { name: "landing_viewed", label: "Viu a landing" },
  { name: "register_started", label: "Começou o cadastro" },
  { name: "signup_completed", label: "Criou conta" },
  { name: "onboarding_completed", label: "Concluiu o onboarding" },
  { name: "first_series_added", label: "Adicionou a 1ª série" },
  { name: "first_episode_marked", label: "Marcou o 1º episódio" },
  { name: "push_subscribed", label: "Ativou push" }
];
