import { Link } from "@tanstack/react-router";
import { Baby, LayoutDashboard, Syringe, Tags, Wallet } from "lucide-react";
import { useEffect, type ReactNode } from "react";

import { hydrateFarm } from "@/lib/farm-store";

const NAV = [
  { to: "/", label: "الرئيسية", icon: LayoutDashboard },
  { to: "/flock", label: "القطيع", icon: Tags },
  { to: "/health", label: "الصحة", icon: Syringe },
  { to: "/breeding", label: "الولادات", icon: Baby },
  { to: "/finance", label: "الفلوس", icon: Wallet },
] as const;

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--accent)" />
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

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <Logo className="size-9 shrink-0" />
      <div className="min-w-0">
        <p className="text-lg font-bold leading-tight tracking-tight" dir="ltr">
          3allouchi
        </p>
        <p className="text-xs text-muted-foreground">ضيعتك في جيبك</p>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  useEffect(() => {
    hydrateFarm();
  }, []);

  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-e border-sidebar-border bg-sidebar p-4 md:flex">
        <Brand />
        <nav className="mt-8 flex flex-col gap-1" aria-label="القائمة">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === "/" }}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-foreground data-[status=active]:bg-sidebar-accent data-[status=active]:text-primary"
            >
              <Icon className="size-5 shrink-0" />
              {label}
            </Link>
          ))}
        </nav>
        <p className="mt-auto rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs leading-relaxed text-warning">
          نسخة تجريبية: المعطيات محفوظة في المتصفّح هذا برك، وما تظهرش في تليفون آخر.
        </p>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-border bg-background/90 px-4 py-3 backdrop-blur md:hidden">
          <Brand />
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 md:px-8 md:pb-12 md:pt-8">
          {children}
          <p className="mt-8 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs leading-relaxed text-warning md:hidden">
            نسخة تجريبية: المعطيات محفوظة في المتصفّح هذا برك، وما تظهرش في تليفون آخر.
          </p>
        </main>
      </div>

      <nav
        aria-label="القائمة"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-sidebar-border bg-sidebar/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {NAV.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: to === "/" }}
            className="flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground data-[status=active]:text-primary"
          >
            <Icon className="size-6" />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
