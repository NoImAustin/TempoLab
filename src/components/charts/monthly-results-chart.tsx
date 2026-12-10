"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartFrame } from "@/components/charts/chart-frame";

export type MonthlyPoint = {
  month: string;
  wins: number;
  losses: number;
  draws: number;
  games: number;
  scorePct: number | null;
};

const tooltipStyle = {
  background: "#101216",
  border: "1px solid #232830",
  borderRadius: 8,
  fontSize: 11,
  color: "#F2EFE7",
};

export function MonthlyResultsChart({ data }: { data: MonthlyPoint[] }) {
  const chartData = data.map((point) => {
    const date = new Date(`${point.month}-01T12:00:00Z`);
    return {
      ...point,
      label: new Intl.DateTimeFormat("en-US", { month: "short" }).format(date),
    };
  });

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-4 px-1">
        {[
          { label: "Wins", color: "#7DBA93" },
          { label: "Draws", color: "#5F6772" },
          { label: "Losses", color: "#D27C7C" },
        ].map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1.5 text-[10.5px] text-muted">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: item.color }} />
            {item.label}
          </span>
        ))}
      </div>
      <ChartFrame height={230}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="2 6" vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 10 }} width={40} />
            <Tooltip
              contentStyle={tooltipStyle}
              cursor={{ fill: "rgba(255,255,255,0.025)" }}
              formatter={(value, name) => [`${value} games`, name]}
            />
            <Bar dataKey="wins" name="Wins" stackId="a" fill="#7DBA93" radius={[0, 0, 0, 0]} isAnimationActive={false} />
            <Bar dataKey="draws" name="Draws" stackId="a" fill="#5F6772" isAnimationActive={false} />
            <Bar dataKey="losses" name="Losses" stackId="a" fill="#D27C7C" radius={[2, 2, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </ChartFrame>
    </div>
  );
}
