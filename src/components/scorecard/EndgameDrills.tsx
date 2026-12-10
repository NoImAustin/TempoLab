"use client";

import { useState } from "react";
import { PlayVsEngine } from "./PlayVsEngine";
import { ENDGAME_DRILLS } from "@/lib/scorecard/lessons";
import { cn } from "@/lib/utils";

export function EndgameDrills() {
  const [active, setActive] = useState(0);
  const drill = ENDGAME_DRILLS[active];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {ENDGAME_DRILLS.map((d, i) => (
          <button
            key={d.name}
            type="button"
            onClick={() => setActive(i)}
            title={d.goal}
            className={cn(
              "rounded-md border px-2.5 py-1.5 text-[11px] font-medium capitalize transition",
              i === active
                ? "border-gold/40 bg-gold/10 text-gold-bright"
                : "border-line/60 bg-[#0C0E11] text-cream/70 hover:text-cream",
            )}
          >
            {d.name}
          </button>
        ))}
      </div>
      <p className="text-[11.5px] text-muted">
        Goal: <span className="text-cream">{drill.goal}</span>. You play the side to move; the engine replies.
      </p>
      <PlayVsEngine key={drill.fen} initialFen={drill.fen} goal={drill.goal} />
    </div>
  );
}
