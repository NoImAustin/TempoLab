import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { VisionTrainer } from "@/components/scorecard/BasicsVision";

export const metadata: Metadata = { title: "Vision — Learn" };

export default function VisionPage() {
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Learn" title="Vision" description="Tap the named square as fast as you can. Files run a→h, ranks 1→8 from White's side." />
      <VisionTrainer />
    </div>
  );
}
