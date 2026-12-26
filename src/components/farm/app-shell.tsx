import { Link } from "@tanstack/react-router";
import {
  Baby,
  Check,
  CloudOff,
  LayoutDashboard,
  Loader2,
  Map as MapIcon,
  Settings,
  Syringe,
  Tags,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";

import { retrySave, useFarm, useSyncState } from "@/lib/farm-store";

const NAV = [
  { to: "/", label: "الرئيسية", icon: LayoutDashboard },
  { to: "/flock", label: "القطيع", icon: Tags },
  { to: "/farm", label: "الضيعة", icon: MapIcon },
  { to: "/health", label: "الصحة", icon: Syringe },
  { to: "/breeding", label: "الولادات", icon: Baby },
  { to: "/finance", label: "الفلوس", icon: Wallet },
] as const;

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="var(--accent)" />
      <g fill="var(--primary)">
        <circle cx="11" cy="13" r="5" />
        <circle cx="17" cy="10.5" r="5" />
        <circle cx="22" cy="14" r="5" />
        <circle cx="12" cy="19" r="5" />
        <circle cx="20" cy="20" r="5" />
      </g>
      <ellipse cx="16" cy="18" rx="4.2" ry="5.4" fill="var(--background)" />
      <circle cx="14.4" cy="17" r=".9" fill="var(--warning)" />
      <circle cx="17.6" cy="17" r=".9" fill="var(--warning)" />
    </svg>
  );
}

export function Brand({ subtitle }: { subtitle: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Logo className="size-10 shrink-0" />
      <div className="min-w-0">
        <p className="text-lg font-bold leading-tight tracking-tight" dir="ltr">
          3allouchi
        </p>
        <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
      </div>
    </div>
  );
}

function SyncBadge() {
  const sync = useSyncState();
  if (sync === "error")
    return (
      <button
        type="button"
        onClick={retrySave}
        className="flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-destructive/45 bg-destructive/12 px-3 text-xs font-semibold text-destructive"
      >
        <CloudOff className="size-4 shrink-0" /> ما تسجّلش · عاود
      </button>
    );
  if (sync === "saving")
    return (
      <span className="flex items-center gap-1.5 px-1 text-xs text-muted-foreground">
        <Loader2 className="size-4 shrink-0 animate-spin" /> يتسجّل
      </span>
    );
  return (
    <span className="flex items-center gap-1.5 px-1 text-xs text-muted-foreground">
      <Check className="size-4 shrink-0 text-success" /> مسجّل
    </span>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { settings } = useFarm();

  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-e border-sidebar-border bg-sidebar/80 p-4 backdrop-blur md:flex">
        <Brand subtitle={settings.farmName} />
        <nav className="mt-8 flex flex-col gap-1" aria-label="القائمة">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/" }}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-foreground data-[status=active]:bg-sidebar-accent data-[status=active]:text-primary"
            >
              <Icon className="size-5 shrink-0" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto grid gap-2">
          <SyncBadge />
          <Link
            to="/settings"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-foreground data-[status=active]:bg-sidebar-accent data-[status=active]:text-primary"
          >
            <Settings className="size-5 shrink-0" />
            الإعدادات
          </Link>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 border-b border-border bg-background/85 px-4 py-2.5 backdrop-blur md:hidden">
          <Brand subtitle={settings.farmName} />
          <SyncBadge />
          <Link
            to="/settings"
            aria-label="الإعدادات"
            className="grid size-11 place-items-center rounded-full text-muted-foreground data-[status=active]:text-primary"
          >
            <Settings className="size-5.5" />
          </Link>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 md:px-8 md:pb-12 md:pt-8">
          {children}
        </main>
      </div>

      <nav
        aria-label="القائمة"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-sidebar-border bg-sidebar/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {NAV.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: to === "/" }}
            className="group flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground data-[status=active]:text-primary"
          >
            <span className="grid h-7 w-12 place-items-center rounded-full transition-colors group-data-[status=active]:bg-primary/15">
              <Icon className="size-5.5" />
            </span>
            <span className="max-w-full truncate">{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
