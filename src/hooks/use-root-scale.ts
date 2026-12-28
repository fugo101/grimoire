import { useSyncExternalStore } from "react";
import { matchPhoneTextSize } from "@/lib/text-size";

/**
 * Measures again on coming back to the page, perhaps from the phone's Settings.
 * Android scales the root by itself, with the page in view and no event of its
 * own, so an unseen box of 1rem tells of any change.
 */
function subscribe(onChange: () => void) {
  const update = () => {
    matchPhoneTextSize();
    onChange();
  };
  document.addEventListener("visibilitychange", update);
  window.addEventListener("pageshow", update);
  const rem = document.createElement("div");
  rem.style.cssText = "position:fixed;width:1rem;visibility:hidden";
  document.body.append(rem);
  const observer = new ResizeObserver(onChange);
  observer.observe(rem);
  return () => {
    document.removeEventListener("visibilitychange", update);
    window.removeEventListener("pageshow", update);
    observer.disconnect();
    rem.remove();
  };
}

const rootScale = () =>
  parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;

/** How many times its usual size the page is, for what is measured in px. */
export function useRootScale() {
  return useSyncExternalStore(subscribe, rootScale, () => 1);
}
