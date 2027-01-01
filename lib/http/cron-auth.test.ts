import { describe, expect, it } from "vitest";
import { isAuthorizedCronRequest } from "@/lib/http/cron-auth";

function requestWithAuth(value?: string): Request {
  return new Request("https://inseries.example/api/cron/catalog-sync", {
    headers: value ? { authorization: value } : undefined
  });
}

describe("isAuthorizedCronRequest", () => {
  it("recusa tudo quando CRON_SECRET nao esta definido (fail-closed)", () => {
    expect(isAuthorizedCronRequest(requestWithAuth("Bearer qualquer"), undefined)).toBe(false);
    expect(isAuthorizedCronRequest(requestWithAuth(), undefined)).toBe(false);
    expect(isAuthorizedCronRequest(requestWithAuth("Bearer qualquer"), "")).toBe(false);
  });

  it("aceita o Bearer correto", () => {
    expect(isAuthorizedCronRequest(requestWithAuth("Bearer segredo-cron"), "segredo-cron")).toBe(true);
  });

  it("recusa segredo errado, header ausente ou formato diferente", () => {
    expect(isAuthorizedCronRequest(requestWithAuth("Bearer errado"), "segredo-cron")).toBe(false);
    expect(isAuthorizedCronRequest(requestWithAuth(), "segredo-cron")).toBe(false);
    expect(isAuthorizedCronRequest(requestWithAuth("segredo-cron"), "segredo-cron")).toBe(false);
    expect(isAuthorizedCronRequest(requestWithAuth("Bearer segredo-cron-extra"), "segredo-cron")).toBe(false);
  });
});
