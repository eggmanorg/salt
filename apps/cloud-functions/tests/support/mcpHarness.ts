import { vi } from 'vitest';
import { FakeDb, itemDoc, listDoc, memberDoc } from './fakeShoppingDb.js';

// Drives the exported `mcp` function the way an agent does: a JSON-RPC body and a
// bearer header in, an HTTP status and a JSON-RPC reply out. The MCP SDK, the tools,
// the key check, the store and the entrypoint wrapper are all real. Only the platform
// edges (Firestore, the secret, logging, PostHog) are faked, by the `vi.mock` calls in
// the test file, which vitest requires to sit there.
export const AGENT_KEY = 'k'.repeat(40);
export const KEYS = JSON.stringify([
  { agent: 'Claude Code', member: 'daniel@example.com', key: AGENT_KEY },
]);

export function seededDb(): FakeDb {
  const db = new FakeDb();
  db.docs.set('members/daniel@example.com', memberDoc('daniel@example.com', 'Daniel Example'));
  db.docs.set('shoppingLists/list-a', listDoc('list-a', 'Butcher'));
  db.docs.set('shoppingLists/list-b', listDoc('list-b', 'Weekly shop'));
  db.docs.set('shoppingListsConfig/singleton', { defaultListId: 'list-b', schemaVersion: 1 });
  db.docs.set('shoppingLists/list-b/items/milk', itemDoc('milk'));
  return db;
}

export interface HttpReply {
  readonly status: number;
  readonly headers: Record<string, string>;
  readonly body: string;
}

export type HttpHandler = (request: unknown, response: unknown) => Promise<void>;

export async function send(
  handler: unknown,
  request: { method?: string; headers?: Record<string, string>; body?: unknown },
): Promise<HttpReply> {
  const reply = { status: 0, headers: {} as Record<string, string>, body: '' };
  const res = {
    status: vi.fn((status: number) => {
      reply.status = status;
    }),
    setHeader: (name: string, value: string) => {
      reply.headers[name.toLowerCase()] = value;
    },
    end: (body: string) => {
      reply.body = body;
    },
  };
  await (handler as HttpHandler)({ method: 'POST', headers: {}, body: undefined, ...request }, res);
  return reply;
}

export const AUTHED = {
  authorization: `Bearer ${AGENT_KEY}`,
  'content-type': 'application/json',
  accept: 'application/json, text/event-stream',
};

export async function rpc(handler: unknown, method: string, params: unknown = {}) {
  const reply = await send(handler, {
    headers: AUTHED,
    body: { jsonrpc: '2.0', id: 1, method, params },
  });
  return JSON.parse(reply.body) as { result?: Record<string, unknown>; error?: unknown };
}

export async function callTool(handler: unknown, name: string, args: Record<string, unknown> = {}) {
  const { result } = await rpc(handler, 'tools/call', { name, arguments: args });
  const { content, isError } = result as { content: { text: string }[]; isError?: boolean };
  const text = content[0]?.text ?? '';
  return isError === true
    ? { isError: true as const, text }
    : { isError: false as const, value: JSON.parse(text) as Record<string, unknown> };
}
