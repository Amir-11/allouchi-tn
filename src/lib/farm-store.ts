// The single place farm data is read and written. Today it lives in this browser only;
// moving to Lovable Cloud later means changing this file, not the screens.
import { useSyncExternalStore } from "react";

import { addDays, todayISO } from "./farm-rules";

export type SheepKind = "ewe" | "ram" | "lamb_m" | "lamb_f";
export type SheepStatus = "healthy" | "watch" | "sick" | "sold" | "dead";
export type TaskKind = "vaccine" | "treatment" | "checkup";

export interface Sheep {
  id: string;
  tag: string;
  kind: SheepKind;
  breed: string;
  birthDate: string;
  weightKg: number;
  status: SheepStatus;
}

export interface HealthTask {
  id: string;
  title: string;
  kind: TaskKind;
  target: string;
  dueDate: string;
  doneDate: string | null;
}

export interface Mating {
  id: string;
  eweTag: string;
  ramTag: string;
  matingDate: string;
  lambedDate: string | null;
  lambsCount: number;
}

export interface Txn {
  id: string;
  date: string;
  type: "income" | "expense";
  category: string;
  amount: number;
  note: string;
}

export interface FarmData {
  sheep: Sheep[];
  tasks: HealthTask[];
  matings: Mating[];
  txns: Txn[];
}

export const KIND_LABEL: Record<SheepKind, string> = {
  ewe: "نعجة",
  ram: "كبش",
  lamb_m: "علوش",
  lamb_f: "علوشة",
};

export const STATUS_LABEL: Record<SheepStatus, string> = {
  healthy: "لاباس",
  watch: "تحت المراقبة",
  sick: "مريض",
  sold: "تباع",
  dead: "مات",
};

export const TASK_KIND_LABEL: Record<TaskKind, string> = {
  vaccine: "تلقيح",
  treatment: "دواء",
  checkup: "كشف",
};

export const BREEDS = ["بربرين", "الغربي", "نوار تيبار", "سيسيلو-سارد"] as const;
export const EXPENSE_CATEGORIES = [
  "علف",
  "بيطري ودواء",
  "خدّامة",
  "ماء وضو",
  "حاجات أخرى",
] as const;
export const INCOME_CATEGORIES = ["بيع علالش", "بيع صوف", "بيع حليب", "مداخيل أخرى"] as const;

export function isActive(s: Sheep): boolean {
  return s.status !== "sold" && s.status !== "dead";
}

