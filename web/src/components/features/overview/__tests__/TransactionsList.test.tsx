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

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function page(description: string) {
  return {
    rows: [
      {
        id: 1,
        posted_date: "2026-02-01",
        description,
        merchant_name: null,
        debit: 1000,
        credit: 0,
      },
    ],
    total_count: 1,
    total_debit: 1000,
    total_credit: 0,
  };
}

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

  it("keeps the newest transactions when an earlier request resolves last", async () => {
    const older = deferred<unknown>();
    const newer = deferred<unknown>();
    api.getTransactions
      .mockReset()
      .mockImplementationOnce(() => older.promise)
      .mockImplementationOnce(() => newer.promise);

    const { rerender, findByText, queryByText } = render(<TransactionsList searchParams={{}} />);
    await waitFor(() => expect(api.getTransactions).toHaveBeenCalledTimes(1));

    rerender(<TransactionsList searchParams={{ month: "2026-02" }} />);
    await waitFor(() => expect(api.getTransactions).toHaveBeenCalledTimes(2));

    newer.resolve(page("NEWER ROW"));
    await findByText("NEWER ROW");

    older.resolve(page("OLDER ROW"));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(queryByText("OLDER ROW")).toBeNull();
    expect(queryByText("NEWER ROW")).not.toBeNull();
  });
});
