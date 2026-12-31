import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { getFirestore } from 'firebase-admin/firestore';
import { defineSecret } from 'firebase-functions/params';
import type { Request as HttpRequest } from 'firebase-functions/https';
import { createFirestoreShoppingListStore } from '../adapters/firestoreShoppingListStore.js';
import { makeHttpFunction } from '../httpEntrypoint.js';
import { authenticateAgent } from './agentKeys.js';
import { buildShoppingServer } from './shoppingTools.js';

// The MCP endpoint: an AI agent's way in to the family shopping list (issue #1731).
//
// `onRequest`, not a callable, because every callable enforces App Check and an
// external agent cannot mint an App Check token. That makes this a deliberate second
// front door to family data, gated by the agent key and nothing else, so the key check
// comes before everything, including the method check.
//
// Stateless Streamable HTTP: a fresh server and transport per request and no session
// id, because two requests may not reach the same instance. JSON responses rather than
// SSE, because no tool here pushes anything.
const mcpAgentKeys = defineSecret('MCP_AGENT_KEYS');
const posthogApiKey = defineSecret('POSTHOG_API_KEY');

function refuse(status: number, message: string, headers: Record<string, string> = {}): Response {
  return Response.json(
    { jsonrpc: '2.0', error: { code: -32000, message }, id: null },
    { status, headers },
  );
}

// The SDK's transport speaks web-standard Request/Response. The body travels
// separately, already parsed by the platform.
function toWebRequest(request: HttpRequest): Request {
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(', ') : value);
  }
  return new Request('https://mcp.invalid/', { method: 'POST', headers });
}

export async function handleMcpRequest(request: HttpRequest): Promise<Response> {
  const db = getFirestore();
  const identity = await authenticateAgent(db, mcpAgentKeys.value(), request.headers.authorization);
  if (identity.kind !== 'ok') return refuse(503, 'Salt is unavailable. Try again in a moment.');
  if (identity.value === null) {
    return refuse(401, 'Unauthorized', { 'WWW-Authenticate': 'Bearer' });
  }
  // GET opens a server-push stream and DELETE ends a session. This has neither.
  if (request.method !== 'POST') return refuse(405, 'Method not allowed', { Allow: 'POST' });

  const server = buildShoppingServer(createFirestoreShoppingListStore(db), identity.value);
  const transport = new WebStandardStreamableHTTPServerTransport({ enableJsonResponse: true });
  try {
    await server.connect(transport);
    return await transport.handleRequest(toWebRequest(request), { parsedBody: request.body });
  } finally {
    await server.close();
  }
}

export const mcp = makeHttpFunction({
  options: {
    region: 'europe-west2',
    memory: '512MiB',
    // Reachable without Google credentials, like every callable. The agent key is
    // checked in the handler.
    invoker: 'public',
    secrets: [mcpAgentKeys, posthogApiKey],
  },
  handler: handleMcpRequest,
});
