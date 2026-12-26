import { describe, expect, it } from "vitest";

import {
  byCategory,
  dailyGainGrams,
  expectedLambing,
  formatDT,
  lastMonths,
  nextDue,
  pregnancyProgress,
  taskState,
  totals,
} from "@/lib/farm-rules";
import { completeTask, getFarm, loadExample, sellSheep } from "@/lib/farm-store";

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

  it("uses the farmer's own pregnancy length and warning days", () => {
    expect(expectedLambing("2026-08-01", 147)).toBe("2026-12-26");
    expect(taskState("2026-12-28", null, "2026-12-25", 2)).toBe("upcoming");
  });

  it("shows how far along a pregnancy is", () => {
    expect(pregnancyProgress("2026-08-01", "2026-10-15", 150)).toBe(50);
    expect(pregnancyProgress("2026-08-01", "2027-03-01", 150)).toBe(100);
  });

  it("works out daily weight gain from the first and last weighing", () => {
    expect(
      dailyGainGrams([
        { date: "2026-12-11", kg: 22.5 },
        { date: "2026-12-01", kg: 20 },
      ]),
    ).toBe(250);
    expect(dailyGainGrams([{ date: "2026-12-01", kg: 20 }])).toBeNull();
  });

  it("schedules the next date of a repeating health task", () => {
    expect(nextDue("2026-12-25", 30)).toBe("2027-01-24");
    expect(nextDue("2026-12-25", 0)).toBeNull();
  });

  it("groups money by category, biggest first", () => {
    expect(
      byCategory([
        { category: "علف", amount: 300 },
        { category: "خدّامة", amount: 700 },
        { category: "علف", amount: 1000 },
      ]),
    ).toEqual([
      { category: "علف", amount: 1300, share: 65 },
      { category: "خدّامة", amount: 700, share: 35 },
    ]);
  });
});

describe("farm actions", () => {
  it("records a sale as income and takes the animal out of the flock", () => {
    loadExample();
    const before = getFarm();
    const sheep = before.sheep.find((s) => s.tag === "TN-0201");
    expect(sheep).toBeDefined();
    sellSheep(sheep?.id ?? "", 650, "2026-12-20");
    const after = getFarm();
    expect(after.sheep.find((s) => s.tag === "TN-0201")?.status).toBe("sold");
    expect(after.txns.length).toBe(before.txns.length + 1);
    expect(after.txns[0]).toMatchObject({ type: "income", amount: 650, date: "2026-12-20" });
  });

  it("adds the next date when a repeating task is done", () => {
    loadExample();
    const f = getFarm();
    const task = f.tasks.find((t) => !t.doneDate);
    expect(task).toBeDefined();
    expect(completeTask(task?.id ?? "")).toBeNull();
    expect(getFarm().tasks.length).toBe(f.tasks.length);
  });
});
