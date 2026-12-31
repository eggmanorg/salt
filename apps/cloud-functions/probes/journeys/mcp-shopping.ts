// The MCP endpoint, driven the way an AI agent drives it (issue #1731): JSON-RPC over
// HTTPS with a bearer key, no Firebase sign-in and no App Check.
//
// It needs a key, and keys live only in Secret Manager, so it reads one from
// SALT_MCP_PROBE_KEY. Without it the journey checks that an unkeyed request is
// refused, warns, and stops, which is what the automatic staging sweep does.
//
// It works on a run-scoped list of its own, never the household's default, and names
// its items after canon entries that already exist so that a run creates none.

import { ShoppingListItemSchema } from '@salt/domain/schemas';

import { callableUrl } from '../harness/callable.js';
import type { Journey } from '../harness/journey.js';
import { assert, type ProbeContext } from '../harness/runner.js';

import { deriveCanonSeeds } from './deriveCanonSeeds.js';

/** As in recipe-canon-shopping: up to three sequential AI calls in the trigger. */
const MATCH_TIMEOUT_MS = 180_000;

interface ToolReply {
  readonly isError: boolean;
  readonly text: string;
}

function post(ctx: ProbeContext, key: string | null, body: unknown): Promise<Response> {
  return fetch(callableUrl(ctx.env, 'mcp'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      ...(key === null ? {} : { Authorization: `Bearer ${key}` }),
    },
    body: JSON.stringify(body),
  });
}

async function callTool(
  ctx: ProbeContext,
  key: string,
  name: string,
  args: Record<string, unknown>,
): Promise<ToolReply> {
  const response = await post(ctx, key, {
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: { name, arguments: args },
  });
  assert(response.ok, `${name} answered HTTP ${response.status}`);
  const { result } = (await response.json()) as {
    result?: { isError?: boolean; content?: { text?: string }[] };
  };
  assert(result !== undefined, `${name} returned no result`);
  return { isError: result.isError === true, text: result.content?.[0]?.text ?? '' };
}

export const mcpShopping: Journey = {
  name: 'mcp-shopping',
  description: 'An AI agent lists, adds, edits and removes shopping items over MCP.',
  domain: 'shopping',

  async run(ctx) {
    await ctx.step('a request without a valid key is refused', async () => {
      for (const key of [null, `not-a-key-${ctx.runId}`]) {
        const response = await post(ctx, key, { jsonrpc: '2.0', id: 1, method: 'tools/list' });
        assert(response.status === 401, `expected 401, got ${response.status}`);
      }
    });

    const key = process.env['SALT_MCP_PROBE_KEY'];
    if (!key) {
      ctx.warn('SALT_MCP_PROBE_KEY is not set, so only the refusal was checked');
      return;
    }

    const [first, second] = await ctx.step('derive item names from existing canon', () =>
      deriveCanonSeeds(ctx, 2),
    );
    assert(first !== undefined && second !== undefined, 'need two canon names');

    const listId = ctx.id('list');
    const items = ctx.admin.firestore.collection('shoppingLists').doc(listId).collection('items');
    ctx.track('shoppingLists', listId);
    // The function chooses the item ids, so the sweep is of everything in this run's list.
    ctx.cleanup(`delete the items of shoppingLists/${listId}`, async () => {
      const snapshot = await items.get();
      await Promise.all(snapshot.docs.map((doc) => doc.ref.delete()));
    });

    await ctx.step('create a run-scoped list', async () => {
      const now = new Date().toISOString();
      await ctx.admin.firestore
        .collection('shoppingLists')
        .doc(listId)
        .set({
          id: listId,
          name: `Probe ${ctx.runId}`,
          schemaVersion: 1,
          createdAt: now,
          updatedAt: now,
        });
    });

    const ok = async (name: string, args: Record<string, unknown>): Promise<unknown> => {
      const reply = await callTool(ctx, key, name, { listId, ...args });
      assert(!reply.isError, `${name} failed: ${reply.text}`);
      return JSON.parse(reply.text) as unknown;
    };

    const settled = (name: string, itemId: string) =>
      ctx.settle(
        name,
        async () => {
          const parsed = ShoppingListItemSchema.safeParse((await items.doc(itemId).get()).data());
          return parsed.success && parsed.data.matchState !== 'pending' ? parsed.data : null;
        },
        { timeoutMs: MATCH_TIMEOUT_MS },
      );

    const itemId = await ctx.step('add an item', async () => {
      const added = (await ok('add_shopping_item', { text: `2 ${first.name}` })) as {
        item: { id: string };
      };
      return added.item.id;
    });

    const matched = await settled('the added item settles off pending', itemId);
    await ctx.step('it matched, split out its amount, and names who added it', async () => {
      assert(matched.canonId !== null, `matchState is ${matched.matchState} with no canonId`);
      assert(matched.amount === 2, `expected amount 2, got ${String(matched.amount)}`);
      const source = matched.sources[0];
      assert(source?.kind === 'manual' && !!source.addedBy, 'the item names nobody as its adder');
    });

    await ctx.step('change its amount, notes and ticked-off state', async () => {
      await ok('edit_shopping_item', { itemId, amount: 3, notes: 'probe', checked: true });
      const { items: listed } = (await ok('list_shopping_items', {})) as { items: unknown[] };
      assert(listed.length === 1, `expected one item, got ${listed.length}`);
      const item = listed[0] as Record<string, unknown>;
      assert(
        item['amount'] === 3 && item['notes'] === 'probe' && item['checked'] === true,
        'the list does not show the edit',
      );
    });

    await ctx.step('rename it', () => ok('edit_shopping_item', { itemId, text: second.name }));
    const rematched = await settled('the renamed item settles off pending', itemId);
    if (rematched.canonId === matched.canonId) {
      ctx.warn(`"${first.name}" and "${second.name}" resolved to the same canon item`);
    }

    await ctx.step('an empty name is a tool error, not a crash', async () => {
      const reply = await callTool(ctx, key, 'edit_shopping_item', { listId, itemId, text: ' ' });
      assert(reply.isError, 'an empty name was accepted');
    });

    await ctx.step('remove it, after which it cannot be edited', async () => {
      await ok('remove_shopping_item', { itemId });
      assert(!(await items.doc(itemId).get()).exists, 'the item is still there');
      const reply = await callTool(ctx, key, 'edit_shopping_item', {
        listId,
        itemId,
        checked: true,
      });
      assert(reply.isError, 'a removed item could be edited');
    });
  },
};
