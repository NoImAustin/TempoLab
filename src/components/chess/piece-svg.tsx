"use client";

import { cn } from "@/lib/utils";

type PieceColor = "w" | "b";

/**
 * Simple bold-outlined chess pieces (matching the supplied reference):
 * one clean silhouette per piece, thick outline, minimal detail lines.
 * White = near-white fill; black = near-black fill with pale details.
 */
function PieceSvg({
  color,
  type,
  className,
}: {
  color: PieceColor;
  type: string;
  className?: string;
}) {
  const fill = color === "w" ? "#FAF7F0" : "#212329";
  const outline = "#101114";
  const detail = color === "w" ? "#101114" : "#E9E3D3";
  const common = {
    fill,
    stroke: outline,
    strokeWidth: 2.1,
    strokeLinejoin: "round" as const,
    strokeLinecap: "round" as const,
  };

  const body = (() => {
    switch (type) {
      case "p":
        return (
          <>
            <circle cx="22.5" cy="12.8" r="7" {...common} />
            <rect x="14.8" y="20.4" width="15.4" height="3.8" rx="1.9" {...common} />
            <path d="M17.4 24.2 L27.6 24.2 L29.6 36.2 L15.4 36.2 Z" {...common} />
            <rect x="10.8" y="36.2" width="23.4" height="4.8" rx="2.4" {...common} />
          </>
        );
      case "r":
        return (
          <>
            {/* One connected silhouette: battlements + neck + tapered body */}
            <path
              d="M12.5 36.2 L12.5 18 L12.5 7.8 L17.4 7.8 L17.4 11.6 L20.1 11.6 L20.1 7.8 L24.9 7.8 L24.9 11.6 L27.6 11.6 L27.6 7.8 L32.5 7.8 L32.5 18 L32.5 22.6 L30.2 22.6 L31.4 36.2 Z"
              {...common}
            />
            <rect x="10.8" y="36.2" width="23.4" height="4.8" rx="2.4" {...common} />
            <path d="M14.5 19.4 L30.5 19.4" stroke={detail} strokeWidth="1.4" strokeLinecap="round" />
          </>
        );
      case "n":
        return (
          <>
            {/* Horse head facing left, traced from the reference:
                ear tuft on top, forehead sloping to a rounded muzzle
                with a mouth notch beneath, jaw sweeping back into a
                thick neck, scalloped mane down the back. */}
            <path
              d="M16.4 36.2 L16.4 29.6 C16.4 27.2 15.4 25.2 14.2 23.4 C12.8 21.4 12.4 19.2 13.4 17.4 C12.2 15.4 12.6 12.6 14.6 11 C16.6 9.3 18.9 8.2 20.6 6.4 L21.9 4.2 L23.2 7.8 C26.2 7.6 28.7 9.8 29.8 13.2 C30.6 15.8 31.4 17.8 30.9 20.2 C31.6 22.4 31 24.8 29.4 26.4 C28.4 27.4 27 27.9 25.4 27.9 L24.6 27.9 L24.6 36.2 Z"
              {...common}
            />
            <rect x="12" y="36.2" width="21" height="4.8" rx="2.4" {...common} />
            {/* Almond eye */}
            <ellipse cx="19.4" cy="14.2" rx="1.9" ry="1.25" transform="rotate(-24 19.4 14.2)" fill={detail} stroke="none" />
            {/* Nostril */}
            <circle cx="15" cy="18.2" r="1.05" fill={detail} stroke="none" />
            {/* Mouth notch under the muzzle */}
            <path d="M14.6 21.8 C16.2 22.9 18.2 23.3 20.1 22.8" fill="none" stroke={detail} strokeWidth="1.6" strokeLinecap="round" />
            {/* Mane grooves */}
            <path d="M26.8 12.4 C28 15.2 28.4 18.4 27.8 21.6" fill="none" stroke={detail} strokeWidth="1.5" strokeLinecap="round" />
            <path d="M25.2 23.4 C25.8 25.8 25.8 28.4 25.2 30.8" fill="none" stroke={detail} strokeWidth="1.5" strokeLinecap="round" />
          </>
        );
      case "b":
        return (
          <>
            {/* Wide mitre (not thin) with ball finial */}
            <path d="M22.5 8.6 C27.4 14.2 31 18.6 31 24.2 C31 29.4 27.4 32.4 22.5 32.4 C17.6 32.4 14 29.4 14 24.2 C14 18.6 17.6 14.2 22.5 8.6 Z" {...common} />
            <circle cx="22.5" cy="6.8" r="2.7" {...common} />
            <path d="M25.2 15.4 L28.4 22.6" fill="none" stroke={detail} strokeWidth="2" strokeLinecap="round" />
            <rect x="13.6" y="32.2" width="17.8" height="3.8" rx="1.9" {...common} />
            <rect x="10.8" y="36.2" width="23.4" height="4.8" rx="2.4" {...common} />
          </>
        );
      case "q":
        return (
          <>
            <path d="M11 23.4 L13.2 12.2 L18.4 17.8 L22.5 10.4 L26.6 17.8 L31.8 12.2 L34 23.4 Z" {...common} />
            <circle cx="13.2" cy="10.8" r="2.3" {...common} />
            <circle cx="22.5" cy="9" r="2.5" {...common} />
            <circle cx="31.8" cy="10.8" r="2.3" {...common} />
            <ellipse cx="22.5" cy="25.6" rx="9.6" ry="3.1" {...common} />
            <path d="M16.4 28.6 L28.6 28.6 L30.4 36.2 L14.6 36.2 Z" {...common} />
            <rect x="10.8" y="36.2" width="23.4" height="4.8" rx="2.4" {...common} />
          </>
        );
      case "k":
        return (
          <>
            {/* Distinct head dome, collar and body so the silhouette reads clearly */}
            <circle cx="22.5" cy="16.5" r="6" {...common} />
            <path d="M22.5 4.4 V10.8 M18.4 7.6 H26.6" fill="none" stroke={detail} strokeWidth="2.9" strokeLinecap="round" />
            <ellipse cx="22.5" cy="24.4" rx="9.8" ry="3.1" {...common} />
            <path d="M16.2 27.4 L28.8 27.4 L30.6 36.2 L14.4 36.2 Z" {...common} />
            <rect x="10.8" y="36.2" width="23.4" height="4.8" rx="2.4" {...common} />
          </>
        );
      default:
        return null;
    }
  })();

  return (
    <svg viewBox="0 0 45 45" className={cn("block aspect-square w-[94%] scale-[1.22] select-none", className)} aria-hidden="true">
      {body}
    </svg>
  );
}

export { PieceSvg };
