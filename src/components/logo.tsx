import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-gold/35 bg-[#14120D] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
        className,
      )}
      aria-hidden="true"
    >
      <span className="chess-glyph translate-y-[1px] text-[22px] leading-none text-gold">♞</span>
      <span className="absolute inset-x-2 bottom-[5px] h-px bg-gold/25" />
    </span>
  );
}

export function Logo({
  href = "/",
  compact = false,
  className,
}: {
  href?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      {!compact && (
        <span className="text-[17px] font-semibold tracking-tight text-cream">
          Tempo<span className="text-gold">Lab</span>
        </span>
      )}
    </Link>
  );
}
