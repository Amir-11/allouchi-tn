import { createFileRoute } from "@tanstack/react-router";
import { Check, Plus, Repeat, Syringe, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  Chip,
  Confirm,
  Empty,
  Field,
  FormDialog,
  PageHeader,
  Panel,
  Pill,
  type Tone,
} from "@/components/farm/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDate, taskState, todayISO, type TaskState } from "@/lib/farm-rules";
import {
  addTask,
  completeTask,
  removeTask,
  TASK_KIND_LABEL,
  useFarm,
  type TaskKind,
} from "@/lib/farm-store";
import { pageHead } from "@/lib/page-head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/health")({
  validateSearch: (search: Record<string, unknown>): { show?: string } => {
    const show = search["show"];
    return typeof show === "string" && show ? { show } : {};
  },
  head: () =>
    pageHead("الصحة والتلاقيح", "التلاقيح، الدواء وزيارات البيطري: شنوّة فات وقتو وشنوّة جاي."),
  component: HealthPage,
});

const STATE: Record<TaskState, { label: string; tone: Tone; order: number }> = {
  overdue: { label: "فات وقتو", tone: "bad", order: 0 },
  soon: { label: "قريب", tone: "warn", order: 1 },
  upcoming: { label: "مازال", tone: "mute", order: 2 },
  done: { label: "تعمل", tone: "ok", order: 3 },
};

const COUNT_TEXT: Record<Tone, string> = {
  bad: "text-destructive",
  warn: "text-warning",
  ok: "text-success",
  mute: "text-foreground",
};

const KINDS: TaskKind[] = ["vaccine", "treatment", "checkup"];
const REPEATS = [
  { value: "0", label: "مرّة برك" },
  { value: "30", label: "كل شهر" },
  { value: "90", label: "كل 3 شهور" },
  { value: "180", label: "كل 6 شهور" },
  { value: "365", label: "كل عام" },
];
const TARGETS = ["القطيع الكل", "النعاج الكل", "العلالش الصغار"];
const SHOW = [
  { value: "open", label: "مازالت" },
  { value: "done", label: "تعملت" },
] as const;

