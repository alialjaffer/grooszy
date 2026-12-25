import { describe, expect, it } from "vitest";
import { cn, lastDayOfMonth } from "./utils";

describe("cn", () => {
  it("joins class names and drops falsy values", () => {
    expect(cn("pill", false, undefined, "pill--pass", null)).toBe("pill pill--pass");
  });
});

describe("lastDayOfMonth", () => {
  it("returns the real last day of each month length, including leap years", () => {
    expect(lastDayOfMonth("2026-04")).toBe("2026-04-30");
    expect(lastDayOfMonth("2026-02")).toBe("2026-02-28");
    expect(lastDayOfMonth("2028-02")).toBe("2028-02-29");
    expect(lastDayOfMonth("2026-12")).toBe("2026-12-31");
  });
});
