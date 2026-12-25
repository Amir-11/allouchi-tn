import { createFileRoute } from "@tanstack/react-router";
import { Plus, Search } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Empty, Field, PageHeader, Panel, Pill, TagText, type Tone } from "@/components/farm/bits";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
  setSheepStatus,
  STATUS_LABEL,
  suggestTag,
  tagExists,
  useFarm,
  type SheepKind,
  type SheepStatus,
} from "@/lib/farm-store";

const FILTERS = [
  { value: "all", label: "الكل" },
  { value: "healthy", label: "لاباس" },
  { value: "watch", label: "تحت المراقبة" },
  { value: "sick", label: "مريض" },
  { value: "out", label: "خرجو" },
] as const;

const STATUS_TONE: Record<SheepStatus, Tone> = {
  healthy: "ok",
  watch: "warn",
  sick: "bad",
  sold: "mute",
  dead: "mute",
};

const STATUSES: SheepStatus[] = ["healthy", "watch", "sick", "sold", "dead"];
const KINDS: SheepKind[] = ["ewe", "ram", "lamb_m", "lamb_f"];

export const Route = createFileRoute("/flock")({
  validateSearch: (search: Record<string, unknown>): { q?: string; status?: string } => {
    const q = search["q"];
    const status = search["status"];
    return {
      ...(typeof q === "string" && q ? { q } : {}),
      ...(typeof status === "string" && status ? { status } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "القطيع — 3allouchi" },
      {
        name: "description",
        content: "كل راس في القطيع: النمرة، السلالة، العمر، الوزن والحالة الصحية.",
      },
      { property: "og:title", content: "القطيع — 3allouchi" },
      {
        property: "og:description",
        content: "كل راس في القطيع: النمرة، السلالة، العمر، الوزن والحالة الصحية.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FlockPage,
});

function FlockPage() {
  const farm = useFarm();
  const { q = "", status = "all" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const today = todayISO();

  const setQuery = (value: string) =>
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next = { ...prev };
        if (value) next.q = value;
        else delete next.q;
        return next;
      },
    });
  const setStatus = (value: string) =>
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next = { ...prev };
        if (value !== "all") next.status = value;
        else delete next.status;
        return next;
      },
    });

  const needle = q.trim().toLowerCase();
  const rows = farm.sheep.filter((s) => {
    if (status === "out" ? isActive(s) : status !== "all" && s.status !== status) return false;
    if (!needle) return true;
    return (
      s.tag.toLowerCase().includes(needle) ||
      s.breed.includes(needle) ||
      KIND_LABEL[s.kind].includes(needle)
    );
  });

  return (
    <>
      <PageHeader
        title="القطيع"
        subtitle={`${farm.sheep.filter(isActive).length} راس في الضيعة`}
        action={<AddSheepDialog />}
      />

      <div className="relative mb-3">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="لوّج بالنمرة ولا السلالة"
          aria-label="لوّج في القطيع"
          className="h-11 ps-9 text-base"
        />
      </div>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <Button
            key={f.value}
            size="sm"
            variant={status === f.value ? "default" : "outline"}
            className="h-9 shrink-0 rounded-full px-4"
            aria-pressed={status === f.value}
            onClick={() => setStatus(f.value)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      <Panel>
        {rows.length === 0 ? (
          <Empty>ما لقينا حتى راس بالبحث هذا.</Empty>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((s) => (
              <li
                key={s.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3.5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto_auto]"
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
                <p className="hidden text-sm md:block">{s.weightKg} كغ</p>
                <Pill tone={STATUS_TONE[s.status]}>{STATUS_LABEL[s.status]}</Pill>
                <div className="col-span-2 md:col-span-1">
                  <Select
                    dir="rtl"
                    value={s.status}
                    onValueChange={(v) => {
                      setSheepStatus(s.id, v as SheepStatus);
                      toast.success(`${s.tag}: ${STATUS_LABEL[v as SheepStatus]}`);
                    }}
                  >
                    <SelectTrigger
                      className="h-10 w-full md:w-40"
                      aria-label={`بدّل حالة ${s.tag}`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUSES.map((st) => (
                        <SelectItem key={st} value={st}>
                          {STATUS_LABEL[st]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}

function AddSheepDialog() {
  const [open, setOpen] = useState(false);
  const [tag, setTag] = useState("");
  const [kind, setKind] = useState<SheepKind>("ewe");
  const [breed, setBreed] = useState<string>(BREEDS[0]);
  const [birthDate, setBirthDate] = useState("");
  const [weight, setWeight] = useState("");

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setTag(suggestTag());
      setBirthDate(todayISO());
      setWeight("");
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTag = tag.trim();
    const kg = Number(weight);
    if (!cleanTag) return toast.error("اكتب نمرة الراس.");
    if (tagExists(cleanTag)) return toast.error("النمرة هاذي موجودة من قبل.");
    if (!birthDate || birthDate > todayISO()) return toast.error("تاريخ الولادة موش صحيح.");
    if (!Number.isFinite(kg) || kg <= 0 || kg > 200) return toast.error("اكتب الوزن بالكيلو.");
    addSheep({ tag: cleanTag, kind, breed, birthDate, weightKg: kg, status: "healthy" });
    toast.success(`تزاد ${cleanTag} للقطيع`);
    setOpen(false);
    return undefined;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="h-11 px-4 text-base">
          <Plus /> زيد راس
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>زيد راس للقطيع</DialogTitle>
          <DialogDescription>عمّر المعلومات متاع الراس الجديد.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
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
                <SelectTrigger className="h-11">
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
                <SelectTrigger className="h-11">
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
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="h-11" onClick={() => setOpen(false)}>
              بطّل
            </Button>
            <Button type="submit" className="h-11">
              سجّل
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
