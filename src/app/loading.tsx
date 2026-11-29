export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="animate-pulse">
      <div className="mb-6 space-y-3">
        <div className="h-8 w-48 rounded-full bg-muted" />
        <div className="h-4 w-72 max-w-full rounded-full bg-muted/70" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-40 rounded-[calc(var(--radius)+2px)] border border-primary/10 bg-card/60"
          />
        ))}
      </div>
    </div>
  );
}
