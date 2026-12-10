import { PageHeader } from "@/components/ui/page-header";
import { WeaknessPuzzleTrainer } from "@/components/scorecard/WeaknessPuzzleTrainer";
import { getWeaknessPuzzles } from "@/server/actions/weakness-puzzle-actions";

export const metadata = { title: "Weakness Puzzles — Train" };

export default async function WeaknessPuzzlesPage() {
  const puzzles = await getWeaknessPuzzles();

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Train"
        title="Weakness Puzzles"
        description="Play through your weakness puzzles on the board."
      />
      {puzzles.length === 0 ? (
        <div className="rounded-xl border border-line/80 bg-surface p-8 text-center">
          <p className="text-muted">No weakness puzzles found.</p>
          <p className="mt-2 text-muted/70">Import games and scan for missed mates to generate puzzles.</p>
        </div>
      ) : (
        <WeaknessPuzzleTrainer puzzles={puzzles} />
      )}
    </div>
  );
}