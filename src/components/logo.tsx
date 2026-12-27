/**
 * The mark: a ring, the orbit crossing it and the star between them. Drawn in
 * `currentColor`, and always beside or inside something that says "Grimoire",
 * so it is hidden from assistive technology. `public/icons/icon.svg` is the
 * same drawing on a solid tile.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="-20 -20 40 40" aria-hidden="true" className={className}>
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle r="16" />
        <ellipse rx="7" ry="21" transform="rotate(45)" />
      </g>
      <path
        d="M0-13Q2-2 10 0Q2 2 0 13Q-2 2-10 0Q-2-2 0-13Z"
        fill="currentColor"
      />
    </svg>
  );
}
