import { useEffect, useMemo, useRef, type ReactNode } from "react";

import type { Sheep, SheepKind } from "@/lib/farm-store";

export type Zone = "pasture" | "maternity" | "watch" | "sick";
export type Place = "flock" | "health" | "breeding" | "finance" | "settings";
export type SceneLayout = "wide" | "tall";
export type PlaceTone = "ok" | "warn" | "bad" | "mute";

export interface PlaceInfo {
  label: string;
  badge?: string;
  tone?: PlaceTone;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Point {
  x: number;
  y: number;
}
type Pen = Exclude<Zone, "pasture">;

interface Layout {
  w: number;
  h: number;
  places: Record<Place, Point>;
  pens: Record<Pen, Rect>;
  pasture: Rect[];
  roads: Rect[];
  trough: Point;
  pond: Point & { rx: number; ry: number };
  trees: (Point & { s: number })[];
  bales: Point[];
}

// Two drawings of the same farm: a wide one for computers and a tall one for phones.
const LAYOUTS: Record<SceneLayout, Layout> = {
  wide: {
    w: 1100,
    h: 770,
    places: {
      flock: { x: 140, y: 228 },
      health: { x: 410, y: 228 },
      breeding: { x: 690, y: 228 },
      finance: { x: 960, y: 228 },
      settings: { x: 1005, y: 748 },
    },
    pens: {
      watch: { x: 288, y: 292, w: 118, h: 130 },
      sick: { x: 416, y: 292, w: 118, h: 130 },
      maternity: { x: 580, y: 292, w: 222, h: 130 },
    },
    pasture: [
      { x: 290, y: 468, w: 650, h: 270 },
      { x: 30, y: 300, w: 235, h: 300 },
    ],
    roads: [{ x: 0, y: 228, w: 1100, h: 38 }],
    trough: { x: 610, y: 600 },
    pond: { x: 150, y: 692, rx: 104, ry: 44 },
    trees: [
      { x: 1060, y: 330, s: 1.1 },
      { x: 880, y: 400, s: 0.9 },
      { x: 990, y: 520, s: 1 },
      { x: 28, y: 640, s: 0.9 },
      { x: 270, y: 760, s: 0.8 },
    ],
    bales: [
      { x: 880, y: 330 },
      { x: 930, y: 338 },
      { x: 250, y: 214 },
    ],
  },
  tall: {
    w: 500,
    h: 1110,
    places: {
      flock: { x: 128, y: 226 },
      health: { x: 372, y: 226 },
      breeding: { x: 128, y: 462 },
      finance: { x: 372, y: 462 },
      settings: { x: 418, y: 1090 },
    },
    pens: {
      maternity: { x: 16, y: 520, w: 222, h: 122 },
      watch: { x: 254, y: 520, w: 112, h: 122 },
      sick: { x: 374, y: 520, w: 112, h: 122 },
    },
    pasture: [{ x: 22, y: 684, w: 456, h: 250 }],
    roads: [
      { x: 0, y: 226, w: 500, h: 30 },
      { x: 0, y: 462, w: 500, h: 30 },
    ],
    trough: { x: 250, y: 830 },
    pond: { x: 120, y: 1020, rx: 86, ry: 38 },
    trees: [
      { x: 250, y: 1085, s: 0.9 },
      { x: 478, y: 960, s: 0.8 },
      { x: 20, y: 950, s: 0.8 },
    ],
    bales: [{ x: 300, y: 1000 }],
  },
};

const SCALE: Record<SheepKind, number> = { ewe: 1, ram: 1.16, lamb_m: 0.66, lamb_f: 0.62 };
const STATUS_FILL: Record<string, string> = {
  healthy: "var(--success)",
  watch: "var(--warning)",
  sick: "var(--destructive)",
};
const TONE_FILL: Record<PlaceTone, string> = {
  ok: "var(--success)",
  warn: "var(--warning)",
  bad: "var(--destructive)",
  mute: "var(--muted-foreground)",
};
const PEN_LABEL: Record<Pen, string> = { maternity: "الحوامل", watch: "المراقبة", sick: "العزل" };
const PEN_FILL: Record<Pen, string> = {
  maternity: "var(--primary)",
  watch: "var(--warning)",
  sick: "var(--destructive)",
};
const PENS: Pen[] = ["maternity", "watch", "sick"];
const PLACES: Place[] = ["flock", "health", "breeding", "finance", "settings"];

interface Actor {
  x: number;
  y: number;
  tx: number;
  ty: number;
  wait: number;
  speed: number;
  dir: 1 | -1;
  zone: Zone;
  moving: boolean;
}

function pick(L: Layout, zone: Zone): Point {
  let r: Rect | undefined;
  if (zone === "pasture") {
    const total = L.pasture.reduce((sum, p) => sum + p.w * p.h, 0);
    let roll = Math.random() * total;
    for (const p of L.pasture) {
      r = p;
      roll -= p.w * p.h;
      if (roll <= 0) break;
    }
  } else r = L.pens[zone];
  if (!r) return { x: L.w / 2, y: L.h / 2 };
  return {
    x: r.x + 26 + Math.random() * (r.w - 52),
    y: r.y + 36 + Math.random() * (r.h - 58),
  };
}

/** The same scattered points every time, so the grass does not jump between visits. */
function scatter(count: number, seed: number, w: number, h: number) {
  let s = seed;
  const next = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  return Array.from({ length: count }, () => ({ x: next() * w, y: next() * h, k: next() }));
}

/* ---------- scenery ---------- */

function FenceRow({ x, y, w }: { x: number; y: number; w: number }) {
  const n = Math.max(2, Math.round(w / 30));
  return (
    <g>
      <path
        d={`M${x} ${y - 15} H${x + w} M${x} ${y - 7} H${x + w}`}
        stroke="var(--sim-wood-light)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {Array.from({ length: n + 1 }, (_, i) => (
        <rect
          key={i}
          x={x + (w * i) / n - 3.5}
          y={y - 22}
          width="7"
          height="25"
          rx="2.5"
          fill="var(--sim-wood)"
        />
      ))}
    </g>
  );
}

