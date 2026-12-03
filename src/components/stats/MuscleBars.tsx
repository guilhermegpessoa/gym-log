interface MuscleBarsProps {
  items: { label: string; count: number }[];
}

export default function MuscleBars({ items }: MuscleBarsProps) {
  if (items.length === 0) {
    return (
      <p className="py-2 text-center text-sm text-faint">
        No data in this period.
      </p>
    );
  }

  const max = Math.max(...items.map((item) => item.count));

  return (
    <ul className="space-y-3.5">
      {items.map(({ label, count }) => (
        <li key={label}>
          <div className="mb-1.5 flex items-baseline justify-between text-sm">
            <span className="font-medium text-ink">{label}</span>
            <span className="font-bold tabular-nums text-muted">
              {count} {count === 1 ? 'session' : 'sessions'}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full origin-left animate-grow rounded-full bg-accent"
              style={{ width: `${(count / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
