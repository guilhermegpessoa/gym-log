# Tech Debt & Backlog

Items we decided to postpone on purpose. Revisit after the design work.

**Status legend:** `todo` · `in progress` · `done`

## Technical debt

| ID | Item | Status | Priority |
| --- | --- | --- | --- |
| TD-1 | Link worksheets to workout logs | todo | High |
| TD-2 | Store exercise weight per set, as numbers | done | High |
| TD-3 | Extract stats calculations into pure, tested functions | todo | Medium |
| TD-4 | Database hardening | in progress | Low |

### TD-1 · Link worksheets to workout logs
Today a worksheet (`routines`) and a workout log (`activities`) are unrelated. The goal is to start a workout from a worksheet, record what was actually done (sets, reps, weight) and save it.

- The `activities.exercises` JSONB column already exists and is unused. It may be enough, or a dedicated table may be better. **Decision pending.**
- Open decisions: shape of the per-set data, whether free (worksheet-less) workouts stay supported, and whether muscle groups should be inferred from the worksheet.
- `ActivityLog` in `src/types.ts` already has an `exercises?: unknown` field to be typed here.

### TD-2 · Store exercise weight per set, as numbers
Done. Each exercise stores `weights: (number | null)[]`, one numeric weight per set (some worksheets use a different weight per set, e.g. 23-27-32). The legacy free-text `weight` was migrated with a SQL script and the fallback code was removed.

- **Cleanup pending:** drop the safety copy `routines_backup_20261213` after a few days of normal use (`drop table routines_backup_20261213;`).
- Unlocks TD-1 and the progression features, which record the weights actually lifted in each workout.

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
- CSV export (not needed for now)
- Body measurements

### Exercise explanation videos
**Implemented:** tapping an exercise name in a worksheet opens a sheet with a YouTube search, a TikTok search and a field to save a video link (`videoUrl` in the exercise JSON). The saved link opens directly.

**Still optional:** searching through the YouTube Data API from a small serverless function and letting the user pick one of a few results. The default quota is about 100 searches per day, so the chosen video id must be stored, never searched on every view. Also: reuse the sheet on the workout screen once TD-1 exists.
