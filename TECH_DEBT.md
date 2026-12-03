# Tech Debt & Backlog

Items we decided to postpone on purpose. Revisit after the design work.

**Status legend:** `todo` · `in progress` · `done`

## Technical debt

| ID | Item | Status | Priority |
| --- | --- | --- | --- |
| TD-1 | Link worksheets to workout logs | todo | High |
| TD-2 | Store exercise weight as a number | todo | High |
| TD-3 | Extract stats calculations into pure, tested functions | todo | Medium |
| TD-4 | Database hardening | in progress | Low |

### TD-1 · Link worksheets to workout logs
Today a worksheet (`routines`) and a workout log (`activities`) are unrelated. The goal is to start a workout from a worksheet, record what was actually done (sets, reps, weight) and save it.

- The `activities.exercises` JSONB column already exists and is unused. It may be enough, or a dedicated table may be better. **Decision pending.**
- Open decisions: shape of the per-set data, whether free (worksheet-less) workouts stay supported, and whether muscle groups should be inferred from the worksheet.
- `ActivityLog` in `src/types.ts` already has an `exercises?: unknown` field to be typed here.

### TD-2 · Store exercise weight as a number
`ExerciseTemplate.weight` is a string, which blocks progression charts and personal records.

- Needs a migration of the existing `routines.exercises` JSON (strings like `"40"` to numbers).
- Export both tables to CSV before migrating (the free Supabase plan has no backups).
- Best done together with TD-1.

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
