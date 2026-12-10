import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { BasicsTrainer } from "@/components/scorecard/BasicsVision";

export const metadata: Metadata = { title: "Basics — Learn" };

export default function BasicsPage() {
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Learn" title="Basics" description="How each piece moves. Click a piece, then click any highlighted square — the board only accepts legal moves." />
      <BasicsTrainer />
    </div>
  );
}
