import type { ActivityLog } from '../../types';
import { weekOverview } from '../../utils/stats';

interface WeekOverviewProps {
  logs: ActivityLog[];
  today: string; // YYYY-MM-DD
}

export default function WeekOverview({ logs, today }: WeekOverviewProps) {
  const { days, activeDays, workouts } = weekOverview(logs, today);

  return (
    <section
      aria-labelledby="week-heading"
      className="rounded-2xl border border-line bg-surface p-4"
    >
      <div className="flex items-end justify-between gap-3">
        <div>
          <h3
            id="week-heading"
            className="text-xs font-semibold uppercase tracking-wide text-muted"
          >
            This week
          </h3>
          <p className="mt-1 text-3xl font-extrabold tabular-nums text-ink">
            {activeDays}
            <span className="ml-1.5 text-base font-semibold text-muted">
              {activeDays === 1 ? 'day trained' : 'days trained'}
            </span>
          </p>
        </div>
        <p className="pb-1 text-sm text-muted">
          {workouts} {workouts === 1 ? 'workout' : 'workouts'}
        </p>
      </div>

      <ol className="mt-4 grid grid-cols-7 gap-1.5">
        {days.map((day) => {
          const trained = day.count > 0;
          const status = trained
            ? 'trained'
            : day.isFuture
              ? 'upcoming'
              : 'rest day';

          return (
            <li key={day.date} className="flex flex-col items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`text-[11px] font-semibold ${
                  day.isToday ? 'text-accent' : 'text-muted'
                }`}
              >
                {day.letter}
              </span>
              <span
                role="img"
                aria-label={`${day.name}${day.isToday ? ' (today)' : ''}: ${status}`}
                className={`flex h-9 w-9 items-center justify-center rounded-full ${
                  trained
                    ? 'bg-accent text-accent-ink'
                    : day.isFuture
                      ? 'border border-line'
                      : 'bg-surface-2'
                } ${
                  day.isToday
                    ? 'ring-2 ring-accent/50 ring-offset-2 ring-offset-surface'
                    : ''
                }`}
              >
                {trained && (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
