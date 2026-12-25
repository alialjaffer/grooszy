import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getChartTransactions, getTransactions } from "../overview";

describe("transactions requests", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset().mockResolvedValue({ ok: true, json: async () => ({}) });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("asks for the slim chart view with the same filters", async () => {
    await getChartTransactions({ from: "2026-01-01", limit: 500, offset: 0 });

    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.pathname).toBe("/api/bff/transactions");
    expect(url.searchParams.get("view")).toBe("chart");
    expect(url.searchParams.get("from")).toBe("2026-01-01");
    expect(url.searchParams.get("limit")).toBe("500");
  });

  it("does not ask for the chart view on the page request", async () => {
    await getTransactions({ limit: 50, offset: 0 });

    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.searchParams.has("view")).toBe(false);
    expect(url.searchParams.get("limit")).toBe("50");
  });
});