function PenBack({ r }: { r: Rect }) {
  const posts = Math.max(2, Math.round(r.h / 34));
  return (
    <g>
      <rect
        x={r.x - 4}
        y={r.y + 6}
        width={r.w + 8}
        height={r.h + 6}
        rx="12"
        fill="var(--sim-ink)"
        opacity="0.16"
      />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx="10" fill="var(--sim-straw)" />
      <rect
        x={r.x + 8}
        y={r.y + 8}
        width={r.w - 16}
        height={r.h - 16}
        rx="7"
        fill="none"
        stroke="var(--sim-hay)"
        strokeWidth="2"
        strokeDasharray="3 13"
        opacity="0.9"
      />
      {[r.x, r.x + r.w].map((x) => (
        <g key={x}>
          <path
            d={`M${x} ${r.y} V${r.y + r.h}`}
            stroke="var(--sim-wood-light)"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {Array.from({ length: posts + 1 }, (_, i) => (
            <rect
              key={i}
              x={x - 4}
              y={r.y + (r.h * i) / posts - 14}
              width="8"
              height="17"
              rx="2.5"
              fill="var(--sim-wood)"
            />
          ))}
        </g>
      ))}
      <FenceRow x={r.x} y={r.y + 2} w={r.w} />
    </g>
  );
}

function PenFront({ r, pen }: { r: Rect; pen: Pen }) {
  const label = PEN_LABEL[pen];
  const w = label.length * 9 + 34;
  const cx = r.x + r.w / 2;
  return (
    <g>
      <FenceRow x={r.x} y={r.y + r.h + 2} w={r.w} />
      <rect
        x={cx - w / 2}
        y={r.y + r.h - 20}
        width={w}
        height="24"
        rx="7"
        fill="var(--card)"
        stroke="var(--sim-wood)"
        strokeWidth="2"
      />
      <circle cx={cx + w / 2 - 12} cy={r.y + r.h - 8} r="4" fill={PEN_FILL[pen]} />
      <text
        x={cx - 6}
        y={r.y + r.h - 3}
        textAnchor="middle"
        fontSize="13.5"
        fontWeight="700"
        fill="var(--foreground)"
        style={{ direction: "rtl" }}
      >
        {label}
      </text>
    </g>
  );
}

