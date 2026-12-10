"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Plus, Target, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/stat";
import { TRAINING_METRICS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import {
  createTrainingGoalAction,
  deleteTrainingGoalAction,
} from "@/server/actions/training-actions";

export type GoalView = {
  id: string;
  title: string;
  metric: string;
  target: number;
  progress: number;
  createdAt: number;
};

export function TrainingGoals({ goals }: { goals: GoalView[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [metric, setMetric] = useState("puzzles");
  const [target, setTarget] = useState("20");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [deleting, startDelete] = useTransition();

  function submit() {
    setError(null);
    startTransition(async () => {
      const result = await createTrainingGoalAction({
        title,
        metric,
        target: Number(target),
      });
      if (!result.ok) {
        setError(result.error ?? "Could not create the goal.");
        return;
      }
      setOpen(false);
      setTitle("");
      setTarget("20");
      router.refresh();
    });
  }

  return (
    <div className="rounded-xl border border-line/80 bg-surface">
      <div className="flex items-center justify-between border-b border-line/60 px-5 py-3.5">
        <div>
          <p className="text-[13px] font-semibold text-cream">Training goals</p>
          <p className="mt-0.5 text-[10.5px] text-muted">Progress counts activity since each goal was created.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="secondary">
              <Plus className="h-3.5 w-3.5" /> New goal
            </Button>
          </DialogTrigger>
          <DialogContent
            title="Create a training goal"
            description="Choose a metric TempoLab can actually count from your recorded activity."
          >
            <div className="space-y-3">
              <Field label="Goal" htmlFor="goal-title">
                <Input
                  id="goal-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Solve 50 mate-in-one puzzles"
                  autoFocus
                />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Metric" htmlFor="goal-metric">
                  <Select id="goal-metric" value={metric} onChange={(event) => setMetric(event.target.value)}>
                    {TRAINING_METRICS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Target" htmlFor="goal-target">
                  <Input
                    id="goal-target"
                    type="number"
                    min={1}
                    max={1000}
                    value={target}
                    onChange={(event) => setTarget(event.target.value)}
                  />
                </Field>
              </div>
              {error && <p className="text-[11px] text-negative">{error}</p>}
              <div className="flex justify-end gap-2 pt-1">
                <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button size="sm" onClick={submit} disabled={pending || title.trim().length < 3}>
                  {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Create goal
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {goals.length === 0 ? (
        <div className="px-5 py-9 text-center">
          <Target className="mx-auto h-4 w-4 text-muted/40" />
          <p className="mt-2 text-[11.5px] text-muted">
            No goals yet. Goals count real activity — puzzles attempted, games added, or repertoire
            moves rehearsed.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-line/50">
          {goals.map((goal) => {
            const progressPct = goal.target > 0 ? (goal.progress / goal.target) * 100 : 0;
            const complete = goal.progress >= goal.target;
            return (
              <div key={goal.id} className="px-5 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[11.5px] font-medium text-cream">{goal.title}</p>
                      {complete && (
                        <Badge variant="positive">
                          <CheckCircle2 className="h-2.5 w-2.5" /> complete
                        </Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-[9.5px] text-muted/80">
                      {goal.progress} of {goal.target}{" "}
                      {TRAINING_METRICS.find((item) => item.value === goal.metric)?.label.toLowerCase() ??
                        goal.metric}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() =>
                      startDelete(async () => {
                        await deleteTrainingGoalAction(goal.id);
                        router.refresh();
                      })
                    }
                    className="rounded p-1 text-muted/40 transition hover:bg-white/5 hover:text-negative"
                    aria-label="Delete goal"
                  >
                    {deleting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                  </button>
                </div>
                <ProgressBar
                  value={Math.min(100, progressPct)}
                  tone={complete ? "positive" : "gold"}
                  className="mt-2"
                  height="h-1"
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
