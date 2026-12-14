import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  detectPlatform,
  normalizeVideoUrl,
  tiktokSearchUrl,
  youtubeSearchUrl,
} from '../utils/video';

interface ExerciseVideoSheetProps {
  exerciseName: string;
  /** Link the user saved for this exercise, if any. */
  videoUrl?: string;
  /** Saves (string) or removes (null) the link. Resolves to true on success. */
  onSave: (url: string | null) => Promise<boolean>;
  onClose: () => void;
}

const iconProps = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

const YoutubeIcon = () => (
  <svg {...iconProps}>
    <rect x="2" y="5" width="20" height="14" rx="4" />
    <path d="M10 9l5 3-5 3z" />
  </svg>
);

const TiktokIcon = () => (
  <svg {...iconProps}>
    <path d="M9 18V5l11-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="17" cy="16" r="3" />
  </svg>
);

const VideoIcon = () => (
  <svg {...iconProps}>
    <circle cx="12" cy="12" r="9" />
    <path d="M10 8.5l6 3.5-6 3.5z" />
  </svg>
);

const actionClass =
  'flex h-12 w-full items-center gap-3 rounded-xl border border-line bg-surface-2 px-4 text-sm font-semibold text-ink transition hover:border-accent/50 active:scale-[0.98]';

function ExternalLink({
  href,
  icon,
  children,
  highlight = false,
}: {
  href: string;
  icon: ReactNode;
  children: ReactNode;
  highlight?: boolean;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={
        highlight
          ? 'flex h-12 w-full items-center gap-3 rounded-xl bg-accent px-4 text-sm font-bold text-accent-ink transition hover:bg-accent-hover active:scale-[0.98]'
          : actionClass
      }
    >
      {icon}
      {children}
    </a>
  );
}

export default function ExerciseVideoSheet({
  exerciseName,
  videoUrl,
  onSave,
  onClose,
}: ExerciseVideoSheetProps) {
  const [draft, setDraft] = useState(videoUrl ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Move focus into the sheet (without opening the keyboard) and close on Escape
  useEffect(() => {
    panelRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const normalized = normalizeVideoUrl(draft);
  const isInvalid = draft.trim() !== '' && normalized === null;
  const canSave = normalized !== null && normalized !== videoUrl && !isSaving;

  const platform = videoUrl ? detectPlatform(videoUrl) : null;
  const savedLabel =
    platform === 'youtube'
      ? 'Open saved video · YouTube'
      : platform === 'tiktok'
        ? 'Open saved video · TikTok'
        : 'Open saved video';

  const save = async (url: string | null) => {
    setIsSaving(true);
    await onSave(url);
    setIsSaving(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="video-sheet-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md animate-fade-in rounded-t-2xl border border-line bg-surface p-5 outline-none sm:rounded-2xl"
        style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Exercise videos
            </p>
            <h2
              id="video-sheet-title"
              className="mt-1 break-words text-lg font-bold text-ink"
            >
              {exerciseName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 -mt-1 rounded-lg px-3 py-2 text-xl leading-none text-muted transition-colors hover:text-ink"
          >
            ×
          </button>
        </div>

        <div className="space-y-2.5">
          {videoUrl && (
            <ExternalLink
              href={videoUrl}
              highlight
              icon={
                platform === 'youtube' ? (
                  <YoutubeIcon />
                ) : platform === 'tiktok' ? (
                  <TiktokIcon />
                ) : (
                  <VideoIcon />
                )
              }
            >
              {savedLabel}
            </ExternalLink>
          )}
          <ExternalLink
            href={youtubeSearchUrl(exerciseName)}
            icon={<YoutubeIcon />}
          >
            Search on YouTube
          </ExternalLink>
          <ExternalLink
            href={tiktokSearchUrl(exerciseName)}
            icon={<TiktokIcon />}
          >
            Search on TikTok
          </ExternalLink>
        </div>

        <div className="mt-5 border-t border-line pt-4">
          <label
            htmlFor="video-link"
            className="mb-2 block text-xs font-semibold uppercase tracking-wide text-muted"
          >
            {videoUrl ? 'Saved video link' : 'Save a video you liked'}
          </label>
          <input
            id="video-link"
            type="text"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Paste a YouTube, TikTok or other link"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-invalid={isInvalid}
            aria-describedby={isInvalid ? 'video-link-error' : undefined}
            className="h-12 w-full rounded-xl border border-line bg-surface-2 px-3 text-sm text-ink focus:border-accent focus:outline-none"
          />
          {isInvalid && (
            <p id="video-link-error" className="mt-1.5 text-xs text-red-400">
              Enter a valid link, like https://youtu.be/…
            </p>
          )}

          <div className="mt-3 flex gap-2.5">
            <button
              type="button"
              disabled={!canSave}
              onClick={() => normalized && save(normalized)}
              className={`h-12 flex-1 rounded-xl text-sm font-bold transition active:scale-[0.98] ${
                canSave
                  ? 'bg-accent text-accent-ink hover:bg-accent-hover'
                  : 'cursor-not-allowed bg-surface-2 text-faint'
              }`}
            >
              {isSaving ? 'Saving...' : 'Save link'}
            </button>
            {videoUrl && (
              <button
                type="button"
                disabled={isSaving}
                onClick={async () => {
                  await save(null);
                  setDraft('');
                }}
                className="h-12 rounded-xl px-4 text-sm font-semibold text-red-400 transition-colors hover:bg-red-500/10 disabled:opacity-50"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
