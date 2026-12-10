"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ChartFrame } from "@/components/charts/chart-frame";

const COLORS = { win: "#7DBA93", draw: "#5F6772", loss: "#D27C7C" };

export function ResultsDonut({
  wins,
  losses,
  draws,
  scorePct,
}: {
  wins: number;
  losses: number;
  draws: number;
  scorePct: number | null;
}) {
  const data = [
    { key: "win", name: "Wins", value: wins },
    { key: "draw", name: "Draws", value: draws },
    { key: "loss", name: "Losses", value: losses },
  ];
  const total = wins + losses + draws;

  if (total === 0) {
    return (
      <div className="flex h-[190px] items-center justify-center px-6 text-center text-[12px] leading-relaxed text-muted">
        No finished games with a recorded result in this selection.
      </div>
    );
  }

  return (
    <div>
      <div className="relative mx-auto w-full max-w-[210px]">
        <ChartFrame height={190}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius="62%"
                outerRadius="88%"
                paddingAngle={2}
                stroke="none"
                isAnimationActive={false}
              >
                {data.map((entry) => (
                  <Cell key={entry.key} fill={COLORS[entry.key as keyof typeof COLORS]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: "#101216",
                  border: "1px solid #232830",
                  borderRadius: 8,
                  fontSize: 11,
                  color: "#F2EFE7",
                }}
                itemStyle={{ color: "#98A0AA" }}
                formatter={(value, name) => [`${value} games`, name]}
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartFrame>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[24px] font-semibold tabular-nums tracking-tight text-cream">
            {scorePct === null ? "—" : `${Math.round(scorePct)}%`}
          </span>
          <span className="text-[9.5px] uppercase tracking-[0.14em] text-muted">score</span>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2 border-t border-line/60 pt-3">
        {[
          { label: "Wins", value: wins, color: COLORS.win },
          { label: "Draws", value: draws, color: COLORS.draw },
          { label: "Losses", value: losses, color: COLORS.loss },
        ].map((item) => (
          <div key={item.label} className="text-center">
            <p className="flex items-center justify-center gap-1 text-[9.5px] uppercase tracking-[0.1em] text-muted">
              <span className="h-1 w-1 rounded-full" style={{ background: item.color }} />
              {item.label}
            </p>
            <p className="mt-0.5 text-[15px] font-semibold tabular-nums text-cream">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
