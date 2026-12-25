import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownRight, ArrowUpRight, Plus, Scale, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Empty, Field, PageHeader, Panel, StatCard } from "@/components/farm/bits";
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
import { formatDT, formatDate, monthKey, monthName, todayISO, totals } from "@/lib/farm-rules";
import {
  addTxn,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  removeTxn,
  useFarm,
  type Txn,
} from "@/lib/farm-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/finance")({
  head: () => ({
    meta: [
      { title: "الفلوس — 3allouchi" },
      {
        name: "description",
        content: "المداخيل والمصاريف متاع الضيعة بالدينار التونسي، والربح شهر بشهر.",
      },
      { property: "og:title", content: "الفلوس — 3allouchi" },
      {
        property: "og:description",
        content: "المداخيل والمصاريف متاع الضيعة بالدينار التونسي، والربح شهر بشهر.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FinancePage,
});

function FinancePage() {
  const farm = useFarm();
  const thisMonth = monthKey(todayISO());
  const month = totals(farm.txns.filter((t) => monthKey(t.date) === thisMonth));
  const rows = [...farm.txns].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      <PageHeader
        title="الفلوس"
        subtitle={`حسابات شهر ${monthName(thisMonth)}`}
        action={<AddTxnDialog />}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="الدخل" value={formatDT(month.income)} tone="ok" icon={ArrowUpRight} />
        <StatCard
          label="المصروف"
          value={formatDT(month.expense)}
          tone="bad"
          icon={ArrowDownRight}
        />
        <div className="col-span-2 lg:col-span-1">
          <StatCard
            label="الربح"
            value={formatDT(month.profit)}
            hint={month.profit < 0 ? "الشهر هذا خاسر" : "الشهر هذا رابح"}
            tone={month.profit < 0 ? "bad" : "ok"}
            icon={Scale}
          />
        </div>
      </div>

      <Panel title="كل العمليات" className="mt-4">
        {rows.length === 0 ? (
          <Empty>مازال ما سجّلت حتى عملية.</Empty>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((t) => (
              <li
                key={t.id}
                className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-4 py-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{t.category}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {formatDate(t.date)}
                    {t.note ? ` · ${t.note}` : ""}
                  </p>
                </div>
                <p
                  className={cn(
                    "whitespace-nowrap font-bold",
                    t.type === "income" ? "text-success" : "text-destructive",
                  )}
                >
                  {t.type === "income" ? "+" : "−"} {formatDT(t.amount)}
                </p>
                <Button
                  variant="ghost"
                  size="icon-lg"
                  aria-label={`فسّخ ${t.category} ${formatDate(t.date)}`}
                  className="text-muted-foreground hover:text-destructive"
                  onClick={() => {
                    removeTxn(t.id);
                    toast.success("تفسّخت العملية");
                  }}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}

function AddTxnDialog() {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<Txn["type"]>("expense");
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");

  const categories = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setAmount("");
      setNote("");
      setDate(todayISO());
    }
  };

  const pickType = (next: Txn["type"]) => {
    setType(next);
    setCategory(next === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0 || value > 10_000_000)
      return toast.error("اكتب المبلغ بالدينار.");
    if (!date || date > todayISO()) return toast.error("التاريخ موش صحيح.");
    addTxn({ type, category, amount: Math.round(value * 1000) / 1000, date, note: note.trim() });
    toast.success("تسجّلت العملية");
    setOpen(false);
    return undefined;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="h-11 px-4 text-base">
          <Plus /> زيد عملية
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>عملية جديدة</DialogTitle>
          <DialogDescription>دخل ولا مصروف، بالدينار التونسي.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="نوع العملية">
            <Button
              type="button"
              variant={type === "expense" ? "destructive" : "outline"}
              className="h-11"
              aria-pressed={type === "expense"}
              onClick={() => pickType("expense")}
            >
              مصروف
            </Button>
            <Button
              type="button"
              variant={type === "income" ? "default" : "outline"}
              className="h-11"
              aria-pressed={type === "income"}
              onClick={() => pickType("income")}
            >
              دخل
            </Button>
          </div>
          <Field label="الصنف">
            <Select dir="rtl" value={category} onValueChange={setCategory}>
              <SelectTrigger className="h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="المبلغ (د.ت)">
              <Input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.001"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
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
          <Field label="ملاحظة (إذا تحب)">
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={120}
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
