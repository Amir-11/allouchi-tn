import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Baby,
  ChevronLeft,
  Map as MapIcon,
  PartyPopper,
  Sparkles,
  Tags,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import {
  Confirm,
  Empty,
  MonthBars,
  PageHeader,
  Panel,
  Pill,
  StatCard,
  TagText,
} from "@/components/farm/bits";
import { Button } from "@/components/ui/button";
import {
  daysBetween,
  expectedLambing,
  formatDT,
  formatDate,
  lastMonths,
  monthKey,
  monthName,
  taskState,
  todayISO,
  totals,
} from "@/lib/farm-rules";
import {
  isActive,
  KIND_LABEL,
  startFresh,
  updateSettings,
  useFarm,
  type SheepKind,
} from "@/lib/farm-store";
import { pageHead } from "@/lib/page-head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/")({
  head: () =>
    pageHead("الرئيسية", "نظرة على ضيعتك: عدد الروس، الولادات الجاية، التلاقيح والربح بالدينار."),
  component: Index,
});

const KINDS: SheepKind[] = ["ewe", "ram", "lamb_m", "lamb_f"];
const KIND_BAR: Record<SheepKind, string> = {
  ewe: "bg-chart-1",
  ram: "bg-chart-4",
  lamb_m: "bg-chart-2",
  lamb_f: "bg-chart-5",
};

