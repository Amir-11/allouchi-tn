import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Banknote, Scale, Skull, Trash2, Undo2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  Chip,
  Confirm,
  Empty,
  Field,
  FormDialog,
  Panel,
  Pill,
  Sparkline,
  STATUS_TONE,
  TagText,
} from "@/components/farm/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  ageLabel,
  dailyGainGrams,
  formatDT,
  formatDate,
  taskState,
  todayISO,
} from "@/lib/farm-rules";
import {
  isActive,
  KIND_LABEL,
  logWeight,
  markDead,
  removeSheep,
  sellSheep,
  setSheepStatus,
  STATUS_LABEL,
  updateSheep,
  useFarm,
  type Sheep,
} from "@/lib/farm-store";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_authenticated/sheep/$id")({
  head: () => pageHead("بطاقة الراس", "كل شي على الراس: الوزن، الصحة، الولادات والملاحظات."),
  component: SheepPage,
});

const HEALTH = ["healthy", "watch", "sick"] as const;

function SheepPage() {
  const { id } = Route.useParams();
  const farm = useFarm();
  const navigate = useNavigate();
  const today = todayISO();
  const sheep = farm.sheep.find((s) => s.id === id);

  if (!sheep)
    return (
      <Panel>
        <Empty>الراس هذا ما عادش موجود في القطيع.</Empty>
        <div className="pb-8 text-center">
          <Button asChild variant="outline" className="h-11">
            <Link to="/flock">ارجع للقطيع</Link>
          </Button>
        </div>
      </Panel>
    );

  const gain = dailyGainGrams(sheep.weights);
  const mother = sheep.motherTag ? farm.sheep.find((s) => s.tag === sheep.motherTag) : undefined;
  const lambs = farm.sheep.filter((s) => s.motherTag === sheep.tag);
  const matings = farm.matings.filter((m) => m.eweTag === sheep.tag || m.ramTag === sheep.tag);
  const tasks = farm.tasks.filter((t) => t.target === sheep.tag);
  const active = isActive(sheep);
  const weights = [...sheep.weights].sort((a, b) => b.date.localeCompare(a.date));

  const facts = [
    { label: "النوع", value: KIND_LABEL[sheep.kind] },
    { label: "السلالة", value: sheep.breed },
    { label: "العمر", value: ageLabel(sheep.birthDate, today) },
    { label: "تولد نهار", value: formatDate(sheep.birthDate) },
    { label: "الوزن", value: `${sheep.weightKg} كغ` },
    { label: "يزيد في النهار", value: gain === null ? "—" : `${gain} غ` },
  ];

  return (
    <>
      <Link
        to="/flock"
        className="mb-4 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowRight className="size-4" /> القطيع
      </Link>

      <div className="surface mb-4 p-4 md:p-6">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <h1 className="truncate font-mono text-3xl font-bold tracking-wide" dir="ltr">
            {sheep.tag}
          </h1>
          <Pill tone={STATUS_TONE[sheep.status]}>{STATUS_LABEL[sheep.status]}</Pill>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3 lg:grid-cols-6">
          {facts.map((f) => (
            <div key={f.label} className="min-w-0">
              <dt className="text-xs text-muted-foreground">{f.label}</dt>
              <dd className="num mt-0.5 truncate font-semibold">{f.value}</dd>
            </div>
          ))}
        </dl>
        {mother ? (
          <p className="mt-4 text-sm text-muted-foreground">
            الأم:{" "}
            <Link to="/sheep/$id" params={{ id: mother.id }} className="text-primary">
              <TagText>{mother.tag}</TagText>
            </Link>
          </p>
        ) : null}
        {sheep.exit ? (
          <p className="mt-4 text-sm text-muted-foreground">
            {sheep.status === "sold" ? "تباع" : "مات"} نهار {formatDate(sheep.exit.date)}
            {sheep.exit.price ? ` بـ ${formatDT(sheep.exit.price)}` : ""}
          </p>
        ) : null}

        <div className="mt-5 border-t border-border pt-4">
          {active ? (
            <>
              <p className="mb-2 text-sm font-medium">الحالة الصحية</p>
              <div className="flex flex-wrap gap-2">
                {HEALTH.map((h) => (
                  <Chip
                    key={h}
                    active={sheep.status === h}
                    onClick={() => {
                      setSheepStatus(sheep.id, h);
                      toast.success(`${sheep.tag}: ${STATUS_LABEL[h]}`);
                    }}
                  >
                    {STATUS_LABEL[h]}
                  </Chip>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                <WeightDialog sheep={sheep} />
                <SellDialog sheep={sheep} />
                <Confirm
                  trigger={
                    <Button variant="outline" className="h-11">
                      <Skull /> مات
                    </Button>
                  }
                  title={`${sheep.tag} مات؟`}
                  description="الراس يخرج من القطيع ويبقى في السجلّ."
                  confirmLabel="إيه، سجّل"
                  onConfirm={() => {
                    markDead(sheep.id, today);
                    toast.success("تسجّل");
                  }}
                />
                <DeleteButton sheep={sheep} onDone={() => void navigate({ to: "/flock" })} />
              </div>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <Button
                variant="outline"
                className="h-11"
                onClick={() => {
                  setSheepStatus(sheep.id, "healthy");
                  toast.success(`${sheep.tag} رجع للقطيع`);
                }}
              >
                <Undo2 /> رجّعو للقطيع
              </Button>
              <DeleteButton sheep={sheep} onDone={() => void navigate({ to: "/flock" })} />
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="تطوّر الوزن">
          {weights.length < 2 ? (
            <Empty icon={Scale}>سجّل الوزن مرّتين على الأقل باش تشوف التطوّر.</Empty>
          ) : (
            <div className="px-4 pt-4">
              <Sparkline values={[...weights].reverse().map((w) => w.kg)} />
            </div>
          )}
          <ul className="divide-y divide-border">
            {weights.slice(0, 6).map((w) => (
              <li key={w.date} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span className="text-muted-foreground">{formatDate(w.date)}</span>
                <span className="num font-semibold">{w.kg} كغ</span>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="grid content-start gap-4">
          <NotesPanel key={sheep.id} sheep={sheep} />

          <Panel title="الصحة">
            {tasks.length === 0 ? (
              <Empty>ما فمّا حتى موعد خاص بالراس هذا.</Empty>
            ) : (
              <ul className="divide-y divide-border">
                {tasks.map((t) => {
                  const st = taskState(t.dueDate, t.doneDate, today, farm.settings.soonDays);
                  return (
                    <li
                      key={t.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{t.title}</p>
                        <p className="text-xs text-muted-foreground">{formatDate(t.dueDate)}</p>
                      </div>
                      <Pill
                        tone={
                          st === "done"
                            ? "ok"
                            : st === "overdue"
                              ? "bad"
                              : st === "soon"
                                ? "warn"
                                : "mute"
                        }
                      >
                        {st === "done"
                          ? "تعمل"
                          : st === "overdue"
                            ? "فات وقتو"
                            : st === "soon"
                              ? "قريب"
                              : "مازال"}
                      </Pill>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          {matings.length + lambs.length > 0 ? (
            <Panel title="الولادات والأولاد">
              <ul className="divide-y divide-border">
                {matings.map((m) => (
                  <li key={m.id} className="px-4 py-3 text-sm">
                    تلقيح نهار {formatDate(m.matingDate)} مع{" "}
                    <TagText>{m.eweTag === sheep.tag ? m.ramTag : m.eweTag}</TagText>
                    <span className="text-muted-foreground">
                      {m.lambedDate
                        ? ` · ولادة ${formatDate(m.lambedDate)} (${m.lambsCount})`
                        : " · حامل"}
                    </span>
                  </li>
                ))}
                {lambs.map((l) => (
                  <li key={l.id}>
                    <Link
                      to="/sheep/$id"
                      params={{ id: l.id }}
                      className="flex min-h-12 items-center justify-between px-4 py-2 text-sm hover:bg-accent/40"
                    >
                      <span>
                        {KIND_LABEL[l.kind]} <TagText>{l.tag}</TagText>
                      </span>
                      <span className="text-muted-foreground">{ageLabel(l.birthDate, today)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>
      </div>
    </>
  );
}

function NotesPanel({ sheep }: { sheep: Sheep }) {
  const [notes, setNotes] = useState(sheep.notes);
  return (
    <Panel title="ملاحظات">
      <div className="grid gap-3 p-4">
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={500}
          rows={3}
          aria-label="ملاحظات"
          placeholder="مثلا: تعرج شويّة من الساق اليمنى"
        />
        <Button
          variant="outline"
          className="h-11 justify-self-start"
          disabled={notes === sheep.notes}
          onClick={() => {
            updateSheep(sheep.id, { notes: notes.trim() });
            toast.success("تسجّلت الملاحظة");
          }}
        >
          سجّل الملاحظة
        </Button>
      </div>
    </Panel>
  );
}

function DeleteButton({ sheep, onDone }: { sheep: Sheep; onDone: () => void }) {
  return (
    <Confirm
      trigger={
        <Button variant="outline" className="h-11 text-destructive hover:text-destructive">
          <Trash2 /> فسّخ
        </Button>
      }
      title={`تفسّخ ${sheep.tag}؟`}
      description="الراس يتفسّخ جملة مع الأوزان والملاحظات متاعو. ما تنجّمش ترجّعو."
      confirmLabel="فسّخ"
      onConfirm={() => {
        removeSheep(sheep.id);
        toast.success("تفسّخ الراس");
        onDone();
      }}
    />
  );
}

function WeightDialog({ sheep }: { sheep: Sheep }) {
  const [open, setOpen] = useState(false);
  const [kg, setKg] = useState("");
  const [date, setDate] = useState(todayISO());
  return (
    <FormDialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setKg("");
          setDate(todayISO());
        }
      }}
      title="سجّل الوزن"
      description={`الوزن الجديد متاع ${sheep.tag}.`}
      onSubmit={() => {
        const value = Number(kg);
        if (!Number.isFinite(value) || value <= 0 || value > 200) return "اكتب الوزن بالكيلو.";
        if (!date || date > todayISO() || date < sheep.birthDate) return "التاريخ موش صحيح.";
        logWeight(sheep.id, Math.round(value * 10) / 10, date);
        toast.success("تسجّل الوزن");
        return null;
      }}
      trigger={
        <Button className="h-11">
          <Scale /> سجّل وزن
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="الوزن (كغ)">
          <Input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.1"
            value={kg}
            onChange={(e) => setKg(e.target.value)}
            className="h-11"
          />
        </Field>
        <Field label="التاريخ">
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-11"
          />
        </Field>
      </div>
    </FormDialog>
  );
}

function SellDialog({ sheep }: { sheep: Sheep }) {
  const [open, setOpen] = useState(false);
  const [price, setPrice] = useState("");
  const [date, setDate] = useState(todayISO());
  return (
    <FormDialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setPrice("");
          setDate(todayISO());
        }
      }}
      title={`بيع ${sheep.tag}`}
      description="السوم يتزاد وحّدو للمداخيل."
      submitLabel="سجّل البيع"
      onSubmit={() => {
        const value = Number(price);
        if (!Number.isFinite(value) || value <= 0 || value > 1_000_000)
          return "اكتب السوم بالدينار.";
        if (!date || date > todayISO()) return "التاريخ موش صحيح.";
        sellSheep(sheep.id, Math.round(value * 1000) / 1000, date);
        toast.success(`تباع ${sheep.tag} بـ ${formatDT(value)}`);
        return null;
      }}
      trigger={
        <Button variant="outline" className="h-11">
          <Banknote /> تباع
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="السوم (د.ت)">
          <Input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.001"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="h-11"
          />
        </Field>
        <Field label="التاريخ">
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-11"
          />
        </Field>
      </div>
    </FormDialog>
  );
}
