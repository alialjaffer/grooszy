import { describe, it, expect, vi, beforeEach } from "vitest";

const probes = vi.hoisted(() => ({ probeHealth: vi.fn(), probeReadiness: vi.fn() }));

vi.mock("@/lib/health/probe", () => probes);
vi.mock("@/lib/auth/session", () => ({ readSession: async () => null }));
vi.mock("@/lib/auth/config", () => ({ getAuthConfig: () => ({ sessionSecret: "x" }) }));
vi.mock("@/components/ui/sign-out-button", () => ({ SignOutButton: () => null }));

import HealthPage from "../page";
import { ReadinessChecks } from "@/components/features/readiness-checks";

const pending = () => new Promise<never>(() => {});

describe("health probes", () => {
  beforeEach(() => {
    probes.probeHealth.mockReset().mockImplementation(pending);
    probes.probeReadiness.mockReset().mockImplementation(pending);
  });

  it.each([
    ["HealthPage", () => HealthPage()],
    ["ReadinessChecks", () => ReadinessChecks()],
  ])("%s starts both probes before either one resolves", async (_name, render) => {
    void render();
    await Promise.resolve();

    expect(probes.probeHealth).toHaveBeenCalledTimes(1);
    expect(probes.probeReadiness).toHaveBeenCalledTimes(1);
  });
});
