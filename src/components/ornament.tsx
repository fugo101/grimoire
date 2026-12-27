/** The star between two strokes that sits above a headline figure. */
export function Ornament({ className }: { className?: string }) {
  return (
    <svg viewBox="-46 -14 92 28" aria-hidden="true" className={className}>
      <path d="M-45 0H-16M16 0H45" className="stroke-foil" />
      <path
        d="M0-13Q2-2 10 0Q2 2 0 13Q-2 2-10 0Q-2-2 0-13Z"
        fill="currentColor"
      />
    </svg>
  );
}
