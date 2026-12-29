import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, PartyPopper, Pause, Play, Sparkles, Wheat, X } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import {
  Chip,
  Confirm,
  Empty,
  PageHeader,
  Panel,
  Pill,
  STATUS_TONE,
  TagText,
} from "@/components/farm/bits";
import { FarmScene, type Place, type PlaceInfo, type Zone } from "@/components/farm/farm-scene";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  ageLabel,
  daysBetween,
  expectedLambing,
  formatDT,
  formatDate,
  monthKey,
  monthName,
  taskState,
  todayISO,
  totals,
} from "@/lib/farm-rules";
import {
  isActive,
  KIND_LABEL,
  setSheepStatus,
  startFresh,
  STATUS_LABEL,
  updateSettings,
  useFarm,
  type Sheep,
} from "@/lib/farm-store";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_authenticated/")({
  head: () =>
    pageHead(
      "الضيعة",
      "الضيعة متاعك قدّامك: القطيع في المرعى، وبناية لكل حاجة: القطيع، الصحة، الولادات والفلوس.",
    ),
  component: Index,
});

const ZONE_LABEL: Record<Zone, string> = {
  pasture: "في المرعى",
  maternity: "مع الحوامل",
  watch: "تحت المراقبة",
  sick: "في العزل",
};
const ZONE_DOT: Record<Zone, string> = {
  pasture: "bg-success",
  maternity: "bg-primary",
  watch: "bg-warning",
  sick: "bg-destructive",
};
const ZONE_ORDER: Zone[] = ["pasture", "maternity", "watch", "sick"];
const HEALTH = ["healthy", "watch", "sick"] as const;
const PLACE_TO = {
  flock: "/flock",
  health: "/health",
  breeding: "/breeding",
  finance: "/finance",
  settings: "/settings",
} as const satisfies Record<Place, string>;

