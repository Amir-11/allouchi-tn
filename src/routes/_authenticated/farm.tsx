import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, Pause, Play, Wheat } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import { Chip, PageHeader, Panel, Pill, STATUS_TONE, TagText } from "@/components/farm/bits";
import { FarmScene, type Zone } from "@/components/farm/farm-scene";
import { Button } from "@/components/ui/button";
import { ageLabel, todayISO } from "@/lib/farm-rules";
import {
  isActive,
  KIND_LABEL,
  setSheepStatus,
  STATUS_LABEL,
  useFarm,
  type Sheep,
} from "@/lib/farm-store";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_authenticated/farm")({
  head: () =>
    pageHead("الضيعة", "شوف القطيع متاعك يتحرّك في الضيعة: المرعى، الحوامل، المراقبة والعزل."),
  component: FarmPage,
});

const ZONE_LABEL: Record<Zone, string> = {
  pasture: "في المرعى",
  maternity: "الحوامل",
  watch: "المراقبة",
  sick: "العزل",
};
const ZONE_DOT: Record<Zone, string> = {
  pasture: "bg-success",
  maternity: "bg-primary",
  watch: "bg-warning",
  sick: "bg-destructive",
};
const ZONE_ORDER: Zone[] = ["pasture", "maternity", "watch", "sick"];
const HEALTH = ["healthy", "watch", "sick"] as const;

function FarmPage() {
  const farm = useFarm();
  const today = todayISO();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [paused, setPaused] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [feedAt, setFeedAt] = useState(0);

  const sheep = useMemo(() => farm.sheep.filter(isActive), [farm.sheep]);
  const pregnant = useMemo(
    () => new Set(farm.matings.filter((m) => !m.lambedDate).map((m) => m.eweTag)),
    [farm.matings],
  );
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

  return (
    <>
      <PageHeader title="الضيعة" subtitle="انزل على أي راس باش تشوفو وتبدّل حالتو" />

      <div className="mb-3 grid grid-cols-2 gap-2 sm:flex">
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
      </div>

      <div className="surface overflow-x-auto p-2">
        <FarmScene
          sheep={sheep}
          zoneOf={zoneOf}
          selectedId={selected ? selected.id : null}
          onSelect={setSelectedId}
          paused={paused}
          feedAt={feedAt}
        />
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

      <Panel className="mt-3">
        {selected ? (
          <div className="grid gap-4 p-4">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <div className="min-w-0">
                <TagText>{selected.tag}</TagText>
                <p className="truncate text-sm text-muted-foreground">
                  {KIND_LABEL[selected.kind]} · {selected.breed} ·{" "}
                  {ageLabel(selected.birthDate, today)} · {selected.weightKg} كغ ·{" "}
                  {ZONE_LABEL[zoneOf(selected)]}
                </p>
              </div>
              <Pill tone={STATUS_TONE[selected.status]}>{STATUS_LABEL[selected.status]}</Pill>
            </div>
            <div className="flex flex-wrap gap-2">
              {HEALTH.map((h) => (
                <Chip
                  key={h}
                  active={selected.status === h}
                  onClick={() => setSheepStatus(selected.id, h)}
                >
                  {STATUS_LABEL[h]}
                </Chip>
              ))}
              <Button asChild variant="outline" className="h-10 rounded-full">
                <Link to="/sheep/$id" params={{ id: selected.id }}>
                  البطاقة الكاملة <ChevronLeft />
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">
            {sheep.length === 0
              ? "الضيعة فارغة. زيد روس من صفحة القطيع باش تشوفهم هنا."
              : "انزل على راس في الضيعة. النقطة فوق كل راس تورّيك حالتو: خضراء لاباس، صفراء مراقبة، حمراء مريض."}
          </p>
        )}
      </Panel>
    </>
  );
}
