"use client";

import { useMemo } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartFrame } from "@/components/charts/chart-frame";
import { formatShortDate } from "@/lib/utils";

export type RatingPointInput = {
  timestamp: number;
  rating: number;
  platform: string;
  label: string;
};

const COLORS: Record<string, string> = {
  chesscom: "#C9A45C",
  lichess: "#88A8D0",
  pgn: "#7DBA93",
  manual: "#B78FA8",
  sample: "#7C8794",
};

type TooltipPayload = Array<{
  dataKey?: string | number;
  name?: string;
  value?: number | string | null;
  color?: string;
}>;

function RatingTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayload;
  label?: number;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const defined = payload.filter((entry) => typeof entry.value === "number");
  if (defined.length === 0) return null;
  return (
    <div className="rounded-lg border border-line bg-[#101216] px-3 py-2 shadow-soft">
      <p className="text-[10px] uppercase tracking-[0.12em] text-muted">
        {label ? formatShortDate(label) : ""}
      </p>
      <div className="mt-1 space-y-0.5">
        {defined.map((entry) => (
          <div key={String(entry.dataKey)} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-[11px] text-muted">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: entry.color }} />
              {entry.name}
            </span>
            <span className="text-[11px] font-semibold tabular-nums text-cream">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function RatingChart({ points, height = 260 }: { points: RatingPointInput[]; height?: number }) {
  const { rows, platforms, domain } = useMemo(() => {
    const sorted = [...points].sort((a, b) => a.timestamp - b.timestamp);
    const platformsMap = new Map<string, string>();
    const rowMap = new Map<number, Record<string, number>>();
    for (const point of sorted) {
      platformsMap.set(point.platform, point.label);
      const row = rowMap.get(point.timestamp) ?? { timestamp: point.timestamp };
      row[point.platform] = point.rating;
      rowMap.set(point.timestamp, row);
    }
    const rows = Array.from(rowMap.values()).sort(
      (a, b) => (a.timestamp as number) - (b.timestamp as number),
    );
    const ratings = sorted.map((p) => p.rating);
    const min = ratings.length > 0 ? Math.min(...ratings) : 0;
    const max = ratings.length > 0 ? Math.max(...ratings) : 100;
    const pad = Math.max(25, Math.round((max - min) * 0.14));
    return {
      rows,
      platforms: Array.from(platformsMap.entries()).map(([platform, label]) => ({ platform, label })),
      domain: [Math.max(0, min - pad), max + pad] as [number, number],
    };
  }, [points]);

  if (points.length === 0) {
    return (
      <div className="flex h-[220px] items-center justify-center text-center text-[12px] text-muted">
        The imported games do not contain rating values for this filter.
      </div>
    );
  }

  const singlePoint = rows.length === 1;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-4 px-1">
        {platforms.map(({ platform, label }) => (
          <span key={platform} className="inline-flex items-center gap-1.5 text-[10.5px] text-muted">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: COLORS[platform] ?? "#98A0AA" }}
            />
            {label}
          </span>
        ))}
      </div>
      <ChartFrame height={height}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={rows} margin={{ top: 6, right: 8, left: -14, bottom: 0 }}>
            <CartesianGrid strokeDasharray="2 6" vertical={false} />
            <XAxis
              dataKey="timestamp"
              type="number"
              domain={["dataMin", "dataMax"]}
              scale="time"
              tickFormatter={(value) => formatShortDate(Number(value))}
              tickLine={false}
              axisLine={false}
              minTickGap={28}
              tick={{ fontSize: 10 }}
            />
            <YAxis
              domain={domain}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 10 }}
              width={52}
            />
            <Tooltip content={<RatingTooltip />} cursor={{ stroke: "#3A4048", strokeDasharray: "3 4" }} />
            {platforms.map(({ platform, label }) => (
              <Line
                key={platform}
                type="monotone"
                dataKey={platform}
                name={label}
                stroke={COLORS[platform] ?? "#98A0AA"}
                strokeWidth={1.8}
                dot={singlePoint}
                activeDot={{ r: 3, strokeWidth: 0 }}
                connectNulls
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </ChartFrame>
    </div>
  );
}
