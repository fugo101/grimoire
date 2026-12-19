/**
 * The response header every route carries, set in `next.config.ts` from
 * `package.json`'s `version`. Kept in a module with no imports so the config
 * file can share the name with the client that reads it.
 */
export const VERSION_HEADER = "X-App-Version";

/**
 * The version this bundle was built with. `next.config.ts` inlines it through
 * `env`; where it is not inlined (unit tests) it is "", which `version-skew.ts`
 * reads as "unknown" and never compares.
 */
export function getAppVersion(): string {
  return process.env.NEXT_PUBLIC_APP_VERSION ?? "";
}
