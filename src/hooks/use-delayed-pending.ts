import { useEffect, useState } from "react";

/**
 * True only once `pending` has been true for `delayMs`, so that a wait too short
 * to read about is not put into words.
 */
export function useDelayedPending(pending: boolean, delayMs = 300): boolean {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setShow(true), delayMs);
    // Cleanup rather than an early `setShow(false)` in the body: it fires
    // both on unmount and the instant `pending` flips back to false, so a
    // finished wait never leaves `show` stuck true for the next one.
    return () => {
      clearTimeout(timer);
      setShow(false);
    };
  }, [pending, delayMs]);

  return show;
}
