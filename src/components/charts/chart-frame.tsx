"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function ChartFrame({
  children,
  height = 260,
  className,
  label = "Loading chart",
}: {
  children: React.ReactNode;
  height?: number;
  className?: string;
  label?: string;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className={cn("w-full", className)} style={{ height }}>
      {mounted ? (
        children
      ) : (
        <div
          className="h-full w-full animate-pulse rounded-md border border-line/50 bg-white/[0.02]"
          aria-label={label}
        />
      )}
    </div>
  );
}
