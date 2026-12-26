import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, Plus, Search, Tags } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  Chip,
  Empty,
  Field,
  FormDialog,
  PageHeader,
  Panel,
  Pill,
  STATUS_TONE,
  TagText,
} from "@/components/farm/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ageLabel, todayISO } from "@/lib/farm-rules";
import {
  addSheep,
  BREEDS,
  isActive,
  KIND_LABEL,
  STATUS_LABEL,
  suggestTag,
  tagExists,
  useFarm,
  type SheepKind,
} from "@/lib/farm-store";
import { pageHead } from "@/lib/page-head";

const FILTERS = [
  { value: "all", label: "الكل" },
  { value: "healthy", label: "لاباس" },
  { value: "watch", label: "تحت المراقبة" },
  { value: "sick", label: "مريض" },
  { value: "out", label: "خرجو" },
] as const;

const SORTS = [
  { value: "tag", label: "بالنمرة" },
  { value: "age", label: "الأصغر أوّل" },
  { value: "weight", label: "الأثقل أوّل" },
] as const;

const KINDS: SheepKind[] = ["ewe", "ram", "lamb_m", "lamb_f"];

const text = (v: unknown) => (typeof v === "string" && v ? v : undefined);

export const Route = createFileRoute("/_authenticated/flock")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { q?: string; status?: string; kind?: string; sort?: string } => {
    const q = text(search["q"]);
    const status = text(search["status"]);
    const kind = text(search["kind"]);
    const sort = text(search["sort"]);
    return {
      ...(q ? { q } : {}),
      ...(status ? { status } : {}),
      ...(kind ? { kind } : {}),
      ...(sort ? { sort } : {}),
    };
  },
  head: () => pageHead("القطيع", "كل راس في القطيع: النمرة، السلالة، العمر، الوزن والحالة الصحية."),
  component: FlockPage,
});

