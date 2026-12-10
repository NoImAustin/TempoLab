export default function AppLoading() {
  return (
    <div className="animate-fade-in space-y-6">
      <div className="space-y-2.5">
        <div className="h-3 w-24 animate-pulse rounded bg-white/[0.04]" />
        <div className="h-8 w-64 animate-pulse rounded bg-white/[0.05]" />
        <div className="h-3 w-96 max-w-full animate-pulse rounded bg-white/[0.035]" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-[112px] animate-pulse rounded-xl border border-line/60 bg-surface" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="h-[340px] animate-pulse rounded-xl border border-line/60 bg-surface" />
        <div className="h-[340px] animate-pulse rounded-xl border border-line/60 bg-surface" />
      </div>
    </div>
  );
}