function Tree({ x, y, s }: Point & { s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="4" cy="2" rx="30" ry="9" fill="var(--sim-ink)" opacity="0.2" />
      <path d="M-5 0 L-3 -30 H3 L5 0 Z" fill="var(--sim-wood)" />
      <circle cx="0" cy="-48" r="27" fill="var(--sim-leaf-dark)" />
      <circle cx="-17" cy="-36" r="17" fill="var(--sim-leaf-dark)" />
      <circle cx="18" cy="-37" r="18" fill="var(--sim-leaf-dark)" />
      <circle cx="-5" cy="-54" r="19" fill="var(--sim-leaf)" />
      <circle cx="12" cy="-44" r="12" fill="var(--sim-leaf)" />
      <circle cx="-10" cy="-60" r="8" fill="var(--sim-grass-light)" opacity="0.75" />
    </g>
  );
}

function Bale({ x, y }: Point) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="2" cy="2" rx="24" ry="6" fill="var(--sim-ink)" opacity="0.18" />
      <rect x="-20" y="-26" width="40" height="28" rx="6" fill="var(--sim-hay)" />
      <path
        d="M-20 -17 H20 M-20 -8 H20 M-8 -26 V2 M8 -26 V2"
        stroke="var(--sim-hay-dark)"
        strokeWidth="2"
      />
    </g>
  );
}

/* ---------- buildings (drawn around their door step at 0,0) ---------- */

function Barn() {
  return (
    <>
      <path
        d="M-100 0 V-78 L-84 -112 L-44 -146 H44 L84 -112 L100 -78 V0 Z"
        fill="var(--sim-barn)"
      />
      <path
        d="M-70 -124 V0 M-36 -146 V0 M36 -146 V0 M70 -124 V0"
        stroke="var(--sim-barn-dark)"
        strokeWidth="2.5"
        opacity="0.55"
      />
      <rect x="-100" y="-12" width="200" height="12" fill="var(--sim-barn-dark)" />
      <path
        d="M-109 -72 L-90 -115 L-47 -152 H47 L90 -115 L109 -72"
        fill="none"
        stroke="var(--sim-roof)"
        strokeWidth="13"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <rect
        x="-17"
        y="-128"
        width="34"
        height="28"
        rx="3"
        fill="var(--sim-barn-dark)"
        stroke="var(--sim-wool)"
        strokeWidth="4"
      />
      <rect
        x="-40"
        y="-72"
        width="80"
        height="72"
        rx="3"
        fill="var(--sim-barn-dark)"
        stroke="var(--sim-wool)"
        strokeWidth="5"
      />
      <path
        d="M-40 -72 L0 0 L40 -72 M0 -72 V0"
        fill="none"
        stroke="var(--sim-wool)"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {[-84, 58].map((x) => (
        <rect
          key={x}
          x={x}
          y="-62"
          width="26"
          height="26"
          rx="3"
          fill="var(--sim-glass)"
          stroke="var(--sim-wool)"
          strokeWidth="4"
        />
      ))}
    </>
  );
}

function Clinic() {
  return (
    <>
      <rect x="-100" y="-98" width="200" height="98" rx="4" fill="var(--sim-wall)" />
      <rect x="-100" y="-12" width="200" height="12" fill="var(--sim-wall-shade)" />
      <rect x="-100" y="-76" width="200" height="8" fill="var(--sim-clinic)" />
      <rect x="-110" y="-114" width="220" height="18" rx="5" fill="var(--sim-clinic)" />
      <rect x="-104" y="-98" width="208" height="5" fill="var(--sim-clinic-dark)" />
      <rect
        x="-25"
        y="-156"
        width="50"
        height="46"
        rx="10"
        fill="var(--sim-wool)"
        stroke="var(--sim-clinic-dark)"
        strokeWidth="4"
      />
      <path
        d="M-5 -148 h10 v10 h10 v10 h-10 v10 h-10 v-10 h-10 v-10 h10 z"
        fill="var(--sim-barn)"
      />
      <rect
        x="-22"
        y="-58"
        width="44"
        height="58"
        rx="3"
        fill="var(--sim-glass)"
        stroke="var(--sim-clinic-dark)"
        strokeWidth="4"
      />
      <path d="M0 -58 V0" stroke="var(--sim-clinic-dark)" strokeWidth="3" />
      {[-84, 44].map((x) => (
        <g key={x}>
          <rect
            x={x}
            y="-54"
            width="40"
            height="30"
            rx="3"
            fill="var(--sim-glass)"
            stroke="var(--sim-clinic-dark)"
            strokeWidth="3.5"
          />
          <path d={`M${x + 20} -54 V-24`} stroke="var(--sim-clinic-dark)" strokeWidth="2.5" />
        </g>
      ))}
    </>
  );
}

