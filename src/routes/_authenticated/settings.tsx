import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Download, LogOut, Moon, RotateCcw, Sun, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Chip, Confirm, Field, PageHeader, Panel } from "@/components/farm/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { todayISO } from "@/lib/farm-rules";
import {
  exportFarm,
  importFarm,
  loadExample,
  resetFarm,
  startFresh,
  updateSettings,
  useFarm,
} from "@/lib/farm-store";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => pageHead("الإعدادات", "اسم الضيعة، الشكل، قواعد الحساب، نسخة احتياطية والحساب."),
  component: SettingsPage,
});

function SettingsPage() {
  const { settings } = useFarm();
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [farmName, setFarmName] = useState(settings.farmName);
  const [ownerName, setOwnerName] = useState(settings.ownerName);
  const [gestation, setGestation] = useState(String(settings.gestationDays));
  const [soon, setSoon] = useState(String(settings.soonDays));

  const download = () => {
    const blob = new Blob([exportFarm()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `3allouchi-${todayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
    toast.success("تنزّلت النسخة");
  };

  const restore = async (file: File | undefined) => {
    if (!file) return;
    const ok = importFarm(await file.text());
    if (ok) toast.success("رجعت المعطيات من النسخة");
    else toast.error("الفيشي هذا موش نسخة متاع 3allouchi.");
    if (fileRef.current) fileRef.current.value = "";
  };

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    resetFarm();
    void navigate({ to: "/auth", replace: true });
  };

  return (
    <>
      <PageHeader title="الإعدادات" subtitle="الضيعة، الشكل، القواعد والحساب" />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="الضيعة">
          <form
            className="grid gap-4 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!farmName.trim()) return void toast.error("اكتب اسم الضيعة.");
              updateSettings({ farmName: farmName.trim(), ownerName: ownerName.trim() });
              toast.success("تسجّل");
            }}
          >
            <Field label="اسم الضيعة">
              <Input
                value={farmName}
                onChange={(e) => setFarmName(e.target.value)}
                maxLength={40}
                className="h-11"
              />
            </Field>
            <Field label="اسمك">
              <Input
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                maxLength={30}
                className="h-11"
              />
            </Field>
            <Button type="submit" className="h-11 justify-self-start px-6">
              سجّل
            </Button>
          </form>
        </Panel>

        <Panel title="الشكل">
          <div className="grid gap-3 p-4">
            <div className="flex gap-2">
              <Chip
                active={settings.theme === "dark"}
                onClick={() => updateSettings({ theme: "dark" })}
              >
                <Moon className="me-1.5 inline size-4" />
                غامق
              </Chip>
              <Chip
                active={settings.theme === "light"}
                onClick={() => updateSettings({ theme: "light" })}
              >
                <Sun className="me-1.5 inline size-4" />
                فاتح
              </Chip>
            </div>
            <p className="text-sm text-muted-foreground">
              الفاتح يتقرا خير تحت الشمس، والغامق أرتح في الليل وفي الزريبة.
            </p>
          </div>
        </Panel>

        <Panel title="قواعد الحساب">
          <form
            className="grid gap-4 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              const g = Number(gestation);
              const s = Number(soon);
              if (!Number.isInteger(g) || g < 140 || g > 155)
                return void toast.error("مدّة الحمل: بين 140 و 155 يوم.");
              if (!Number.isInteger(s) || s < 1 || s > 30)
                return void toast.error("التنبيه: بين 1 و 30 يوم.");
              updateSettings({ gestationDays: g, soonDays: s });
              toast.success("تبدّلت القواعد");
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <Field label="مدّة الحمل (يوم)">
                <Input
                  type="number"
                  inputMode="numeric"
                  min="140"
                  max="155"
                  value={gestation}
                  onChange={(e) => setGestation(e.target.value)}
                  className="h-11"
                />
              </Field>
              <Field label="نبّهني قبل (يوم)">
                <Input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="30"
                  value={soon}
                  onChange={(e) => setSoon(e.target.value)}
                  className="h-11"
                />
              </Field>
            </div>
            <p className="text-sm text-muted-foreground">
              موعد الولادة يتحسب من نهار التلقيح، والموعد الصحّي يولّي «قريب» قبل وقتو بالأيام هاذي.
            </p>
            <Button type="submit" className="h-11 justify-self-start px-6">
              سجّل
            </Button>
          </form>
        </Panel>

        <Panel title="المعطيات">
          <div className="grid gap-3 p-4">
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" className="h-11" onClick={download}>
                <Download /> نزّل نسخة
              </Button>
              <Button variant="outline" className="h-11" onClick={() => fileRef.current?.click()}>
                <Upload /> رجّع نسخة
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                aria-label="فيشي النسخة"
                onChange={(e) => void restore(e.target.files?.[0])}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Confirm
                trigger={
                  <Button variant="outline" className="h-11">
                    <RotateCcw /> معطيات مثال
                  </Button>
                }
                title="ترجّع المعطيات المثال؟"
                description="كل اللي سجّلتو يتبدّل بالمعطيات المثال. نزّل نسخة قبل إذا تحب تخبّي خدمتك."
                confirmLabel="رجّع المثال"
                onConfirm={() => {
                  loadExample();
                  toast.success("رجعت المعطيات المثال");
                }}
              />
              <Confirm
                trigger={
                  <Button
                    variant="outline"
                    className="h-11 text-destructive hover:text-destructive"
                  >
                    <Trash2 /> فرّغ الكل
                  </Button>
                }
                title="تفرّغ الضيعة الكل؟"
                description="الروس، المواعيد، الولادات والعمليات الكل تتفسّخ. ما تنجّمش ترجّعهم كان من نسخة."
                confirmLabel="فرّغ الكل"
                onConfirm={() => {
                  startFresh();
                  toast.success("الضيعة فارغة");
                }}
              />
            </div>
          </div>
        </Panel>

        <Panel title="الحساب" className="lg:col-span-2">
          <div className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="min-w-0">
              <p className="truncate font-medium" dir="ltr">
                {user.email}
              </p>
              <p className="text-sm text-muted-foreground">
                معطياتك مسجّلة في حسابك وتلقاها في أي تليفون تدخل بيه.
              </p>
            </div>
            <Button variant="outline" className="h-11" onClick={() => void signOut()}>
              <LogOut /> اخرج
            </Button>
          </div>
        </Panel>
      </div>
    </>
  );
}
