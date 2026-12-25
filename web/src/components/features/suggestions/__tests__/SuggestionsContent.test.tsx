import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { SuggestionsContent, leadSuggestion } from "../SuggestionsContent";
import {
  getCardCoverageSuggestion,
  getRecurringSuggestion,
  getBnplSuggestion,
  getSalaryTrendSuggestion,
  getTransferMatchesSuggestion,
  setSuggestionDecision,
  clearSuggestionDecision,
} from "@/lib/api/suggestions";
import type {
  CardCoverageResponse,
  RecurringResponse,
  BnplResponse,
  SalaryTrendResponse,
  TransferMatchesResponse,
  SuggestionDecision,
} from "@/lib/api/types";

vi.mock("@/lib/api/suggestions", () => ({
  getCardCoverageSuggestion: vi.fn(),
  getRecurringSuggestion: vi.fn(),
  getBnplSuggestion: vi.fn(),
  getSalaryTrendSuggestion: vi.fn(),
  getTransferMatchesSuggestion: vi.fn(),
  setSuggestionDecision: vi.fn(),
  clearSuggestionDecision: vi.fn(),
}));

const withStatus = (status: string, decision: SuggestionDecision = "") => ({
  status,
  decision,
});

const coverage = (status: string, decision: SuggestionDecision = "") =>
  withStatus(status, decision) as unknown as CardCoverageResponse;
const recurring = (status: string, decision: SuggestionDecision = "") =>
  withStatus(status, decision) as unknown as RecurringResponse;
const bnpl = (status: string, decision: SuggestionDecision = "") =>
  withStatus(status, decision) as unknown as BnplResponse;
const salary = (status: string, decision: SuggestionDecision = "") =>
  withStatus(status, decision) as unknown as SalaryTrendResponse;
const transfers = (status: string, decision: SuggestionDecision = "") =>
  withStatus(status, decision) as unknown as TransferMatchesResponse;

describe("leadSuggestion", () => {
  it("leads with the first card that has data", () => {
    expect(
      leadSuggestion(coverage("ok"), recurring("ok"), bnpl("ok"), salary("ok"), transfers("ok"))
    ).toBe("coverage");
    expect(
      leadSuggestion(
        coverage("insufficient_data"),
        recurring("ok"),
        bnpl("ok"),
        salary("ok"),
        transfers("ok")
      )
    ).toBe("recurring");
    expect(
      leadSuggestion(
        coverage("insufficient_data"),
        recurring("insufficient_data"),
        bnpl("ok"),
        salary("ok"),
        transfers("ok")
      )
    ).toBe("bnpl");
  });

  it("gives salary and transfers a turn after the first three", () => {
    expect(
      leadSuggestion(
        coverage("insufficient_data"),
        recurring("insufficient_data"),
        bnpl("insufficient_data"),
        salary("ok"),
        transfers("ok")
      )
    ).toBe("salary");
    expect(
      leadSuggestion(
        coverage("insufficient_data"),
        recurring("insufficient_data"),
        bnpl("insufficient_data"),
        salary("insufficient_data"),
        transfers("ok")
      )
    ).toBe("transfers");
  });

  it("skips a dismissed card", () => {
    expect(
      leadSuggestion(
        coverage("ok", "dismissed"),
        recurring("ok"),
        bnpl("ok"),
        salary("ok"),
        transfers("ok")
      )
    ).toBe("recurring");
  });

  it("returns null when no card has data", () => {
    expect(
      leadSuggestion(
        coverage("insufficient_data"),
        recurring("insufficient_data"),
        bnpl("insufficient_data"),
        salary("insufficient_data"),
        transfers("insufficient_data")
      )
    ).toBeNull();
  });

  it("skips missing entries and leads with the first loaded card with data", () => {
    expect(
      leadSuggestion(null, recurring("ok"), bnpl("ok"), salary("ok"), transfers("ok"))
    ).toBe("recurring");
    expect(
      leadSuggestion(null, recurring("ok", "dismissed"), bnpl("ok"), salary("ok"), transfers("ok"))
    ).toBe("bnpl");
    expect(leadSuggestion(null, null, null, salary("ok"), transfers("ok"))).toBe("salary");
    expect(leadSuggestion(null, null, null, null, transfers("ok"))).toBe("transfers");
    expect(
      leadSuggestion(null, recurring("insufficient_data"), null, salary("ok", "dismissed"), null)
    ).toBeNull();
    expect(leadSuggestion(null, null, null, null, null)).toBeNull();
  });
});

const coverageOk: CardCoverageResponse = {
  status: "ok",
  period: { from: "2026-02", to: "2026-03" },
  summary: "Card payments exceed recorded purchases.",
  evidence: { months: [] },
  limits: "Sample limit.",
  next_step: "Import card statement.",
};

const recurringOk: RecurringResponse = {
  status: "ok",
  period: { from: "2026-02", to: "2026-04" },
  summary: "Recurring payments found.",
  evidence: { recurring_series: [] },
  limits: "Sample limit.",
  next_step: "Review recurring payments.",
};

const recurringInsufficient: RecurringResponse = {
  status: "insufficient_data",
  period: { from: "2026-02", to: "2026-02" },
  summary: "",
  evidence: { recurring_series: [] },
  limits: "Sample limit.",
  next_step: "Import more statements.",
};