function Nursery() {
  return (
    <>
      <rect x="48" y="-158" width="22" height="40" rx="2" fill="var(--sim-wall-shade)" />
      <rect x="44" y="-162" width="30" height="8" rx="2" fill="var(--sim-roof)" />
      <rect x="-92" y="-86" width="184" height="86" rx="4" fill="var(--sim-wall-warm)" />
      <rect x="-92" y="-12" width="184" height="12" fill="var(--sim-wall-shade)" />
      <path d="M-112 -80 L-80 -144 H80 L112 -80 Z" fill="var(--sim-nursery)" />
      <path
        d="M-104 -96 H104 M-96 -112 H96 M-88 -128 H88"
        stroke="var(--sim-nursery-dark)"
        strokeWidth="3"
        opacity="0.6"
      />
      <rect x="-114" y="-86" width="228" height="8" rx="4" fill="var(--sim-nursery-dark)" />
      <path d="M-19 0 V-44 a19 19 0 0 1 38 0 V0 Z" fill="var(--sim-nursery-dark)" />
      <path
        d="M0 -22 c-11 -8 -13 -17 -7 -20 c3 -1.5 6 0 7 3 c1 -3 4 -4.5 7 -3 c6 3 4 12 -7 20 z"
        fill="var(--sim-wool)"
      />
      <circle
        cx="-58"
        cy="-44"
        r="16"
        fill="var(--sim-glass)"
        stroke="var(--sim-wool)"
        strokeWidth="4"
      />
      <path d="M-58 -60 V-28 M-74 -44 H-42" stroke="var(--sim-wool)" strokeWidth="3" />
      <rect
        x="40"
        y="-60"
        width="36"
        height="30"
        rx="3"
        fill="var(--sim-glass)"
        stroke="var(--sim-wool)"
        strokeWidth="4"
      />
      <rect x="35" y="-30" width="46" height="9" rx="3" fill="var(--sim-wood)" />
      {[44, 58, 72].map((x) => (
        <circle key={x} cx={x} cy="-33" r="4.5" fill="var(--sim-nursery)" />
      ))}
    </>
  );
}

function Bank() {
  return (
    <>
      <rect x="-100" y="-94" width="200" height="94" rx="3" fill="var(--sim-wall)" />
      <rect x="-106" y="-10" width="212" height="10" rx="2" fill="var(--sim-wall-shade)" />
      <path d="M-76 -108 L0 -150 L76 -108 Z" fill="var(--sim-bank)" />
      <rect x="-110" y="-110" width="220" height="18" rx="4" fill="var(--sim-bank-dark)" />
      <circle
        cx="0"
        cy="-124"
        r="12"
        fill="var(--sim-gold)"
        stroke="var(--sim-gold-dark)"
        strokeWidth="3"
      />
      <path
        d="M0 -130 V-118 M-4 -127 H4 M-4 -121 H4"
        stroke="var(--sim-gold-dark)"
        strokeWidth="2.5"
      />
      {[-88, -58, 46, 76].map((x) => (
        <g key={x}>
          <rect x={x} y="-88" width="12" height="78" fill="var(--sim-wool)" />
          <rect x={x + 8} y="-88" width="4" height="78" fill="var(--sim-wall-shade)" />
          <rect x={x - 3} y="-92" width="18" height="6" rx="2" fill="var(--sim-wall-shade)" />
        </g>
      ))}
      <rect x="-26" y="-66" width="52" height="66" rx="3" fill="var(--sim-bank-dark)" />
      <rect x="-20" y="-60" width="18" height="54" rx="2" fill="var(--sim-bank)" />
      <rect x="2" y="-60" width="18" height="54" rx="2" fill="var(--sim-bank)" />
      <circle cx="-5" cy="-32" r="2.5" fill="var(--sim-gold)" />
      <circle cx="5" cy="-32" r="2.5" fill="var(--sim-gold)" />
      {[0, -7, -14, -21].map((y) => (
        <ellipse
          key={y}
          cx="120"
          cy={y - 4}
          rx="13"
          ry="5"
          fill="var(--sim-gold)"
          stroke="var(--sim-gold-dark)"
          strokeWidth="2"
        />
      ))}
      {[0, -7].map((y) => (
        <ellipse
          key={y}
          cx="-122"
          cy={y - 4}
          rx="11"
          ry="4.5"
          fill="var(--sim-gold)"
          stroke="var(--sim-gold-dark)"
          strokeWidth="2"
        />
      ))}
    </>
  );
}

