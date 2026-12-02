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