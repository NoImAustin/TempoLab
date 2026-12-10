import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { JudgeTrainer } from "@/components/scorecard/JudgeTrainer";

export const metadata: Metadata = { title: "Judge It — Learn" };

export default function JudgePage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Learn"
        title="Judge It"
        description="Call who stands better — White, Black, or Equal. Timed challenges, streak tracking, and engine explanations."
      />
      <JudgeTrainer />
    </div>
  );
}
