"use client";

import { useState } from "react";

export type ErrorBoundaryProps = {
  children: React.ReactNode;
  fallback?: React.ReactNode;
};

export function ErrorBoundary({
  children,
  fallback,
}: ErrorBoundaryProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return fallback ?? (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-cream text-sm">3D scene unavailable</p>
          <p className="text-muted text-xs mt-1">
            WebGL is not supported in this browser.
          </p>
        </div>
      </div>
    );
  }

  return children;
}

export function ErrorBoundaryFallback({ error }: { error: Error }) {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-center">
        <p className="text-negative text-sm">3D scene failed to load</p>
        <p className="text-muted text-xs mt-1">{error.message}</p>
      </div>
    </div>
  );
}
