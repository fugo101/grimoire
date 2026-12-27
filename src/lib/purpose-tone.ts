/**
 * A Purpose's colour, worked out from its id alone: the same on every screen
 * and in every Share Link, and untouched by renaming it, spending more on it,
 * or adding and deleting others. Nothing is stored and nothing has to be sent
 * along, which also means a Public Report cannot give away how many Purposes
 * it leaves out.
 *
 * The price is that two Purposes can land on colours that look alike. The name
 * is always written beside the mark, so the colour is a help and never the
 * only way to tell.
 */

/** FNV-1a over UTF-16, then a finaliser: ids made a moment apart (UUIDv7) share most of their characters. */
export function hashId(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h = Math.imul(h ^ id.charCodeAt(i), 0x01000193);
  }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * Any of 360 hues at one of three lightnesses. The lightnesses belong to the
 * theme (`--tone-*` in app.css), which keeps every one of them over 3:1.
 */
export function purposeTone(id: string): string {
  const h = hashId(id);
  return `oklch(var(--tone-${(h >>> 16) % 3}) var(--tone-chroma) ${h % 360})`;
}