function Index() {
  const farm = useFarm();
  const { settings } = farm;
  const today = todayISO();

  const active = farm.sheep.filter(isActive);
  const sick = active.filter((s) => s.status === "sick").length;
  const pregnant = farm.matings.filter((m) => !m.lambedDate);
  const urgentTasks = farm.tasks
    .map((t) => ({ t, state: taskState(t.dueDate, t.doneDate, today, settings.soonDays) }))
    .filter((x) => x.state === "overdue" || x.state === "soon")
    .sort((a, b) => a.t.dueDate.localeCompare(b.t.dueDate));
  const nearLambings = pregnant
    .map((m) => ({
      m,
      due: expectedLambing(m.matingDate, settings.gestationDays),
    }))
    .map((x) => ({ ...x, left: daysBetween(today, x.due) }))
    .filter((x) => x.left <= 14)
    .sort((a, b) => a.left - b.left);

  const thisMonth = monthKey(today);
  const month = totals(farm.txns.filter((t) => monthKey(t.date) === thisMonth));
  const months = lastMonths(today, 6).map((key) => ({
    key,
    ...totals(farm.txns.filter((t) => monthKey(t.date) === key)),
  }));
  const recent = [...farm.txns].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const avgWeight = active.length
    ? Math.round((active.reduce((sum, s) => sum + s.weightKg, 0) / active.length) * 10) / 10
    : 0;

  return (
    <>
      <PageHeader
        title={settings.ownerName ? `عسلامة ${settings.ownerName}` : "عسلامة"}
        subtitle={`${settings.farmName} · اليوم ${formatDate(today)}`}
        action={
          <Button asChild variant="outline" className="h-11">
            <Link to="/farm">
              <MapIcon /> شوف الضيعة
            </Link>
          </Button>
        }
      />

      {settings.isExample ? (
        <div className="mb-4 grid gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div className="flex min-w-0 items-start gap-3">
            <Sparkles className="mt-0.5 size-5 shrink-0 text-warning" />
            <p className="text-sm leading-relaxed">
              اللي تشوف فيه توّا <strong>معطيات مثال</strong> باش تجرّب التطبيق. كي تحضّر روحك،
              فرّغها وابدا سجّل القطيع متاعك.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Confirm
              trigger={<Button className="h-11">ابدا بضيعتي</Button>}
              title="تفرّغ المعطيات المثال؟"
              description="الروس، المواعيد، الولادات والعمليات المثال الكل تتفسّخ، وتبدا بضيعة فارغة."
              confirmLabel="فرّغ وابدا"
              onConfirm={() => {
                startFresh();
                toast.success("الضيعة فارغة. ابدا زيد الروس متاعك.");
              }}
            />
            <Button
              variant="outline"
              className="h-11"
              onClick={() => updateSettings({ isExample: false })}
            >
              خلّيها
            </Button>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link to="/flock" className="rounded-2xl">
          <StatCard
            label="عدد الروس"
            value={String(active.length)}
            hint={sick > 0 ? `${sick} مريض` : `معدّل الوزن ${avgWeight} كغ`}
            tone={sick > 0 ? "warn" : "ok"}
            icon={Tags}
          />
        </Link>
        <Link to="/breeding" className="rounded-2xl">
          <StatCard
            label="نعاج حوامل"
            value={String(pregnant.length)}
            hint={`${nearLambings.length} باش تولد في 15 يوم`}
            tone="ok"
            icon={Baby}
          />
        </Link>
        <Link to="/health" className="rounded-2xl">
          <StatCard
            label="حاجات مستعجلة"
            value={String(urgentTasks.length)}
            hint="تلاقيح ودواء"
            tone={
              urgentTasks.some((x) => x.state === "overdue")
                ? "bad"
                : urgentTasks.length
                  ? "warn"
                  : "ok"
            }
            icon={AlertTriangle}
          />
        </Link>
        <Link to="/finance" className="rounded-2xl">
          <StatCard
            label={`ربح ${monthName(thisMonth)}`}
            value={formatDT(month.profit)}
            hint={`دخل ${formatDT(month.income)}`}
            tone={month.profit < 0 ? "bad" : "ok"}
            icon={Wallet}
          />
        </Link>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="شنوّة لازم يتعمل">
          {urgentTasks.length + nearLambings.length === 0 ? (
            <Empty icon={PartyPopper}>ما فمّا حتى حاجة مستعجلة. كل شي مريڨل.</Empty>
          ) : (
            <ul className="divide-y divide-border">
              {urgentTasks.map(({ t, state }) => (
                <li key={t.id}>
                  <Link
                    to="/health"
                    className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-4 py-3 hover:bg-accent/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{t.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {t.target} · {formatDate(t.dueDate)}
                      </p>
                    </div>
                    <Pill tone={state === "overdue" ? "bad" : "warn"}>
                      {state === "overdue" ? "فات وقتو" : "قريب"}
                    </Pill>
                    <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
              {nearLambings.map(({ m, left, due }) => (
                <li key={m.id}>
                  <Link
                    to="/breeding"
                    className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-4 py-3 hover:bg-accent/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        ولادة النعجة <TagText>{m.eweTag}</TagText>
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        متوقّعة نهار {formatDate(due)}
                      </p>
                    </div>
                    <Pill tone={left < 0 ? "bad" : "warn"}>
                      {left < 0 ? "فات الموعد" : left === 0 ? "اليوم" : `باقي ${left} يوم`}
                    </Pill>
                    <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="الدخل والمصروف في 6 شهور">
          <MonthBars months={months} activeKey={thisMonth} />
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="تركيبة القطيع">
          <div className="p-4">
            <div className="flex h-3 overflow-hidden rounded-full bg-muted">
              {KINDS.map((k) => {
                const n = active.filter((s) => s.kind === k).length;
                return n > 0 ? (
                  <div
                    key={k}
                    className={KIND_BAR[k]}
                    style={{ width: `${(n / active.length) * 100}%` }}
                  />
                ) : null;
              })}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3">
              {KINDS.map((k) => (
                <div key={k} className="flex items-center gap-2">
                  <span className={`size-2.5 shrink-0 rounded-sm ${KIND_BAR[k]}`} />
                  <span className="text-sm text-muted-foreground">{KIND_LABEL[k]}</span>
                  <span className="num ms-auto font-bold">
                    {active.filter((s) => s.kind === k).length}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        <Panel
          title="آخر العمليات"
          action={
            <Link to="/finance" className="px-1 py-2 text-sm font-medium text-primary">
              الكل
            </Link>
          }
        >
          {recent.length === 0 ? (
            <Empty icon={Wallet}>مازال ما سجّلت حتى عملية.</Empty>
          ) : (
            <ul className="divide-y divide-border">
              {recent.map((t) => (
                <li
                  key={t.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{t.category}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {formatDate(t.date)}
                      {t.note ? ` · ${t.note}` : ""}
                    </p>
                  </div>
                  <p
                    className={cn(
                      "num whitespace-nowrap text-sm font-bold",
                      t.type === "income" ? "text-success" : "text-destructive",
                    )}
                  >
                    {t.type === "income" ? "+" : "−"} {formatDT(t.amount)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
