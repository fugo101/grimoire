import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/mcp/route";
import { readMcpConfig } from "@/server/mcp-auth";
import { MCP_ENV, assertion, mcpRequest, rpc, withAccess } from "@/test/mcp";

// It needs next-intl's build plugin, and nothing here gets as far as a message.
vi.mock("next-intl/server", () => ({}));

withAccess();

const list = (headers?: Record<string, string | null>) =>
  mcpRequest("tools/list", {}, headers);

describe("who may call the MCP endpoint", () => {
  // A refusal is logged for the operator; the tests need not repeat it.
  afterEach(() => vi.restoreAllMocks());

  it("answers a request Cloudflare vouches for", async () => {
    const response = await POST(await list());

    expect(response.status).toBe(200);
    expect((await rpc(response)).result.tools).toBeInstanceOf(Array);
  });

  it.each<[string, () => Promise<string | null>]>([
    ["no assertion", async () => null],
    ["something that is no JWT", async () => "not-a-jwt"],
    ["another key's signature", () => assertion({}, { forged: true })],
    ["an expired assertion", () => assertion({}, { expiresIn: -60 })],
    ["no expiry", () => assertion({ exp: undefined })],
    ["another application's", () => assertion({ aud: ["other-app"] })],
    [
      "another team's",
      () => assertion({ iss: "https://other.cloudflareaccess.com" }),
    ],
    [
      "another service token's",
      () => assertion({ common_name: "other-client.access" }),
    ],
    [
      "a person's, which names no service token",
      () => assertion({ common_name: undefined, email: "a@example.test" }),
    ],
  ])("refuses %s", async (_name, make) => {
    const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
    const token = await make();

    const response = await POST(
      await list({ "cf-access-jwt-assertion": token })
    );

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthorized" });
    // The operator has to be able to tell a wrong setting from a wrong token.
    expect(warned).toHaveBeenCalledTimes(token ? 1 : 0);
  });

  it("is not there on any other host, whatever the request carries", async () => {
    const response = await POST(await list({ host: "app.example.test" }));

    expect(response.status).toBe(404);
  });

  it("refuses a page on another site", async () => {
    const response = await POST(await list({ origin: "https://evil.test" }));

    expect(response.status).toBe(403);
  });

  it("is not there when it was never set up", async () => {
    for (const name of Object.keys(MCP_ENV)) vi.stubEnv(name, undefined);

    expect((await POST(await list())).status).toBe(404);
  });
});

describe("readMcpConfig", () => {
  it("is off when nothing is set, empty counting as unset", () => {
    expect(readMcpConfig({})).toBeNull();
    expect(readMcpConfig({ MCP_HOST: "", MCP_ACCESS_AUD: " " })).toBeNull();
  });

  it.each(Object.keys(MCP_ENV))("refuses to go on without %s", (name) => {
    expect(() => readMcpConfig({ ...MCP_ENV, [name]: undefined })).toThrow(
      `${name} is not set`
    );
    // The control: with it, the same settings are complete.
    expect(readMcpConfig(MCP_ENV)).not.toBeNull();
  });

  it("refuses a URL where a bare name belongs", () => {
    expect(() =>
      readMcpConfig({ ...MCP_ENV, MCP_HOST: "https://mcp.example.test/" })
    ).toThrow("MCP_HOST");
    expect(() =>
      readMcpConfig({
        ...MCP_ENV,
        MCP_ACCESS_TEAM: "test-team.cloudflareaccess.com",
      })
    ).toThrow("MCP_ACCESS_TEAM");
  });
});
