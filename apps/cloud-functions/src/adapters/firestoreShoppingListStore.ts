import type { Firestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import type { ShoppingList, ShoppingListItem } from '@salt/domain';
import {
  ShoppingListItemSchema,
  ShoppingListSchema,
  ShoppingListsConfigSchema,
} from '@salt/domain/schemas';
import { failure, success, type DomainError, type ReadResult } from '@salt/shared-types';
import { reportServerError } from '../observability/reportServerError.js';

// Admin-SDK access to `shoppingLists/{listId}/items/{itemId}` for the MCP function
// (issue #1731). The browser's equivalent is `firebase-sync`, which cannot run here
// (Rule 2). Reads follow the same contract: a list read skips a document that does
// not parse and logs it, and the DOCUMENT id wins over the `id` field.

const LISTS = 'shoppingLists';
const ITEMS = 'items';

export interface ShoppingListStore {
  listLists(): Promise<ReadResult<readonly ShoppingList[], DomainError>>;
  /** `''` when no default is configured. The list it names may no longer exist. */
  loadDefaultListId(): Promise<ReadResult<string, DomainError>>;
  listItems(listId: string): Promise<ReadResult<readonly ShoppingListItem[], DomainError>>;
  /** `null` when there is no such item, or it does not parse. */
  loadItem(
    listId: string,
    itemId: string,
  ): Promise<ReadResult<ShoppingListItem | null, DomainError>>;
  /** A full-document set, as the browser's save is (LWW per document). */
  saveItem(listId: string, item: ShoppingListItem): Promise<ReadResult<void, DomainError>>;
  deleteItem(listId: string, itemId: string): Promise<ReadResult<void, DomainError>>;
}

interface Schema<T> {
  safeParse(
    data: unknown,
  ): { success: true; data: T } | { success: false; error: { issues: { path: PropertyKey[] }[] } };
}

interface Doc {
  readonly id: string;
  data(): unknown;
}

// Logs WHICH fields were wrong and never their values: item text is user content.
function parseDoc<T extends { id: string }>(doc: Doc, schema: Schema<T>, label: string): T | null {
  const parsed = schema.safeParse(doc.data());
  if (parsed.success) return { ...parsed.data, id: doc.id };
  logger.error(`firestoreShoppingListStore: invalid ${label} doc, skipping`, {
    id: doc.id,
    fields: parsed.error.issues.map((issue) => issue.path.join('.')),
  });
  return null;
}

// Reported here, where the genuine cause still exists; callers see only the category.
async function guard<T>(
  operation: string,
  run: () => Promise<T>,
): Promise<ReadResult<T, DomainError>> {
  try {
    return success(await run());
  } catch (err) {
    logger.error('firestoreShoppingListStore: operation failed', { operation });
    reportServerError(err, 'StorageError');
    return failure({ kind: 'StorageError', reason: 'unavailable' });
  }
}

export function createFirestoreShoppingListStore(db: Firestore): ShoppingListStore {
  const itemsOf = (listId: string) => db.collection(LISTS).doc(listId).collection(ITEMS);

  return {
    listLists: () =>
      guard('listLists', async () => {
        const snap = await db.collection(LISTS).get();
        return snap.docs.flatMap((doc) => parseDoc(doc, ShoppingListSchema, 'list') ?? []);
      }),

    loadDefaultListId: () =>
      guard('loadDefaultListId', async () => {
        const snap = await db.collection('shoppingListsConfig').doc('singleton').get();
        const parsed = ShoppingListsConfigSchema.safeParse(snap.data() ?? {});
        return parsed.success ? parsed.data.defaultListId : '';
      }),

    listItems: (listId) =>
      guard('listItems', async () => {
        const snap = await itemsOf(listId).get();
        return snap.docs.flatMap((doc) => parseDoc(doc, ShoppingListItemSchema, 'item') ?? []);
      }),

    loadItem: (listId, itemId) =>
      guard('loadItem', async () => {
        const snap = await itemsOf(listId).doc(itemId).get();
        return snap.exists ? parseDoc(snap, ShoppingListItemSchema, 'item') : null;
      }),

    saveItem: (listId, item) =>
      guard('saveItem', async () => {
        await itemsOf(listId).doc(item.id).set(item);
      }),

    deleteItem: (listId, itemId) =>
      guard('deleteItem', async () => {
        await itemsOf(listId).doc(itemId).delete();
      }),
  };
}
