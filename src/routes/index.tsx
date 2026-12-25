import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, Baby, ChevronLeft, Tags, Wallet } from "lucide-react";

import { Empty, PageHeader, Panel, Pill, StatCard, TagText } from "@/components/farm/bits";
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
import { isActive, KIND_LABEL, useFarm, type SheepKind } from "@/lib/farm-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "الرئيسية — 3allouchi" },
      {
        name: "description",
        content: "نظرة على ضيعتك: عدد الروس، الولادات الجاية، التلاقيح والربح بالدينار.",
      },
      { property: "og:title", content: "الرئيسية — 3allouchi" },
      {
        property: "og:description",
        content: "نظرة على ضيعتك: عدد الروس، الولادات الجاية، التلاقيح والربح بالدينار.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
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
  const today = todayISO();

  const active = farm.sheep.filter(isActive);
  const sick = active.filter((s) => s.status === "sick").length;
  const pregnant = farm.matings.filter((m) => !m.lambedDate);
  const urgentTasks = farm.tasks
    .map((t) => ({ t, state: taskState(t.dueDate, t.doneDate, today) }))
    .filter((x) => x.state === "overdue" || x.state === "soon")
    .sort((a, b) => a.t.dueDate.localeCompare(b.t.dueDate));
  const nearLambings = pregnant
    .map((m) => ({ m, left: daysBetween(today, expectedLambing(m.matingDate)) }))
    .filter((x) => x.left <= 14)
    .sort((a, b) => a.left - b.left);

  const thisMonth = monthKey(today);
  const month = totals(farm.txns.filter((t) => monthKey(t.date) === thisMonth));
  const months = lastMonths(today, 6).map((key) => ({
    key,
    ...totals(farm.txns.filter((t) => monthKey(t.date) === key)),
  }));
  const maxBar = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));

  return (
    <>
      <PageHeader title="عسلامة" subtitle={`الحالة متاع الضيعة اليوم، ${formatDate(today)}`} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="عدد الروس"
          value={String(active.length)}
          hint={sick > 0 ? `${sick} مريض` : "الكل لاباس"}
          tone={sick > 0 ? "warn" : "ok"}
          icon={Tags}
        />
        <StatCard
          label="نعاج حوامل"
          value={String(pregnant.length)}
          hint={`${nearLambings.length} باش تولد في 15 يوم`}
          tone="ok"
          icon={Baby}
        />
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
        <StatCard
          label={`ربح ${monthName(thisMonth)}`}
          value={formatDT(month.profit)}
          hint={`دخل ${formatDT(month.income)}`}
          tone={month.profit < 0 ? "bad" : "ok"}
          icon={Wallet}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="شنوّة لازم يتعمل">
          {urgentTasks.length + nearLambings.length === 0 ? (
            <Empty>ما فمّا حتى حاجة مستعجلة. كل شي مريڨل.</Empty>
          ) : (
            <ul className="divide-y divide-border">
              {urgentTasks.map(({ t, state }) => (
                <li key={t.id}>
                  <Link
                    to="/health"
                    className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-4 py-3.5 hover:bg-accent/40"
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
              {nearLambings.map(({ m, left }) => (
                <li key={m.id}>
                  <Link
                    to="/breeding"
                    className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-4 py-3.5 hover:bg-accent/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        ولادة النعجة <TagText>{m.eweTag}</TagText>
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        متوقّعة نهار {formatDate(expectedLambing(m.matingDate))}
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
          <div className="p-4">
            <div className="flex h-44 items-end gap-2 md:gap-4">
              {months.map((m) => (
                <div key={m.key} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2">
                  <div className="flex flex-1 items-end justify-center gap-1">
                    <div
                      className="w-1/2 max-w-6 rounded-t bg-success"
                      style={{ height: `${(m.income / maxBar) * 100}%` }}
                      title={`دخل ${formatDT(m.income)}`}
                    />
                    <div
                      className="w-1/2 max-w-6 rounded-t bg-destructive"
                      style={{ height: `${(m.expense / maxBar) * 100}%` }}
                      title={`مصروف ${formatDT(m.expense)}`}
                    />
                  </div>
                  <p className="truncate text-center text-xs text-muted-foreground">
                    {monthName(m.key)}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-success" /> دخل
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-destructive" /> مصروف
              </span>
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="تركيبة القطيع" className="mt-4">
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
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {KINDS.map((k) => (
              <div key={k} className="flex items-center gap-2">
                <span className={`size-2.5 shrink-0 rounded-sm ${KIND_BAR[k]}`} />
                <span className="text-sm text-muted-foreground">{KIND_LABEL[k]}</span>
                <span className="ms-auto font-bold">
                  {active.filter((s) => s.kind === k).length}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Panel>
    </>
  );
}
