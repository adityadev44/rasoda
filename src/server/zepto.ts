/* Zepto's MCP server, from this machine only: it signs in one real person's account.
   Orders placed through it are real, so code here decides which tools exist at all. */
import { UnauthorizedError, type OAuthClientProvider } from "@modelcontextprotocol/sdk/client/auth.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { randomUUID } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const URL_ = "https://mcp.zepto.co.in/mcp";
/** No order or checkout scope is ever asked for. */
export const SCOPE = "tools:read tools:write dev.ucp.shopping.catalog.search:read dev.ucp.shopping.catalog.lookup:read dev.ucp.shopping.cart:manage dev.ucp.common.location.search:read";
/** Outside the repo, readable only by its owner. */
const FOLDER = join(homedir(), ".rasoda"), FILE = join(FOLDER, "zepto.json");

type Kept = { client?: any; tokens?: any; verifier?: string; state?: string };
const kept = (): Kept => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : {});
function keep(more: Kept) {
  mkdirSync(FOLDER, { recursive: true, mode: 0o700 });
  writeFileSync(FILE, JSON.stringify({ ...kept(), ...more }), { mode: 0o600 });
  chmodSync(FILE, 0o600);
}

export function provider(redirect: string, open: (url: URL) => void): OAuthClientProvider {
  return {
    redirectUrl: redirect,
    clientMetadata: { client_name: "Rasoda", redirect_uris: [redirect], grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none", scope: SCOPE },
    state: () => { const state = randomUUID(); keep({ state }); return state; },
    clientInformation: () => kept().client,
    saveClientInformation: (client) => keep({ client }),
    tokens: () => kept().tokens,
    saveTokens: (tokens) => keep({ tokens }),
    redirectToAuthorization: open,
    saveCodeVerifier: (verifier) => keep({ verifier }),
    codeVerifier: () => kept().verifier ?? "",
  };
}
export const savedState = () => kept().state;

export function transport(auth: OAuthClientProvider) {
  return new StreamableHTTPClientTransport(new URL(URL_), { authProvider: auth });
}
export async function connect(t: StreamableHTTPClientTransport) {
  const client = new Client({ name: "rasoda", version: "2.0.0" });
  await client.connect(t);
  return client;
}
export { UnauthorizedError };

/** The only tools this app can call. Zepto's order, payment and account tools are left out, so nothing can ask for them. */
export const TOOLS = ["search_products", "search_multiple_products", "get_product_details", "list_saved_addresses", "select_saved_address", "view_cart", "update_cart", "get_past_order_items"] as const;
export async function call(client: Pick<Client, "callTool">, name: (typeof TOOLS)[number], args: Record<string, unknown> = {}, ms = 15_000) {
  if (!(TOOLS as readonly string[]).includes(name)) throw new Error(`Zepto tool not allowed: ${name}`);
  return client.callTool({ name, arguments: args }, undefined, { timeout: ms });
}
