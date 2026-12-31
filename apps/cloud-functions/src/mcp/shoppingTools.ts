import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { logger } from 'firebase-functions';
import { z } from 'zod';
import { resolveItemDisplayName, type ShoppingList, type ShoppingListItem } from '@salt/domain';
import { failure, success, type DomainError, type ReadResult } from '@salt/shared-types';
import type { ShoppingListStore } from '../adapters/firestoreShoppingListStore.js';
import { reportServerError } from '../observability/reportServerError.js';
import type { AgentIdentity } from './agentKeys.js';

// The shopping-list tools an AI agent sees (issue #1731).
//
// The input shapes stay here rather than in `@salt/domain/schemas`: they are wire
// contracts only this function consumes, and no adapter names them (#932).

const listIdInput = z
  .string()
  .optional()
  .describe("Which shopping list. Leave out for the family's default list.");

/**
 * The list a call works on. With an id, that list or NotFound. Without one, the
 * household default, falling back to the first list when the default is unset or names
 * a deleted list: the app's own rule (`resolveTargetList` in
 * apps/web-pwa/src/lib/shoppingListService.svelte.ts).
 */
export function resolveTargetList(
  lists: readonly ShoppingList[],
  defaultListId: string,
  requestedId: string | undefined,
): ReadResult<ShoppingList, DomainError> {
  const found =
    requestedId === undefined
      ? (lists.find((list) => list.id === defaultListId) ?? lists[0])
      : lists.find((list) => list.id === requestedId);
  return found
    ? success(found)
    : failure({ kind: 'NotFound', resource: 'shopping-list', id: requestedId ?? '' });
}

function describeItem(item: ShoppingListItem) {
  return {
    id: item.id,
    name: resolveItemDisplayName(item),
    rawText: item.rawText,
    amount: item.amount ?? null,
    unit: item.unit ?? null,
    notes: item.notes,
    checked: item.checked,
    needsCheck: item.needsCheck,
    matchState: item.matchState,
  };
}

function errorMessage(error: DomainError): string {
  switch (error.kind) {
    case 'NotFound':
      if (error.resource !== 'shopping-list') return 'There is no item with that id on the list.';
      return error.id === ''
        ? 'There are no shopping lists yet. Create one in the Salt app first.'
        : 'There is no shopping list with that id.';
    default:
      return 'Salt could not reach the shopping list. Try again in a moment.';
  }
}

const textResult = (text: string): CallToolResult => ({ content: [{ type: 'text', text }] });

export function buildShoppingServer(store: ShoppingListStore, identity: AgentIdentity): McpServer {
  const server = new McpServer({ name: 'salt-shopping', version: '1.0.0' });

  async function targetList(
    requestedId: string | undefined,
  ): Promise<ReadResult<{ list: ShoppingList; lists: readonly ShoppingList[] }, DomainError>> {
    const [lists, defaultListId] = await Promise.all([
      store.listLists(),
      store.loadDefaultListId(),
    ]);
    if (lists.kind !== 'ok') return lists;
    if (defaultListId.kind !== 'ok') return defaultListId;
    const list = resolveTargetList(lists.value, defaultListId.value, requestedId);
    return list.kind === 'ok' ? success({ list: list.value, lists: lists.value }) : list;
  }

  // Every tool body runs through here. The catch matters: the SDK turns a thrown
  // error into a tool result carrying the raw `error.message`, so an unexpected throw
  // would otherwise reach the agent verbatim and never be reported.
  async function runTool(
    tool: string,
    body: () => Promise<ReadResult<unknown, DomainError>>,
  ): Promise<CallToolResult> {
    let outcome = 'exception';
    try {
      const result = await body();
      if (result.kind === 'ok') {
        outcome = 'ok';
        return textResult(JSON.stringify(result.value));
      }
      const error: DomainError =
        result.kind === 'err' ? result.error : { kind: 'ConflictError' as const };
      outcome = error.kind;
      return { ...textResult(errorMessage(error)), isError: true };
    } catch (err) {
      reportServerError(err);
      return { ...textResult('Something went wrong in Salt.'), isError: true };
    } finally {
      logger.info('mcp: tool call', { agent: identity.agent, tool, outcome });
    }
  }

  server.registerTool(
    'list_shopping_items',
    {
      description:
        'Read the family shopping list: every item with its id, name, amount, unit, notes and ' +
        'whether it is ticked off (checked). matchState says whether Salt has matched the item to ' +
        'a known product yet; needsCheck means someone should check whether it is needed. Also ' +
        'returns the ids and names of the other lists.',
      inputSchema: { listId: listIdInput },
      annotations: { readOnlyHint: true },
    },
    ({ listId }) =>
      runTool('list_shopping_items', async () => {
        const target = await targetList(listId);
        if (target.kind !== 'ok') return target;
        const { list, lists } = target.value;
        const items = await store.listItems(list.id);
        if (items.kind !== 'ok') return items;
        return success({
          list: { id: list.id, name: list.name },
          otherLists: lists
            .filter((other) => other.id !== list.id)
            .map(({ id, name }) => ({ id, name })),
          items: items.value.map(describeItem),
        });
      }),
  );

  return server;
}
