import { exportJWK, generateKeyPair, SignJWT, type JWTPayload } from "jose";
import { afterEach, beforeEach, vi } from "vitest";
import messages from "../../messages/vi.json";

/**
 * Cloudflare Access as the MCP endpoint sees it: a key pair standing in for
 * the team's, its certs URL answered from here, and assertions signed with it.
 * Verification itself runs for real. Every value is invented.
 */
const TEAM = "test-team";
export const MCP_HOST = "mcp.example.test";
const AUDIENCE = "test-audience";
const CLIENT_ID = "test-client.access";
const ISSUER = `https://${TEAM}.cloudflareaccess.com`;
const KEY_ID = "test-key";

const keys = await generateKeyPair("RS256", { extractable: true });
const strangerKeys = await generateKeyPair("RS256");

export const MCP_ENV = {
  MCP_HOST,
  MCP_ACCESS_TEAM: TEAM,
  MCP_ACCESS_AUD: AUDIENCE,
  MCP_ACCESS_CLIENT_ID: CLIENT_ID,
};

export function withAccess(): void {
  beforeEach(() => {
    for (const [name, value] of Object.entries(MCP_ENV))
      vi.stubEnv(name, value);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input) !== `${ISSUER}/cdn-cgi/access/certs`) {
          throw new Error(`Unexpected request to ${String(input)}`);
        }
        const jwk = await exportJWK(keys.publicKey);
        return Response.json({ keys: [{ ...jwk, kid: KEY_ID, alg: "RS256" }] });
      })
    );
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
}

/** What Cloudflare puts on a request that carried the service token. */
export async function assertion(
  claims: JWTPayload = {},
  { expiresIn = 900, forged = false } = {}
): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({
    type: "app",
    sub: "",
    iss: ISSUER,
    aud: [AUDIENCE],
    common_name: CLIENT_ID,
    iat: now - 1000,
    exp: now + expiresIn,
    ...claims,
  })
    .setProtectedHeader({ alg: "RS256", kid: KEY_ID })
    .sign(forged ? strangerKeys.privateKey : keys.privateKey);
}

/** One JSON-RPC call as an MCP client posts it. */
export async function mcpRequest(
  method: string,
  params: object = {},
  headers: Record<string, string | null> = {}
): Promise<Request> {
  const all = new Headers({
    host: MCP_HOST,
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    "cf-access-jwt-assertion": await assertion(),
  });
  for (const [name, value] of Object.entries(headers)) {
    if (value === null) all.delete(name);
    else all.set(name, value);
  }
  return new Request(`https://${all.get("host")}/api/mcp`, {
    method: "POST",
    headers: all,
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
}

/** The JSON-RPC message in a response, whichever way it was framed. */
export async function rpc(response: Response) {
  const text = await response.text();
  const data = text.startsWith("{")
    ? text
    : text.match(/^data: (\{.*\})$/m)?.[1];
  if (!data) throw new Error(`No JSON-RPC message in: ${text}`);
  return JSON.parse(data);
}

/**
 * `getTranslations()` over the real catalog. next-intl finds it through its
 * build plugin, which vitest does not run. No message an MCP tool sends
 * interpolates, so this does not either. Use it as:
 *
 * ```ts
 * vi.mock("next-intl/server", async () => {
 *   const { catalogTranslations } = await import("@/test/mcp");
 *   return { getTranslations: catalogTranslations };
 * });
 * ```
 */
export const catalogTranslations = async () => (key: string) =>
  key
    .split(".")
    .reduce(
      (node: unknown, part) => (node as Record<string, unknown>)[part],
      messages
    );

type ToolResult = { content: { text: string }[]; isError?: boolean };

/** Calls a tool through the real route. */
export async function call(
  name: string,
  args: object = {}
): Promise<ToolResult> {
  const response = await (
    await import("@/app/api/mcp/route")
  ).POST(await mcpRequest("tools/call", { name, arguments: args }));
  const message = await rpc(response);
  if (!message.result) throw new Error(JSON.stringify(message));
  return message.result;
}

/** The data a tool answered with; a refusal fails the test. */
export async function read(name: string, args: object = {}) {
  const result = await call(name, args);
  if (result.isError) throw new Error(result.content[0].text);
  return JSON.parse(result.content[0].text);
}
