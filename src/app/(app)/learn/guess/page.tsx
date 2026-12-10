import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { GuessTrainer } from "@/components/scorecard/JudgeGuess";

export const metadata: Metadata = { title: "Guess — Learn" };

export default function GuessPage() {
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Learn" title="Guess the move" description="Play through a recorded opening line, both sides, and match the actual game moves." />
      <GuessTrainer />
    </div>
  );
}