function FlockPage() {
  const farm = useFarm();
  const { q = "", status = "all", kind = "all", sort = "tag" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const today = todayISO();

  const set = (key: "q" | "status" | "kind" | "sort", value: string, empty: string) =>
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next = { ...prev };
        if (value && value !== empty) next[key] = value;
        else delete next[key];
        return next;
      },
    });

  const needle = q.trim().toLowerCase();
  const rows = farm.sheep
    .filter((s) => {
      if (status === "out" ? isActive(s) : status === "all" ? !isActive(s) : s.status !== status)
        return false;
      if (kind !== "all" && s.kind !== kind) return false;
      if (!needle) return true;
      return (
        s.tag.toLowerCase().includes(needle) ||
        s.breed.includes(needle) ||
        KIND_LABEL[s.kind].includes(needle)
      );
    })
    .sort((a, b) =>
      sort === "age"
        ? b.birthDate.localeCompare(a.birthDate)
        : sort === "weight"
          ? b.weightKg - a.weightKg
          : a.tag.localeCompare(b.tag),
    );
  const activeCount = farm.sheep.filter(isActive).length;

  return (
    <>
      <PageHeader
        title="القطيع"
        subtitle={`${activeCount} راس في الضيعة`}
        action={<AddSheepDialog />}
      />

      <div className="mb-3 grid gap-2 md:grid-cols-[minmax(0,1fr)_11rem_11rem]">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => set("q", e.target.value, "")}
            placeholder="لوّج بالنمرة ولا السلالة"
            aria-label="لوّج في القطيع"
            className="h-11 bg-card ps-9 text-base"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 md:contents">
          <Select dir="rtl" value={kind} onValueChange={(v) => set("kind", v, "all")}>
            <SelectTrigger className="h-11 w-full bg-card" aria-label="النوع">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الأنواع</SelectItem>
              {KINDS.map((k) => (
                <SelectItem key={k} value={k}>
                  {KIND_LABEL[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select dir="rtl" value={sort} onValueChange={(v) => set("sort", v, "tag")}>
            <SelectTrigger className="h-11 w-full bg-card" aria-label="الترتيب">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <Chip
            key={f.value}
            active={status === f.value}
            onClick={() => set("status", f.value, "all")}
          >
            {f.label}
          </Chip>
        ))}
      </div>

      <Panel>
        {rows.length === 0 ? (
          <Empty icon={Tags}>
            {farm.sheep.length === 0
              ? "القطيع فارغ. ابدا بـ «زيد راس»."
              : "ما لقينا حتى راس بالبحث هذا."}
          </Empty>
        ) : (
          <>
            <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_9rem_1rem] gap-3 border-b border-border px-4 py-2.5 text-xs font-medium text-muted-foreground md:grid">
              <span>الراس</span>
              <span>العمر</span>
              <span>الوزن</span>
              <span>الحالة</span>
              <span />
            </div>
            <ul className="divide-y divide-border">
              {rows.map((s) => (
                <li key={s.id}>
                  <Link
                    to="/sheep/$id"
                    params={{ id: s.id }}
                    aria-label={`حلّ ${s.tag}`}
                    className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-4 py-3 hover:bg-accent/40 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_9rem_1rem]"
                  >
                    <div className="min-w-0">
                      <TagText>{s.tag}</TagText>
                      <p className="truncate text-sm text-muted-foreground">
                        {KIND_LABEL[s.kind]} · {s.breed}
                        <span className="md:hidden">
                          {" "}
                          · {ageLabel(s.birthDate, today)} · {s.weightKg} كغ
                        </span>
                      </p>
                    </div>
                    <p className="hidden text-sm md:block">{ageLabel(s.birthDate, today)}</p>
                    <p className="num hidden text-sm md:block">{s.weightKg} كغ</p>
                    <div>
                      <Pill tone={STATUS_TONE[s.status]}>{STATUS_LABEL[s.status]}</Pill>
                    </div>
                    <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        {rows.length} من {farm.sheep.length}
      </p>
    </>
  );
}

function AddSheepDialog() {
  const farm = useFarm();
  const [open, setOpen] = useState(false);
  const [tag, setTag] = useState("");
  const [kind, setKind] = useState<SheepKind>("ewe");
  const [breed, setBreed] = useState<string>(BREEDS[0]);
  const [birthDate, setBirthDate] = useState("");
  const [weight, setWeight] = useState("");
  const [mother, setMother] = useState("none");

  const ewes = farm.sheep.filter((s) => s.kind === "ewe");

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setTag(suggestTag());
      setBirthDate(todayISO());
      setWeight("");
      setMother("none");
    }
  };

  const submit = () => {
    const cleanTag = tag.trim();
    const kg = Number(weight);
    if (!cleanTag) return "اكتب نمرة الراس.";
    if (tagExists(cleanTag)) return "النمرة هاذي موجودة من قبل.";
    if (!birthDate || birthDate > todayISO()) return "تاريخ الولادة موش صحيح.";
    if (!Number.isFinite(kg) || kg <= 0 || kg > 200) return "اكتب الوزن بالكيلو.";
    addSheep({
      tag: cleanTag,
      kind,
      breed,
      birthDate,
      weightKg: kg,
      motherTag: mother === "none" ? null : mother,
    });
    toast.success(`تزاد ${cleanTag} للقطيع`);
    return null;
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="زيد راس للقطيع"
      description="عمّر المعلومات متاع الراس الجديد."
      onSubmit={submit}
      trigger={
        <Button className="h-11 px-4 text-base">
          <Plus /> زيد راس
        </Button>
      }
    >
      <Field label="النمرة">
        <Input
          dir="ltr"
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          maxLength={20}
          className="h-11"
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="النوع">
          <Select dir="rtl" value={kind} onValueChange={(v) => setKind(v as SheepKind)}>
            <SelectTrigger className="h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {KINDS.map((k) => (
                <SelectItem key={k} value={k}>
                  {KIND_LABEL[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="السلالة">
          <Select dir="rtl" value={breed} onValueChange={setBreed}>
            <SelectTrigger className="h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BREEDS.map((b) => (
                <SelectItem key={b} value={b}>
                  {b}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="تاريخ الولادة">
          <Input
            type="date"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            className="h-11"
          />
        </Field>
        <Field label="الوزن (كغ)">
          <Input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.1"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            className="h-11"
          />
        </Field>
      </div>
      <Field label="الأم (إذا تعرفها)">
        <Select dir="rtl" value={mother} onValueChange={setMother}>
          <SelectTrigger className="h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">ما نعرفش</SelectItem>
            {ewes.map((s) => (
              <SelectItem key={s.id} value={s.tag}>
                {s.tag}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </FormDialog>
  );
}
