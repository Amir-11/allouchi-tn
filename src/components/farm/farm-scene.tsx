import { useEffect, useRef } from "react";

import type { Sheep, SheepKind } from "@/lib/farm-store";

export type Zone = "pasture" | "maternity" | "watch" | "sick";

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const W = 1000;
const H = 640;
const PENS: Record<Exclude<Zone, "pasture">, Rect> = {
  maternity: { x: 290, y: 30, w: 250, h: 150 },
  watch: { x: 20, y: 440, w: 230, h: 180 },
  sick: { x: 270, y: 440, w: 230, h: 180 },
};
const ZONES: Record<Zone, Rect[]> = {
  pasture: [
    { x: 580, y: 50, w: 390, h: 550 },
    { x: 40, y: 215, w: 520, h: 190 },
  ],
  maternity: [PENS.maternity],
  watch: [PENS.watch],
  sick: [PENS.sick],
};
const TROUGH = { x: 760, y: 330 };
const SCALE: Record<SheepKind, number> = { ewe: 1, ram: 1.18, lamb_m: 0.66, lamb_f: 0.62 };
const STATUS_FILL: Record<string, string> = {
  healthy: "var(--success)",
  watch: "var(--warning)",
  sick: "var(--destructive)",
};

interface Actor {
  x: number;
  y: number;
  tx: number;
  ty: number;
  wait: number;
  speed: number;
  dir: 1 | -1;
  zone: Zone;
  phase: number;
}

function pick(zone: Zone): { x: number; y: number } {
  const rects = ZONES[zone];
  const r = rects[Math.random() < 0.72 ? 0 : rects.length - 1] ?? PENS.sick;
  const m = 28;
  return {
    x: r.x + m + Math.random() * (r.w - 2 * m),
    y: r.y + m + Math.random() * (r.h - 2 * m),
  };
}

function Fence({ r, color, label }: { r: Rect; color: string; label: string }) {
  return (
    <g>
      <rect
        x={r.x}
        y={r.y}
        width={r.w}
        height={r.h}
        rx="10"
        fill="var(--sim-soil)"
        opacity="0.55"
      />
      <rect
        x={r.x}
        y={r.y}
        width={r.w}
        height={r.h}
        rx="10"
        fill="none"
        stroke="var(--sim-wood)"
        strokeWidth="6"
        strokeDasharray="26 8"
      />
      <rect
        x={r.x + 12}
        y={r.y - 13}
        width={label.length * 13 + 34}
        height="26"
        rx="13"
        fill={color}
      />
      <text
        x={r.x + 12 + (label.length * 13 + 34) / 2}
        y={r.y + 5}
        textAnchor="middle"
        fontSize="15"
        fontWeight="700"
        fill="var(--background)"
      >
        {label}
      </text>
    </g>
  );
}

function Tree({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="4" cy="20" rx="24" ry="8" fill="black" opacity="0.18" />
      <rect x="-4" y="0" width="8" height="20" rx="3" fill="var(--sim-wood)" />
      <circle cx="0" cy="-10" r="22" fill="var(--sim-grass-dark)" />
      <circle cx="-12" cy="-2" r="14" fill="var(--sim-grass-dark)" />
      <circle cx="13" cy="-3" r="15" fill="var(--sim-grass-dark)" />
      <circle cx="-5" cy="-16" r="9" fill="var(--sim-grass)" opacity="0.7" />
    </g>
  );
}

