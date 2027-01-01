import { describe, expect, it } from "vitest";
import { buildFunnel } from "@/lib/product-analytics/funnel";

describe("buildFunnel", () => {
  it("calcula conversao entre etapas e desde o inicio", () => {
    const funnel = buildFunnel({
      landing_viewed: 100,
      register_started: 40,
      signup_completed: 20,
      onboarding_completed: 15,
      first_series_added: 14,
      first_episode_marked: 10,
      push_subscribed: 5
    });

    expect(funnel[0].conversionFromPrevious).toBeNull();
    expect(funnel[1].conversionFromPrevious).toBeCloseTo(0.4);
    expect(funnel[2].conversionFromStart).toBeCloseTo(0.2);
    expect(funnel[6].people).toBe(5);
  });

  it("sem dados nao divide por zero", () => {
    const funnel = buildFunnel({});
    expect(funnel.every((step) => step.people === 0)).toBe(true);
    expect(funnel.every((step) => step.conversionFromStart === null)).toBe(true);
  });
});
