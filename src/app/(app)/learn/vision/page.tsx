import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { VisionTrainer } from "@/components/scorecard/VisionTrainer";

export const metadata: Metadata = { title: "Vision — Learn" };

export default function VisionPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Learn"
        title="Vision"
        description="Find the named square as fast as you can. Three modes: 1 Minute, 3 Minutes, and Survival."
      />
      <VisionTrainer />
    </div>
  );
}
