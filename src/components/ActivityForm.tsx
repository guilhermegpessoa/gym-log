import { useState } from 'react';
import { supabase } from '../supabase';
import { useFeedback } from '../feedback/FeedbackContext';
import type { ActivityLog } from '../types';
import { ACTIVITY_OPTIONS } from '../constants';
import MuscleIcon from './MuscleIcon';
import { splitDuration, toDecimalMinutes } from '../utils/format';

interface ActivityFormProps {
  onSuccess?: () => void;
  initialData?: ActivityLog | null;
  onCancel?: () => void;
}

const getLocalDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const digitsOnly = (value: string, maxLength: number) =>
  value.replace(/\D/g, '').slice(0, maxLength);

// Accepts "5", "5.2" or "5,2" (comma keyboards) with up to 3 decimals
const DISTANCE_PATTERN = /^\d*[.,]?\d{0,3}$/;
const parseDistance = (value: string) => parseFloat(value.replace(',', '.'));

const sectionLabel =
  'block text-xs font-semibold uppercase tracking-wide text-muted';

const timeInputClass =
  'h-14 w-full min-w-0 rounded-xl border border-orange-500/30 bg-surface-2 text-center text-2xl font-bold tabular-nums text-ink placeholder:text-faint focus:border-orange-400 focus:outline-none';

const timeCaptionClass =
  'mt-1.5 block text-center text-[11px] font-medium uppercase tracking-wide text-orange-300/70';

