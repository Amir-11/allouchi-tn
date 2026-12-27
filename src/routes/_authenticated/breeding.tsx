import { createFileRoute } from "@tanstack/react-router";
import { Baby, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  Confirm,
  Empty,
  Field,
  FormDialog,
  Meter,
  PageHeader,
  Panel,
  Pill,
  TagText,
  type Tone,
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
import {
  daysBetween,
  expectedLambing,
  formatDate,
  pregnancyProgress,
  todayISO,
} from "@/lib/farm-rules";
import {
  addMating,
  isActive,
  recordLambing,
  removeMating,
  useFarm,
  type Mating,
} from "@/lib/farm-store";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_authenticated/breeding")({
  head: () =>
    pageHead("الولادات", "تبّع التلقيح، النعاج الحوامل ومواعيد الولادة، وسجّل العلالش الجدد."),
  component: BreedingPage,
});

function pregnancyPill(left: number): { tone: Tone; label: string } {
  if (left < 0) return { tone: "bad", label: `فات الموعد بـ ${-left} يوم` };
  if (left === 0) return { tone: "warn", label: "الولادة اليوم" };
  if (left <= 14) return { tone: "warn", label: `باقي ${left} يوم` };
  return { tone: "ok", label: `باقي ${left} يوم` };
}

function BreedingPage() {
  const farm = useFarm();
  const today = todayISO();
  const days = farm.settings.gestationDays;
  const [lambing, setLambing] = useState<Mating | null>(null);

  const pregnant = farm.matings
    .filter((m) => !m.lambedDate)
    .sort((a, b) => a.matingDate.localeCompare(b.matingDate));
  const lambed = farm.matings
    .filter((m) => m.lambedDate)
    .sort((a, b) => (b.lambedDate ?? "").localeCompare(a.lambedDate ?? ""));
  const year = today.slice(0, 4);
  const thisYear = lambed.filter((m) => m.lambedDate?.startsWith(year));
  const lambsThisYear = thisYear.reduce((sum, m) => sum + m.lambsCount, 0);
  const average = lambed.length
    ? Math.round((lambed.reduce((sum, m) => sum + m.lambsCount, 0) / lambed.length) * 10) / 10
    : 0;

  const stats = [
    { label: "حوامل توّا", value: pregnant.length },
    { label: `ولادات ${year}`, value: thisYear.length },
    { label: `علالش ${year}`, value: lambsThisYear },
    { label: "علالش في الولادة", value: average },
  ];

  return (
    <>
      <PageHeader
        title="الولادات"
        subtitle={`${pregnant.length} نعاج حوامل توّا`}
        action={<AddMatingDialog />}
      />

      <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
        {stats.map((s) => (
          <div key={s.label} className="surface p-4">
            <p className="num text-2xl font-bold text-primary">{s.value}</p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <Panel title="النعاج الحوامل">
        {pregnant.length === 0 ? (
          <Empty icon={Baby}>ما فمّا حتى نعجة حامل مسجّلة.</Empty>
        ) : (
          <ul className="boxes p-3 md:grid-cols-2">
            {pregnant.map((m) => {
              const due = expectedLambing(m.matingDate, days);
              const left = daysBetween(today, due);
              const pill = pregnancyPill(left);
              return (
                <li key={m.id} className="grid gap-3 px-4 py-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <div className="min-w-0">
                      <p className="truncate">
                        النعجة <TagText>{m.eweTag}</TagText>
                        <span className="text-muted-foreground"> مع الكبش </span>
                        <TagText>{m.ramTag}</TagText>
                      </p>
                      <p className="truncate text-sm text-muted-foreground">
                        تلقّحت {formatDate(m.matingDate)} · الولادة المتوقّعة {formatDate(due)}
                      </p>
                    </div>
                    <Pill tone={pill.tone}>{pill.label}</Pill>
                  </div>
                  <Meter value={pregnancyProgress(m.matingDate, today, days)} tone={pill.tone} />
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 md:flex">
                    <Button variant="outline" className="h-11" onClick={() => setLambing(m)}>
                      <Baby /> سجّل الولادة
                    </Button>
                    <Confirm
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`فسّخ تلقيح ${m.eweTag}`}
                          className="size-11 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 />
                        </Button>
                      }
                      title="تفسّخ التلقيح؟"
                      description={`النعجة ${m.eweTag} ما عادش تتحسب حامل.`}
                      confirmLabel="فسّخ"
                      onConfirm={() => {
                        removeMating(m.id);
                        toast.success("تفسّخ التلقيح");
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel title="ولادات صارت" className="mt-4">
        {lambed.length === 0 ? (
          <Empty>مازال ما تسجّلت حتى ولادة.</Empty>
        ) : (
          <ul className="boxes p-3 sm:grid-cols-2 xl:grid-cols-3">
            {lambed.map((m) => (
              <li
                key={m.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-4"
              >
                <div className="min-w-0">
                  <p className="truncate">
                    النعجة <TagText>{m.eweTag}</TagText>
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    ولدت نهار {m.lambedDate ? formatDate(m.lambedDate) : ""}
                  </p>
                </div>
                <Pill tone="ok">{m.lambsCount} علالش</Pill>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <LambingDialog mating={lambing} onClose={() => setLambing(null)} />
    </>
  );
}

function LambingDialog({ mating, onClose }: { mating: Mating | null; onClose: () => void }) {
  const [males, setMales] = useState("1");
  const [females, setFemales] = useState("0");
  const [date, setDate] = useState(todayISO());

  const submit = () => {
    if (!mating) return null;
    const m = Number(males);
    const f = Number(females);
    if (!Number.isInteger(m) || !Number.isInteger(f) || m < 0 || f < 0 || m + f < 1 || m + f > 5)
      return "اكتب عدد العلالش: من 1 لـ 5.";
    if (!date || date > todayISO() || date < mating.matingDate) return "تاريخ الولادة موش صحيح.";
    recordLambing(mating.id, m, f, date);
    toast.success(`تزادو ${m + f} علالش للقطيع`);
    return null;
  };

  return (
    <FormDialog
      open={mating !== null}
      onOpenChange={(o) => (o ? undefined : onClose())}
      title="سجّل الولادة"
      description={`النعجة ${mating?.eweTag ?? ""}. العلالش الجدد يتزادو للقطيع وحّدهم.`}
      onSubmit={submit}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="ذكورة">
          <Input
            type="number"
            inputMode="numeric"
            min="0"
            max="5"
            value={males}
            onChange={(e) => setMales(e.target.value)}
            className="h-11"
          />
        </Field>
        <Field label="إناث">
          <Input
            type="number"
            inputMode="numeric"
            min="0"
            max="5"
            value={females}
            onChange={(e) => setFemales(e.target.value)}
            className="h-11"
          />
        </Field>
      </div>
      <Field label="تاريخ الولادة">
        <Input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="h-11"
        />
      </Field>
    </FormDialog>
  );
}

function AddMatingDialog() {
  const farm = useFarm();
  const [open, setOpen] = useState(false);
  const [eweTag, setEweTag] = useState("");
  const [ramTag, setRamTag] = useState("");
  const [date, setDate] = useState("");

  const busy = new Set(farm.matings.filter((m) => !m.lambedDate).map((m) => m.eweTag));
  const ewes = farm.sheep.filter((s) => s.kind === "ewe" && isActive(s) && !busy.has(s.tag));
  const rams = farm.sheep.filter((s) => s.kind === "ram" && isActive(s));

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setEweTag("");
      setRamTag(rams[0]?.tag ?? "");
      setDate(todayISO());
    }
  };

  const submit = () => {
    if (!eweTag) return "اختار النعجة.";
    if (!ramTag) return "اختار الكبش.";
    if (!date || date > todayISO()) return "تاريخ التلقيح موش صحيح.";
    addMating({ eweTag, ramTag, matingDate: date });
    toast.success(
      `الولادة المتوقّعة: ${formatDate(expectedLambing(date, farm.settings.gestationDays))}`,
    );
    return null;
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="تلقيح جديد"
      description={`نحسبولك موعد الولادة: ${farm.settings.gestationDays} يوم بعد التلقيح.`}
      onSubmit={submit}
      trigger={
        <Button className="h-11 px-4 text-base">
          <Plus /> زيد تلقيح
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="النعجة">
          <Select dir="rtl" value={eweTag} onValueChange={setEweTag}>
            <SelectTrigger className="h-11 w-full">
              <SelectValue placeholder="اختار" />
            </SelectTrigger>
            <SelectContent>
              {ewes.map((s) => (
                <SelectItem key={s.id} value={s.tag}>
                  {s.tag}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="الكبش">
          <Select dir="rtl" value={ramTag} onValueChange={setRamTag}>
            <SelectTrigger className="h-11 w-full">
              <SelectValue placeholder="اختار" />
            </SelectTrigger>
            <SelectContent>
              {rams.map((s) => (
                <SelectItem key={s.id} value={s.tag}>
                  {s.tag}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field label="تاريخ التلقيح">
        <Input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="h-11"
        />
      </Field>
    </FormDialog>
  );
}