function HealthPage() {
  const farm = useFarm();
  const { show = "open" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const today = todayISO();
  const all = farm.tasks.map((t) => ({
    t,
    state: taskState(t.dueDate, t.doneDate, today, farm.settings.soonDays),
  }));
  const count = (s: TaskState) => all.filter((r) => r.state === s).length;
  const rows = all
    .filter((r) => (show === "done" ? r.state === "done" : r.state !== "done"))
    .sort(
      (a, b) =>
        STATE[a.state].order - STATE[b.state].order ||
        (a.state === "done"
          ? (b.t.doneDate ?? "").localeCompare(a.t.doneDate ?? "")
          : a.t.dueDate.localeCompare(b.t.dueDate)),
    );
  const open = all.length - count("done");

  return (
    <>
      <PageHeader
        title="الصحة والتلاقيح"
        subtitle={`${open} حاجة مازالت ما تعملتش`}
        action={<AddTaskDialog />}
      />

      <div className="mb-4 grid grid-cols-4 gap-2 md:gap-3">
        {(["overdue", "soon", "upcoming", "done"] as const).map((s) => (
          <div key={s} className="surface px-2 py-3 text-center md:p-4">
            <p className={cn("num text-2xl font-bold", COUNT_TEXT[STATE[s].tone])}>{count(s)}</p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{STATE[s].label}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex gap-2">
        {SHOW.map((s) => (
          <Chip
            key={s.value}
            active={show === s.value}
            onClick={() =>
              void navigate({
                to: ".",
                replace: true,
                search: s.value === "open" ? {} : { show: s.value },
              })
            }
          >
            {s.label}
          </Chip>
        ))}
      </div>

      <Panel>
        {rows.length === 0 ? (
          <Empty icon={Syringe}>
            {show === "done" ? "مازال ما تعملت حتى حاجة." : "ما فمّا حتى موعد. كل شي تعمل."}
          </Empty>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map(({ t, state }) => (
              <li
                key={t.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-4 py-4 md:grid-cols-[minmax(0,1fr)_auto_auto_auto]"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{t.title}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {TASK_KIND_LABEL[t.kind]} · {t.target} ·{" "}
                    {state === "done" && t.doneDate
                      ? `تعمل نهار ${formatDate(t.doneDate)}`
                      : formatDate(t.dueDate)}
                    {t.repeatDays > 0 ? (
                      <Repeat className="ms-1.5 inline size-3.5" aria-label="يتعاود" />
                    ) : null}
                  </p>
                </div>
                <Pill tone={STATE[state].tone}>{STATE[state].label}</Pill>
                <div
                  className={cn(
                    "col-span-2 grid gap-2 md:col-span-2 md:flex",
                    state === "done" ? "justify-items-start" : "grid-cols-[minmax(0,1fr)_auto]",
                  )}
                >
                  {state !== "done" ? (
                    <Button
                      variant="outline"
                      className="h-11"
                      onClick={() => {
                        const again = completeTask(t.id);
                        toast.success(
                          again
                            ? `${t.title}: تعمل. الجاية نهار ${formatDate(again)}`
                            : `${t.title}: تعمل`,
                        );
                      }}
                    >
                      <Check /> تعمل
                    </Button>
                  ) : null}
                  <Confirm
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`فسّخ ${t.title}`}
                        className="size-11 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 />
                      </Button>
                    }
                    title="تفسّخ الموعد؟"
                    description={`«${t.title}» يتفسّخ من القايمة.`}
                    confirmLabel="فسّخ"
                    onConfirm={() => {
                      removeTask(t.id);
                      toast.success("تفسّخ الموعد");
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}

function AddTaskDialog() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<TaskKind>("vaccine");
  const [target, setTarget] = useState(TARGETS[0] ?? "");
  const [dueDate, setDueDate] = useState("");
  const [repeat, setRepeat] = useState("0");

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setTitle("");
      setRepeat("0");
      setDueDate(todayISO());
    }
  };

  const submit = () => {
    if (!title.trim()) return "اكتب اسم التلقيح ولا الدواء.";
    if (!target.trim()) return "اكتب لشكون: القطيع الكل ولا نمرة راس.";
    if (!dueDate) return "اختار التاريخ.";
    addTask({
      title: title.trim(),
      kind,
      target: target.trim(),
      dueDate,
      repeatDays: Number(repeat),
    });
    toast.success("تسجّل الموعد");
    return null;
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="موعد صحّي جديد"
      description="تلقيح، دواء ولا زيارة بيطري."
      onSubmit={submit}
      trigger={
        <Button className="h-11 px-4 text-base">
          <Plus /> زيد موعد
        </Button>
      }
    >
      <Field label="شنوّة">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={80}
          placeholder="مثلا: تلقيح ضد الجدري"
          className="h-11"
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="النوع">
          <Select dir="rtl" value={kind} onValueChange={(v) => setKind(v as TaskKind)}>
            <SelectTrigger className="h-11 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {KINDS.map((k) => (
                <SelectItem key={k} value={k}>
                  {TASK_KIND_LABEL[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="التاريخ">
          <Input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="h-11"
          />
        </Field>
      </div>
      <Field label="لشكون (ولا نمرة راس)">
        <Input
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          maxLength={60}
          className="h-11"
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        {TARGETS.map((t) => (
          <Chip key={t} active={target === t} onClick={() => setTarget(t)}>
            {t}
          </Chip>
        ))}
      </div>
      <Field label="يتعاود؟">
        <Select dir="rtl" value={repeat} onValueChange={setRepeat}>
          <SelectTrigger className="h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {REPEATS.map((r) => (
              <SelectItem key={r.value} value={r.value}>
                {r.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </FormDialog>
  );
}