// The parent remounts this form (via `key`) whenever the log being edited
// changes, so the initial state can be read straight from `initialData`.
export default function ActivityForm({
  onSuccess,
  initialData,
  onCancel,
}: ActivityFormProps) {
  const { toast } = useFeedback();

  const initialTime = initialData?.cardio_time
    ? splitDuration(Number(initialData.cardio_time))
    : null;

  const [date, setDate] = useState(initialData?.date ?? getLocalDate());
  const [selectedActivities, setSelectedActivities] = useState<string[]>(
    initialData?.activity_ids ?? [],
  );
  const [isCardio, setIsCardio] = useState(initialData?.is_cardio ?? false);
  const [cardioHour, setCardioHour] = useState(
    initialTime && initialTime.hours > 0 ? String(initialTime.hours) : '',
  );
  const [cardioMin, setCardioMin] = useState(
    initialTime
      ? initialTime.hours > 0
        ? String(initialTime.min).padStart(2, '0')
        : String(initialTime.min)
      : '',
  );
  const [cardioSec, setCardioSec] = useState(
    initialTime ? String(initialTime.sec).padStart(2, '0') : '',
  );
  const [cardioDistance, setCardioDistance] = useState(
    initialData?.cardio_distance?.toString() ?? '',
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleActivityToggle = (id: string) => {
    setSelectedActivities((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const allSelected = selectedActivities.length === ACTIVITY_OPTIONS.length;

  const handleSelectAll = () => {
    setSelectedActivities(allSelected ? [] : ACTIVITY_OPTIONS.map((o) => o.id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const hours = cardioHour === '' ? 0 : parseInt(cardioHour, 10);
    const min = cardioMin === '' ? 0 : parseInt(cardioMin, 10);
    const sec = cardioSec === '' ? 0 : parseInt(cardioSec, 10);
    const distance = parseDistance(cardioDistance);

    // Validation
    if (!date) {
      toast('Pick a date for the workout.', 'error');
      return;
    }
    if (selectedActivities.length === 0 && !isCardio) {
      toast('Select at least one muscle group or mark cardio.', 'error');
      return;
    }
    if (isCardio && min > 59) {
      toast('Minutes must be between 00 and 59. Use hours for longer.', 'error');
      return;
    }
    if (isCardio && sec > 59) {
      toast('Seconds must be between 00 and 59.', 'error');
      return;
    }
    if (isCardio && hours * 3600 + min * 60 + sec <= 0) {
      toast('Enter the cardio time.', 'error');
      return;
    }
    if (isCardio && cardioDistance.trim() !== '' && !(distance > 0)) {
      toast('Distance must be greater than zero (or leave it empty).', 'error');
      return;
    }

    setIsSubmitting(true);

    // Cardio values are only sent when cardio is checked, so unchecking it
    // after typing numbers doesn't leave stale data in the database.
    const payload = {
      date,
      activity_ids: selectedActivities,
      is_cardio: isCardio,
      cardio_time: isCardio ? toDecimalMinutes(hours, min, sec) : null,
      cardio_distance: isCardio && distance > 0 ? distance : null,
    };

    const { error } = initialData
      ? await supabase
          .from('activities')
          .update(payload)
          .eq('id', initialData.id)
      : await supabase.from('activities').insert([payload]);

    setIsSubmitting(false);

    if (error) {
      toast('Error: ' + error.message, 'error');
      return;
    }

    if (initialData) {
      toast('Workout updated.', 'success');
    } else {
      setSelectedActivities([]);
      setIsCardio(false);
      setCardioHour('');
      setCardioMin('');
      setCardioSec('');
      setCardioDistance('');
      toast('Workout saved! 💪', 'success');
    }
    if (onSuccess) onSuccess();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-7 animate-fade-in">
      {initialData && (
        <div className="flex items-center justify-between rounded-xl border border-yellow-400/20 bg-yellow-400/10 p-3 text-sm text-yellow-300">
          <span>
            ⚠️ Editing workout from{' '}
            <b>{initialData.date.split('-').reverse().join('/')}</b>
          </span>
          <button
            type="button"
            onClick={onCancel}
            className="px-2 py-1 font-bold underline"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Date */}
      <div>
        <label htmlFor="workout-date" className={`${sectionLabel} mb-2`}>
          Date
        </label>
        <input
          id="workout-date"
          type="date"
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="flex h-12 w-full min-w-0 box-border appearance-none items-center justify-center rounded-xl border border-line bg-surface-2 px-3 text-center text-ink focus:border-accent focus:outline-none"
          style={{ WebkitAppearance: 'none' }}
        />
      </div>

      {/* Muscle groups */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className={sectionLabel}>Muscles worked</span>
          <button
            type="button"
            onClick={handleSelectAll}
            className="-mr-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-accent transition-colors hover:bg-accent/10 hover:text-accent-hover"
          >
            {allSelected ? 'Deselect all' : 'Select all'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {ACTIVITY_OPTIONS.map((option) => {
            const active = selectedActivities.includes(option.id);
            return (
              <label
                key={option.id}
                className={`flex min-h-[3.5rem] cursor-pointer select-none items-center gap-3 rounded-xl border px-3 text-sm font-semibold transition focus-within:ring-2 focus-within:ring-accent/60 active:scale-[0.97] ${
                  active
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-line bg-surface text-muted hover:text-ink'
                }`}
              >
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => handleActivityToggle(option.id)}
                  className="sr-only"
                />
                <MuscleIcon id={option.id} className="h-9 w-9 shrink-0" />
                {option.label}
              </label>
            );
          })}
        </div>
      </div>

      {/* Cardio */}
      <div className="rounded-xl border border-orange-500/20 bg-orange-500/10 p-4">
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span className="font-semibold text-orange-300">I did cardio</span>
          <span className="relative inline-flex">
            <input
              type="checkbox"
              role="switch"
              checked={isCardio}
              onChange={(e) => setIsCardio(e.target.checked)}
              className="peer sr-only"
            />
            <span className="h-7 w-12 rounded-full border border-line bg-surface-2 transition-colors peer-checked:border-orange-400 peer-checked:bg-orange-400 peer-focus-visible:ring-2 peer-focus-visible:ring-orange-300" />
            <span className="pointer-events-none absolute left-1 top-1 h-5 w-5 rounded-full bg-muted transition-transform peer-checked:translate-x-5 peer-checked:bg-app" />
          </span>
        </label>

        {isCardio && (
          <div className="mt-5 space-y-5 animate-fade-in">
            <div>
              <span
                id="cardio-time-label"
                className="mb-2 block text-xs font-semibold uppercase tracking-wide text-orange-300/80"
              >
                Time (hh:mm:ss)
              </span>
              <div
                role="group"
                aria-labelledby="cardio-time-label"
                className="flex items-start gap-2"
              >
                <div className="min-w-0 flex-1">
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    aria-label="Hours"
                    placeholder="00"
                    value={cardioHour}
                    onChange={(e) =>
                      setCardioHour(digitsOnly(e.target.value, 2))
                    }
                    className={timeInputClass}
                  />
                  <span className={timeCaptionClass}>hh</span>
                </div>
                <span
                  aria-hidden="true"
                  className="mt-3 text-2xl font-bold text-orange-300"
                >
                  :
                </span>
                <div className="min-w-0 flex-1">
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    aria-label="Minutes"
                    placeholder="00"
                    value={cardioMin}
                    onChange={(e) => setCardioMin(digitsOnly(e.target.value, 2))}
                    onBlur={() =>
                      setCardioMin((v) =>
                        v !== '' && cardioHour !== '' ? v.padStart(2, '0') : v,
                      )
                    }
                    className={timeInputClass}
                  />
                  <span className={timeCaptionClass}>mm</span>
                </div>
                <span
                  aria-hidden="true"
                  className="mt-3 text-2xl font-bold text-orange-300"
                >
                  :
                </span>
                <div className="min-w-0 flex-1">
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    aria-label="Seconds"
                    placeholder="00"
                    value={cardioSec}
                    onChange={(e) => setCardioSec(digitsOnly(e.target.value, 2))}
                    onBlur={() =>
                      setCardioSec((v) => (v === '' ? v : v.padStart(2, '0')))
                    }
                    className={timeInputClass}
                  />
                  <span className={timeCaptionClass}>ss</span>
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="cardio-distance"
                className="mb-2 block text-xs font-semibold uppercase tracking-wide text-orange-300/80"
              >
                Distance (km)
              </label>
              <input
                id="cardio-distance"
                type="text"
                inputMode="decimal"
                placeholder="0.0"
                value={cardioDistance}
                onChange={(e) => {
                  if (DISTANCE_PATTERN.test(e.target.value)) {
                    setCardioDistance(e.target.value);
                  }
                }}
                className={timeInputClass}
              />
            </div>
          </div>
        )}
      </div>

      {/* Save button stays visible above the bottom navigation */}
      <div className="sticky bottom-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom))] z-20 -mx-4 bg-gradient-to-t from-app from-60% to-transparent px-4 pb-3 pt-6">
        <button
          type="submit"
          disabled={isSubmitting}
          className={`h-14 w-full rounded-xl text-base font-bold transition active:scale-[0.98] ${
            isSubmitting
              ? 'cursor-not-allowed bg-surface-2 text-faint'
              : 'bg-accent text-accent-ink hover:bg-accent-hover'
          }`}
        >
          {isSubmitting
            ? 'Saving...'
            : initialData
              ? 'Update Workout'
              : 'Log Workout'}
        </button>
      </div>
    </form>
  );
}
