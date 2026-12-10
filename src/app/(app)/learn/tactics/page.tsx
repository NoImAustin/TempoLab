import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { PositionTrainer } from "@/components/scorecard/PositionTrainer";
import { LESSONS } from "@/lib/scorecard/lessons";

export const metadata: Metadata = { title: "Tactics — Learn" };

export default function TacticsPage() {
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Learn" title="Tactics" description="Interactive tactical patterns: forks, pins, skewers, discovered attacks, checkmates, and more. Play through each example yourself." />
      <PositionTrainer positions={LESSONS} prompt="Find the best move for the side to move." />
    </div>
  );
}
