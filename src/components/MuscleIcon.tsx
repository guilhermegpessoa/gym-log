// Simple body pictograms: the silhouette is dimmed and the trained region
// is drawn on top in the current text color. Front view for abs, biceps,
// chest, shoulders and legs; back view (with a spine line) for back,
// triceps and glutes.

const BACK_VIEW = new Set(['back', 'triceps', 'glutes']);

function Highlight({ id }: { id: string }) {
  switch (id) {
    case 'chest':
      return (
        <>
          <path d="M13 11.2 H19.2 V17.4 Q15.5 19.4 12.6 16.4 Z" stroke="none" />
          <path d="M27 11.2 H20.8 V17.4 Q24.5 19.4 27.4 16.4 Z" stroke="none" />
        </>
      );
    case 'abs':
      return <rect x="16.5" y="19.5" width="7" height="8" rx="1.5" stroke="none" />;
    case 'shoulders':
      return (
        <>
          <circle cx="11" cy="11.5" r="3.4" stroke="none" />
          <circle cx="29" cy="11.5" r="3.4" stroke="none" />
        </>
      );
    case 'biceps':
    case 'triceps':
      return (
        <>
          <path d="M9 12.5 L7.9 18" strokeWidth="4.4" fill="none" />
          <path d="M31 12.5 L32.1 18" strokeWidth="4.4" fill="none" />
        </>
      );
    case 'legs':
      return (
        <>
          <path d="M16.5 26 L15.5 37" strokeWidth="5.5" fill="none" />
          <path d="M23.5 26 L24.5 37" strokeWidth="5.5" fill="none" />
        </>
      );
    case 'back':
      return <path d="M13 11.2 H27 L24.8 21.5 H15.2 Z" stroke="none" />;
    case 'glutes':
      return (
        <>
          <circle cx="17" cy="26.5" r="3.6" stroke="none" />
          <circle cx="23" cy="26.5" r="3.6" stroke="none" />
        </>
      );
    default:
      return null;
  }
}

export default function MuscleIcon({
  id,
  className,
}: {
  id: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={className}
      fill="currentColor"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Silhouette */}
      <g opacity="0.3">
        <circle cx="20" cy="5" r="3.5" stroke="none" />
        <path
          d="M11 10.5 Q11 9.5 13 9.5 H27 Q29 9.5 29 10.5 L26.5 25.5 H13.5 Z"
          stroke="none"
        />
        <path d="M9 12 L6.5 24" strokeWidth="4" fill="none" />
        <path d="M31 12 L33.5 24" strokeWidth="4" fill="none" />
        <path d="M16.5 26 L15.5 37" strokeWidth="5.5" fill="none" />
        <path d="M23.5 26 L24.5 37" strokeWidth="5.5" fill="none" />
      </g>

      {BACK_VIEW.has(id) && (
        <path d="M20 11 V24.5" strokeWidth="0.9" fill="none" opacity="0.55" />
      )}

      {/* Trained region (filled shapes and thick strokes) */}
      <g>
        <Highlight id={id} />
      </g>
    </svg>
  );
}
