import { createFileRoute } from "@tanstack/react-router";
import { Baby, Plus } from "lucide-react";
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
import { daysBetween, expectedLambing, formatDate, todayISO } from "@/lib/farm-rules";
import { addMating, isActive, recordLambing, useFarm, type Mating } from "@/lib/farm-store";

export const Route = createFileRoute("/breeding")({
  head: () => ({
    meta: [
      { title: "الولادات — 3allouchi" },
      {
        name: "description",
        content: "تبّع التلقيح، النعاج الحوامل ومواعيد الولادة، وسجّل العلالش الجدد.",
      },
      { property: "og:title", content: "الولادات — 3allouchi" },
      {
        property: "og:description",
        content: "تبّع التلقيح، النعاج الحوامل ومواعيد الولادة، وسجّل العلالش الجدد.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BreedingPage,
});

function pregnancyPill(left: number): { tone: Tone; label: string } {
  if (left < 0) return { tone: "bad", label: `فات الموعد بـ ${-left} يوم` };
  if (left === 0) return { tone: "warn", label: "الولادة اليوم" };
  if (left <= 14) return { tone: "warn", label: `باقي ${left} يوم` };
  return { tone: "ok", label: `حامل · باقي ${left} يوم` };
}

function BreedingPage() {
  const farm = useFarm();
  const today = todayISO();
  const [lambing, setLambing] = useState<Mating | null>(null);

  const pregnant = farm.matings
    .filter((m) => !m.lambedDate)
    .sort((a, b) => a.matingDate.localeCompare(b.matingDate));
  const lambed = farm.matings
    .filter((m) => m.lambedDate)
    .sort((a, b) => (b.lambedDate ?? "").localeCompare(a.lambedDate ?? ""));

  return (
    <>
      <PageHeader
        title="الولادات"
        subtitle={`${pregnant.length} نعاج حوامل توّا`}
        action={<AddMatingDialog />}
      />

      <Panel title="النعاج الحوامل">
        {pregnant.length === 0 ? (
          <Empty>ما فمّا حتى نعجة حامل مسجّلة.</Empty>
        ) : (
          <ul className="divide-y divide-border">
            {pregnant.map((m) => {
              const due = expectedLambing(m.matingDate);
              const pill = pregnancyPill(daysBetween(today, due));
              return (
                <li
                  key={m.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-4 py-4 md:grid-cols-[minmax(0,1fr)_auto_auto]"
                >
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
                  <Button
                    variant="outline"
                    className="col-span-2 h-11 md:col-span-1"
                    onClick={() => setLambing(m)}
                  >
                    <Baby /> سجّل الولادة
                  </Button>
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
          <ul className="divide-y divide-border">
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

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!mating) return undefined;
    const m = Number(males);
    const f = Number(females);
    if (!Number.isInteger(m) || !Number.isInteger(f) || m < 0 || f < 0 || m + f < 1 || m + f > 5)
      return toast.error("اكتب عدد العلالش: من 1 لـ 5.");
    if (!date || date > todayISO() || date < mating.matingDate)
      return toast.error("تاريخ الولادة موش صحيح.");
    recordLambing(mating.id, m, f, date);
    toast.success(`تزادو ${m + f} علالش للقطيع`);
    onClose();
    return undefined;
  };

  return (
    <Dialog open={mating !== null} onOpenChange={(o) => (o ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>سجّل الولادة</DialogTitle>
          <DialogDescription>
            النعجة <span dir="ltr">{mating?.eweTag}</span>. العلالش الجدد يتزادو للقطيع وحّدهم.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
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
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="h-11" onClick={onClose}>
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

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!eweTag) return toast.error("اختار النعجة.");
    if (!ramTag) return toast.error("اختار الكبش.");
    if (!date || date > todayISO()) return toast.error("تاريخ التلقيح موش صحيح.");
    addMating({ eweTag, ramTag, matingDate: date });
    toast.success(`الولادة المتوقّعة: ${formatDate(expectedLambing(date))}`);
    setOpen(false);
    return undefined;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="h-11 px-4 text-base">
          <Plus /> زيد تلقيح
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>تلقيح جديد</DialogTitle>
          <DialogDescription>نحسبولك موعد الولادة: 150 يوم بعد التلقيح.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="النعجة">
              <Select dir="rtl" value={eweTag} onValueChange={setEweTag}>
                <SelectTrigger className="h-11">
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
                <SelectTrigger className="h-11">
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
