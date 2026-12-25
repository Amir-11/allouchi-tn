import { createFileRoute } from "@tanstack/react-router";
import { Check, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Empty, Field, PageHeader, Panel, Pill, type Tone } from "@/components/farm/bits";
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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDate, taskState, todayISO, type TaskState } from "@/lib/farm-rules";
import { addTask, completeTask, TASK_KIND_LABEL, useFarm, type TaskKind } from "@/lib/farm-store";

export const Route = createFileRoute("/health")({
  head: () => ({
    meta: [
      { title: "الصحة والتلاقيح — 3allouchi" },
      {
        name: "description",
        content: "التلاقيح، الدواء وزيارات البيطري: شنوّة فات وقتو وشنوّة جاي.",
      },
      { property: "og:title", content: "الصحة والتلاقيح — 3allouchi" },
      {
        property: "og:description",
        content: "التلاقيح، الدواء وزيارات البيطري: شنوّة فات وقتو وشنوّة جاي.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HealthPage,
});

const STATE: Record<TaskState, { label: string; tone: Tone; order: number }> = {
  overdue: { label: "فات وقتو", tone: "bad", order: 0 },
  soon: { label: "قريب", tone: "warn", order: 1 },
  upcoming: { label: "مازال", tone: "mute", order: 2 },
  done: { label: "تعمل", tone: "ok", order: 3 },
};

const KINDS: TaskKind[] = ["vaccine", "treatment", "checkup"];

function HealthPage() {
  const farm = useFarm();
  const today = todayISO();
  const rows = farm.tasks
    .map((t) => ({ t, state: taskState(t.dueDate, t.doneDate, today) }))
    .sort(
      (a, b) =>
        STATE[a.state].order - STATE[b.state].order ||
        (a.state === "done"
          ? b.t.dueDate.localeCompare(a.t.dueDate)
          : a.t.dueDate.localeCompare(b.t.dueDate)),
    );
  const open = rows.filter((r) => r.state !== "done").length;

  return (
    <>
      <PageHeader
        title="الصحة والتلاقيح"
        subtitle={`${open} حاجة مازالت ما تعملتش`}
        action={<AddTaskDialog />}
      />
      <Panel>
        {rows.length === 0 ? (
          <Empty>ما فمّا حتى موعد مسجّل.</Empty>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map(({ t, state }) => (
              <li
                key={t.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-4 py-4 md:grid-cols-[minmax(0,1fr)_auto_auto]"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{t.title}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {TASK_KIND_LABEL[t.kind]} · {t.target} · {formatDate(t.dueDate)}
                  </p>
                </div>
                <Pill tone={STATE[state].tone}>{STATE[state].label}</Pill>
                {state !== "done" ? (
                  <Button
                    variant="outline"
                    className="col-span-2 h-11 md:col-span-1"
                    onClick={() => {
                      completeTask(t.id);
                      toast.success(`${t.title}: تعمل`);
                    }}
                  >
                    <Check /> تعمل
                  </Button>
                ) : (
                  <p className="col-span-2 text-xs text-muted-foreground md:col-span-1">
                    نهار {t.doneDate ? formatDate(t.doneDate) : ""}
                  </p>
                )}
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
  const [target, setTarget] = useState("القطيع الكل");
  const [dueDate, setDueDate] = useState("");

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      setTitle("");
      setDueDate(todayISO());
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return toast.error("اكتب اسم التلقيح ولا الدواء.");
    if (!target.trim()) return toast.error("اكتب لشكون: القطيع الكل ولا نمرة راس.");
    if (!dueDate) return toast.error("اختار التاريخ.");
    addTask({ title: title.trim(), kind, target: target.trim(), dueDate });
    toast.success("تسجّل الموعد");
    setOpen(false);
    return undefined;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="h-11 px-4 text-base">
          <Plus /> زيد موعد
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>موعد صحّي جديد</DialogTitle>
          <DialogDescription>تلقيح، دواء ولا زيارة بيطري.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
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
                <SelectTrigger className="h-11">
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
          <Field label="لشكون">
            <Input
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              maxLength={60}
              className="h-11"
            />
          </Field>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" className="h-11" onClick={() => setOpen(false)}>
              بطّل
            </Button>
            <Button type="submit" className="h-11">
              سجّل
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
