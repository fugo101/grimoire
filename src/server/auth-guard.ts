import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE_NAME, verifyToken } from "@/lib/auth";
import { actionError } from "@/i18n/keys";
import type { ActionState } from "@/lib/types";

export class UnauthorizedError extends Error {
  constructor() {
    super("Unauthorized");
    this.name = "UnauthorizedError";
  }
}

/** The signed-in admin, or null. It rejects nobody; the callers below do. */
export async function readSession(): Promise<{ sub: string } | null> {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  return token ? await verifyToken(token) : null;
}

/**
 * The security boundary for every private Server Action and Route Handler.
 *
 * A Server Action reference is a stable ID that can be POSTed to any route
 * regardless of which page rendered it, and a Route Handler is a plain
 * fetchable URL — neither is covered by a proxy/middleware matcher the way a
 * page is. Every Server Action and Route Handler that reads or writes
 * private data must call this (or `requireAuthForAction`, its Server-Action
 * flavoured wrapper below) directly.
 */
export async function requireAuth(): Promise<{ sub: string }> {
  const admin = await readSession();
  if (!admin) throw new UnauthorizedError();
  return admin;
}

/**
 * The security boundary for every page under `/dashboard`: call it first,
 * before anything is read.
 *
 * The layout's own call does not cover the pages below it. Next renders a
 * layout and its page independently, and does not render the layout again when
 * the client moves between screens, so a page that reads data has to check for
 * itself. `app/dashboard/page-session.test.ts` runs every page without a
 * session and fails for one that forgets.
 */
export async function requirePageSession(): Promise<{ sub: string }> {
  const admin = await readSession();
  if (!admin) redirect("/login");
  return admin;
}

/**
 * `requireAuth`, reshaped for Server Actions: converts an auth failure into
 * the same `ActionState` shape every mutation already returns on any other
 * failure, rather than throwing across the action boundary. Next redacts an
 * error thrown from inside a Server Action before it reaches the client, so
 * a caller could not reliably tell "signed out" apart from any other server
 * error that way — every calling form already knows how to render
 * `result.error`, so this reuses that path instead of adding a second one.
 */
export async function requireAuthForAction(): Promise<ActionState | null> {
  try {
    await requireAuth();
    return null;
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      return {
        success: false,
        error: actionError("errors.auth.sessionExpired"),
      };
    }
    throw err;
  }
}
