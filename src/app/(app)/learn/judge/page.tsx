import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { JudgeTrainer } from "@/components/scorecard/JudgeGuess";

export const metadata: Metadata = { title: "Judge It — Learn" };

export default function JudgePage() {
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Learn" title="Judge It" description="Call who stands better, then see the engine's verdict on its own search." />
      <JudgeTrainer />
    </div>
  );
}
