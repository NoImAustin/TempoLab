import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { BlindTrainer } from "@/components/scorecard/BlindTrainer";

export const metadata: Metadata = { title: "Blindfold — Learn" };

export default function BlindPage() {
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Learn" title="Blindfold" description="Memorise a short opening line, hide the moves, then recall each ply from options. Trains calculation from memory." />
      <BlindTrainer />
    </div>
  );
}
