import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/page-header";
import { POPULAR_OPENINGS, type OpeningLine } from "@/components/scorecard/OpeningTrainer";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Opening Practice — Learn" };

export default function OpeningPracticePage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Learn"
        title="Opening Practice"
        description="Master your openings through three stages: Learn the moves, Review with quizzes, then Play the position."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {POPULAR_OPENINGS.map((opening: OpeningLine) => (
          <Link
            key={opening.id}
            href={`/learn/opening/${opening.id}`}
            className="group rounded-xl border border-line/80 bg-surface p-5 transition hover:border-gold/25"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-gold/20 bg-gold/[0.06] text-gold">
                  {opening.color === "white" ? "♔" : "♚"}
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-cream group-hover:text-gold-bright">
                    {opening.name}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-muted">
                    {opening.color === "white" ? "White" : "Black"} repertoire · ECO {opening.eco}
                  </p>
                </div>
              </div>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-muted line-clamp-2">
              {opening.moves.join(" ")}
            </p>
            <div className="mt-4">
              <Button className="w-full" size="sm">
                Practice
                <ArrowRight className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-0.5" />
              </Button>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}