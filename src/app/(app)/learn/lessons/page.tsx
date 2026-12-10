import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { PositionTrainer } from "@/components/scorecard/PositionTrainer";
import { LESSONS } from "@/lib/scorecard/lessons";

export const metadata: Metadata = { title: "Ideas — Learn" };

export default function LessonsPage() {
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Learn" title="Ideas" description="Ten tactics and endgame ideas, one position each. Find the idea move — the explanation appears when you play it." />
      <PositionTrainer positions={LESSONS} prompt="Find the idea move for the side to move." />
    </div>
  );
}
