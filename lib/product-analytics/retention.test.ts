import { describe, expect, it } from "vitest";
import { computeRetention, type RetentionUser } from "@/lib/product-analytics/retention";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date("2027-02-15T12:00:00Z");

function user(daysAgo: number, activityDaysAfterSignup: number[]): RetentionUser {
  const signedUpAt = new Date(now.getTime() - daysAgo * DAY);
  return {
    userId: `u-${daysAgo}-${activityDaysAfterSignup.join("-")}`,
    signedUpAt,
    activityAt: activityDaysAfterSignup.map((d) => new Date(signedUpAt.getTime() + d * DAY + 60_000))
  };
}

describe("computeRetention", () => {
  it("mede D1/D7/D30 so com coorte velha o bastante", () => {
    const users = [
      user(40, [1, 7, 30]), // retido em todos
      user(40, [1]), // so D1
      user(40, []), // nenhum
      user(3, [1]) // novo demais para D7/D30, entra so no D1
    ];

    const [d1, d7, d30] = computeRetention(users, [1, 7, 30], now);

    expect(d1.cohortSize).toBe(4);
    expect(d1.retained).toBe(3);
    expect(d1.rate).toBeCloseTo(0.75);
    expect(d7.cohortSize).toBe(3);
    expect(d7.retained).toBe(1);
    expect(d30.cohortSize).toBe(3);
    expect(d30.retained).toBe(1);
  });

  it("sem coorte retorna rate null", () => {
    const [d30] = computeRetention([user(2, [1])], [30], now);
    expect(d30.cohortSize).toBe(0);
    expect(d30.rate).toBeNull();
  });
});
