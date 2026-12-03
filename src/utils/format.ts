/**
 * Formats pace as m:ss per km.
 * minutes: total time in minutes (decimals allowed); km: total distance.
 */
export function formatPace(minutes: number, km: number): string {
  if (!(minutes > 0) || !(km > 0)) return '--:--';

  // Round to whole seconds first so we never get "5:60".
  const totalSeconds = Math.round((minutes / km) * 60);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;

  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Splits a duration in decimal minutes (how the database stores it) into
 * hours, minutes and seconds, rounded to the nearest second.
 */
export function splitDuration(minutes: number): {
  hours: number;
  min: number;
  sec: number;
} {
  const totalSeconds = Math.max(0, Math.round(minutes * 60));
  return {
    hours: Math.floor(totalSeconds / 3600),
    min: Math.floor((totalSeconds % 3600) / 60),
    sec: totalSeconds % 60,
  };
}

/**
 * Converts hours + minutes + seconds into decimal minutes for the database.
 * Rounded to 4 decimals (~0.003 s), which keeps stored values tidy and
 * still round-trips exactly through splitDuration.
 */
export function toDecimalMinutes(
  hours: number,
  min: number,
  sec: number,
): number {
  return Number(((hours * 3600 + min * 60 + sec) / 60).toFixed(4));
}

/**
 * Formats a duration given in decimal minutes as m:ss,
 * or h:mm:ss from one hour on.
 */
export function formatDuration(minutes: number): string {
  const totalSeconds = Math.max(0, Math.round(minutes * 60));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const ss = String(totalSeconds % 60).padStart(2, '0');

  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
