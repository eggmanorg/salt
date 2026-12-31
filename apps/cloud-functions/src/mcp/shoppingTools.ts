import { randomUUID } from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { logger } from 'firebase-functions';
import { z } from 'zod';
import {
  addItem,
  deleteItem,
  editItemAmountUnit,
  editItemNotes,
  editItemRawText,
  resolveItemDisplayName,
  setItemChecked,
  type ShoppingList,
  type ShoppingListItem,
} from '@salt/domain';
import { failure, success, type DomainError, type ReadResult } from '@salt/shared-types';
import type { ShoppingListStore } from '../adapters/firestoreShoppingListStore.js';
import { reportServerError } from '../observability/reportServerError.js';
import type { AgentIdentity } from './agentKeys.js';

// The shopping-list tools an AI agent sees (issue #1731).
//
// The input shapes stay here rather than in `@salt/domain/schemas`: they are wire
// contracts only this function consumes, and no adapter names them (#932).
//
// They are strict objects because a missing `listId` means the household's default
// list. A plain object drops keys it does not know, so an agent that wrote `list` for
// `listId` would have its change made to the wrong list and be told it worked.

const listIdInput = z
  .string()
  .optional()
  .describe("Which shopping list. Leave out for the family's default list.");

// Item ids are document ids, so a slash would address a different path, and Firestore
// refuses the other two shapes outright.
const itemIdInput = z
  .string()
  .regex(/^(?!\.{1,2}$)(?!__.*__$)[^/]+$/, 'That is not an item id.')
  .describe('The item id, from list_shopping_items.');

const editInput = z.strictObject({
  itemId: itemIdInput,
  listId: listIdInput,
  text: z
    .string()
    .optional()
    .describe('New name for the item. Changing it makes Salt match it to a product again.'),
  notes: z.string().optional().describe('New notes. An empty string clears them.'),
  amount: z
    .number()
    .positive()
    .nullable()
    .optional()
    .describe('New amount. null clears the amount and its unit.'),
  unit: z
    .string()
    .nullable()
    .optional()
    .describe('New unit, such as g or ml. null for a plain number of things.'),
  checked: z.boolean().optional().describe('true ticks the item off, false puts it back.'),
});
type ItemEdits = Omit<z.infer<typeof editInput>, 'itemId' | 'listId'>;

type Step = (items: readonly ShoppingListItem[]) => ReadResult<ShoppingListItem[], DomainError>;

/**
 * One domain command per edit that was given, so an omitted field is left alone. An
 * amount given without a unit keeps the item's unit, and the reverse.
 */
function editSteps(id: string, edits: ItemEdits, now: string): Step[] {
  const { text, notes, amount, unit, checked } = edits;
  const steps: Step[] = [];
  if (text !== undefined) {
    steps.push((items) => editItemRawText(items, { id, rawText: text, now }));
  }
  if (notes !== undefined) steps.push((items) => editItemNotes(items, { id, notes, now }));
  if (amount !== undefined || unit !== undefined) {
    steps.push((items) => {
      const current = items[0];
      const nextUnit = unit === undefined ? current?.unit : unit?.trim() || undefined;
      return editItemAmountUnit(items, {
        id,
        amount: amount === undefined ? current?.amount : (amount ?? undefined),
        unit: amount === null ? undefined : nextUnit,
        now,
      });
    });
  }
  if (checked !== undefined) steps.push((items) => setItemChecked(items, { id, checked, now }));
  return steps;
}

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

const itemReply = (list: ShoppingList, item: ShoppingListItem) => ({
  list: { id: list.id, name: list.name },
  item: describeItem(item),
});

function errorMessage(error: DomainError): string {
  switch (error.kind) {
    case 'NotFound':
      if (error.resource !== 'shopping-list') return 'There is no item with that id on the list.';
      return error.id === ''
        ? 'There are no shopping lists yet. Create one in the Salt app first.'
        : 'There is no shopping list with that id.';
    case 'ValidationError':
      return 'An item needs some text.';
    default:
      return 'Salt could not reach the shopping list. Try again in a moment.';
  }
}

const textResult = (text: string): CallToolResult => ({ content: [{ type: 'text', text }] });

