import { useEffect, useRef, useState } from "react";

/**
 * Keeps the left column in view beside a long ranking, but only if all of it
 * fits the window: a pinned column taller than the screen has a bottom nobody
 * can reach.
 *
 * The column is two grid items, since on a phone (and so in the document) the
 * ranking comes between them. To move as one, each needs the other's height:
 * the first keeps room below it for the second, the second starts and sticks
 * that far down. `null` while nothing is pinned.
 */
export function usePinnedColumn(enabled: boolean) {
  const summaryRef = useRef<HTMLElement>(null);
  const restRef = useRef<HTMLDivElement>(null);
  const [heights, setHeights] = useState<{
    summary: number;
    rest: number;
  } | null>(null);

  useEffect(() => {
    const first = summaryRef.current;
    const second = restRef.current;
    if (!enabled || !first || !second) return;
    const measure = () => {
      const rem = parseFloat(getComputedStyle(document.body).fontSize);
      const summary = first.offsetHeight;
      const rest = second.offsetHeight;
      // Both, the gap between them and a margin above and below.
      const fits = summary + rest + 3.5 * rem <= window.innerHeight;
      const beside = window.matchMedia("(min-width: 62rem)").matches;
      setHeights(fits && beside ? { summary, rest } : null);
    };
    // Also calls back once as soon as it starts observing.
    const observer = new ResizeObserver(measure);
    observer.observe(first);
    observer.observe(second);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [enabled]);

  return { summaryRef, restRef, pinned: enabled ? heights : null };
}
