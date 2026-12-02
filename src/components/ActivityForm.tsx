import { useState } from 'react';
import { supabase } from '../supabase';
import { useFeedback } from '../feedback/FeedbackContext';
import type { ActivityLog } from '../types';
import { ACTIVITY_OPTIONS } from '../constants';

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

// The parent remounts this form (via `key`) whenever the log being edited
// changes, so the initial state can be read straight from `initialData`.
export default function ActivityForm({
  onSuccess,
  initialData,
  onCancel,
}: ActivityFormProps) {
  const { toast } = useFeedback();

  const [date, setDate] = useState(initialData?.date ?? getLocalDate());
  const [selectedActivities, setSelectedActivities] = useState<string[]>(
    initialData?.activity_ids ?? [],
  );
  const [isCardio, setIsCardio] = useState(initialData?.is_cardio ?? false);
  const [cardioTime, setCardioTime] = useState(
    initialData?.cardio_time?.toString() ?? '',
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

  const handleSelectAll = () => {
    if (selectedActivities.length === ACTIVITY_OPTIONS.length) {
      setSelectedActivities([]);
    } else {
      setSelectedActivities(ACTIVITY_OPTIONS.map((opt) => opt.id));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const time = parseFloat(cardioTime);
    const distance = parseFloat(cardioDistance);

    // Validation
    if (!date) {
      toast('Pick a date for the workout.', 'error');
      return;
    }
    if (selectedActivities.length === 0 && !isCardio) {
      toast('Select at least one muscle group or mark cardio.', 'error');
      return;
    }
    if (isCardio && !(time > 0)) {
      toast('Enter the cardio time in minutes.', 'error');
      return;
    }
    if (isCardio && cardioDistance !== '' && !(distance > 0)) {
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
      cardio_time: isCardio ? time : null,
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
      setCardioTime('');
      setCardioDistance('');
      toast('Workout saved! 💪', 'success');
    }
    if (onSuccess) onSuccess();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 animate-fade-in">
      {initialData && (
        <div className="bg-yellow-50 text-yellow-800 p-3 rounded-lg text-sm flex justify-between items-center">
          <span>
            ⚠️ Editing workout from{' '}
            <b>{initialData.date.split('-').reverse().join('/')}</b>
          </span>
          <button
            type="button"
            onClick={onCancel}
            className="underline font-bold"
          >
            Cancel
          </button>
        </div>
      )}

      <div>
        <label
          htmlFor="workout-date"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Date
        </label>
        <input
          id="workout-date"
          type="date"
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="block w-full min-w-0 box-border p-3 text-center border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none bg-white appearance-none"
          style={{ WebkitAppearance: 'none' }}
        />
      </div>

      <div>
        <div className="flex justify-between items-center mb-2">
          <span className="block text-sm font-medium text-gray-700">
            Muscles Worked
          </span>
          <button
            type="button"
            onClick={handleSelectAll}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:bg-blue-50 px-2 py-1 rounded transition-colors"
          >
            {selectedActivities.length === ACTIVITY_OPTIONS.length
              ? 'Deselect All'
              : 'Select All'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {ACTIVITY_OPTIONS.map((option) => (
            <label
              key={option.id}
              className="flex items-center space-x-2 bg-white p-3 border rounded-lg cursor-pointer hover:bg-gray-50"
            >
              <input
                type="checkbox"
                checked={selectedActivities.includes(option.id)}
                onChange={() => handleActivityToggle(option.id)}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <span className="text-gray-700">{option.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
        <label className="flex items-center space-x-2 cursor-pointer">
          <input
            type="checkbox"
            checked={isCardio}
            onChange={(e) => setIsCardio(e.target.checked)}
            className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
          />
          <span className="font-medium text-blue-800">I did Cardio</span>
        </label>

        {isCardio && (
          <div className="grid grid-cols-2 gap-4 mt-3 animate-fade-in">
            <div>
              <label
                htmlFor="cardio-time"
                className="block text-xs text-blue-600 mb-1"
              >
                Time (min)
              </label>
              <input
                id="cardio-time"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={cardioTime}
                onChange={(e) => setCardioTime(e.target.value)}
                placeholder="30"
                className="w-full p-2 border border-blue-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label
                htmlFor="cardio-distance"
                className="block text-xs text-blue-600 mb-1"
              >
                Distance (km)
              </label>
              <input
                id="cardio-distance"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={cardioDistance}
                onChange={(e) => setCardioDistance(e.target.value)}
                placeholder="5"
                className="w-full p-2 border border-blue-200 rounded-lg focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className={`w-full py-3 px-4 text-white font-bold rounded-xl shadow-lg transition-colors ${
          isSubmitting
            ? 'bg-gray-400 cursor-not-allowed'
            : 'bg-blue-600 hover:bg-blue-700'
        }`}
      >
        {isSubmitting
          ? 'Saving...'
          : initialData
            ? 'Update Workout'
            : 'Log Workout'}
      </button>
    </form>
  );
}
