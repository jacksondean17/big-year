export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="animate-pulse">
      <div className="mb-8 h-40 rounded-3xl border bg-card/70" />
      <div className="mb-5 flex gap-2">
        <div className="h-10 flex-1 max-w-md rounded-full bg-muted" />
        <div className="ml-auto h-10 w-36 rounded-full bg-muted" />
      </div>
      <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-[1.25rem] border bg-card p-4">
            <div className="flex gap-3.5">
              <div className="size-14 rounded-2xl bg-muted" />
              <div className="flex-1 space-y-2 pt-1">
                <div className="h-2.5 w-20 rounded-full bg-muted" />
                <div className="h-4 w-3/4 rounded-full bg-muted" />
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <div className="h-3 w-full rounded-full bg-muted/70" />
              <div className="h-3 w-5/6 rounded-full bg-muted/70" />
            </div>
            <div className="mt-5 h-7 border-t border-dashed pt-3" />
          </div>
        ))}
      </div>
    </div>
  );
}
