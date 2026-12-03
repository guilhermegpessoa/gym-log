import { useCallback, useEffect, useState, type ReactNode } from 'react';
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

const sectionLabel =
  'block text-xs font-semibold uppercase tracking-wide text-muted';

const fieldLabel =
  'mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted';

const fieldInput =
  'h-12 w-full min-w-0 rounded-lg border border-line bg-surface-2 px-2 text-center tabular-nums text-ink focus:border-accent focus:outline-none';

const segmentClass = (active: boolean) =>
  `rounded-lg py-2.5 text-sm font-semibold transition-colors ${
    active ? 'bg-surface text-accent' : 'text-muted hover:text-ink'
  }`;

function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line px-6 py-10 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-surface-2 text-accent">
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-bold text-ink">{title}</h3>
      <p className="mt-1 max-w-xs text-sm text-muted">{description}</p>
      {action && <div className="mt-5 w-full max-w-xs">{action}</div>}
    </div>
  );
}

const iconProps = {
  width: 28,
  height: 28,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

const ClipboardIcon = () => (
  <svg {...iconProps}>
    <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
    <rect x="9" y="3" width="6" height="4" rx="1" />
    <path d="M9 12h6M9 16h6" />
  </svg>
);

const ArchiveIcon = () => (
  <svg {...iconProps}>
    <rect x="3" y="4" width="18" height="5" rx="1" />
    <path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9" />
    <path d="M10 13h4" />
  </svg>
);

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
  const [lastAddedId, setLastAddedId] = useState<string | null>(null);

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

  const blankExercise = (): ExerciseTemplate => ({
    id: newId(),
    name: '',
    sets: 3,
    reps: '12',
    weight: '',
  });

  const handleAddExercise = () => {
    const exercise = blankExercise();
    setExercises([...exercises, exercise]);
    setLastAddedId(exercise.id); // its name field gets focus
  };

  // New worksheets start with one empty exercise row
  const startCreating = () => {
    setExercises([blankExercise()]);
    setIsEditing(true);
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
    setLastAddedId(null);
  };

  const handleSaveRoutine = async () => {
    const name = routineName.trim();
    if (!name) {
      toast("Please name your worksheet (e.g., 'Monday').", 'error');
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

  // Opens the create form pre-filled with a copy; nothing is saved until
  // the user taps Save.
  const duplicateRoutine = (routine: Routine) => {
    setRoutineName(`${routine.name} (copy)`);
    setExercises((routine.exercises ?? []).map((ex) => ({ ...ex, id: newId() })));
    setCurrentRoutineId(null); // it is a new worksheet
    setLastAddedId(null);
    setViewArchived(false); // the saved copy will be active
    setIsEditing(true);
    toast('Copy ready. Adjust it and tap Save.', 'info');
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
      <div role="status" aria-busy="true" className="space-y-4">
        <span className="sr-only">Loading worksheets...</span>
        {[0, 1].map((i) => (
          <div
            key={i}
            className="animate-pulse rounded-2xl border border-line bg-surface p-4"
          >
            <div className="h-5 w-1/3 rounded bg-surface-2" />
            <div className="mt-4 space-y-3">
              <div className="h-4 rounded bg-surface-2" />
              <div className="h-4 w-5/6 rounded bg-surface-2" />
              <div className="h-4 w-2/3 rounded bg-surface-2" />
            </div>
          </div>
        ))}
      </div>
    );

  const activeCount = routines.filter((r) => !r.is_archived).length;
  const archivedCount = routines.length - activeCount;

  // Filter routines based on the view state
  const displayedRoutines = routines.filter((r) =>
    viewArchived ? r.is_archived : !r.is_archived,
  );

  // VIEW MODE
  if (!isEditing) {
    return (
      <div className="space-y-5 animate-fade-in pb-8">
        {loadError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300"
          >
            <span>Could not load worksheets: {loadError}</span>
            <button
              type="button"
              onClick={retryLoad}
              className="shrink-0 font-bold underline"
            >
              Try again
            </button>
          </div>
        )}

        <div
          role="group"
          aria-label="Worksheet filter"
          className="grid grid-cols-2 rounded-xl bg-surface-2 p-1"
        >
          <button
            type="button"
            aria-pressed={!viewArchived}
            onClick={() => setViewArchived(false)}
            className={segmentClass(!viewArchived)}
          >
            Active ({activeCount})
          </button>
          <button
            type="button"
            aria-pressed={viewArchived}
            onClick={() => setViewArchived(true)}
            className={segmentClass(viewArchived)}
          >
            Archived ({archivedCount})
          </button>
        </div>

        {!viewArchived && displayedRoutines.length > 0 && (
          <button
            type="button"
            onClick={startCreating}
            className="h-12 w-full rounded-xl bg-accent font-bold text-accent-ink transition-colors hover:bg-accent-hover"
          >
            + New Worksheet
          </button>
        )}

        {displayedRoutines.length === 0 ? (
          viewArchived ? (
            <EmptyState
              icon={<ArchiveIcon />}
              title="Nothing archived"
              description="Worksheets you archive will show up here, ready to be restored."
            />
          ) : (
            <EmptyState
              icon={<ClipboardIcon />}
              title="No worksheets yet"
              description="Plan your exercises, sets and reps once and keep them handy at the gym."
              action={
                <button
                  type="button"
                  onClick={startCreating}
                  className="h-12 w-full rounded-xl bg-accent font-bold text-accent-ink transition-colors hover:bg-accent-hover"
                >
                  Create your first worksheet
                </button>
              }
            />
          )
        ) : (
          <div className="space-y-4">
            {displayedRoutines.map((routine) => {
              const count = routine.exercises?.length ?? 0;

              return (
                <article
                  key={routine.id}
                  className={`rounded-2xl border border-line bg-surface p-4 ${
                    routine.is_archived ? 'opacity-75' : ''
                  }`}
                >
                  <header className="flex items-start justify-between gap-3">
                    <h3 className="min-w-0 break-words text-lg font-bold text-ink">
                      {routine.name}
                    </h3>
                    <span className="shrink-0 pt-1.5 text-xs text-muted">
                      {count} {count === 1 ? 'exercise' : 'exercises'}
                    </span>
                  </header>

                  {routine.is_archived && (
                    <span className="mt-1 inline-block rounded-full bg-surface-2 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted">
                      Archived
                      {routine.archived_at
                        ? ` on ${new Date(routine.archived_at).toLocaleDateString()}`
                        : ''}
                    </span>
                  )}

                  <div className="mt-3 divide-y divide-line/50 text-sm text-muted">
                    {routine.exercises?.map((ex) => (
                      <div
                        key={ex.id}
                        className="flex items-start justify-between gap-3 py-2.5"
                      >
                        {/* min-w-0 lets the name shrink and wrap instead of overflowing */}
                        <span className="min-w-0 flex-1 break-words">
                          {ex.name}
                        </span>
                        <span className="shrink-0 whitespace-nowrap pt-0.5 font-mono text-xs tabular-nums text-faint">
                          {ex.sets}x{ex.reps}
                          <span className="mx-1.5">|</span>
                          <span className="inline-block min-w-[3.5rem] text-right">
                            {ex.weight ? `${ex.weight}kg` : '—'}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Delete is kept apart from the other actions to avoid mis-taps */}
                  <div className="mt-2 flex items-center justify-between border-t border-line pt-3">
                    <div className="-ml-2 flex flex-wrap gap-1">
                      {!routine.is_archived && (
                        <button
                          type="button"
                          onClick={() => editRoutine(routine)}
                          className="rounded-lg px-3 py-2.5 text-sm font-semibold text-accent transition-colors hover:bg-accent/10"
                        >
                          Edit
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => duplicateRoutine(routine)}
                        className="rounded-lg px-3 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-2"
                      >
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleArchiveRoutine(routine)}
                        className="rounded-lg px-3 py-2.5 text-sm font-semibold text-orange-400 transition-colors hover:bg-orange-500/10"
                      >
                        {routine.is_archived ? 'Unarchive' : 'Archive'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteRoutine(routine)}
                      className="-mr-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-red-400 transition-colors hover:bg-red-500/10"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // EDIT/CREATE MODE
  return (
    <div className="space-y-6 animate-fade-in pb-8">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-ink">
          {currentRoutineId ? 'Edit' : 'New'} Worksheet
        </h2>
        <button
          type="button"
          onClick={resetForm}
          disabled={isSaving}
          className="-mr-3 rounded-lg px-3 py-2 text-sm font-semibold text-muted transition-colors hover:text-ink disabled:opacity-50"
        >
          Cancel
        </button>
      </div>

      <div>
        <label htmlFor="worksheet-name" className={`${sectionLabel} mb-2`}>
          Worksheet name
        </label>
        <input
          id="worksheet-name"
          type="text"
          autoFocus={!currentRoutineId}
          placeholder="e.g., Monday"
          value={routineName}
          onChange={(e) => setRoutineName(e.target.value)}
          className="h-12 w-full rounded-xl border border-line bg-surface-2 px-3 text-ink focus:border-accent focus:outline-none"
        />
      </div>

      <div>
        <span className={`${sectionLabel} mb-2`}>Exercises</span>

        <div className="space-y-3">
          {exercises.map((ex, index) => (
            <div
              key={ex.id}
              className="rounded-xl border border-line bg-surface p-3"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-faint">
                  Exercise {index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveExercise(ex.id)}
                  className="-mr-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-400 transition-colors hover:bg-red-500/10"
                >
                  Remove
                </button>
              </div>

              <input
                type="text"
                aria-label={`Exercise ${index + 1} name`}
                autoFocus={ex.id === lastAddedId}
                placeholder="Name (e.g., Leg Extension)"
                value={ex.name}
                onChange={(e) =>
                  handleExerciseChange(ex.id, 'name', e.target.value)
                }
                className="h-12 w-full rounded-lg border border-line bg-surface-2 px-3 text-ink focus:border-accent focus:outline-none"
              />

              <div className="mt-3 grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor={`sets-${ex.id}`} className={fieldLabel}>
                    Sets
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
                    className={fieldInput}
                  />
                </div>
                <div>
                  <label htmlFor={`reps-${ex.id}`} className={fieldLabel}>
                    Reps
                  </label>
                  <input
                    id={`reps-${ex.id}`}
                    type="text"
                    value={ex.reps}
                    onChange={(e) =>
                      handleExerciseChange(ex.id, 'reps', e.target.value)
                    }
                    className={fieldInput}
                  />
                </div>
                <div>
                  <label htmlFor={`weight-${ex.id}`} className={fieldLabel}>
                    Weight (kg)
                  </label>
                  <input
                    id={`weight-${ex.id}`}
                    type="text"
                    inputMode="decimal"
                    placeholder="—"
                    value={ex.weight}
                    onChange={(e) =>
                      handleExerciseChange(ex.id, 'weight', e.target.value)
                    }
                    className={fieldInput}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={handleAddExercise}
          className="mt-3 h-12 w-full rounded-xl border-2 border-dashed border-line font-semibold text-accent transition-colors hover:border-accent/50 hover:bg-accent/10"
        >
          + Add Exercise
        </button>
      </div>

      {/* Save button stays visible above the bottom navigation */}
      <div className="sticky bottom-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom))] z-20 -mx-4 bg-gradient-to-t from-app from-60% to-transparent px-4 pb-3 pt-6">
        <button
          type="button"
          onClick={handleSaveRoutine}
          disabled={isSaving}
          className={`h-14 w-full rounded-xl text-base font-bold transition-colors ${
            isSaving
              ? 'cursor-not-allowed bg-surface-2 text-faint'
              : 'bg-accent text-accent-ink hover:bg-accent-hover'
          }`}
        >
          {isSaving ? 'Saving...' : 'Save Worksheet'}
        </button>
      </div>
    </div>
  );
}
