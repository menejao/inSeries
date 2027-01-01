import { FUNNEL_STEPS, type ProductEventName } from "@/lib/product-analytics/events";

export type FunnelStepResult = {
  name: ProductEventName;
  label: string;
  /** Pessoas distintas (usuario ou anonimo) que fizeram o evento no periodo. */
  people: number;
  /** Conversao em relacao a etapa anterior (null na primeira). */
  conversionFromPrevious: number | null;
  /** Conversao em relacao a primeira etapa do funil. */
  conversionFromStart: number | null;
};

/**
 * Monta o funil a partir de contagens de pessoas distintas por evento.
 * Funcao pura para poder testar sem banco.
 */
export function buildFunnel(peopleByEvent: Partial<Record<ProductEventName, number>>): FunnelStepResult[] {
  const start = peopleByEvent[FUNNEL_STEPS[0].name] ?? 0;
  let previous: number | null = null;

  return FUNNEL_STEPS.map((step) => {
    const people = peopleByEvent[step.name] ?? 0;
    const result: FunnelStepResult = {
      name: step.name,
      label: step.label,
      people,
      conversionFromPrevious: previous === null || previous === 0 ? null : people / previous,
      conversionFromStart: start === 0 ? null : people / start
    };
    previous = people;
    return result;
  });
}
