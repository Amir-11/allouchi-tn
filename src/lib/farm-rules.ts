// Pure farm rules: dates, statuses and money. No browser APIs here so they can be tested.

export const GESTATION_DAYS = 150;
export const SOON_DAYS = 7;

export const MONTHS = [
  "جانفي",
  "فيفري",
  "مارس",
  "أفريل",
  "ماي",
  "جوان",
  "جويلية",
  "أوت",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
] as const;

export function todayISO(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
}

export function expectedLambing(matingDate: string, gestationDays = GESTATION_DAYS): string {
  return addDays(matingDate, gestationDays);
}

/** How far along a pregnancy is, 0 to 100. */
export function pregnancyProgress(
  matingDate: string,
  today: string,
  gestationDays = GESTATION_DAYS,
): number {
  const pct = (daysBetween(matingDate, today) / gestationDays) * 100;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

export function clampGestation(days: number): number {
  return Math.max(140, Math.min(155, Math.round(days) || GESTATION_DAYS));
}

export function clampSoon(days: number): number {
  return Math.max(1, Math.min(30, Math.round(days) || SOON_DAYS));
}

/** Date of the next repeat of a health task, or null when it does not repeat. */
export function nextDue(doneDate: string, repeatDays: number): string | null {
  return repeatDays > 0 ? addDays(doneDate, repeatDays) : null;
}

export interface WeightPoint {
  date: string;
  kg: number;
}

/** Average daily weight gain in grams between the first and last weighing. */
export function dailyGainGrams(weights: readonly WeightPoint[]): number | null {
  if (weights.length < 2) return null;
  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (!first || !last) return null;
  const days = daysBetween(first.date, last.date);
  if (days <= 0) return null;
  return Math.round(((last.kg - first.kg) * 1000) / days);
}

/** Amounts summed per category, biggest first, with each one's share of the total (0 to 100). */
export function byCategory(lines: readonly { category: string; amount: number }[]) {
  const sums = new Map<string, number>();
  let total = 0;
  for (const l of lines) {
    sums.set(l.category, (sums.get(l.category) ?? 0) + l.amount);
    total += l.amount;
  }
  return [...sums]
    .map(([category, amount]) => ({
      category,
      amount,
      share: total > 0 ? Math.round((amount / total) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export type TaskState = "done" | "overdue" | "soon" | "upcoming";

export function taskState(
  dueDate: string,
  doneDate: string | null,
  today: string,
  soonDays = SOON_DAYS,
): TaskState {
  if (doneDate) return "done";
  const left = daysBetween(today, dueDate);
  if (left < 0) return "overdue";
  if (left <= soonDays) return "soon";
  return "upcoming";
}

export interface MoneyLine {
  type: "income" | "expense";
  amount: number;
}

export function totals(lines: readonly MoneyLine[]) {
  let income = 0;
  let expense = 0;
  for (const l of lines) {
    if (l.type === "income") income += l.amount;
    else expense += l.amount;
  }
  return { income, expense, profit: income - expense };
}

export function formatDT(amount: number): string {
  const n = amount.toLocaleString("en-US", { maximumFractionDigits: 3 });
  return `${n} د.ت`;
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d ?? ""}/${m ?? ""}/${y ?? ""}`;
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

/** The month before (-1) or after (+1) a YYYY-MM key. */
export function shiftMonth(key: string, by: number): string {
  const idx = Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1 + by;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`;
}

export function monthName(key: string): string {
  return MONTHS[Number(key.slice(5, 7)) - 1] ?? "";
}

/** Month keys (YYYY-MM) for the last `n` months, oldest first, ending with today's month. */
export function lastMonths(today: string, n: number): string[] {
  const base = Number(today.slice(0, 4)) * 12 + Number(today.slice(5, 7)) - 1;
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const idx = base - i;
    out.push(`${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`);
  }
  return out;
}

export function ageLabel(birthDate: string, today: string): string {
  const months = Math.max(0, Math.floor(daysBetween(birthDate, today) / 30.44));
  if (months < 1) return "أقل من شهر";
  if (months === 1) return "شهر";
  if (months === 2) return "شهرين";
  if (months < 11) return `${months} شهور`;
  if (months < 12) return `${months} شهر`;
  const years = Math.floor(months / 12);
  if (years === 1) return "عام";
  if (years === 2) return "عامين";
  return `${years} سنين`;
}
