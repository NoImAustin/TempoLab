"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type QueryOption = { value: string; label: string };

export function QuerySelect({
  param,
  value,
  options,
  label,
  className,
  allValue = "all",
}: {
  param: string;
  value: string;
  options: QueryOption[];
  label: string;
  className?: string;
  allValue?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();

  function onChange(next: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (next === allValue) params.delete(param);
    else params.set(param, next);
    if (param !== "page") params.delete("page");
    startTransition(() => {
      router.replace(`${pathname}${params.toString() ? `?${params.toString()}` : ""}`, {
        scroll: false,
      });
    });
  }

  return (
    <div className={cn("relative inline-flex items-center", className)}>
      <span className="sr-only">{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={pending}
        className={cn(
          "h-8 cursor-pointer appearance-none rounded-md border border-line bg-raised py-0 pl-2.5 pr-7 text-[12px] font-medium text-cream outline-none transition hover:border-white/15 focus:border-gold/40 disabled:opacity-60",
        )}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} className="bg-surface text-cream">
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 h-3 w-3 text-muted" />
    </div>
  );
}