function Windmill({ turning }: { turning: boolean }) {
  return (
    <>
      <path d="M-27 0 L-16 -94 H16 L27 0 Z" fill="var(--sim-wall)" />
      <path d="M8 0 L5 -94 H16 L27 0 Z" fill="var(--sim-wall-shade)" />
      <path d="M-21 -92 Q0 -124 21 -92 Z" fill="var(--sim-barn)" />
      <path d="M-9 0 V-20 a9 9 0 0 1 18 0 V0 Z" fill="var(--sim-wood)" />
      <circle
        cx="0"
        cy="-54"
        r="6.5"
        fill="var(--sim-glass)"
        stroke="var(--sim-wood)"
        strokeWidth="2.5"
      />
      <g transform="translate(0 -98)">
        <g className={turning ? "sim-spin" : undefined}>
          {[0, 90, 180, 270].map((deg) => (
            <g key={deg} transform={`rotate(${deg + 22})`}>
              <rect x="-2.5" y="-62" width="5" height="62" rx="2" fill="var(--sim-wood)" />
              <rect
                x="2"
                y="-60"
                width="15"
                height="42"
                rx="2"
                fill="var(--sim-wool)"
                stroke="var(--sim-wood-light)"
                strokeWidth="2"
              />
            </g>
          ))}
          <circle r="6" fill="var(--sim-wood)" />
        </g>
      </g>
    </>
  );
}

const PLACE_ART: Record<Place, { top: number; shadow: number }> = {
  flock: { top: -224, shadow: 118 },
  health: { top: -224, shadow: 118 },
  breeding: { top: -224, shadow: 122 },
  finance: { top: -224, shadow: 126 },
  settings: { top: -212, shadow: 40 },
};

function PlaceTag({ info, top }: { info: PlaceInfo; top: number }) {
  const h = info.badge ? 54 : 34;
  return (
    <g transform={`translate(0 ${top + (info.badge ? 0 : 20)})`}>
      <path d={`M-9 ${h - 1} L0 ${h + 9} L9 ${h - 1} Z`} fill="var(--card)" />
      <rect
        className="sim-tag"
        x="-80"
        y="0"
        width="160"
        height={h}
        rx="13"
        fill="var(--card)"
        stroke="var(--foreground)"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />
      <text
        x="0"
        y="23"
        textAnchor="middle"
        fontSize="18"
        fontWeight="700"
        fill="var(--foreground)"
        style={{ direction: "rtl" }}
      >
        {info.label}
      </text>
      {info.badge ? (
        <text
          x="0"
          y="44"
          textAnchor="middle"
          fontSize="14"
          fontWeight="600"
          fill={TONE_FILL[info.tone ?? "mute"]}
          style={{ direction: "rtl" }}
        >
          {info.badge}
        </text>
      ) : null}
    </g>
  );
}

/* ---------- animals ---------- */

const WOOL = [
  [0, -3, 19, 13],
  [-14, -6, 8.5, 8.5],
  [-6, -13, 9, 9],
  [6, -13, 9, 9],
  [14, -5, 8.5, 8.5],
] as const;