// ---------- example data ----------
function buildSeed(today: string): FarmData {
  const d = (n: number) => addDays(today, n);
  const rows: [string, SheepKind, string, number, number, SheepStatus][] = [
    ["TN-0101", "ram", "بربرين", 40, 82, "healthy"],
    ["TN-0102", "ram", "الغربي", 30, 76, "healthy"],
    ["TN-0110", "ewe", "بربرين", 52, 58, "healthy"],
    ["TN-0111", "ewe", "بربرين", 48, 55, "healthy"],
    ["TN-0112", "ewe", "بربرين", 44, 57, "watch"],
    ["TN-0113", "ewe", "الغربي", 41, 52, "healthy"],
    ["TN-0114", "ewe", "الغربي", 38, 54, "healthy"],
    ["TN-0115", "ewe", "نوار تيبار", 36, 61, "healthy"],
    ["TN-0116", "ewe", "نوار تيبار", 35, 60, "healthy"],
    ["TN-0117", "ewe", "بربرين", 33, 49, "sick"],
    ["TN-0118", "ewe", "بربرين", 30, 53, "healthy"],
    ["TN-0119", "ewe", "الغربي", 28, 51, "healthy"],
    ["TN-0120", "ewe", "سيسيلو-سارد", 27, 47, "healthy"],
    ["TN-0121", "ewe", "سيسيلو-سارد", 26, 46, "watch"],
    ["TN-0122", "ewe", "بربرين", 24, 50, "healthy"],
    ["TN-0123", "ewe", "بربرين", 22, 48, "healthy"],
    ["TN-0124", "ewe", "الغربي", 20, 47, "healthy"],
    ["TN-0125", "ewe", "بربرين", 60, 56, "sold"],
    ["TN-0201", "lamb_m", "بربرين", 5, 31, "healthy"],
    ["TN-0202", "lamb_m", "بربرين", 5, 33, "healthy"],
    ["TN-0203", "lamb_f", "الغربي", 4, 26, "healthy"],
    ["TN-0204", "lamb_f", "الغربي", 4, 25, "healthy"],
    ["TN-0205", "lamb_m", "نوار تيبار", 3, 22, "watch"],
    ["TN-0206", "lamb_f", "بربرين", 1, 9, "healthy"],
    ["TN-0207", "lamb_m", "بربرين", 1, 10, "healthy"],
    ["TN-0208", "lamb_m", "بربرين", 6, 38, "sold"],
  ];
  const sheep: Sheep[] = rows.map(([tag, kind, breed, months, weightKg, status], i) => ({
    id: `s${i + 1}`,
    tag,
    kind,
    breed,
    birthDate: d(-Math.round(months * 30.44)),
    weightKg,
    status,
  }));

  const tasks: HealthTask[] = [
    {
      id: "t1",
      title: "تلقيح ضد الجدري",
      kind: "vaccine",
      target: "القطيع الكل",
      dueDate: d(-3),
      doneDate: null,
    },
    {
      id: "t2",
      title: "زيارة البيطري",
      kind: "checkup",
      target: "TN-0117",
      dueDate: d(1),
      doneDate: null,
    },
    {
      id: "t3",
      title: "دواء الدود",
      kind: "treatment",
      target: "النعاج الكل",
      dueDate: d(4),
      doneDate: null,
    },
    {
      id: "t4",
      title: "تلقيح ضد الأنتيروتوكسيميا",
      kind: "vaccine",
      target: "العلالش الصغار",
      dueDate: d(18),
      doneDate: null,
    },
    {
      id: "t5",
      title: "قصّان الظلف",
      kind: "treatment",
      target: "القطيع الكل",
      dueDate: d(-20),
      doneDate: d(-19),
    },
    {
      id: "t6",
      title: "تلقيح ضد اللسان الأزرق",
      kind: "vaccine",
      target: "القطيع الكل",
      dueDate: d(-45),
      doneDate: d(-45),
    },
  ];

  const matings: Mating[] = [
    {
      id: "m1",
      eweTag: "TN-0110",
      ramTag: "TN-0101",
      matingDate: d(-145),
      lambedDate: null,
      lambsCount: 0,
    },
    {
      id: "m2",
      eweTag: "TN-0113",
      ramTag: "TN-0102",
      matingDate: d(-139),
      lambedDate: null,
      lambsCount: 0,
    },
    {
      id: "m3",
      eweTag: "TN-0115",
      ramTag: "TN-0101",
      matingDate: d(-110),
      lambedDate: null,
      lambsCount: 0,
    },
    {
      id: "m4",
      eweTag: "TN-0119",
      ramTag: "TN-0102",
      matingDate: d(-72),
      lambedDate: null,
      lambsCount: 0,
    },
    {
      id: "m5",
      eweTag: "TN-0122",
      ramTag: "TN-0101",
      matingDate: d(-180),
      lambedDate: d(-30),
      lambsCount: 2,
    },
  ];

  const t = (
    id: string,
    day: number,
    type: Txn["type"],
    category: string,
    amount: number,
    note: string,
  ): Txn => ({ id, date: d(day), type, category, amount, note });
  const txns: Txn[] = [
    t("x1", -2, "expense", "علف", 1850, "شعير وقرط"),
    t("x2", -5, "income", "بيع علالش", 3120, "4 علالش للسوق"),
    t("x3", -9, "expense", "بيطري ودواء", 240, "تلاقيح"),
    t("x4", -12, "expense", "خدّامة", 700, "خلاص الراعي"),
    t("x5", -33, "expense", "علف", 1700, "علف مركّز"),
    t("x6", -38, "income", "بيع علالش", 1560, "2 علالش"),
    t("x7", -41, "expense", "خدّامة", 700, "خلاص الراعي"),
    t("x8", -47, "expense", "ماء وضو", 135, ""),
    t("x9", -64, "expense", "علف", 1620, "تبن وشعير"),
    t("x10", -68, "income", "بيع حليب", 480, ""),
    t("x11", -71, "expense", "خدّامة", 700, "خلاص الراعي"),
    t("x12", -95, "income", "بيع علالش", 4680, "6 علالش للعيد"),
    t("x13", -98, "expense", "علف", 1540, ""),
    t("x14", -102, "expense", "بيطري ودواء", 310, "دواء الدود"),
    t("x15", -126, "expense", "علف", 1480, ""),
    t("x16", -130, "income", "بيع صوف", 390, "موسم الجزّان"),
    t("x17", -133, "expense", "خدّامة", 700, "خلاص الراعي"),
    t("x18", -155, "expense", "علف", 1390, ""),
    t("x19", -158, "income", "بيع علالش", 2340, "3 علالش"),
  ];

  return { sheep, tasks, matings, txns };
}