function SheepShape({ sheep, selected }: { sheep: Sheep; selected: boolean }) {
  const ram = sheep.kind === "ram";
  return (
    <g transform={`scale(${SCALE[sheep.kind]})`}>
      {selected ? (
        <ellipse
          cx="0"
          cy="14"
          rx="34"
          ry="13"
          fill="none"
          stroke="var(--primary)"
          strokeWidth="3.5"
        />
      ) : null}
      <ellipse cx="0" cy="15" rx="22" ry="6" fill="black" opacity="0.2" />
      <g data-flip="">
        <rect x="-12" y="4" width="4.5" height="12" rx="2" fill="var(--sim-face)" />
        <rect x="7" y="4" width="4.5" height="12" rx="2" fill="var(--sim-face)" />
        <g fill="var(--sim-wool)">
          <ellipse cx="0" cy="-3" rx="19" ry="12.5" />
          <circle cx="-14" cy="-6" r="8" />
          <circle cx="-6" cy="-12" r="8.5" />
          <circle cx="6" cy="-12" r="8.5" />
          <circle cx="14" cy="-5" r="8" />
        </g>
        <ellipse cx="20" cy="-6" rx="8" ry="7" fill="var(--sim-face)" />
        <ellipse cx="14" cy="-11" rx="4.5" ry="2.5" fill="var(--sim-face)" />
        <circle cx="22.5" cy="-7.5" r="1.4" fill="var(--sim-wool)" />
        {ram ? (
          <path
            d="M15 -12 q-8 -8 -1 -13 q8 0 6 9"
            fill="none"
            stroke="var(--warning)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        ) : null}
      </g>
      <circle
        cx="0"
        cy="-26"
        r="5.5"
        fill={STATUS_FILL[sheep.status] ?? "var(--muted-foreground)"}
        stroke="var(--background)"
        strokeWidth="2"
      />
    </g>
  );
}

/**
 * The flock walking around the farm. Each animal stays in the area that matches its state and
 * walks to a new area when the state changes. Positions are moved outside React so the
 * animation costs no re-renders.
 */
export function FarmScene({
  sheep,
  zoneOf,
  selectedId,
  onSelect,
  paused,
  feedAt,
}: {
  sheep: Sheep[];
  zoneOf: (s: Sheep) => Zone;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  paused: boolean;
  /** Changes every time the farmer puts out feed. */
  feedAt: number;
}) {
  const actors = useRef(new Map<string, Actor>());
  const nodes = useRef(new Map<string, SVGGElement>());
  const feedUntil = useRef(0);

  // Keep one actor per animal, and send it to its new area when its state changes.
  useEffect(() => {
    const map = actors.current;
    const ids = new Set(sheep.map((s) => s.id));
    for (const id of [...map.keys()]) if (!ids.has(id)) map.delete(id);
    for (const s of sheep) {
      const zone = zoneOf(s);
      const a = map.get(s.id);
      if (!a) {
        const p = pick(zone);
        const t = pick(zone);
        map.set(s.id, {
          ...p,
          tx: t.x,
          ty: t.y,
          wait: Math.random() * 3,
          speed: (s.kind === "lamb_m" || s.kind === "lamb_f" ? 42 : 26) + Math.random() * 10,
          dir: 1,
          zone,
          phase: Math.random() * 6,
        });
      } else if (a.zone !== zone) {
        const t = pick(zone);
        a.zone = zone;
        a.tx = t.x;
        a.ty = t.y;
        a.wait = 0;
      }
    }
    place();
  }, [sheep, zoneOf]);

  useEffect(() => {
    if (!feedAt) return;
    feedUntil.current = performance.now() + 9000;
    for (const a of actors.current.values()) {
      if (a.zone !== "pasture") continue;
      a.tx = TROUGH.x - 70 + Math.random() * 140;
      a.ty = TROUGH.y + (Math.random() < 0.5 ? -34 : 40) + Math.random() * 14;
      a.wait = Math.random() * 0.6;
    }
  }, [feedAt]);

  function place() {
    for (const [id, a] of actors.current) {
      const node = nodes.current.get(id);
      if (!node) continue;
      node.setAttribute("transform", `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)})`);
      node.querySelector("[data-flip]")?.setAttribute("transform", `scale(${a.dir} 1)`);
    }
  }

  useEffect(() => {
    if (paused) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const feeding = now < feedUntil.current;
      for (const a of actors.current.values()) {
        if (a.wait > 0) {
          a.wait -= dt;
          continue;
        }
        const dx = a.tx - a.x;
        const dy = a.ty - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 2) {
          if (feeding && a.zone === "pasture") {
            a.wait = 1;
            continue;
          }
          const t = pick(a.zone);
          a.tx = t.x;
          a.ty = t.y;
          a.wait = 1.5 + Math.random() * 5;
          continue;
        }
        const step = Math.min(dist, a.speed * (feeding ? 2.2 : 1) * dt);
        a.x += (dx / dist) * step;
        a.y += (dy / dist) * step;
        if (Math.abs(dx) > 1) a.dir = dx > 0 ? 1 : -1;
      }
      place();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [paused]);

  // Draw the animals lower on the field in front of the ones behind them.
  const ordered = [...sheep].sort((a, b) => a.tag.localeCompare(b.tag));

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      style={{ direction: "ltr" }}
      className="block h-auto w-full min-w-[720px] select-none"
      role="group"
      aria-label="الضيعة"
      onClick={() => onSelect(null)}
    >
      <defs>
        <pattern id="grass" width="48" height="48" patternUnits="userSpaceOnUse">
          <rect width="48" height="48" fill="var(--sim-grass)" />
          <path
            d="M8 14 l2 -7 l2 7 M30 34 l2 -7 l2 7 M38 10 l1.5 -5 l1.5 5 M16 40 l1.5 -5 l1.5 5"
            stroke="var(--sim-grass-dark)"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
        </pattern>
      </defs>
      <rect width={W} height={H} rx="18" fill="url(#grass)" />

      {/* path from the barn to the pasture */}
      <path
        d="M140 180 C140 300 300 310 560 310 S 760 300 760 300"
        fill="none"
        stroke="var(--sim-soil)"
        strokeWidth="34"
        strokeLinecap="round"
        opacity="0.5"
      />

      {/* barn */}
      <g>
        <rect x="24" y="52" width="232" height="128" rx="8" fill="var(--sim-wood)" />
        <path d="M12 60 L140 10 L268 60 Z" fill="var(--destructive)" />
        <path
          d="M12 60 L140 10 L268 60"
          fill="none"
          stroke="var(--background)"
          strokeWidth="3"
          opacity="0.4"
        />
        <rect x="108" y="100" width="64" height="80" rx="6" fill="var(--sim-face)" />
        <path d="M108 100 L172 180 M172 100 L108 180" stroke="var(--sim-wood)" strokeWidth="4" />
        <rect x="46" y="84" width="34" height="30" rx="4" fill="var(--warning)" opacity="0.85" />
        <rect x="200" y="84" width="34" height="30" rx="4" fill="var(--warning)" opacity="0.85" />
        <text
          x="140"
          y="46"
          textAnchor="middle"
          fontSize="16"
          fontWeight="700"
          fill="var(--background)"
        >
          الزريبة
        </text>
      </g>

      <Fence r={PENS.maternity} color="var(--primary)" label="الحوامل" />
      <Fence r={PENS.watch} color="var(--warning)" label="المراقبة" />
      <Fence r={PENS.sick} color="var(--destructive)" label="العزل" />

      {/* pond */}
      <ellipse cx="880" cy="118" rx="74" ry="46" fill="var(--sim-water)" />
      <ellipse cx="866" cy="108" rx="34" ry="12" fill="white" opacity="0.18" />

      {/* feed trough */}
      <g>
        <rect
          x={TROUGH.x - 80}
          y={TROUGH.y - 4}
          width="160"
          height="26"
          rx="8"
          fill="var(--sim-wood)"
        />
        <rect
          x={TROUGH.x - 72}
          y={TROUGH.y + 1}
          width="144"
          height="14"
          rx="6"
          fill="var(--warning)"
          opacity={feedAt ? 0.95 : 0.35}
        />
      </g>

      <Tree x={548} y={70} />
      <Tree x={960} y={250} />
      <Tree x={610} y={590} />
      <Tree x={520} y={420} />
      <Tree x={955} y={560} />

      {ordered.map((s) => (
        <g
          key={s.id}
          ref={(node) => {
            if (node) nodes.current.set(s.id, node);
            else nodes.current.delete(s.id);
          }}
          role="button"
          tabIndex={0}
          aria-label={`${s.tag}`}
          aria-pressed={selectedId === s.id}
          className="cursor-pointer outline-hidden focus-visible:[&_ellipse:first-of-type]:stroke-ring"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(s.id);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelect(s.id);
            }
          }}
        >
          <circle r="34" fill="transparent" />
          <SheepShape sheep={s} selected={selectedId === s.id} />
          {selectedId === s.id ? (
            <g>
              <rect x="-38" y="26" width="76" height="22" rx="11" fill="var(--background)" />
              <text
                x="0"
                y="42"
                textAnchor="middle"
                fontSize="13"
                fontWeight="700"
                fontFamily="var(--font-mono)"
                fill="var(--foreground)"
              >
                {s.tag}
              </text>
            </g>
          ) : null}
        </g>
      ))}
    </svg>
  );
}