function SheepShape({ sheep, selected }: { sheep: Sheep; selected: boolean }) {
  const ram = sheep.kind === "ram";
  return (
    <g transform={`scale(${SCALE[sheep.kind]})`}>
      {selected ? (
        <ellipse
          cx="0"
          cy="15"
          rx="35"
          ry="13"
          fill="var(--primary)"
          fillOpacity="0.25"
          stroke="var(--primary)"
          strokeWidth="3.5"
        />
      ) : null}
      <ellipse cx="0" cy="17" rx="23" ry="6" fill="var(--sim-ink)" opacity="0.22" />
      <g className="sim-bob">
        <g data-flip="">
          <rect
            className="sim-leg-a"
            x="-13"
            y="4"
            width="4.5"
            height="13"
            rx="2"
            fill="var(--sim-face)"
          />
          <rect
            className="sim-leg-b"
            x="-7"
            y="4"
            width="4.5"
            height="13"
            rx="2"
            fill="var(--sim-face)"
          />
          <rect
            className="sim-leg-b"
            x="5"
            y="4"
            width="4.5"
            height="13"
            rx="2"
            fill="var(--sim-face)"
          />
          <rect
            className="sim-leg-a"
            x="11"
            y="4"
            width="4.5"
            height="13"
            rx="2"
            fill="var(--sim-face)"
          />
          <circle cx="-21" cy="-3" r="5" fill="var(--sim-wool-shade)" />
          <g fill="var(--sim-wool-shade)" transform="translate(0 3)">
            {WOOL.map(([cx, cy, rx, ry]) => (
              <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} />
            ))}
          </g>
          <g fill="var(--sim-wool)">
            {WOOL.map(([cx, cy, rx, ry]) => (
              <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} />
            ))}
          </g>
          <ellipse
            cx="14"
            cy="-10"
            rx="5.5"
            ry="2.8"
            fill="var(--sim-face)"
            transform="rotate(-24 14 -10)"
          />
          <ellipse cx="21" cy="-6.5" rx="8.5" ry="7.5" fill="var(--sim-face)" />
          <circle cx="17" cy="-14" r="5.5" fill="var(--sim-wool)" />
          <circle cx="24" cy="-8.5" r="1.9" fill="var(--sim-wool)" />
          <circle cx="24.5" cy="-8.5" r="0.9" fill="var(--sim-ink)" />
          {ram ? (
            <path
              d="M15 -13 q-9 -8 -1 -14 q9 0 6.5 10"
              fill="none"
              stroke="var(--sim-hay-dark)"
              strokeWidth="4"
              strokeLinecap="round"
            />
          ) : null}
        </g>
        <circle
          cx="0"
          cy="-28"
          r="5.5"
          fill={STATUS_FILL[sheep.status] ?? "var(--muted-foreground)"}
          stroke="var(--sim-wool)"
          strokeWidth="2"
        />
      </g>
    </g>
  );
}

/**
 * The farm as a small living map. The flock walks in the open field, each animal stays in the
 * area that matches its state, and every section of the app is a building the farmer can open.
 * Positions are moved outside React so the animation costs no re-renders.
 */
