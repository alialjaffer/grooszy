import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";

const api = vi.hoisted(() => ({
  getTransactions: vi.fn(),
  getChartTransactions: vi.fn(),
  getMonthlyOverview: vi.fn(),
  getCategories: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => {} }),
  useSearchParams: () => new URLSearchParams(""),
}));
vi.mock("@/lib/api/overview", () => ({
  getTransactions: api.getTransactions,
  getChartTransactions: api.getChartTransactions,
  getMonthlyOverview: api.getMonthlyOverview,
}));
vi.mock("@/lib/api/categories", () => ({ getCategories: api.getCategories }));

import { TransactionsList } from "../TransactionsList";

const pending = () => new Promise<never>(() => {});

describe("TransactionsList", () => {
  beforeEach(() => {
    api.getTransactions.mockReset().mockImplementation(pending);
    api.getChartTransactions.mockReset().mockImplementation(pending);
    api.getMonthlyOverview.mockReset().mockImplementation(pending);
    api.getCategories.mockReset().mockImplementation(pending);
  });

  it("requests the chart rows without waiting for the page rows", async () => {
    render(<TransactionsList searchParams={{}} />);

    await waitFor(() => {
      expect(api.getTransactions).toHaveBeenCalledTimes(1);
      expect(api.getChartTransactions).toHaveBeenCalledTimes(1);
    });
  });
});
