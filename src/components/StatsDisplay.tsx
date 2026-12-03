import { useState } from 'react';
import type { ActivityLog } from '../types';
import { ACTIVITY_OPTIONS } from '../constants';
import { formatDuration, formatPace } from '../utils/format';
import {
  adjustRange,
  computeStats,
  presetRange,
  toDateString,
  type PeriodPreset,
} from '../utils/stats';
import WeekOverview from './stats/WeekOverview';
import MuscleBars from './stats/MuscleBars';

const labelFor = (id: string) =>
  ACTIVITY_OPTIONS.find((opt) => opt.id === id)?.label ?? id;

const PRESETS: { id: PeriodPreset; label: string }[] = [
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
  { id: '30d', label: 'Last 30 days' },
  { id: 'year', label: 'This year' },
];

const PAGE_SIZE = 5;

const sectionTitle =
  'mb-3 text-xs font-semibold uppercase tracking-wide text-muted';

const dateInputClass =
  'block w-full max-w-full box-border appearance-none rounded-lg border border-line bg-surface-2 p-2 text-sm focus:border-accent focus:outline-none';

// Helper to change 2023-12-25 -> 25/12/2023
const formatDate = (dateStr: string) => {
  const [year, month, day] = dateStr.split('-');
  return `${day}/${month}/${year}`;
};

interface StatsDisplayProps {
  logs: ActivityLog[];
  onDelete: (id: string) => void;
  onEdit: (log: ActivityLog) => void;
}