function Index() {
  const farm = useFarm();
  const { settings } = farm;
  const today = todayISO();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [paused, setPaused] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [feedAt, setFeedAt] = useState(0);

  const sheep = useMemo(() => farm.sheep.filter(isActive), [farm.sheep]);
  const openMatings = useMemo(() => farm.matings.filter((m) => !m.lambedDate), [farm.matings]);
  const pregnant = useMemo(() => new Set(openMatings.map((m) => m.eweTag)), [openMatings]);
  const zoneOf = useCallback(
    (s: Sheep): Zone =>
      s.status === "sick"
        ? "sick"
        : s.status === "watch"
          ? "watch"
          : pregnant.has(s.tag)
            ? "maternity"
            : "pasture",
    [pregnant],
  );
  const selected = sheep.find((s) => s.id === selectedId);

  const sick = sheep.filter((s) => s.status === "sick").length;
  const urgentTasks = farm.tasks
    .map((t) => ({ t, state: taskState(t.dueDate, t.doneDate, today, settings.soonDays) }))
    .filter((x) => x.state === "overdue" || x.state === "soon")
    .sort((a, b) => a.t.dueDate.localeCompare(b.t.dueDate));
  const overdue = urgentTasks.some((x) => x.state === "overdue");
  const nearLambings = openMatings
    .map((m) => ({ m, due: expectedLambing(m.matingDate, settings.gestationDays) }))
    .map((x) => ({ ...x, left: daysBetween(today, x.due) }))
    .filter((x) => x.left <= 14)
    .sort((a, b) => a.left - b.left);
  const thisMonth = monthKey(today);
  const month = totals(farm.txns.filter((t) => monthKey(t.date) === thisMonth));

  const places: Record<Place, PlaceInfo> = {
    flock: {
      label: "القطيع",
      badge: sick > 0 ? `${sheep.length} راس · ${sick} مريض` : `${sheep.length} راس`,
      tone: sick > 0 ? "bad" : "ok",
    },
    health: {
      label: "الصحة",
      badge: urgentTasks.length ? `${urgentTasks.length} مستعجلين` : "كل شي مريڨل",
      tone: overdue ? "bad" : urgentTasks.length ? "warn" : "ok",
    },
    breeding: {
      label: "الولادات",
      badge: nearLambings.length
        ? `${openMatings.length} حوامل · ${nearLambings.length} قريب`
        : `${openMatings.length} حوامل`,
      tone: nearLambings.length ? "warn" : "ok",
    },
    finance: {
      label: "الفلوس",
      badge: `${monthName(thisMonth)}: ${formatDT(month.profit)}`,
      tone: month.profit < 0 ? "bad" : "ok",
    },
    settings: { label: "الإعدادات" },
  };

  return (
    <>
      <PageHeader
        title={settings.ownerName ? `عسلامة ${settings.ownerName}` : "عسلامة"}
        subtitle={`${settings.farmName} · اليوم ${formatDate(today)}`}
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

      <div className="mb-3 grid grid-cols-2 gap-2 sm:flex sm:items-center">
        <Button
          className="h-11"
          onClick={() => {
            setFeedAt(Date.now());
            setPaused(false);
            toast.success("حطّيت العلف. القطيع جاي يجري");
          }}
        >
          <Wheat /> حطّ العلف
        </Button>
        <Button variant="outline" className="h-11" onClick={() => setPaused((p) => !p)}>
          {paused ? <Play /> : <Pause />}
          {paused ? "خلّيهم يتحرّكو" : "وقّف الحركة"}
        </Button>
        <p className="col-span-2 text-sm text-muted-foreground sm:ms-2">
          انزل على بناية باش تدخللها، وعلى راس باش تشوفو.
        </p>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-border shadow-sm">
        <FarmScene
          layout={isMobile ? "tall" : "wide"}
          sheep={sheep}
          zoneOf={zoneOf}
          selectedId={selected ? selected.id : null}
          onSelect={setSelectedId}
          places={places}
          onOpen={(place) => void navigate({ to: PLACE_TO[place] })}
          paused={paused}
          feedAt={feedAt}
        />

        {selected ? (
          <div className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 rounded-2xl border border-border bg-card p-4 shadow-lg md:absolute md:inset-x-auto md:bottom-4 md:end-4 md:z-auto md:w-80">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <TagText>{selected.tag}</TagText>
                  <Pill tone={STATUS_TONE[selected.status]}>{STATUS_LABEL[selected.status]}</Pill>
                </div>
                <p className="mt-1 truncate text-sm text-muted-foreground">
                  {KIND_LABEL[selected.kind]} · {selected.breed}
                </p>
              </div>
              <button
                type="button"
                aria-label="سكّر"
                onClick={() => setSelectedId(null)}
                className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-border bg-muted px-2 py-2">
                <p className="text-[11px] text-muted-foreground">العمر</p>
                <p className="truncate text-sm font-bold">{ageLabel(selected.birthDate, today)}</p>
              </div>
              <div className="rounded-xl border border-border bg-muted px-2 py-2">
                <p className="text-[11px] text-muted-foreground">الوزن</p>
                <p className="num truncate text-sm font-bold">{selected.weightKg} كغ</p>
              </div>
              <div className="rounded-xl border border-border bg-muted px-2 py-2">
                <p className="text-[11px] text-muted-foreground">وين</p>
                <p className="truncate text-sm font-bold">{ZONE_LABEL[zoneOf(selected)]}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {HEALTH.map((h) => (
                <Chip
                  key={h}
                  active={selected.status === h}
                  onClick={() => setSheepStatus(selected.id, h)}
                >
                  {STATUS_LABEL[h]}
                </Chip>
              ))}
            </div>
            <Button asChild variant="outline" className="mt-3 h-11 w-full">
              <Link to="/sheep/$id" params={{ id: selected.id }}>
                البطاقة الكاملة <ChevronLeft />
              </Link>
            </Button>
          </div>
        ) : null}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
        {ZONE_ORDER.map((z) => (
          <div key={z} className="surface flex items-center gap-2 px-3 py-3">
            <span className={`size-2.5 shrink-0 rounded-full ${ZONE_DOT[z]}`} />
            <span className="min-w-0 truncate text-sm text-muted-foreground">{ZONE_LABEL[z]}</span>
            <span className="num ms-auto font-bold">
              {sheep.filter((s) => zoneOf(s) === z).length}
            </span>
          </div>
        ))}
      </div>

      <Panel title="شنوّة لازم يتعمل" className="mt-4">
        {urgentTasks.length + nearLambings.length === 0 ? (
          <Empty icon={PartyPopper}>ما فمّا حتى حاجة مستعجلة. كل شي مريڨل.</Empty>
        ) : (
          <ul className="boxes p-3 sm:grid-cols-2 xl:grid-cols-3">
            {urgentTasks.map(({ t, state }) => (
              <li key={t.id}>
                <Link
                  to="/health"
                  className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 hover:bg-accent/40"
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
                </Link>
              </li>
            ))}
            {nearLambings.map(({ m, left, due }) => (
              <li key={m.id}>
                <Link
                  to="/breeding"
                  className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 hover:bg-accent/40"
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
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
