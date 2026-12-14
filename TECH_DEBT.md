# Tech Debt & Backlog

Items we decided to postpone on purpose. Revisit after the design work.

**Status legend:** `todo` · `in progress` · `done`

## Technical debt

| ID | Item | Status | Priority |
| --- | --- | --- | --- |
| TD-1 | Link worksheets to workout logs | todo | High |
| TD-2 | Store exercise weight per set, as numbers | in progress | High |
| TD-3 | Extract stats calculations into pure, tested functions | todo | Medium |
| TD-4 | Database hardening | in progress | Low |

### TD-1 · Link worksheets to workout logs
Today a worksheet (`routines`) and a workout log (`activities`) are unrelated. The goal is to start a workout from a worksheet, record what was actually done (sets, reps, weight) and save it.

- The `activities.exercises` JSONB column already exists and is unused. It may be enough, or a dedicated table may be better. **Decision pending.**
- Open decisions: shape of the per-set data, whether free (worksheet-less) workouts stay supported, and whether muscle groups should be inferred from the worksheet.
- `ActivityLog` in `src/types.ts` already has an `exercises?: unknown` field to be typed here.

### TD-2 · Store exercise weight per set, as numbers
`ExerciseTemplate.weight` used to be free text, which blocks progression charts and personal records. Some worksheets use a different weight per set (`23-27-32`), so the decision was **one numeric weight per set**: `weights: (number | null)[]`.

- **Stage 1 (app):** the app reads both the new `weights` list and the legacy `weight` text (`src/utils/weights.ts`) and always saves `weights`. The worksheet form has a single weight field plus a "Different per set" mode.
- **Stage 2 (data):** a SQL migration converts the remaining legacy values and drops the old `weight` key. Run it only after Stage 1 is deployed, with a preview first and a CSV export of `routines` (the free Supabase plan has no backups).
- **After Stage 2:** remove the legacy `weight` field and `parseLegacyWeight` fallback.
- Best done together with TD-1, which will record the weights actually lifted in each workout.

### TD-3 · Extract stats calculations into pure, tested functions
The totals, breakdown and pace logic live inside `StatsDisplay`. Moving them to `src/utils/` allows unit tests with Vitest (the setup already exists, see `src/utils/format.test.ts`).

### TD-4 · Database hardening
- **Done:** index on `activities (user_id, date desc)` and two check constraints (cardio values non-negative; time/distance only when `is_cardio`). One legacy row had to be cleaned first. See `supabase/schema.sql`.
- **Remaining (optional):** minor RLS tidy-ups. The `routines` policy targets `public` instead of `authenticated`, and policies call `auth.uid()` directly instead of `(select auth.uid())`. Neither is a security problem today.

## Feature backlog

Depends on TD-1 and TD-2 where noted.

- Per-exercise history with last-time values shown during a workout (TD-1, TD-2)
- Personal records and progression charts (TD-1, TD-2)
- Rest timer between sets
- Weekly goal, streaks and a calendar heatmap
- Cardio improvements: type (treadmill, outdoor, bike) and a weekly km chart
- Offline support with a sync queue
- CSV export and duplicate worksheet
- Body measurements
- Exercise explanation videos (see below)

### Idea: exercise explanation videos
Associate a how-to video with each exercise. Suggested path, from simplest to most complex:

1. A "Search video" button that opens a YouTube search for the exercise name (no API key, no quota).
2. An optional `videoUrl` per exercise, saved inside the worksheet JSON, with a play button on the card that opens the embedded player on tap (lazy loaded).
3. Optional later: search through the YouTube Data API from a small serverless function and let the user pick one of a few results. The default quota is about 100 searches per day, so the chosen video id must be stored, never searched on every view.

An exercise database with GIFs/videos (e.g. ExerciseDB) is possible but the catalogue is in English and mapping Portuguese machine names to it would be manual work. Embedded players need internet (no offline), and some videos block embedding, so keep an external-link fallback.