// ---------- storage ----------
const KEY = "3allouchi.farm.v1";
let state: FarmData | null = null;
let seedCache: FarmData | null = null;
const listeners = new Set<() => void>();

function seed(): FarmData {
  seedCache ??= buildSeed(todayISO());
  return seedCache;
}

function current(): FarmData {
  return state ?? seed();
}

function commit(next: FarmData) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage can be full or blocked; the screen still shows the change until reload.
  }
  for (const l of listeners) l();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** Load what this browser saved earlier. Call once on the client after the first render. */
export function hydrateFarm() {
  if (state) return;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return;
    state = JSON.parse(raw) as FarmData;
    for (const l of listeners) l();
  } catch {
    // Unreadable saved data: keep the example data.
  }
}

export function useFarm(): FarmData {
  return useSyncExternalStore(subscribe, current, seed);
}

function newId(): string {
  return crypto.randomUUID();
}

function nextTag(sheep: readonly Sheep[], offset = 0): string {
  let max = 0;
  for (const s of sheep) {
    const n = Number(s.tag.replace(/\D/g, ""));
    if (Number.isFinite(n) && n > max) max = n;
  }
  return `TN-${String(max + 1 + offset).padStart(4, "0")}`;
}

// ---------- actions ----------
export function tagExists(tag: string): boolean {
  const t = tag.trim().toLowerCase();
  return current().sheep.some((s) => s.tag.toLowerCase() === t);
}

export function suggestTag(): string {
  return nextTag(current().sheep);
}

export function addSheep(input: Omit<Sheep, "id">) {
  const f = current();
  commit({ ...f, sheep: [{ ...input, id: newId() }, ...f.sheep] });
}

export function setSheepStatus(id: string, status: SheepStatus) {
  const f = current();
  commit({ ...f, sheep: f.sheep.map((s) => (s.id === id ? { ...s, status } : s)) });
}

export function addTask(input: Omit<HealthTask, "id" | "doneDate">) {
  const f = current();
  commit({ ...f, tasks: [{ ...input, id: newId(), doneDate: null }, ...f.tasks] });
}

export function completeTask(id: string) {
  const f = current();
  const today = todayISO();
  commit({ ...f, tasks: f.tasks.map((t) => (t.id === id ? { ...t, doneDate: today } : t)) });
}

export function addMating(input: Pick<Mating, "eweTag" | "ramTag" | "matingDate">) {
  const f = current();
  commit({
    ...f,
    matings: [{ ...input, id: newId(), lambedDate: null, lambsCount: 0 }, ...f.matings],
  });
}

/** Marks the ewe as lambed and adds the newborn lambs to the flock. */
export function recordLambing(id: string, males: number, females: number, date: string) {
  const f = current();
  const mating = f.matings.find((m) => m.id === id);
  if (!mating) return;
  const mother = f.sheep.find((s) => s.tag === mating.eweTag);
  const lambs: Sheep[] = [];
  for (let i = 0; i < males + females; i++) {
    lambs.push({
      id: newId(),
      tag: nextTag(f.sheep, i),
      kind: i < males ? "lamb_m" : "lamb_f",
      breed: mother?.breed ?? BREEDS[0],
      birthDate: date,
      weightKg: 4,
      status: "healthy",
    });
  }
  commit({
    ...f,
    sheep: [...lambs, ...f.sheep],
    matings: f.matings.map((m) =>
      m.id === id ? { ...m, lambedDate: date, lambsCount: males + females } : m,
    ),
  });
}

export function addTxn(input: Omit<Txn, "id">) {
  const f = current();
  commit({ ...f, txns: [{ ...input, id: newId() }, ...f.txns] });
}

export function removeTxn(id: string) {
  const f = current();
  commit({ ...f, txns: f.txns.filter((t) => t.id !== id) });
}
