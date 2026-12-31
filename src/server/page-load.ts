import "server-only";
import { headers } from "next/headers";

/**
 * Whether the browser is loading this page, rather than the router fetching it
 * for an app that is already open. Only then does a page read its figures.
 *
 * What the router fetches is kept for later taps, so figures in it would be
 * shown long after they changed. A screen reached inside the app takes them
 * from the client's TanStack Query cache instead, the one place that knows
 * which are out of date (ADR-0009).
 *
 * Without the header it is not a page load: the screen then asks for its
 * figures itself, which is a moment slower and never wrong.
 */
export async function isPageLoad(): Promise<boolean> {
  return (await headers()).get("sec-fetch-dest") === "document";
}
