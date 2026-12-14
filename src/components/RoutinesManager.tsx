import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { supabase } from '../supabase';
import { useFeedback } from '../feedback/FeedbackContext';
import type { Routine, ExerciseTemplate } from '../types';
import ExerciseVideoSheet from './ExerciseVideoSheet';
import {
  formatWeights,
  getWeights,
  hasVaryingWeights,
  parseWeight,
  resizeWeights,
} from '../utils/weights';

// An exercise as edited in the form: weights stay as text while typing
// ("6," is not a number yet) and are converted when saving.
interface DraftExercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
  weights: string[]; // one entry per set ('' = not set)
  videoUrl?: string; // kept as is so editing a worksheet never drops it
}

const toDraft = (ex: ExerciseTemplate, id: string = ex.id): DraftExercise => ({
  id,
  name: ex.name,
  sets: ex.sets,
  reps: ex.reps,
  weights: getWeights(ex).map((w) => (w === null ? '' : String(w))),
  videoUrl: ex.videoUrl,
});

// Accepts "40", "6.25" or "6,25" (comma keyboards) with up to 2 decimals
const WEIGHT_PATTERN = /^\d*[.,]?\d{0,2}$/;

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
  const [exercises, setExercises] = useState<DraftExercise[]>([]);
  // Exercises whose weight is edited set by set
  const [perSetIds, setPerSetIds] = useState<string[]>([]);
  const [lastAddedId, setLastAddedId] = useState<string | null>(null);
  // Exercise whose video sheet is open
  const [videoTarget, setVideoTarget] = useState<{
    routineId: string;
    exerciseId: string;
  } | null>(null);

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

  const blankExercise = (): DraftExercise => ({
    id: newId(),
    name: '',
    sets: 3,
    reps: '12',
    weights: ['', '', ''],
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

  const updateExercise = (
    id: string,
    change: (ex: DraftExercise) => DraftExercise,
  ) => {
    setExercises((prev) => prev.map((ex) => (ex.id === id ? change(ex) : ex)));
  };

  const handleTextChange = (id: string, field: 'name' | 'reps', value: string) => {
    updateExercise(id, (ex) => ({ ...ex, [field]: value }));
  };

  // Changing the number of sets keeps one weight per set
  const handleSetsChange = (id: string, sets: number) => {
    updateExercise(id, (ex) => ({
      ...ex,
      sets,
      weights: resizeWeights(ex.weights, sets, ''),
    }));
  };

  // Single mode writes the same weight on every set; per-set mode writes one
  const handleWeightChange = (id: string, index: number, text: string) => {
    if (!WEIGHT_PATTERN.test(text)) return;
    const perSet = perSetIds.includes(id);
    updateExercise(id, (ex) => ({
      ...ex,
      weights: perSet
        ? ex.weights.map((w, i) => (i === index ? text : w))
        : ex.weights.map(() => text),
    }));
  };

  const togglePerSet = async (ex: DraftExercise) => {
    if (!perSetIds.includes(ex.id)) {
      setPerSetIds((prev) => [...prev, ex.id]);
      return;
    }

    // Going back to a single weight overwrites the other sets
    if (hasVaryingWeights(ex.weights)) {
      const ok = await confirm(
        'Use the first set\'s weight for all sets? The other weights will be replaced.',
        { confirmLabel: 'Use first set' },
      );
      if (!ok) return;
    }
    setPerSetIds((prev) => prev.filter((id) => id !== ex.id));
    updateExercise(ex.id, (current) => ({
      ...current,
      weights: current.weights.map(() => current.weights[0] ?? ''),
    }));
  };

  const handleRemoveExercise = (id: string) => {
    setExercises(exercises.filter((ex) => ex.id !== id));
    setPerSetIds((prev) => prev.filter((exId) => exId !== id));
  };

  // Loads exercises into the form and opens per-set mode where weights differ
  const loadDrafts = (drafts: DraftExercise[]) => {
    setExercises(drafts);
    setPerSetIds(
      drafts.filter((d) => hasVaryingWeights(d.weights)).map((d) => d.id),
    );
  };

  const resetForm = () => {
    setIsEditing(false);
    setCurrentRoutineId(null);
    setRoutineName('');
    setExercises([]);
    setPerSetIds([]);
    setLastAddedId(null);
  };

  const handleSaveRoutine = async () => {
    const name = routineName.trim();
    if (!name) {
      toast("Please name your worksheet (e.g., 'Monday').", 'error');
      return;
    }

    // Drop empty rows, make sure sets is at least 1 and store one numeric
    // weight per set (the legacy `weight` text is not written anymore)
    const cleaned: ExerciseTemplate[] = exercises
      .map((ex) => {
        const sets = Math.max(1, ex.sets || 1);
        return {
          id: ex.id,
          name: ex.name.trim(),
          sets,
          reps: ex.reps,
          weights: resizeWeights(ex.weights, sets, '').map(parseWeight),
          ...(ex.videoUrl ? { videoUrl: ex.videoUrl } : {}),
        };
      })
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
    loadDrafts((routine.exercises || []).map((ex) => toDraft(ex)));
    setCurrentRoutineId(routine.id);
    setIsEditing(true);
  };

  // Saves (or removes) the video link of one exercise without opening the
  // edit form. Returns true when the change was stored.
  const saveVideoUrl = async (
    routineId: string,
    exerciseId: string,
    url: string | null,
  ): Promise<boolean> => {
    const routine = routines.find((r) => r.id === routineId);
    if (!routine) return false;

    const updated = (routine.exercises ?? []).map((ex) => {
      if (ex.id !== exerciseId) return ex;
      const next: ExerciseTemplate = { ...ex };
      if (url) next.videoUrl = url;
      else delete next.videoUrl;
      return next;
    });

    const { data, error } = await supabase
      .from('routines')
      .update({ exercises: updated })
      .eq('id', routineId)
      .select('id');

    if (error || !data || data.length === 0) {
      console.error('Error saving video link:', error);
      toast(errorMessage(error, 'Could not save the video link.'), 'error');
      return false;
    }

    toast(url ? 'Video link saved.' : 'Video link removed.', 'success');
    await fetchRoutines();
    return true;
  };

  // Opens the create form pre-filled with a copy; nothing is saved until
  // the user taps Save.
  const duplicateRoutine = (routine: Routine) => {
    setRoutineName(`${routine.name} (copy)`);
    loadDrafts((routine.exercises ?? []).map((ex) => toDraft(ex, newId())));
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

  // The exercise shown in the video sheet (read from the latest loaded data)
  const sheetExercise = videoTarget
    ? routines
        .find((r) => r.id === videoTarget.routineId)
        ?.exercises?.find((ex) => ex.id === videoTarget.exerciseId)
    : undefined;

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
                        <button
                          type="button"
                          onClick={() =>
                            setVideoTarget({
                              routineId: routine.id,
                              exerciseId: ex.id,
                            })
                          }
                          aria-label={`Videos for ${ex.name}`}
                          className={`min-w-0 flex-1 break-words text-left underline decoration-faint decoration-dotted underline-offset-4 transition-colors hover:text-accent ${
                            ex.videoUrl ? 'text-accent' : ''
                          }`}
                        >
                          {ex.name}
                        </button>
                        <span className="shrink-0 whitespace-nowrap pt-0.5 font-mono text-xs tabular-nums text-faint">
                          {ex.sets}x{ex.reps}
                          <span className="mx-1.5">|</span>
                          <span className="inline-block min-w-[3.5rem] text-right">
                            {formatWeights(getWeights(ex))}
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

        {sheetExercise && videoTarget && (
          <ExerciseVideoSheet
            key={`${videoTarget.exerciseId}-${sheetExercise.videoUrl ?? ''}`}
            exerciseName={sheetExercise.name}
            videoUrl={sheetExercise.videoUrl}
            onSave={(url) =>
              saveVideoUrl(videoTarget.routineId, videoTarget.exerciseId, url)
            }
            onClose={() => setVideoTarget(null)}
          />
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
                  handleTextChange(ex.id, 'name', e.target.value)
                }
                className="h-12 w-full rounded-lg border border-line bg-surface-2 px-3 text-ink focus:border-accent focus:outline-none"
              />

              <div className="mt-3 grid grid-cols-2 gap-2">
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
                      handleSetsChange(ex.id, parseInt(e.target.value) || 0)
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
                      handleTextChange(ex.id, 'reps', e.target.value)
                    }
                    className={fieldInput}
                  />
                </div>
              </div>

              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between">
                  <span className={fieldLabel + ' !mb-0'}>
                    {perSetIds.includes(ex.id)
                      ? 'Weight per set (kg)'
                      : 'Weight (kg)'}
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePerSet(ex)}
                    className="-mr-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-accent transition-colors hover:bg-accent/10"
                  >
                    {perSetIds.includes(ex.id)
                      ? 'Same for all sets'
                      : 'Different per set'}
                  </button>
                </div>

                {perSetIds.includes(ex.id) ? (
                  <div className="grid grid-cols-3 gap-2">
                    {ex.weights.map((weight, setIndex) => (
                      <div key={setIndex}>
                        <label
                          htmlFor={`weight-${ex.id}-${setIndex}`}
                          className="mb-1 block text-center text-[10px] font-semibold uppercase tracking-wide text-faint"
                        >
                          Set {setIndex + 1}
                        </label>
                        <input
                          id={`weight-${ex.id}-${setIndex}`}
                          type="text"
                          inputMode="decimal"
                          placeholder="—"
                          value={weight}
                          onChange={(e) =>
                            handleWeightChange(ex.id, setIndex, e.target.value)
                          }
                          className={fieldInput}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <input
                    id={`weight-${ex.id}`}
                    type="text"
                    inputMode="decimal"
                    aria-label="Weight in kg"
                    placeholder="—"
                    value={ex.weights[0] ?? ''}
                    onChange={(e) =>
                      handleWeightChange(ex.id, 0, e.target.value)
                    }
                    className={fieldInput}
                  />
                )}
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
