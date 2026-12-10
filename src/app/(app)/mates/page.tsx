import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { PositionTrainer } from "@/components/scorecard/PositionTrainer";
import { MATES } from "@/lib/scorecard/lessons";

export const metadata: Metadata = { title: "Mates — Learn" };

export default function MatesPage() {
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Learn" title="Mates" description="Six classic checkmate patterns, one position each. Deliver the mate in one." />
      <PositionTrainer positions={MATES} prompt="Mate in one — find the checkmating move." />
    </div>
  );
}
