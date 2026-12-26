import type { LucideIcon } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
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
import { formatDT, monthName } from "@/lib/farm-rules";
import type { SheepStatus } from "@/lib/farm-store";
import { cn } from "@/lib/utils";

export type Tone = "ok" | "warn" | "bad" | "mute";

const TONE: Record<Tone, string> = {
  ok: "border-success/35 bg-success/12 text-success",
  warn: "border-warning/40 bg-warning/12 text-warning",
  bad: "border-destructive/45 bg-destructive/12 text-destructive",
  mute: "border-border bg-muted text-muted-foreground",
};

export const STATUS_TONE: Record<SheepStatus, Tone> = {
  healthy: "ok",
  watch: "warn",
  sick: "bad",
  sold: "mute",
  dead: "mute",
};

const TONE_TEXT: Record<Tone, string> = {
  ok: "text-success",
  warn: "text-warning",
  bad: "text-destructive",
  mute: "text-foreground",
};

const TONE_BG: Record<Tone, string> = {
  ok: "bg-success",
  warn: "bg-warning",
  bad: "bg-destructive",
  mute: "bg-muted-foreground",
};

export function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold",
        TONE[tone],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  tone = "mute",
  icon: Icon,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: Tone;
  icon: LucideIcon;
}) {
  return (
    <div className="surface relative h-full overflow-hidden p-4 md:p-5">
      <span className={cn("absolute inset-y-4 start-0 w-1 rounded-e-full", TONE_BG[tone])} />
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-sm text-muted-foreground">{label}</p>
        <span
          className={cn("grid size-9 shrink-0 place-items-center rounded-lg border", TONE[tone])}
        >
          <Icon className="size-4.5" />
        </span>
      </div>
      <p className={cn("num mt-3 text-2xl font-bold tracking-tight md:text-3xl", TONE_TEXT[tone])}>
        {value}
      </p>
      {hint ? <p className="mt-1 truncate text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("surface overflow-hidden", className)}>
      {title ? (
        <div className="grid min-h-13 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-4 py-2">
          <h2 className="truncate font-semibold">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Empty({ icon: Icon, children }: { icon?: LucideIcon; children: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-3 px-4 py-10 text-center text-sm text-muted-foreground">
      {Icon ? (
        <span className="grid size-12 place-items-center rounded-full bg-muted">
          <Icon className="size-5" />
        </span>
      ) : null}
      <p>{children}</p>
    </div>
  );
}

export function TagText({ children }: { children: ReactNode }) {
  return (
    <span dir="ltr" className="font-mono text-sm font-semibold tracking-wide">
      {children}
    </span>
  );
}

export function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors",
        active
          ? "border-primary bg-primary/15 text-primary"
          : "border-border bg-card text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

export function Meter({ value, tone = "ok" }: { value: number; tone?: Tone }) {
  return (
    <div
      className="h-2 overflow-hidden rounded-full bg-muted"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn("h-full rounded-full transition-[width]", TONE_BG[tone])}
        style={{ width: `${Math.max(2, Math.min(100, value))}%` }}
      />
    </div>
  );
}

/** A small line chart; values are plotted left to right, oldest first. */
export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * 100;
    const y = 36 - ((v - min) / span) * 32;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <svg
      viewBox="0 0 100 40"
      preserveAspectRatio="none"
      className={cn("h-24 w-full text-primary", className)}
      style={{ direction: "ltr" }}
      aria-hidden="true"
    >
      <polygon points={`0,40 ${pts.join(" ")} 100,40`} fill="currentColor" opacity="0.14" />
      <polyline
        points={pts.join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export interface MonthPoint {
  key: string;
  income: number;
  expense: number;
  profit: number;
}

export function MonthBars({ months, activeKey }: { months: MonthPoint[]; activeKey?: string }) {
  const maxBar = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));
  return (
    <div className="p-4">
      <div className="flex h-44 items-end gap-2 md:gap-4">
        {months.map((m) => (
          <div key={m.key} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2">
            <div className="flex flex-1 items-end justify-center gap-1">
              <div
                className="w-1/2 max-w-7 rounded-t-md bg-success"
                style={{ height: `${(m.income / maxBar) * 100}%` }}
                title={`دخل ${formatDT(m.income)}`}
              />
              <div
                className="w-1/2 max-w-7 rounded-t-md bg-destructive"
                style={{ height: `${(m.expense / maxBar) * 100}%` }}
                title={`مصروف ${formatDT(m.expense)}`}
              />
            </div>
            <p
              className={cn(
                "truncate text-center text-xs",
                m.key === activeKey ? "font-bold text-foreground" : "text-muted-foreground",
              )}
            >
              {monthName(m.key)}
            </p>
            <p
              className={cn(
                "num hidden truncate text-center text-[11px] font-semibold sm:block",
                m.profit < 0 ? "text-destructive" : "text-success",
              )}
              dir="ltr"
            >
              {m.profit > 0 ? "+" : ""}
              {Math.round(m.profit).toLocaleString("en-US")}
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
        <span className="hidden sm:inline">الرقم تحت كل شهر هو الربح بالدينار</span>
      </div>
    </div>
  );
}

/** A form in a dialog. `onSubmit` returns an error message to show, or null when it saved. */
export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  submitLabel = "سجّل",
  onSubmit,
  trigger,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  submitLabel?: string;
  onSubmit: () => string | null;
  trigger?: ReactNode;
  children: ReactNode;
}) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const error = onSubmit();
    if (error) toast.error(error);
    else onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          {children}
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={() => onOpenChange(false)}
            >
              بطّل
            </Button>
            <Button type="submit" className="h-11">
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function Confirm({
  trigger,
  title,
  description,
  confirmLabel,
  onConfirm,
}: {
  trigger: ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel className="h-11">بطّل</AlertDialogCancel>
          <AlertDialogAction
            className="h-11 bg-destructive bg-none text-destructive-foreground shadow-none hover:bg-destructive/90"
            onClick={onConfirm}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