export function FarmScene({
  layout,
  sheep,
  zoneOf,
  selectedId,
  onSelect,
  places,
  onOpen,
  paused,
  feedAt,
}: {
  layout: SceneLayout;
  sheep: Sheep[];
  zoneOf: (s: Sheep) => Zone;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  places: Record<Place, PlaceInfo>;
  onOpen: (place: Place) => void;
  paused: boolean;
  /** Changes every time the farmer puts out feed. */
  feedAt: number;
}) {
  const L = LAYOUTS[layout];
  const actors = useRef(new Map<string, Actor>());
  const nodes = useRef(new Map<string, SVGGElement>());
  const layer = useRef<SVGGElement>(null);
  const feedUntil = useRef(0);
  const tufts = useMemo(() => scatter(Math.round((L.w * L.h) / 6500), 7, L.w, L.h), [L]);
  const flowers = useMemo(() => scatter(Math.round((L.w * L.h) / 16000), 31, L.w, L.h), [L]);

  // Keep one actor per animal, and send it to its new area when its state changes.
  useEffect(() => {
    const map = actors.current;
    const ids = new Set(sheep.map((s) => s.id));
    for (const id of [...map.keys()]) if (!ids.has(id)) map.delete(id);
    for (const s of sheep) {
      const zone = zoneOf(s);
      const a = map.get(s.id);
      if (!a) {
        const p = pick(L, zone);
        const t = pick(L, zone);
        map.set(s.id, {
          ...p,
          tx: t.x,
          ty: t.y,
          wait: Math.random() * 4,
          speed: (s.kind === "lamb_m" || s.kind === "lamb_f" ? 40 : 24) + Math.random() * 10,
          dir: Math.random() < 0.5 ? 1 : -1,
          zone,
          moving: false,
        });
      } else if (a.zone !== zone) {
        const t = pick(L, zone);
        a.zone = zone;
        a.tx = t.x;
        a.ty = t.y;
        a.wait = 0;
      }
    }
    place();
    stack();
  }, [sheep, zoneOf, L]);

  useEffect(() => {
    if (!feedAt) return;
    feedUntil.current = performance.now() + 9000;
    for (const a of actors.current.values()) {
      if (a.zone !== "pasture") continue;
      a.tx = L.trough.x - 74 + Math.random() * 148;
      a.ty = L.trough.y + (Math.random() < 0.5 ? -22 : 34) + Math.random() * 14;
      a.wait = Math.random() * 0.6;
    }
  }, [feedAt, L]);

  function place() {
    for (const [id, a] of actors.current) {
      const node = nodes.current.get(id);
      if (!node) continue;
      node.setAttribute("transform", `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)})`);
      node.querySelector("[data-flip]")?.setAttribute("transform", `scale(${a.dir} 1)`);
    }
  }

  // Animals lower on the field are drawn in front of the ones behind them.
  function stack() {
    const parent = layer.current;
    if (!parent) return;
    const order = [...actors.current].sort((a, b) => a[1].y - b[1].y);
    for (const [id] of order) {
      const node = nodes.current.get(id);
      if (node) parent.appendChild(node);
    }
  }

  useEffect(() => {
    if (paused) return;
    let frame = 0;
    let count = 0;
    let last = performance.now();
    const walk = (id: string, a: Actor, moving: boolean) => {
      if (a.moving === moving) return;
      a.moving = moving;
      const node = nodes.current.get(id);
      if (moving) node?.setAttribute("data-walk", "");
      else node?.removeAttribute("data-walk");
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const feeding = now < feedUntil.current;
      for (const [id, a] of actors.current) {
        if (a.wait > 0) {
          a.wait -= dt;
          walk(id, a, false);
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
          const t = pick(L, a.zone);
          a.tx = t.x;
          a.ty = t.y;
          a.wait = 2 + Math.random() * 6;
          continue;
        }
        walk(id, a, true);
        const step = Math.min(dist, a.speed * (feeding ? 2.4 : 1) * dt);
        a.x += (dx / dist) * step;
        a.y += (dy / dist) * step;
        if (Math.abs(dx) > 1) a.dir = dx > 0 ? 1 : -1;
      }
      place();
      if (++count % 24 === 0) stack();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      for (const [id, a] of actors.current) walk(id, a, false);
    };
  }, [paused, L]);

  const art: Record<Place, ReactNode> = {
    flock: <Barn />,
    health: <Clinic />,
    breeding: <Nursery />,
    finance: <Bank />,
    settings: <Windmill turning={!paused} />,
  };

  return (
    <svg
      viewBox={`0 0 ${L.w} ${L.h}`}
      style={{ direction: "ltr" }}
      className="block h-auto w-full select-none"
      role="group"
      aria-label="الضيعة"
      onClick={() => onSelect(null)}
    >
      <defs>
        <radialGradient id="sim-light" cx="50%" cy="38%" r="75%">
          <stop offset="0" stopColor="var(--sim-grass-light)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--sim-grass-dark)" stopOpacity="0.5" />
        </radialGradient>
      </defs>
      <rect width={L.w} height={L.h} fill="var(--sim-grass)" />
      <rect width={L.w} height={L.h} fill="url(#sim-light)" />

      {/* the open field, a little lighter than the rest */}
      {L.pasture.map((r) => (
        <rect
          key={`${r.x}-${r.y}`}
          x={r.x - 18}
          y={r.y - 6}
          width={r.w + 36}
          height={r.h + 26}
          rx="60"
          fill="var(--sim-grass-light)"
          opacity="0.42"
        />
      ))}

      {tufts.map((t, i) => (
        <path
          key={i}
          d={`M${t.x.toFixed(0)} ${t.y.toFixed(0)} l2.5 -8 l2.5 8 m3 0 l2 -6 l2 6`}
          fill="none"
          stroke="var(--sim-grass-dark)"
          strokeWidth="2"
          strokeLinecap="round"
          opacity={0.45 + t.k * 0.4}
        />
      ))}
      {flowers.map((f, i) => (
        <g key={i} transform={`translate(${f.x.toFixed(0)} ${f.y.toFixed(0)})`}>
          <circle r="3.4" fill={f.k > 0.5 ? "var(--sim-wool)" : "var(--sim-gold)"} />
          <circle r="1.3" fill={f.k > 0.5 ? "var(--sim-gold)" : "var(--sim-barn)"} />
        </g>
      ))}

      {L.roads.map((r) => (
        <g key={r.y}>
          <rect x={r.x} y={r.y - 4} width={r.w} height={r.h + 4} fill="var(--sim-soil)" />
          <path
            d={`M${r.x} ${r.y + r.h} H${r.x + r.w}`}
            stroke="var(--sim-soil-dark)"
            strokeWidth="3"
            opacity="0.7"
          />
          <path
            d={`M${r.x + 12} ${r.y + r.h / 2 + 2} H${r.x + r.w}`}
            stroke="var(--sim-soil-dark)"
            strokeWidth="2.5"
            strokeDasharray="5 34"
            strokeLinecap="round"
            opacity="0.55"
          />
        </g>
      ))}

      {/* pond */}
      <g transform={`translate(${L.pond.x} ${L.pond.y})`}>
        <ellipse rx={L.pond.rx + 8} ry={L.pond.ry + 7} fill="var(--sim-soil)" />
        <ellipse rx={L.pond.rx} ry={L.pond.ry} fill="var(--sim-water)" />
        <ellipse
          cx={-L.pond.rx * 0.2}
          cy={-L.pond.ry * 0.3}
          rx={L.pond.rx * 0.5}
          ry={L.pond.ry * 0.32}
          fill="var(--sim-water-light)"
          opacity="0.55"
        />
        <ellipse cx={L.pond.rx * 0.45} cy={L.pond.ry * 0.3} rx="13" ry="6" fill="var(--sim-leaf)" />
        <ellipse cx={L.pond.rx * 0.25} cy={L.pond.ry * 0.55} rx="9" ry="4" fill="var(--sim-leaf)" />
        <path
          d={`M${-L.pond.rx + 6} 6 v-26 m7 26 v-34 m7 34 v-22`}
          stroke="var(--sim-leaf-dark)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>

      {L.bales.map((b) => (
        <Bale key={`${b.x}-${b.y}`} {...b} />
      ))}

      {PENS.map((pen) => (
        <PenBack key={pen} r={L.pens[pen]} />
      ))}

      {/* feed trough */}
      <g transform={`translate(${L.trough.x} ${L.trough.y})`}>
        <ellipse cx="0" cy="26" rx="92" ry="9" fill="var(--sim-ink)" opacity="0.18" />
        <path
          d="M-70 18 v10 M70 18 v10"
          stroke="var(--sim-wood)"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path d="M-86 0 H86 L76 24 H-76 Z" fill="var(--sim-wood)" />
        <path
          d="M-78 3 H78 L74 12 H-74 Z"
          fill={feedAt ? "var(--sim-hay)" : "var(--sim-soil-dark)"}
        />
        {feedAt ? (
          <path
            d="M-60 3 l6 -7 l6 7 m20 0 l6 -9 l6 9 m22 0 l6 -7 l6 7 m20 0 l6 -8 l6 8"
            fill="var(--sim-hay)"
            stroke="var(--sim-hay-dark)"
            strokeWidth="1.5"
          />
        ) : null}
      </g>

      {PLACES.map((key) => {
        const p = L.places[key];
        const info = places[key];
        const meta = PLACE_ART[key];
        return (
          <g
            key={key}
            transform={`translate(${p.x} ${p.y})`}
            role="link"
            tabIndex={0}
            aria-label={info.badge ? `${info.label}: ${info.badge}` : info.label}
            className="sim-place"
            onClick={(e) => {
              e.stopPropagation();
              onOpen(key);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpen(key);
              }
            }}
          >
            <ellipse cx="4" cy="4" rx={meta.shadow} ry="13" fill="var(--sim-ink)" opacity="0.24" />
            <rect x="-120" y={meta.top} width="240" height={-meta.top + 10} fill="transparent" />
            <g className="sim-lift">
              {art[key]}
              <PlaceTag info={info} top={meta.top} />
            </g>
          </g>
        );
      })}

      <g ref={layer}>
        {sheep.map((s) => (
          <g
            key={s.id}
            ref={(node) => {
              if (node) nodes.current.set(s.id, node);
              else nodes.current.delete(s.id);
            }}
            role="button"
            tabIndex={0}
            aria-label={s.tag}
            aria-pressed={selectedId === s.id}
            className="sim-sheep"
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
            <circle r="32" fill="transparent" />
            <SheepShape sheep={s} selected={selectedId === s.id} />
            {selectedId === s.id ? (
              <g>
                <rect
                  x="-40"
                  y="28"
                  width="80"
                  height="24"
                  rx="12"
                  fill="var(--card)"
                  stroke="var(--primary)"
                  strokeWidth="2"
                />
                <text
                  x="0"
                  y="45"
                  textAnchor="middle"
                  fontSize="13.5"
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
      </g>

      {PENS.map((pen) => (
        <PenFront key={pen} r={L.pens[pen]} pen={pen} />
      ))}
      {L.trees.map((t) => (
        <Tree key={`${t.x}-${t.y}`} {...t} />
      ))}
    </svg>
  );
}
