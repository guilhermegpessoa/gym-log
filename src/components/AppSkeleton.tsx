// Placeholder shown while the first load is in progress. It mimics the
// workout form so the screen doesn't jump when the real content arrives.
export default function AppSkeleton() {
  return (
    <div role="status" aria-busy="true" className="animate-pulse space-y-7">
      <span className="sr-only">Loading your history...</span>

      <div>
        <div className="mb-2 h-3 w-12 rounded bg-surface-2" />
        <div className="h-12 rounded-xl bg-surface-2" />
      </div>

      <div>
        <div className="mb-2 h-3 w-28 rounded bg-surface-2" />
        <div className="grid grid-cols-2 gap-2.5">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="h-14 rounded-xl bg-surface" />
          ))}
        </div>
      </div>

      <div className="h-20 rounded-xl bg-surface" />
    </div>
  );
}
