import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { BlindTrainer } from "@/components/scorecard/BlindTrainerV2";

export const metadata: Metadata = { title: "Blindfold — Learn" };

export default function BlindPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Learn"
        title="Board Memory"
        description="Two modes: memorize move sequences and spot position changes. Sharpen your board visualization."
      />
      <BlindTrainer />
    </div>
  );
}
