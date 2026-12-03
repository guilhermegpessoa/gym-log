import { useState, useEffect } from 'react';
import type { ActivityLog } from '../types';
import { ACTIVITY_OPTIONS } from '../constants';
import { formatDuration, formatPace } from '../utils/format';

const labelFor = (id: string) =>
  ACTIVITY_OPTIONS.find((opt) => opt.id === id)?.label ?? id;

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
  // 1. Setup Default Dates (Current Year)
  const currentYear = new Date().getFullYear();
  const [startDate, setStartDate] = useState(`${currentYear}-01-01`);
  const [endDate, setEndDate] = useState(`${currentYear}-12-31`);

  // Pagination State
  const [visibleCount, setVisibleCount] = useState(5);

  // 2. Filter Logs based on Date Range
  const filteredLogs = logs.filter((log) => {
    return log.date >= startDate && log.date <= endDate;
  });

  // Reset pagination when dates change
  useEffect(() => {
    setVisibleCount(5);
  }, [startDate, endDate, logs]);

  // STATS CALCULATIONS
  const uniqueDays = new Set(filteredLogs.map((log) => log.date)).size;
  const totalActivities = filteredLogs.length;

  const breakdown: Record<string, number> = {};
  let cardioSessions = 0;
  let totalCardioTime = 0;
  let totalCardioDistance = 0;

  filteredLogs.forEach((log) => {
    // Muscle Breakdown
    log.activity_ids.forEach((activityId) => {
      const name = labelFor(activityId);

      breakdown[name] = (breakdown[name] || 0) + 1;
    });

    // Cardio Stats
    if (log.is_cardio) {
      cardioSessions++;
      if (log.cardio_time) totalCardioTime += Number(log.cardio_time);
      if (log.cardio_distance)
        totalCardioDistance += Number(log.cardio_distance);
    }
  });

  // Calculate Average Pace (Time / Distance)
  const averagePace = formatPace(totalCardioTime, totalCardioDistance);

  // Helper to change 2023-12-25 -> 25/12/2023
  const formatDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
  };

  // Slice the logs for display
  const displayedLogs = filteredLogs.slice(0, visibleCount);

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      {/* Responsive Date Filter Section */}
      <div className="bg-surface p-4 rounded-xl border border-line shadow-sm overflow-hidden">
        <h3 className="text-xs font-bold text-muted uppercase mb-3">
          Filter Period
        </h3>

        <div className="flex flex-col sm:flex-row gap-3 w-full">
          <div className="w-full">
            <label className="block text-xs text-faint mb-1">From</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="block w-full max-w-full p-2 text-sm border border-line rounded-lg focus:outline-none focus:border-accent bg-surface-2 appearance-none box-border"
              style={{ WebkitAppearance: 'none' }}
            />
          </div>

          <div className="w-full">
            <label className="block text-xs text-faint mb-1">To</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="block w-full max-w-full p-2 text-sm border border-line rounded-lg focus:outline-none focus:border-accent bg-surface-2 appearance-none box-border"
              style={{ WebkitAppearance: 'none' }}
            />
          </div>
        </div>
      </div>

      {/* Top Cards: General Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-accent/10 p-4 rounded-xl border border-accent/20 text-center">
          <p className="text-muted text-xs font-bold uppercase">
            Active Days
          </p>
          <p className="text-3xl font-extrabold text-accent">{uniqueDays}</p>
        </div>
        <div className="bg-surface p-4 rounded-xl border border-line text-center">
          <p className="text-muted text-xs font-bold uppercase">
            Activities
          </p>
          <p className="text-3xl font-extrabold text-ink">
            {totalActivities}
          </p>
        </div>
      </div>

      {/* Muscle Breakdown */}
      <div>
        <h3 className="text-lg font-bold text-ink mb-3">
          Muscle Breakdown
        </h3>
        <div className="bg-surface rounded-xl border border-line shadow-sm overflow-hidden">
          {Object.entries(breakdown).length === 0 ? (
            <p className="p-4 text-center text-faint text-sm">
              No data in this period.
            </p>
          ) : (
            Object.entries(breakdown)
              .sort(([, countA], [, countB]) => countB - countA)
              .map(([name, count], index) => (
                <div
                  key={name}
                  className={`flex justify-between items-center p-3 ${index !== 0 ? 'border-t border-line' : ''}`}
                >
                  <span className="font-medium text-ink">{name}</span>
                  <span className="bg-surface-2 text-muted py-1 px-3 rounded-full text-xs font-bold">
                    {count}
                  </span>
                </div>
              ))
          )}
        </div>
      </div>

      {/* Cardio Stats Section */}
      {cardioSessions > 0 && (
        <div>
          <h3 className="text-lg font-bold text-ink mb-3">Cardio Stats</h3>
          <div className="bg-orange-500/10 rounded-xl border border-orange-500/20 p-4 space-y-4">
            <div className="flex justify-between items-center border-b border-orange-500/20 pb-3">
              <span className="text-orange-200 font-medium">Sessions</span>
              <span className="text-2xl font-bold text-orange-400">
                {cardioSessions}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-orange-300 uppercase font-bold opacity-70">
                  Total Time
                </p>
                <p className="text-xl font-bold text-orange-300">
                  {formatDuration(totalCardioTime)}
                </p>
              </div>
              <div>
                <p className="text-xs text-orange-300 uppercase font-bold opacity-70">
                  Total Dist
                </p>
                <p className="text-xl font-bold text-orange-300">
                  {parseFloat(totalCardioDistance.toFixed(2))}{' '}
                  <span className="text-sm font-normal">km</span>
                </p>
              </div>
              {/* Average Pace */}
              <div className="col-span-2 sm:col-span-1">
                <p className="text-xs text-orange-300 uppercase font-bold opacity-70">
                  Avg Pace
                </p>
                <p className="text-xl font-bold text-orange-300">
                  {averagePace} <span className="text-sm font-normal">/km</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent History List */}
      <div>
        <h3 className="text-lg font-bold text-ink mb-3">
          History ({filteredLogs.length})
        </h3>
        <div className="space-y-3">
          {displayedLogs.length === 0 ? (
            <p className="text-faint text-sm italic">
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
                  className="bg-surface p-4 rounded-xl border border-line shadow-sm flex justify-between items-center"
                >
                  <div>
                    <p className="text-sm text-muted font-medium">
                      {formatDate(log.date)}
                    </p>
                    <p className="font-bold text-ink">
                      {log.activity_ids.map(labelFor).join(', ') || 'Cardio'}
                    </p>
                    {log.is_cardio && (
                      <p className="text-xs text-orange-400 mt-1">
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
                          <span className="font-bold ml-1">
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
                      className="p-3 text-muted hover:text-accent hover:bg-accent/10 rounded-lg transition-colors"
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(log.id)}
                      aria-label={`Delete workout from ${formatDate(log.date)}`}
                      className="p-3 text-muted hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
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
              onClick={() => setVisibleCount((prev) => prev + 5)}
              className="w-full py-3 text-sm font-bold text-accent bg-accent/10 rounded-xl hover:bg-accent/20 transition-colors"
            >
              Show More ({filteredLogs.length - visibleCount} remaining)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
