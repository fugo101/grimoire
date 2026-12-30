import { createMcpHandler } from "@modelcontextprotocol/server";
import { guardMcpRequest } from "@/server/mcp-auth";
import { createMcpServer } from "@/server/mcp-tools";

/**
 * The MCP endpoint: the app's fourth public surface, and the only one an AI
 * client uses (ADR-0005). It keeps nothing between requests, so POST is the
 * only method there is.
 */
const handler = createMcpHandler(createMcpServer, {
  onerror: (error) => console.error("MCP request failed:", error),
});

export async function POST(request: Request): Promise<Response> {
  return (await guardMcpRequest(request)) ?? handler.fetch(request);
}
