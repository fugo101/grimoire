/**
 * Waits for `work`, but not forever. For refreshing what is on screen after a
 * save: the entry is stored by then, and on a lost connection the refresh hangs
 * until it is back, which must not hold the sheet shut in the meantime.
 */
export function atMost(work: Promise<unknown>, ms = 2000): Promise<unknown> {
  return Promise.race([
    work,
    new Promise((resolve) => setTimeout(resolve, ms)),
  ]);
}