export default function StatsDisplay({
  logs,
  onDelete,
  onEdit,
}: StatsDisplayProps) {
  const today = toDateString(new Date());

  // Period filter (defaults to the current year)
  const [startDate, setStartDate] = useState(() => presetRange('year', today).start);
  const [endDate, setEndDate] = useState(() => presetRange('year', today).end);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const changePeriod = (start: string, end: string) => {
    setStartDate(start);
    setEndDate(end);
    setVisibleCount(PAGE_SIZE); // back to the first page
  };

  const activePreset = PRESETS.find((preset) => {
    const range = presetRange(preset.id, today);
    return range.start === startDate && range.end === endDate;
  })?.id;

  const filteredLogs = logs.filter(
    (log) => log.date >= startDate && log.date <= endDate,
  );
  const stats = computeStats(filteredLogs);
  const { cardio } = stats;
  const averagePace = formatPace(cardio.totalMinutes, cardio.totalKm);

  const displayedLogs = filteredLogs.slice(0, visibleCount);

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      {/* This week (always the current week, regardless of the period filter) */}
      <WeekOverview logs={logs} today={today} />

      {/* Period filter */}
      <section aria-labelledby="period-heading">
        <h3 id="period-heading" className={sectionTitle}>
          Period
        </h3>

        <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-pressed={activePreset === preset.id}
              onClick={() => {
                const range = presetRange(preset.id, today);
                changePeriod(range.start, range.end);
              }}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                activePreset === preset.id
                  ? 'bg-accent text-accent-ink'
                  : 'bg-surface-2 text-muted hover:text-ink'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex w-full flex-col gap-3 overflow-hidden rounded-xl border border-line bg-surface p-4 sm:flex-row">
          <div className="w-full">
            <label htmlFor="stats-from" className="mb-1 block text-xs text-faint">
              From
            </label>
            <input
              id="stats-from"
              type="date"
              value={startDate}
              onChange={(e) => {
                const range = adjustRange(e.target.value, endDate, 'start');
                changePeriod(range.start, range.end);
              }}
              className={dateInputClass}
              style={{ WebkitAppearance: 'none' }}
            />
          </div>
          <div className="w-full">
            <label htmlFor="stats-to" className="mb-1 block text-xs text-faint">
              To
            </label>
            <input
              id="stats-to"
              type="date"
              value={endDate}
              onChange={(e) => {
                const range = adjustRange(startDate, e.target.value, 'end');
                changePeriod(range.start, range.end);
              }}
              className={dateInputClass}
              style={{ WebkitAppearance: 'none' }}
            />
          </div>
        </div>
      </section>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-accent/20 bg-accent/10 p-4 text-center">
          <p className="text-xs font-bold uppercase text-muted">Active Days</p>
          <p className="text-3xl font-extrabold tabular-nums text-accent">
            {stats.activeDays}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4 text-center">
          <p className="text-xs font-bold uppercase text-muted">Workouts</p>
          <p className="text-3xl font-extrabold tabular-nums text-ink">
            {stats.workouts}
          </p>
        </div>
      </div>

      {/* Muscle breakdown */}
      <section aria-labelledby="muscles-heading">
        <h3 id="muscles-heading" className={sectionTitle}>
          Muscle breakdown
        </h3>
        <div className="rounded-xl border border-line bg-surface p-4">
          <MuscleBars
            items={stats.breakdown.map(({ id, count }) => ({
              label: labelFor(id),
              count,
            }))}
          />
        </div>
      </section>

      {/* Cardio */}
      {cardio.sessions > 0 && (
        <section aria-labelledby="cardio-heading">
          <h3 id="cardio-heading" className={sectionTitle}>
            Cardio
          </h3>
          <div className="grid grid-cols-2 gap-x-4 gap-y-5 rounded-xl border border-orange-500/20 bg-orange-500/10 p-4">
            <div>
              <p className="text-xs font-bold uppercase text-orange-300/70">
                Sessions
              </p>
              <p className="text-2xl font-bold tabular-nums text-orange-300">
                {cardio.sessions}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-orange-300/70">
                Total Time
              </p>
              <p className="text-2xl font-bold tabular-nums text-orange-300">
                {formatDuration(cardio.totalMinutes)}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-orange-300/70">
                Total Dist
              </p>
              <p className="text-2xl font-bold tabular-nums text-orange-300">
                {parseFloat(cardio.totalKm.toFixed(2))}{' '}
                <span className="text-sm font-normal">km</span>
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-orange-300/70">
                Avg Pace
              </p>
              <p className="text-2xl font-bold tabular-nums text-orange-300">
                {averagePace} <span className="text-sm font-normal">/km</span>
              </p>
            </div>
          </div>
        </section>
      )}

      {/* History */}
      <section aria-labelledby="history-heading">
        <h3 id="history-heading" className={sectionTitle}>
          History ({filteredLogs.length})
        </h3>
        <div className="space-y-3">
          {displayedLogs.length === 0 ? (
            <p className="text-sm italic text-faint">
              No logs found for this period.
            </p>
          ) : (
            displayedLogs.map((log) => {
              const logPace =
                log.is_cardio && log.cardio_distance && log.cardio_time
                  ? formatPace(
                      Number(log.cardio_time),
                      Number(log.cardio_distance),
                    )
                  : null;

              return (
                <div
                  key={log.id}
                  className="flex items-center justify-between rounded-xl border border-line bg-surface p-4"
                >
                  <div>
                    <p className="text-sm font-medium text-muted">
                      {formatDate(log.date)}
                    </p>
                    <p className="font-bold text-ink">
                      {log.activity_ids.map(labelFor).join(', ') || 'Cardio'}
                    </p>
                    {log.is_cardio && (
                      <p className="mt-1 text-xs text-orange-400">
                        🏃{' '}
                        {[
                          log.cardio_time
                            ? formatDuration(Number(log.cardio_time))
                            : null,
                          log.cardio_distance
                            ? `${log.cardio_distance} km`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(' / ')}
                        {logPace && (
                          <span className="ml-1 font-bold">
                            (@ {logPace}/km)
                          </span>
                        )}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => onEdit(log)}
                      aria-label={`Edit workout from ${formatDate(log.date)}`}
                      className="rounded-lg p-3 text-muted transition-colors hover:bg-accent/10 hover:text-accent"
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(log.id)}
                      aria-label={`Delete workout from ${formatDate(log.date)}`}
                      className="rounded-lg p-3 text-muted transition-colors hover:bg-red-500/10 hover:text-red-400"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              );
            })
          )}

          {visibleCount < filteredLogs.length && (
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              className="w-full rounded-xl bg-accent/10 py-3 text-sm font-bold text-accent transition-colors hover:bg-accent/20"
            >
              Show More ({filteredLogs.length - visibleCount} remaining)
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