const ids = { newListId: randomUUID, newItemId: randomUUID };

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
      outcome = result.error.kind;
      return { ...textResult(errorMessage(result.error)), isError: true };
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
      inputSchema: z.strictObject({ listId: listIdInput }),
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

  // `addItem` over `[]`, a 'manual' source and the member's first name: exactly what
  // the app writes when that person types the item in (`addItemToDefaultList` in
  // shoppingListService.svelte.ts). The new document fires `onShoppingListItemWrite`,
  // which does the product matching.
  server.registerTool(
    'add_shopping_item',
    {
      description:
        'Add one item to the family shopping list; call it once per item. The whole family sees ' +
        'it straight away. Write it as a person would, amount included ("2 lemons", "500g ' +
        'mince"): Salt splits out the amount and matches the product a few seconds later.',
      inputSchema: z.strictObject({
        text: z.string().describe('The item, for example "2 lemons".'),
        notes: z.string().optional().describe('Anything the shopper should know.'),
        listId: listIdInput,
      }),
      annotations: { destructiveHint: false },
    },
    ({ text, notes, listId }) =>
      runTool('add_shopping_item', async () => {
        const target = await targetList(listId);
        if (target.kind !== 'ok') return target;
        const { list } = target.value;
        const addedBy = identity.memberFirstName;
        const added = addItem(
          [],
          {
            rawText: text,
            ...(notes === undefined ? {} : { notes }),
            source: { kind: 'manual', ...(addedBy ? { addedBy } : {}) },
            now: new Date().toISOString(),
          },
          ids,
        );
        if (added.kind !== 'ok') return added;
        const item = added.value[0]!;
        const saved = await store.saveItem(list.id, item);
        return saved.kind === 'ok' ? success(itemReply(list, item)) : saved;
      }),
  );

  server.registerTool(
    'edit_shopping_item',
    {
      description:
        'Change an item on the family shopping list: its name, notes, amount, unit, or whether it ' +
        'is ticked off. Give only what should change. To change how many, set amount rather than ' +
        'putting the number in text.',
      inputSchema: editInput,
      annotations: { destructiveHint: true, idempotentHint: true },
    },
    ({ itemId, listId, ...edits }) =>
      runTool('edit_shopping_item', async () => {
        const target = await targetList(listId);
        if (target.kind !== 'ok') return target;
        const { list } = target.value;
        const loaded = await store.loadItem(list.id, itemId);
        if (loaded.kind !== 'ok') return loaded;
        // An empty list when the item is missing, so the domain command says NotFound.
        let items: readonly ShoppingListItem[] = loaded.value ? [loaded.value] : [];
        const steps = editSteps(itemId, edits, new Date().toISOString());
        for (const step of steps) {
          const edited = step(items);
          if (edited.kind !== 'ok') return edited;
          items = edited.value;
        }
        const item = items[0];
        if (!item) return failure({ kind: 'NotFound', resource: 'shoppingListItem', id: itemId });
        // Nothing asked for, nothing written: a pointless full-document set could
        // still undo someone else's change.
        const saved = steps.length === 0 ? success(undefined) : await store.saveItem(list.id, item);
        return saved.kind === 'ok' ? success(itemReply(list, item)) : saved;
      }),
  );

  server.registerTool(
    'remove_shopping_item',
    {
      description:
        'Take an item off the family shopping list, for everyone. There is no undo. To mark ' +
        'something as bought, use edit_shopping_item with checked instead.',
      inputSchema: z.strictObject({ itemId: itemIdInput, listId: listIdInput }),
      annotations: { destructiveHint: true, idempotentHint: false },
    },
    ({ itemId, listId }) =>
      runTool('remove_shopping_item', async () => {
        const target = await targetList(listId);
        if (target.kind !== 'ok') return target;
        const { list } = target.value;
        const loaded = await store.loadItem(list.id, itemId);
        if (loaded.kind !== 'ok') return loaded;
        const remaining = deleteItem(loaded.value ? [loaded.value] : [], { id: itemId });
        if (remaining.kind !== 'ok') return remaining;
        const deleted = await store.deleteItem(list.id, itemId);
        return deleted.kind === 'ok'
          ? success({ list: { id: list.id, name: list.name }, removedItemId: itemId })
          : deleted;
      }),
  );

  return server;
}
