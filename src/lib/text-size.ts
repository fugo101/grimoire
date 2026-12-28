/**
 * Whoever has large text switched on in their phone gets the app larger too:
 * every measure is in rem, so the root's font size carries text, controls and
 * gaps together. There is no setting of our own.
 *
 * Android's Chrome does it for a page with `<meta name="text-scale">` (in
 * app/layout.tsx), as long as nothing of ours sets a font size on <html>.
 * Safari has no such tag, but an iPhone says how large its own body text is.
 */

/**
 * Its source also runs in <head>, before the first paint, so it may use nothing
 * from outside itself.
 *
 * 17px is an iPhone's body text at the default setting. A Mac's Safari knows
 * the same font, always at 13px, and has no touch callout. The page follows
 * smaller text too, and larger up to twice its size, past which a phone holds a
 * word a line.
 */
export function matchPhoneTextSize() {
  try {
    if (
      !CSS.supports("-webkit-touch-callout", "none") ||
      !CSS.supports("font", "-apple-system-body")
    )
      return;
    const root = document.documentElement;
    const probe = document.createElement("span");
    probe.style.font = "-apple-system-body";
    root.appendChild(probe);
    const body = parseFloat(getComputedStyle(probe).fontSize);
    probe.remove();
    const scale = Math.min(2, body / 17 || 1);
    const size = scale === 1 ? "" : `${Math.round(scale * 1600) / 100}px`;
    if (root.style.fontSize !== size) root.style.fontSize = size;
  } catch {
    // The page is readable at its own size.
  }
}

export const TEXT_SIZE_INIT_SCRIPT = `(${matchPhoneTextSize})();`;
