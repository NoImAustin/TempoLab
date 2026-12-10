import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { GuessTrainer } from "@/components/scorecard/GuessTrainer";

export const metadata: Metadata = { title: "Guess — Learn" };

export default function GuessPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Learn"
        title="Guess the Best Move"
        description="Identify the best move in real chess positions. Mixed modes: tactical shots, positional moves, defensive resources, and endgame technique."
      />
      <GuessTrainer />
    </div>
  );
}
