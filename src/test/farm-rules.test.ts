import { describe, expect, it } from "vitest";

import { expectedLambing, formatDT, lastMonths, taskState, totals } from "@/lib/farm-rules";

describe("farm rules", () => {
  it("expects lambing 150 days after mating", () => {
    expect(expectedLambing("2026-08-01")).toBe("2026-12-29");
  });

  it("flags a health task by its due date", () => {
    const today = "2026-12-25";
    expect(taskState("2026-12-24", null, today)).toBe("overdue");
    expect(taskState("2026-12-25", null, today)).toBe("soon");
    expect(taskState("2027-01-01", null, today)).toBe("soon");
    expect(taskState("2027-01-02", null, today)).toBe("upcoming");
    expect(taskState("2026-12-01", "2026-12-02", today)).toBe("done");
  });

  it("computes profit as income minus expenses", () => {
    expect(
      totals([
        { type: "income", amount: 3120 },
        { type: "expense", amount: 1850 },
        { type: "expense", amount: 240.5 },
      ]),
    ).toEqual({ income: 3120, expense: 2090.5, profit: 1029.5 });
  });

  it("shows money in Tunisian dinars", () => {
    expect(formatDT(1850)).toBe("1,850 د.ت");
    expect(formatDT(12.35)).toBe("12.35 د.ت");
  });

  it("lists the last months across a year change", () => {
    expect(lastMonths("2027-02-10", 4)).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
  });
});
