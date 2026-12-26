// The single place farm data is read and written. The farm is saved to the signed-in
// farmer's record in Lovable Cloud; screens only use the hooks and actions below.
import { useSyncExternalStore } from "react";

import type { Json } from "@/integrations/supabase/types";

import {
  addDays,
  clampGestation,
  clampSoon,
  daysBetween,
  GESTATION_DAYS,
  nextDue,
  SOON_DAYS,
  todayISO,
} from "./farm-rules";

export type SheepKind = "ewe" | "ram" | "lamb_m" | "lamb_f";
export type SheepStatus = "healthy" | "watch" | "sick" | "sold" | "dead";
export type TaskKind = "vaccine" | "treatment" | "checkup";
export type Theme = "dark" | "light";

export interface WeightEntry {
  date: string;
  kg: number;
}

export interface Sheep {
  id: string;
  tag: string;
  kind: SheepKind;
  breed: string;
  birthDate: string;
  weightKg: number;
  status: SheepStatus;
  motherTag: string | null;
  notes: string;
  weights: WeightEntry[];
  /** When and for how much the animal left the flock (sold or died). */
  exit: { date: string; price: number | null } | null;
}

export interface HealthTask {
  id: string;
  title: string;
  kind: TaskKind;
  target: string;
  dueDate: string;
  doneDate: string | null;
  /** 0 means the task does not repeat. */
  repeatDays: number;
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

export interface Settings {
  farmName: string;
  ownerName: string;
  theme: Theme;
  gestationDays: number;
  soonDays: number;
  /** True while the farm still shows the example data. */
  isExample: boolean;
}

export interface FarmData {
  sheep: Sheep[];
  tasks: HealthTask[];
  matings: Mating[];
  txns: Txn[];
  settings: Settings;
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
export const SALE_CATEGORY = INCOME_CATEGORIES[0];

export function isActive(s: Sheep): boolean {
  return s.status !== "sold" && s.status !== "dead";
}

const DEFAULT_SETTINGS: Settings = {
  farmName: "ضيعتي",
  ownerName: "",
  theme: "dark",
  gestationDays: GESTATION_DAYS,
  soonDays: SOON_DAYS,
  isExample: false,
};

const EMPTY: FarmData = { sheep: [], tasks: [], matings: [], txns: [], settings: DEFAULT_SETTINGS };

// ---------- example data ----------
function history(today: string, birthDate: string, kg: number, kind: SheepKind): WeightEntry[] {
  const ageNow = Math.max(1, daysBetween(birthDate, today));
  const lamb = kind === "lamb_m" || kind === "lamb_f";
  const out: WeightEntry[] = [];
  for (const back of [120, 90, 60, 30, 0]) {
    const age = ageNow - back;
    if (age < 0) continue;
    const w = lamb ? 4 + (kg - 4) * (age / ageNow) : kg * (1 - back / 3000);
    out.push({ date: addDays(today, -back), kg: Math.round(w * 10) / 10 });
  }
  return out;
}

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
  const sheep: Sheep[] = rows.map(([tag, kind, breed, months, weightKg, status], i) => {
    const birthDate = d(-Math.round(months * 30.44));
    return {
      id: `s${i + 1}`,
      tag,
      kind,
      breed,
      birthDate,
      weightKg,
      status,
      motherTag: tag === "TN-0206" || tag === "TN-0207" ? "TN-0122" : null,
      notes: "",
      weights: history(today, birthDate, weightKg, kind),
      exit: status === "sold" ? { date: d(-38), price: 780 } : null,
    };
  });

