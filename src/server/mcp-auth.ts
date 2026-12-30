import "server-only";
import { createRemoteJWKSet, errors, jwtVerify } from "jose";
import { originIsTrusted } from "@/server/http-auth";

/**
 * Who may call the MCP endpoint (ADR-0005).
 *
 * The caller is an AI client with no browser session, so the admin's cookie
 * cannot vouch for it. Cloudflare Access does: it lets a request through only
 * with one particular service token, and signs an assertion saying so. That
 * signature is checked here again, because Access is configuration in a
 * dashboard, and a request can only prove it passed there by carrying it.
 *
 * Nothing in the settings is a secret. The team's public keys are fetched.
 */
type McpConfig = {
  /** The one host the endpoint answers on. */
  host: string;
  issuer: string;
  audience: string;
  clientId: string;
};

/** Each setting, and the shape that catches a value pasted from elsewhere. */
const SETTINGS = {
  MCP_HOST: /^[a-z0-9.-]+(:\d+)?$/,
  MCP_ACCESS_TEAM: /^[a-z0-9-]+$/,
  MCP_ACCESS_AUD: /^\S+$/,
  MCP_ACCESS_CLIENT_ID: /^\S+$/,
};

type SettingName = keyof typeof SETTINGS;

/**
 * The settings, or `null` when none is there and the endpoint is off.
 *
 * Some but not all of them is a mistake and throws; `instrumentation.node.ts`
 * reads this at startup, so the server says so instead of starting.
 */
export function readMcpConfig(
  env: Partial<Record<string, string>> = process.env
): McpConfig | null {
  const names = Object.keys(SETTINGS) as SettingName[];
  const value = (name: SettingName) => env[name]?.trim() ?? "";
  if (names.every((name) => !value(name))) return null;

  for (const name of names) {
    if (!value(name)) {
      throw new Error(`${name} is not set, but other MCP settings are`);
    }
    if (!SETTINGS[name].test(value(name))) {
      throw new Error(`${name} does not look right: ${value(name)}`);
    }
  }
  return {
    host: value("MCP_HOST"),
    issuer: `https://${value("MCP_ACCESS_TEAM")}.cloudflareaccess.com`,
    audience: value("MCP_ACCESS_AUD"),
    clientId: value("MCP_ACCESS_CLIENT_ID"),
  };
}

/** Kept between requests: it caches the keys and limits how often it asks. */
let keys: {
  issuer: string;
  get: ReturnType<typeof createRemoteJWKSet>;
} | null = null;

function teamKeys(issuer: string) {
  if (keys?.issuer !== issuer) {
    const url = new URL("/cdn-cgi/access/certs", issuer);
    keys = { issuer, get: createRemoteJWKSet(url) };
  }
  return keys.get;
}

/**
 * Whether Cloudflare signed this request in with the one service token.
 *
 * `common_name` is what names the token. `sub` is empty for all of them, and a
 * person signing in to the same application would have an `email` instead.
 */
async function isVouchedFor(
  request: Request,
  { issuer, audience, clientId }: McpConfig
): Promise<boolean> {
  const assertion = request.headers.get("cf-access-jwt-assertion");
  if (!assertion) return false;
  try {
    const { payload } = await jwtVerify(assertion, teamKeys(issuer), {
      algorithms: ["RS256"],
      issuer,
      audience,
      requiredClaims: ["exp"],
    });
    if (payload.common_name === clientId) return true;
    console.warn("MCP request refused: not the configured service token");
    return false;
  } catch (error) {
    // Refused either way, but keys that cannot be fetched refuse everyone, and
    // without a line in the log that looks like a wrong token.
    const reason = error instanceof errors.JOSEError ? error.code : error;
    console.warn("MCP request refused:", reason);
    return false;
  }
}

/**
 * The gate every MCP request passes first. Returns the response to send when
 * it is refused, or `null` to go on.
 */
export async function guardMcpRequest(
  request: Request
): Promise<Response | null> {
  const config = readMcpConfig();
  if (!config || request.headers.get("host") !== config.host) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }
  if (!originIsTrusted(request)) {
    return Response.json({ error: "forbidden_origin" }, { status: 403 });
  }
  if (!(await isVouchedFor(request, config))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  return null;
}