const bnplOk: BnplResponse = {
  status: "ok",
  period: { from: "2026-02", to: "2026-04" },
  summary: "BNPL payments recorded.",
  evidence: { months: [] },
  limits: "Sample limit.",
  next_step: "Review BNPL payments.",
};

const salaryOk: SalaryTrendResponse = {
  status: "ok",
  period: { from: "2026-02", to: "2026-04" },
  summary: "Salary deposits recorded.",
  evidence: { months: [] },
  limits: "Sample limit.",
  next_step: "Compare salary trend.",
};

const transfersOk: TransferMatchesResponse = {
  status: "ok",
  period: { from: "2026-02", to: "2026-04" },
  summary: "Internal transfers matched.",
  evidence: { matches: [] },
  limits: "Sample limit.",
  next_step: "Review transfers.",
};

describe("SuggestionsContent", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(getCardCoverageSuggestion).mockResolvedValue(coverageOk);
    vi.mocked(getRecurringSuggestion).mockResolvedValue(recurringOk);
    vi.mocked(getBnplSuggestion).mockResolvedValue(bnplOk);
    vi.mocked(getSalaryTrendSuggestion).mockResolvedValue(salaryOk);
    vi.mocked(getTransferMatchesSuggestion).mockResolvedValue(transfersOk);
    vi.mocked(setSuggestionDecision).mockResolvedValue(undefined);
    vi.mocked(clearSuggestionDecision).mockResolvedValue(undefined);
  });

  it("leads with the first loaded card when the first suggestion request fails", async () => {
    vi.mocked(getCardCoverageSuggestion).mockRejectedValue(new Error("boom"));

    const { container } = render(<SuggestionsContent />);

    await waitFor(() => {
      expect(
        screen.getByText("Some suggestions could not load. The rest are shown below.")
      ).toHaveAttribute("role", "status");
    });

    expect(screen.queryByText("Credit card coverage")).not.toBeInTheDocument();
    const leadCards = container.querySelectorAll(".suggestion-card--lead");
    expect(leadCards).toHaveLength(1);
    expect(leadCards[0]).toHaveTextContent("Recurring payments");
  });

  it("skips a failed request and an insufficient_data card to lead with the next loaded card", async () => {
    vi.mocked(getCardCoverageSuggestion).mockRejectedValue(new Error("boom"));
    vi.mocked(getRecurringSuggestion).mockResolvedValue(recurringInsufficient);

    const { container } = render(<SuggestionsContent />);

    await waitFor(() => {
      expect(
        screen.getByText("Some suggestions could not load. The rest are shown below.")
      ).toBeInTheDocument();
    });

    const leadCards = container.querySelectorAll(".suggestion-card--lead");
    expect(leadCards).toHaveLength(1);
    expect(leadCards[0]).toHaveTextContent("BNPL trend");
  });

  it("keeps the first card as lead when a later suggestion request fails", async () => {
    vi.mocked(getRecurringSuggestion).mockRejectedValue(new Error("boom"));

    const { container } = render(<SuggestionsContent />);

    await waitFor(() => {
      expect(
        screen.getByText("Some suggestions could not load. The rest are shown below.")
      ).toBeInTheDocument();
    });

    const leadCards = container.querySelectorAll(".suggestion-card--lead");
    expect(leadCards).toHaveLength(1);
    expect(leadCards[0]).toHaveTextContent("Credit card coverage");
  });

  it("promotes the next loaded card when the lead card is dismissed after a partial load", async () => {
    vi.mocked(getCardCoverageSuggestion).mockRejectedValue(new Error("boom"));

    const { container } = render(<SuggestionsContent />);

    await waitFor(() => {
      expect(container.querySelectorAll(".suggestion-card--lead")).toHaveLength(1);
    });

    const recurringCard = container.querySelector(".suggestion-card--lead") as HTMLElement;
    fireEvent.click(within(recurringCard).getByRole("button", { name: "Dismiss" }));

    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Dismiss" }));

    await waitFor(() => {
      const leadCards = container.querySelectorAll(".suggestion-card--lead");
      expect(leadCards).toHaveLength(1);
      expect(leadCards[0]).toHaveTextContent("BNPL trend");
    });
  });

  it("assigns no lead card when every loaded suggestion lacks data after a failure", async () => {
    vi.mocked(getCardCoverageSuggestion).mockRejectedValue(new Error("boom"));
    vi.mocked(getRecurringSuggestion).mockResolvedValue(recurringInsufficient);
    vi.mocked(getBnplSuggestion).mockRejectedValue(new Error("boom"));
    vi.mocked(getSalaryTrendSuggestion).mockRejectedValue(new Error("boom"));
    vi.mocked(getTransferMatchesSuggestion).mockRejectedValue(new Error("boom"));

    const { container } = render(<SuggestionsContent />);

    await waitFor(() => {
      expect(
        screen.getByText("Some suggestions could not load. The rest are shown below.")
      ).toBeInTheDocument();
    });

    expect(container.querySelectorAll(".suggestion-card--lead")).toHaveLength(0);
  });
});
