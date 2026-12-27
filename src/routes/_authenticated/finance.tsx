import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  Scale,
  Trash2,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  Chip,
  Empty,
  Field,
  FormDialog,
  Meter,
  MonthBars,
  PageHeader,
  Panel,
  StatCard,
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
  byCategory,
  formatDT,
  formatDate,
  lastMonths,
  monthKey,
  monthName,
  shiftMonth,
  todayISO,
  totals,
} from "@/lib/farm-rules";
import {
  addTxn,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  removeTxn,
  restoreTxn,
  useFarm,
  type Txn,
} from "@/lib/farm-store";
import { pageHead } from "@/lib/page-head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/finance")({
  validateSearch: (search: Record<string, unknown>): { m?: string; type?: string } => {
    const m = search["m"];
    const type = search["type"];
    return {
      ...(typeof m === "string" && /^\d{4}-\d{2}$/.test(m) ? { m } : {}),
      ...(type === "income" || type === "expense" ? { type } : {}),
    };
  },
  head: () =>
    pageHead("الفلوس", "المداخيل والمصاريف متاع الضيعة بالدينار التونسي، والربح شهر بشهر."),
  component: FinancePage,
});

const TYPES = [
  { value: "all", label: "الكل" },
  { value: "income", label: "دخل" },
  { value: "expense", label: "مصروف" },
] as const;

function FinancePage() {
  const farm = useFarm();
  const today = todayISO();
  const current = monthKey(today);
  const { m: selected = current, type = "all" } = Route.useSearch();
  const navigate = Route.useNavigate();

  const inMonth = farm.txns.filter((t) => monthKey(t.date) === selected);
  const month = totals(inMonth);
  const year = totals(farm.txns.filter((t) => t.date.startsWith(selected.slice(0, 4))));
  const months = lastMonths(`${selected}-01`, 6).map((key) => ({
    key,
    ...totals(farm.txns.filter((t) => monthKey(t.date) === key)),
  }));
  const spend = byCategory(inMonth.filter((t) => t.type === "expense"));
  const rows = inMonth
    .filter((t) => type === "all" || t.type === type)
    .sort((a, b) => b.date.localeCompare(a.date));

  const go = (key: string) =>
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next = { ...prev };
        if (key === current) delete next.m;
        else next.m = key;
        return next;
      },
    });
  const setType = (value: string) =>
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next = { ...prev };
        if (value === "all") delete next.type;
        else next.type = value;
        return next;
      },
    });

  return (
    <>
      <PageHeader
        title="الفلوس"
        subtitle={`ربح عام ${selected.slice(0, 4)}: ${formatDT(year.profit)}`}
        action={<AddTxnDialog />}
      />

      <div className="surface mb-4 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 p-2">
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label="الشهر اللي قبل"
          onClick={() => go(shiftMonth(selected, -1))}
        >
          <ChevronRight />
        </Button>
        <p className="truncate text-center font-semibold">
          {monthName(selected)} <span className="num">{selected.slice(0, 4)}</span>
        </p>
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label="الشهر اللي بعد"
          disabled={selected >= current}
          onClick={() => go(shiftMonth(selected, 1))}
        >
          <ChevronLeft />
        </Button>
      </div>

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

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="6 شهور">
          <MonthBars months={months} activeKey={selected} />
        </Panel>
        <Panel title="وين مشات الفلوس">
          {spend.length === 0 ? (
            <Empty icon={Wallet}>ما فمّا حتى مصروف في الشهر هذا.</Empty>
          ) : (
            <ul className="grid gap-4 p-4">
              {spend.map((c) => (
                <li key={c.category} className="grid gap-1.5">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 text-sm">
                    <span className="truncate font-medium">{c.category}</span>
                    <span className="num text-muted-foreground">
                      {formatDT(c.amount)} · {c.share}%
                    </span>
                  </div>
                  <Meter value={c.share} tone="bad" />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mb-3 mt-6 flex gap-2">
        {TYPES.map((t) => (
          <Chip key={t.value} active={type === t.value} onClick={() => setType(t.value)}>
            {t.label}
          </Chip>
        ))}
      </div>
      <Panel title={`عمليات ${monthName(selected)}`}>
        {rows.length === 0 ? (
          <Empty icon={Wallet}>ما فمّا حتى عملية هنا.</Empty>
        ) : (
          <ul className="boxes p-3 lg:grid-cols-2">
            {rows.map((t) => (
              <li
                key={t.id}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-3 px-4 py-3"
              >
                <span
                  className={cn(
                    "grid size-10 place-items-center rounded-full",
                    t.type === "income"
                      ? "bg-success/12 text-success"
                      : "bg-destructive/12 text-destructive",
                  )}
                >
                  {t.type === "income" ? (
                    <ArrowUpRight className="size-5" />
                  ) : (
                    <ArrowDownRight className="size-5" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium">{t.category}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {formatDate(t.date)}
                    {t.note ? ` · ${t.note}` : ""}
                  </p>
                </div>
                <p
                  className={cn(
                    "num whitespace-nowrap font-bold",
                    t.type === "income" ? "text-success" : "text-destructive",
                  )}
                >
                  {t.type === "income" ? "+" : "−"} {formatDT(t.amount)}
                </p>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`فسّخ ${t.category} ${formatDate(t.date)}`}
                  className="size-11 text-muted-foreground hover:text-destructive"
                  onClick={() => {
                    removeTxn(t.id);
                    toast.success("تفسّخت العملية", {
                      action: { label: "رجّعها", onClick: () => restoreTxn(t) },
                    });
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

  const submit = () => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0 || value > 10_000_000) return "اكتب المبلغ بالدينار.";
    if (!date || date > todayISO()) return "التاريخ موش صحيح.";
    addTxn({ type, category, amount: Math.round(value * 1000) / 1000, date, note: note.trim() });
    toast.success("تسجّلت العملية");
    return null;
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="عملية جديدة"
      description="دخل ولا مصروف، بالدينار التونسي."
      onSubmit={submit}
      trigger={
        <Button className="h-11 px-4 text-base">
          <Plus /> زيد عملية
        </Button>
      }
    >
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
          <SelectTrigger className="h-11 w-full">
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
    </FormDialog>
  );
}
