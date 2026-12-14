export interface ExerciseTemplate {
  id: string;
  name: string;
  sets: number;
  reps: string;
  /** One weight in kg per set (null = not set). */
  weights?: (number | null)[];
  /** Legacy free-text weight ("40", "23-27-32"); read-only, replaced by `weights`. */
  weight?: string;
}

export interface Routine {
  id: string;
  user_id: string;
  name: string;
  exercises: ExerciseTemplate[];
  is_archived?: boolean;
  archived_at?: string | null;
}

export type ActivityLog = {
  id: string;
  date: string; // YYYY-MM-DD
  activity_ids: string[]; // ['chest', 'triceps']
  is_cardio: boolean;
  cardio_time?: number;
  cardio_distance?: number;
  exercises_done?: unknown; // not used yet; will be typed when worksheets are linked to workout logs
};
