import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { BasicsCourse } from "@/components/scorecard/BasicsCourse";

export const metadata: Metadata = { title: "Basics — Learn" };

export default function BasicsPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Learn"
        title="Basics"
        description="An interactive course teaching every piece. Start with the pawn, progress through rook, bishop, knight, queen, and king."
      />
      <BasicsCourse />
    </div>
  );
}
