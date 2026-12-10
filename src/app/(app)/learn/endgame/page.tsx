import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { EndgameDrills } from "@/components/scorecard/EndgameDrills";

export const metadata: Metadata = { title: "Endgames — Learn" };

export default function EndgamePage() {
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Learn" title="Endgames" description="Key endings to win or hold. You play the side to move against the built-in engine — restart any drill freely." />
      <EndgameDrills />
    </div>
  );
}
