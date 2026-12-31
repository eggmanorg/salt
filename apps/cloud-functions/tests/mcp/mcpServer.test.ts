import { beforeEach, describe, expect, it, vi } from 'vitest';
import { itemDoc, type FakeDb } from '../support/fakeShoppingDb.js';
import { AUTHED, KEYS, callTool, rpc, seededDb, send } from '../support/mcpHarness.js';

const mockLogger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
vi.mock('firebase-functions', () => ({ logger: mockLogger }));
vi.mock('firebase-functions/https', () => ({
  onRequest: (_options: unknown, handler: unknown) => handler,
}));

let mockSecret = '';
vi.mock('firebase-functions/params', () => ({
  defineSecret: () => ({ value: () => mockSecret }),
}));

const mockReport = vi.fn();
const mockFlush = vi.fn().mockResolvedValue(undefined);
vi.mock('@salt/observability/server', () => ({
  flushServerObservability: mockFlush,
  createServerObservabilityErrorReportingAdapter: () => ({ report: mockReport }),
}));

let mockDb: FakeDb;
vi.mock('firebase-admin/firestore', () => ({ getFirestore: () => mockDb }));

const { mcp } = await import('../../src/mcp/mcpServer.js');

beforeEach(() => {
  vi.clearAllMocks();
  mockSecret = KEYS;
  mockDb = seededDb();
});

describe('the front door', () => {
  it.each([
    ['no key', {}],
    ['a wrong key', { authorization: `Bearer ${'x'.repeat(40)}` }],
  ])('refuses %s with 401 and reveals nothing', async (_name, headers) => {
    for (const method of ['POST', 'GET', 'DELETE']) {
      const reply = await send(mcp, {
        method,
        headers: { ...AUTHED, authorization: '', ...headers },
        body: { jsonrpc: '2.0', id: 1, method: 'tools/list' },
      });
      expect(reply.status).toBe(401);
      expect(reply.headers['www-authenticate']).toBe('Bearer');
      expect(reply.body).not.toContain('shopping');
    }
  });

  it('refuses a good key once its member is removed', async () => {
    mockDb.docs.delete('members/daniel@example.com');
    const reply = await send(mcp, { headers: AUTHED, body: {} });
    expect(reply.status).toBe(401);
  });

  it('answers 503, not 401, when the member cannot be read', async () => {
    mockDb.failure = new Error('unavailable');
    expect((await send(mcp, { headers: AUTHED, body: {} })).status).toBe(503);
  });

  it('serves only POST', async () => {
    const reply = await send(mcp, { method: 'GET', headers: AUTHED });
    expect(reply.status).toBe(405);
    expect(reply.headers['allow']).toBe('POST');
  });

  it('completes the handshake without issuing a session', async () => {
    const reply = await send(mcp, {
      headers: AUTHED,
      body: {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2025-06-18',
          capabilities: {},
          clientInfo: { name: 'test', version: '1' },
        },
      },
    });
    expect(reply.status).toBe(200);
    expect(reply.headers['mcp-session-id']).toBeUndefined();
    expect(JSON.parse(reply.body)).toMatchObject({
      result: { serverInfo: { name: 'salt-shopping' } },
    });
  });
});

describe('list_shopping_items', () => {
  it('returns the default list, the other lists and each item’s details', async () => {
    mockDb.docs.set(
      'shoppingLists/list-b/items/lemons',
      itemDoc('lemons', {
        rawText: '2 lemons',
        notes: 'unwaxed',
        amount: 2,
        unit: 'count',
        checked: true,
        canonId: null,
        matchState: 'pending',
      }),
    );

    expect(await callTool(mcp, 'list_shopping_items')).toEqual({
      isError: false,
      value: {
        list: { id: 'list-b', name: 'Weekly shop' },
        otherLists: [{ id: 'list-a', name: 'Butcher' }],
        items: [
          {
            id: 'lemons',
            name: 'lemons',
            rawText: '2 lemons',
            amount: 2,
            unit: 'count',
            notes: 'unwaxed',
            checked: true,
            needsCheck: false,
            matchState: 'pending',
          },
          {
            id: 'milk',
            name: 'milk',
            rawText: 'milk',
            amount: null,
            unit: null,
            notes: '',
            checked: false,
            needsCheck: false,
            matchState: 'matched',
          },
        ],
      },
    });
  });

  it('reads the list it is asked for', async () => {
    expect(await callTool(mcp, 'list_shopping_items', { listId: 'list-a' })).toMatchObject({
      value: { list: { id: 'list-a' }, items: [] },
    });
  });

  it.each([
    ['names a deleted list', { defaultListId: 'gone', schemaVersion: 1 }],
    ['is not configured', undefined],
  ])('falls back to the first list when the default %s', async (_name, config) => {
    if (config) mockDb.docs.set('shoppingListsConfig/singleton', config);
    else mockDb.docs.delete('shoppingListsConfig/singleton');
    expect(await callTool(mcp, 'list_shopping_items')).toMatchObject({
      value: { list: { id: 'list-a' } },
    });
  });

  it('answers with a plain tool error for an unknown list, and when there are none', async () => {
    expect(await callTool(mcp, 'list_shopping_items', { listId: 'nope' })).toEqual({
      isError: true,
      text: 'There is no shopping list with that id.',
    });

    mockDb.docs.delete('shoppingLists/list-a');
    mockDb.docs.delete('shoppingLists/list-b');
    expect(await callTool(mcp, 'list_shopping_items')).toEqual({
      isError: true,
      text: 'There are no shopping lists yet. Create one in the Salt app first.',
    });
  });

  it('skips an invalid item, and logs which field was wrong but none of its text', async () => {
    mockDb.docs.set(
      'shoppingLists/list-b/items/bad',
      itemDoc('bad', { rawText: 'secret gin', checked: 'secret gin' }),
    );
    const result = await callTool(mcp, 'list_shopping_items');
    expect(result).toMatchObject({ value: { items: [{ id: 'milk' }] } });
    expect(mockLogger.error).toHaveBeenCalledWith(expect.any(String), {
      id: 'bad',
      fields: ['checked'],
    });
    expect(JSON.stringify(mockLogger.error.mock.calls)).not.toContain('secret gin');
  });
});

describe('observability', () => {
  it('logs which agent called which tool, with no key, email or item text', async () => {
    await callTool(mcp, 'list_shopping_items');
    expect(mockLogger.info.mock.calls).toEqual([
      ['mcp: tool call', { agent: 'Claude Code', tool: 'list_shopping_items', outcome: 'ok' }],
    ]);
  });

  it('advertises exactly the tools it has', async () => {
    const { result } = await rpc(mcp, 'tools/list');
    expect((result as { tools: { name: string }[] }).tools.map((tool) => tool.name)).toEqual([
      'list_shopping_items',
    ]);
  });
});
