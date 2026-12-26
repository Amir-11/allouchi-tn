import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Baby, ShieldCheck, Syringe, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/farm/app-shell";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "ادخل لحسابك — 3allouchi" },
      {
        name: "description",
        content:
          "ادخل لـ 3allouchi باش تلقى القطيع، التلاقيح، الولادات والفلوس متاعك في كل تليفون.",
      },
      { property: "og:title", content: "ادخل لحسابك — 3allouchi" },
      {
        property: "og:description",
        content:
          "ادخل لـ 3allouchi باش تلقى القطيع، التلاقيح، الولادات والفلوس متاعك في كل تليفون.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

const POINTS = [
  { icon: Syringe, text: "ما عادش تنسى تلقيح ولا دواء" },
  { icon: Baby, text: "تعرف كل نعجة وقتاش تولد" },
  { icon: Wallet, text: "ربحك وخسارتك بالدينار، شهر بشهر" },
  { icon: ShieldCheck, text: "معطياتك محفوظة وتتبّعك في كل تليفون" },
];

function AuthPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState<"google" | "lovable" | null>(null);

  // Someone already signed in, or just back from the provider, goes straight to the farm.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/", replace: true });
    });
  }, [navigate]);

  const signIn = async (provider: "google" | "lovable") => {
    setBusy(provider);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (result.error) {
      setBusy(null);
      toast.error("ما نجّمناش ندخّلوك. عاود جرّب.");
      return;
    }
    if (result.redirected) return;
    void navigate({ to: "/", replace: true });
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden border-e border-border bg-sidebar p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <Logo className="size-11" />
          <p className="text-xl font-bold" dir="ltr">
            3allouchi
          </p>
        </div>
        <div>
          <h2 className="max-w-md text-4xl font-bold leading-snug tracking-tight">
            ضيعة العلالش متاعك، <span className="text-primary">الكل في جيبك</span>
          </h2>
          <ul className="mt-8 grid gap-4">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-muted-foreground">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-primary">
                  <Icon className="size-5" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-muted-foreground">مصنوع للفلّاح التونسي</p>
      </div>

      <div className="grid place-items-center px-5 py-10">
        <div className="surface w-full max-w-sm p-6 text-center md:p-8">
          <Logo className="mx-auto size-16" />
          <h1 className="mt-5 text-2xl font-bold tracking-tight">عسلامة في 3allouchi</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            ادخل بحسابك باش تلقى ضيعتك كيما خلّيتها، في أي تليفون ولا حاسوب.
          </p>
          <div className="mt-7 grid gap-3">
            <Button
              type="button"
              disabled={busy !== null}
              onClick={() => void signIn("google")}
              className="h-12 gap-2.5 border border-[#747775] bg-white bg-none px-3 text-sm font-medium text-[#1F1F1F] shadow-none hover:brightness-100 dark:border-[#8E918F] dark:bg-[#131314] dark:text-[#E3E3E3]"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]!">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              كمّل بـ Google
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy !== null}
              onClick={() => void signIn("lovable")}
              className="h-12 gap-2.5 px-3"
            >
              <LovableMark className="size-[18px]!" />
              كمّل بـ Lovable
            </Button>
          </div>
          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
            ما يشوف معطيات ضيعتك كان انت.
          </p>
        </div>
      </div>
    </div>
  );
}
