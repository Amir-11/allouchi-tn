import { createFileRoute, Outlet, type ErrorComponentProps } from "@tanstack/react-router";

import { AppShell, Logo } from "@/components/farm/app-shell";
import { Button } from "@/components/ui/button";
import { loadFarm } from "@/lib/farm-store";

// Every screen of the app sits inside the shell. The farm is saved on this device, so it is
// loaded in the browser only; there is no sign-in.
export const Route = createFileRoute("/_farm")({
  ssr: false,
  loader: () => loadFarm(),
  pendingComponent: Splash,
  errorComponent: LoadError,
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
});

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <div className="grid justify-items-center gap-4">
        <Logo className="size-16 animate-pulse" />
        <p className="text-sm text-muted-foreground">نحضّرو في الضيعة متاعك…</p>
      </div>
    </div>
  );
}

function LoadError({ reset }: ErrorComponentProps) {
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <div className="max-w-sm text-center">
        <Logo className="mx-auto size-14" />
        <h1 className="mt-4 text-xl font-bold">ما نجّمناش نجيبو المعطيات</h1>
        <p className="mt-2 text-sm text-muted-foreground">عاود جرّب بعد شوية.</p>
        <Button
          className="mt-6 h-11 px-6"
          onClick={() => {
            reset();
            window.location.reload();
          }}
        >
          عاود جرّب
        </Button>
      </div>
    </div>
  );
}
