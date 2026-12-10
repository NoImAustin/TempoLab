"use client";

import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from "recharts";
import { ChartFrame } from "@/components/charts/chart-frame";

export type ProfileAxis = { label: string; value: number };

export function ProfileRadar({ axes }: { axes: ProfileAxis[] }) {
  const data = axes.map((axis) => ({ subject: axis.label, value: Math.round(axis.value) }));
  return (
    <ChartFrame height={280}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} cx="50%" cy="52%" outerRadius="74%">
          <PolarGrid stroke="#2A3038" />
          <PolarAngleAxis
            dataKey="subject"
            tick={{ fill: "#98A0AA", fontSize: 10 }}
          />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            dataKey="value"
            stroke="#C9A45C"
            strokeWidth={1.6}
            fill="#C9A45C"
            fillOpacity={0.14}
            dot={{ r: 2.4, fill: "#C9A45C", strokeWidth: 0 }}
            isAnimationActive={false}
          />
        </RadarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