  const tasks: HealthTask[] = [
    {
      id: "t1",
      title: "تلقيح ضد الجدري",
      kind: "vaccine",
      target: "القطيع الكل",
      dueDate: d(-3),
      doneDate: null,
      repeatDays: 0,
    },
    {
      id: "t2",
      title: "زيارة البيطري",
      kind: "checkup",
      target: "TN-0117",
      dueDate: d(1),
      doneDate: null,
      repeatDays: 0,
    },
    {
      id: "t3",
      title: "دواء الدود",
      kind: "treatment",
      target: "النعاج الكل",
      dueDate: d(4),
      doneDate: null,
      repeatDays: 0,
    },
    {
      id: "t4",
      title: "تلقيح ضد الأنتيروتوكسيميا",
      kind: "vaccine",
      target: "العلالش الصغار",
      dueDate: d(18),
      doneDate: null,
      repeatDays: 0,
    },
    {
      id: "t5",
      title: "قصّان الظلف",
      kind: "treatment",
      target: "القطيع الكل",
      dueDate: d(-20),
      doneDate: d(-19),
      repeatDays: 0,
    },
    {
      id: "t6",
      title: "تلقيح ضد اللسان الأزرق",
      kind: "vaccine",
      target: "القطيع الكل",
      dueDate: d(-45),
      doneDate: d(-45),
      repeatDays: 0,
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

  return { sheep, tasks, matings, txns, settings: { ...DEFAULT_SETTINGS, isExample: true } };
}

/** Fills in anything an older or imported save is missing. Returns null when it is not a farm. */
function normalize(raw: unknown): FarmData | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<FarmData>;
  if (!Array.isArray(r.sheep) || !Array.isArray(r.tasks)) return null;
  if (!Array.isArray(r.matings) || !Array.isArray(r.txns)) return null;
  const s = { ...DEFAULT_SETTINGS, ...(r.settings ?? {}) };
  return {
    sheep: r.sheep.map((x) => ({
      ...x,
      motherTag: x.motherTag ?? null,
      notes: x.notes ?? "",
      weights: Array.isArray(x.weights) ? x.weights : [],
      exit: x.exit ?? null,
    })),
    tasks: r.tasks.map((x) => ({ ...x, repeatDays: x.repeatDays ?? 0 })),
    matings: r.matings,
    txns: r.txns,
    settings: {
      ...s,
      theme: s.theme === "light" ? "light" : "dark",
      gestationDays: clampGestation(s.gestationDays),
      soonDays: clampSoon(s.soonDays),
    },
  };
}

// ---------- state and saving ----------
export type SyncState = "idle" | "saving" | "saved" | "error";

const LEGACY_KEY = "3allouchi.farm.v1";
const THEME_KEY = "3allouchi.theme";
let state: FarmData | null = null;
let userId: string | null = null;
let sync: SyncState = "idle";
let saving = false;
let dirty = false;
const listeners = new Set<() => void>();

function current(): FarmData {
  return state ?? EMPTY;
}

function emit() {
  for (const l of listeners) l();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function setSync(next: SyncState) {
  sync = next;
  emit();
}

function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // The look still applies for this visit.
  }
}

async function push() {
  if (!userId) return;
  if (saving) {
    dirty = true;
    return;
  }
  saving = true;
  setSync("saving");
  const { supabase } = await import("@/integrations/supabase/client");
  do {
    dirty = false;
    const { error } = await supabase.from("farms").upsert({
      user_id: userId,
      data: current() as unknown as NonNullable<Json>,
      updated_at: new Date().toISOString(),
    });
    if (error) {
      saving = false;
      setSync("error");
      return;
    }
  } while (dirty);
  saving = false;
  setSync("saved");
}

function commit(next: FarmData) {
  const themeChanged = next.settings.theme !== current().settings.theme;
  state = next;
  if (themeChanged) applyTheme(next.settings.theme);
  emit();
  void push();
}

/** Loads the signed-in farmer's farm. A first sign-in keeps what this browser saved before. */
export async function loadFarm(uid: string) {
  if (userId === uid && state) return;
  const { supabase } = await import("@/integrations/supabase/client");
  const { data, error } = await supabase
    .from("farms")
    .select("data")
    .eq("user_id", uid)
    .maybeSingle();
  if (error) throw new Error("farm_load_failed");
  userId = uid;
  const saved = data ? normalize(data.data) : null;
  if (saved) {
    state = saved;
    sync = "saved";
  } else {
    let local: FarmData | null = null;
    try {
      const raw = window.localStorage.getItem(LEGACY_KEY);
      local = raw ? normalize(JSON.parse(raw)) : null;
      if (local && !local.settings.isExample)
        local.settings.isExample = !raw?.includes('"settings"');
    } catch {
      local = null;
    }
    state = local ?? buildSeed(todayISO());
    await push();
    try {
      window.localStorage.removeItem(LEGACY_KEY);
    } catch {
      // Nothing to clean up.
    }
  }
  applyTheme(current().settings.theme);
  emit();
}

/** Forgets the loaded farm when the farmer signs out. */
export function resetFarm() {
  state = null;
  userId = null;
  sync = "idle";
  emit();
}

export function retrySave() {
  void push();
}

export function useFarm(): FarmData {
  return useSyncExternalStore(subscribe, current, current);
}

export function useSyncState(): SyncState {
  return useSyncExternalStore(
    subscribe,
    () => sync,
    () => "idle" as const,
  );
}

export function getFarm(): FarmData {
  return current();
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

function patchSheep(id: string, fn: (s: Sheep) => Sheep): FarmData {
  const f = current();
  return { ...f, sheep: f.sheep.map((s) => (s.id === id ? fn(s) : s)) };
}

// ---------- flock ----------
export function tagExists(tag: string): boolean {
  const t = tag.trim().toLowerCase();
  return current().sheep.some((s) => s.tag.toLowerCase() === t);
}

export function suggestTag(): string {
  return nextTag(current().sheep);
}

export function addSheep(
  input: Pick<Sheep, "tag" | "kind" | "breed" | "birthDate" | "weightKg" | "motherTag">,
) {
  const f = current();
  const sheep: Sheep = {
    ...input,
    id: newId(),
    status: "healthy",
    notes: "",
    weights: [{ date: todayISO(), kg: input.weightKg }],
    exit: null,
  };
  commit({ ...f, sheep: [sheep, ...f.sheep] });
}

export function updateSheep(
  id: string,
  patch: Partial<Pick<Sheep, "kind" | "breed" | "birthDate" | "notes" | "motherTag">>,
) {
  commit(patchSheep(id, (s) => ({ ...s, ...patch })));
}

/** Health state of an animal that is in the flock; also brings one back after a wrong exit. */
export function setSheepStatus(id: string, status: "healthy" | "watch" | "sick") {
  commit(patchSheep(id, (s) => ({ ...s, status, exit: null })));
}

export function logWeight(id: string, kg: number, date: string) {
  commit(
    patchSheep(id, (s) => {
      const weights = [...s.weights.filter((w) => w.date !== date), { date, kg }].sort((a, b) =>
        a.date.localeCompare(b.date),
      );
      return { ...s, weights, weightKg: weights[weights.length - 1]?.kg ?? kg };
    }),
  );
}

/** Marks the animal as sold and records the price as income. */
export function sellSheep(id: string, price: number, date: string) {
  const sheep = current().sheep.find((s) => s.id === id);
  if (!sheep) return;
  const next = patchSheep(id, (s) => ({ ...s, status: "sold", exit: { date, price } }));
  const txn: Txn = {
    id: newId(),
    date,
    type: "income",
    category: SALE_CATEGORY,
    amount: price,
    note: `بيع ${sheep.tag}`,
  };
  commit({ ...next, txns: price > 0 ? [txn, ...next.txns] : next.txns });
}

export function markDead(id: string, date: string) {
  commit(patchSheep(id, (s) => ({ ...s, status: "dead", exit: { date, price: null } })));
}

export function removeSheep(id: string) {
  const f = current();
  commit({ ...f, sheep: f.sheep.filter((s) => s.id !== id) });
}

// ---------- health ----------
export function addTask(input: Omit<HealthTask, "id" | "doneDate">) {
  const f = current();
  commit({ ...f, tasks: [{ ...input, id: newId(), doneDate: null }, ...f.tasks] });
}

/** Marks a task done today; a repeating task gets its next date added. */
export function completeTask(id: string): string | null {
  const f = current();
  const today = todayISO();
  const task = f.tasks.find((t) => t.id === id);
  if (!task) return null;
  const again = nextDue(today, task.repeatDays);
  const tasks = f.tasks.map((t) => (t.id === id ? { ...t, doneDate: today } : t));
  if (again) tasks.unshift({ ...task, id: newId(), dueDate: again, doneDate: null });
  commit({ ...f, tasks });
  return again;
}

export function removeTask(id: string) {
  const f = current();
  commit({ ...f, tasks: f.tasks.filter((t) => t.id !== id) });
}

// ---------- breeding ----------
export function addMating(input: Pick<Mating, "eweTag" | "ramTag" | "matingDate">) {
  const f = current();
  commit({
    ...f,
    matings: [{ ...input, id: newId(), lambedDate: null, lambsCount: 0 }, ...f.matings],
  });
}

export function removeMating(id: string) {
  const f = current();
  commit({ ...f, matings: f.matings.filter((m) => m.id !== id) });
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
      motherTag: mating.eweTag,
      notes: "",
      weights: [{ date, kg: 4 }],
      exit: null,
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

// ---------- money ----------
export function addTxn(input: Omit<Txn, "id">) {
  const f = current();
  commit({ ...f, txns: [{ ...input, id: newId() }, ...f.txns] });
}

export function removeTxn(id: string) {
  const f = current();
  commit({ ...f, txns: f.txns.filter((t) => t.id !== id) });
}

/** Puts back a transaction removed by mistake. */
export function restoreTxn(txn: Txn) {
  const f = current();
  if (f.txns.some((t) => t.id === txn.id)) return;
  commit({ ...f, txns: [txn, ...f.txns] });
}

// ---------- settings and data ----------
export function updateSettings(patch: Partial<Settings>) {
  const f = current();
  const s = { ...f.settings, ...patch };
  commit({
    ...f,
    settings: {
      ...s,
      gestationDays: clampGestation(s.gestationDays),
      soonDays: clampSoon(s.soonDays),
    },
  });
}

/** Empties the farm so the farmer can enter the real flock; settings stay. */
export function startFresh() {
  commit({ ...EMPTY, settings: { ...current().settings, isExample: false } });
}

export function loadExample() {
  const seed = buildSeed(todayISO());
  commit({ ...seed, settings: { ...current().settings, isExample: true } });
}

export function exportFarm(): string {
  return JSON.stringify(current(), null, 2);
}

/** Replaces the farm with a backup file's contents. False when the file is not a backup. */
export function importFarm(text: string): boolean {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return false;
  }
  const next = normalize(parsed);
  if (!next) return false;
  commit(next);
  return true;
}
