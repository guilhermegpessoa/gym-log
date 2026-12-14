export type VideoPlatform = 'youtube' | 'tiktok' | 'other';

/** Added to the exercise name so searches lean towards technique videos. */
export const SEARCH_SUFFIX = 'execução';

const searchTerm = (exerciseName: string) =>
  encodeURIComponent(`${exerciseName.trim()} ${SEARCH_SUFFIX}`.trim());

export const youtubeSearchUrl = (exerciseName: string): string =>
  `https://www.youtube.com/results?search_query=${searchTerm(exerciseName)}`;

export const tiktokSearchUrl = (exerciseName: string): string =>
  `https://www.tiktok.com/search?q=${searchTerm(exerciseName)}`;

/**
 * Validates a pasted video link. Accepts http(s) links, and adds https://
 * when the scheme is missing ("youtu.be/abc"). Anything else (javascript:,
 * data:, plain words...) is rejected. Returns the normalized URL or null.
 */
export function normalizeVideoUrl(input: string): string | null {
  const text = input.trim();
  if (text === '' || /\s/.test(text)) return null;

  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(text);
  try {
    const url = new URL(hasScheme ? text : `https://${text}`);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (!url.hostname.includes('.')) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function detectPlatform(url: string): VideoPlatform {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host === 'youtu.be' || host.endsWith('youtube.com')) return 'youtube';
    if (host.endsWith('tiktok.com')) return 'tiktok';
  } catch {
    // fall through
  }
  return 'other';
}
