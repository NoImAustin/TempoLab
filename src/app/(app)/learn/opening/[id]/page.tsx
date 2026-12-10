import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { OpeningTrainer } from "@/components/scorecard/OpeningTrainer";
import { POPULAR_OPENINGS, type OpeningLine } from "@/components/scorecard/OpeningTrainer";

export const metadata: Metadata = { title: "Opening Practice — Learn" };

export default async function OpeningDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const opening = POPULAR_OPENINGS.find((o: OpeningLine) => o.id === id);
  
  if (!opening) notFound();

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Learn"
        title={opening.name}
        description={`Master the ${opening.name} through three stages: Learn, Review, and Play. ECO: ${opening.eco} · ${opening.color === "white" ? "White" : "Black"} repertoire`}
      />
      <OpeningTrainer opening={opening} />
    </div>
  );
}