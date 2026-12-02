import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { useFeedback } from '../feedback/FeedbackContext';
import type { Routine, ExerciseTemplate } from '../types';

// crypto.randomUUID only exists in secure contexts (https / localhost), so
// fall back for testing the dev server from a phone over http://<lan-ip>.
const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2, 11);

const errorMessage = (err: unknown, fallback: string) =>
  typeof err === 'object' &&
  err !== null &&
  'message' in err &&
  typeof err.message === 'string'
    ? err.message
    : fallback;

export default function RoutinesManager() {
  const { toast, confirm } = useFeedback();

  const [routines, setRoutines] = useState<Routine[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [viewArchived, setViewArchived] = useState(false);

  // Form State
  const [isEditing, setIsEditing] = useState(false);
  const [currentRoutineId, setCurrentRoutineId] = useState<string | null>(null);
  const [routineName, setRoutineName] = useState('');
  const [exercises, setExercises] = useState<ExerciseTemplate[]>([]);

  const fetchRoutines = useCallback(async () => {
    const { data, error } = await supabase
      .from('routines')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching routines:', error);
      setLoadError(error.message);
    } else {
      setRoutines(data as Routine[]);
      setLoadError(null);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchRoutines();
  }, [fetchRoutines]);

  const retryLoad = () => {
    setIsLoading(true);
    fetchRoutines();
  };

  const handleAddExercise = () => {
    setExercises([
      ...exercises,
      {
        id: newId(),
        name: '',
        sets: 3,
        reps: '12',
        weight: '',
      },
    ]);
  };

  const handleExerciseChange = (
    id: string,
    field: keyof ExerciseTemplate,
    value: string | number,
  ) => {
    setExercises(
      exercises.map((ex) => (ex.id === id ? { ...ex, [field]: value } : ex)),
    );
  };

  const handleRemoveExercise = (id: string) => {
    setExercises(exercises.filter((ex) => ex.id !== id));
  };

  const resetForm = () => {
    setIsEditing(false);
    setCurrentRoutineId(null);
    setRoutineName('');
    setExercises([]);
  };

  const handleSaveRoutine = async () => {
    const name = routineName.trim();
    if (!name) {
      toast("Please name your worksheet (e.g., 'Segunda').", 'error');
      return;
    }

    // Drop empty rows and make sure sets is at least 1
    const cleaned = exercises
      .map((ex) => ({
        ...ex,
        name: ex.name.trim(),
        sets: Math.max(1, ex.sets || 1),
      }))
      .filter((ex) => ex.name);

    if (cleaned.length === 0) {
      toast('Add at least one exercise with a name.', 'error');
      return;
    }

    setIsSaving(true);
    try {
      if (currentRoutineId) {
        const { data, error } = await supabase
          .from('routines')
          .update({ name, exercises: cleaned })
          .eq('id', currentRoutineId)
          .select('id');
        if (error) throw error;
        // With RLS, a blocked update returns no error but also no rows
        if (!data || data.length === 0) {
          throw new Error('Nothing was updated. Please try again.');
        }
      } else {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();
        if (userError || !user) {
          throw userError ?? new Error('You are not signed in.');
        }

        const { error } = await supabase
          .from('routines')
          .insert([{ name, exercises: cleaned, user_id: user.id }]);
        if (error) throw error;
      }

      // Only reset the form after the save really worked
      toast('Worksheet saved.', 'success');
      resetForm();
      await fetchRoutines();
    } catch (err) {
      console.error('Error saving routine:', err);
      toast(errorMessage(err, 'Could not save the worksheet.'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const editRoutine = (routine: Routine) => {
    setRoutineName(routine.name);
    setExercises(routine.exercises || []);
    setCurrentRoutineId(routine.id);
    setIsEditing(true);
  };

  const toggleArchiveRoutine = async (routine: Routine) => {
    const isArchiving = !routine.is_archived;

    const ok = await confirm(
      isArchiving
        ? `Archive "${routine.name}"? It will be hidden from the active list.`
        : `Unarchive "${routine.name}"?`,
      { confirmLabel: isArchiving ? 'Archive' : 'Unarchive' },
    );
    if (!ok) return;

    const { data, error } = await supabase
      .from('routines')
      .update({
        is_archived: isArchiving,
        archived_at: isArchiving ? new Date().toISOString() : null,
      })
      .eq('id', routine.id)
      .select('id');

    if (error || !data || data.length === 0) {
      console.error('Error archiving routine:', error);
      toast(errorMessage(error, 'Could not update the worksheet.'), 'error');
      return;
    }

    toast(isArchiving ? 'Worksheet archived.' : 'Worksheet restored.', 'success');
    await fetchRoutines();
  };

  const deleteRoutine = async (routine: Routine) => {
    const ok = await confirm(
      `Delete "${routine.name}" permanently? This cannot be undone.`,
      { confirmLabel: 'Delete', destructive: true },
    );
    if (!ok) return;

    const { data, error } = await supabase
      .from('routines')
      .delete()
      .eq('id', routine.id)
      .select('id');

    if (error || !data || data.length === 0) {
      console.error('Error deleting routine:', error);
      toast(errorMessage(error, 'Could not delete the worksheet.'), 'error');
      return;
    }

    toast('Worksheet deleted.', 'success');
    await fetchRoutines();
  };

  if (isLoading)
    return (
      <div className="text-center p-4 text-gray-500">Loading Worksheets...</div>
    );

  // Filter routines based on the view state
  const displayedRoutines = routines.filter((r) =>
    viewArchived ? r.is_archived : !r.is_archived,
  );

  // VIEW MODE
  if (!isEditing) {
    return (
      <div className="space-y-6 animate-fade-in pb-8">
        {loadError && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3 flex items-center justify-between gap-3"
          >
            <span>Could not load worksheets: {loadError}</span>
            <button
              type="button"
              onClick={retryLoad}
              className="font-bold underline shrink-0"
            >
              Try again
            </button>
          </div>
        )}

        <div className="flex bg-gray-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setViewArchived(false)}
            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-colors ${!viewArchived ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Active
          </button>
          <button
            type="button"
            onClick={() => setViewArchived(true)}
            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-colors ${viewArchived ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Archived
          </button>
        </div>

        {!viewArchived && (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="w-full py-3 bg-blue-600 text-white font-bold rounded-xl shadow-md hover:bg-blue-700"
          >
            + Create New Worksheet
          </button>
        )}

        <div className="space-y-4">
          {displayedRoutines.map((routine) => (
            <div
              key={routine.id}
              className={`bg-white p-4 rounded-xl border shadow-sm ${routine.is_archived ? 'border-gray-300 opacity-80' : 'border-gray-200'}`}
            >
              <h3 className="font-bold text-lg text-gray-800 flex items-center flex-wrap gap-2 mb-3">
                {routine.name}
                {routine.is_archived && (
                  <span className="text-[10px] bg-gray-200 text-gray-600 px-2 py-1 rounded-full uppercase tracking-wider">
                    Archived
                    {routine.archived_at
                      ? ` on ${new Date(routine.archived_at).toLocaleDateString()}`
                      : ''}
                  </span>
                )}
              </h3>

              <div className="text-sm text-gray-600 space-y-1">
                {routine.exercises?.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex justify-between gap-3 border-b border-gray-50 py-1"
                  >
                    <span>{ex.name}</span>
                    <span className="font-mono text-xs text-gray-400 shrink-0">
                      {ex.sets}x{ex.reps}
                      {ex.weight ? ` | ${ex.weight}kg` : ''}
                    </span>
                  </div>
                ))}
              </div>

              {/* Delete is kept apart from the other actions to avoid mis-taps */}
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                <div className="flex gap-1">
                  {!routine.is_archived && (
                    <button
                      type="button"
                      onClick={() => editRoutine(routine)}
                      className="px-3 py-2 text-blue-600 font-medium text-sm rounded-lg hover:bg-blue-50"
                    >
                      Edit
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleArchiveRoutine(routine)}
                    className="px-3 py-2 text-orange-600 font-medium text-sm rounded-lg hover:bg-orange-50"
                  >
                    {routine.is_archived ? 'Unarchive' : 'Archive'}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => deleteRoutine(routine)}
                  className="px-3 py-2 text-red-600 font-medium text-sm rounded-lg hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}

          {displayedRoutines.length === 0 && (
            <p className="text-center text-gray-400 py-8">
              {viewArchived
                ? 'No archived worksheets.'
                : 'No active worksheets created yet.'}
            </p>
          )}
        </div>
      </div>
    );
  }

  // EDIT/CREATE MODE
  return (
    <div className="space-y-6 animate-fade-in pb-8">
      <div className="flex justify-between items-center">
        <h2 className="font-bold text-xl">
          {currentRoutineId ? 'Edit' : 'New'} Worksheet
        </h2>
        <button
          type="button"
          onClick={resetForm}
          disabled={isSaving}
          className="text-gray-500 font-bold hover:text-gray-800 disabled:opacity-50"
        >
          Cancel
        </button>
      </div>

      <div>
        <label
          htmlFor="worksheet-name"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Worksheet Name
        </label>
        <input
          id="worksheet-name"
          type="text"
          placeholder="e.g., Segunda"
          value={routineName}
          onChange={(e) => setRoutineName(e.target.value)}
          className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
        />
      </div>

      <div className="space-y-3">
        <span className="block text-sm font-medium text-gray-700">
          Exercises
        </span>

        {exercises.map((ex, index) => (
          <div
            key={ex.id}
            className="bg-gray-50 p-3 rounded-lg border border-gray-200"
          >
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs font-bold text-gray-400">
                EXERCISE {index + 1}
              </span>
              <button
                type="button"
                onClick={() => handleRemoveExercise(ex.id)}
                className="px-2 py-1 text-red-500 text-xs font-bold rounded hover:bg-red-50"
              >
                Remove
              </button>
            </div>

            <input
              type="text"
              aria-label={`Exercise ${index + 1} name`}
              placeholder="Name (e.g., Banco Extensor)"
              value={ex.name}
              onChange={(e) =>
                handleExerciseChange(ex.id, 'name', e.target.value)
              }
              className="w-full p-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-blue-500 mb-2"
            />

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label
                  htmlFor={`sets-${ex.id}`}
                  className="text-[10px] text-gray-500 uppercase font-bold"
                >
                  Série
                </label>
                <input
                  id={`sets-${ex.id}`}
                  type="number"
                  inputMode="numeric"
                  min="1"
                  value={ex.sets}
                  onChange={(e) =>
                    handleExerciseChange(
                      ex.id,
                      'sets',
                      parseInt(e.target.value) || 0,
                    )
                  }
                  className="w-full p-2 text-sm border border-gray-300 rounded focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor={`reps-${ex.id}`}
                  className="text-[10px] text-gray-500 uppercase font-bold"
                >
                  Repetição
                </label>
                <input
                  id={`reps-${ex.id}`}
                  type="text"
                  value={ex.reps}
                  onChange={(e) =>
                    handleExerciseChange(ex.id, 'reps', e.target.value)
                  }
                  className="w-full p-2 text-sm border border-gray-300 rounded focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor={`weight-${ex.id}`}
                  className="text-[10px] text-gray-500 uppercase font-bold"
                >
                  Carga (kg)
                </label>
                <input
                  id={`weight-${ex.id}`}
                  type="text"
                  inputMode="decimal"
                  value={ex.weight}
                  onChange={(e) =>
                    handleExerciseChange(ex.id, 'weight', e.target.value)
                  }
                  className="w-full p-2 text-sm border border-gray-300 rounded focus:outline-none"
                />
              </div>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={handleAddExercise}
          className="w-full py-2 mt-2 bg-blue-50 text-blue-600 font-bold rounded-lg border border-blue-100 hover:bg-blue-100 transition-colors"
        >
          + Add Exercise
        </button>
      </div>

      <button
        type="button"
        onClick={handleSaveRoutine}
        disabled={isSaving}
        className={`w-full py-3 text-white font-bold rounded-xl shadow-md transition-colors ${
          isSaving
            ? 'bg-gray-400 cursor-not-allowed'
            : 'bg-green-600 hover:bg-green-700'
        }`}
      >
        {isSaving ? 'Saving...' : 'Save Worksheet'}
      </button>
    </div>
  );
}
