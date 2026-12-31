import type { Firestore } from 'firebase-admin/firestore';

// An in-memory stand-in for the slice of the Admin SDK the MCP function uses:
// documents keyed by full path, collections derived from those keys, and results in
// document-id order as Firestore returns them.
export class FakeDb {
  readonly docs = new Map<string, Record<string, unknown>>();
  /** Set to make reads and writes reject, as an outage would. */
  failure: Error | null = null;
  /** Limits `failure` to paths starting with this. */
  failurePath = '';

  /** Set to make writes alone reject. */
  readOnly: Error | null = null;

  private check(path: string): void {
    if (this.failure && path.startsWith(this.failurePath)) throw this.failure;
  }

  private doc(path: string) {
    return {
      get: async () => {
        this.check(path);
        return this.snapshot(path);
      },
      set: async (data: Record<string, unknown>) => {
        this.check(path);
        if (this.readOnly) throw this.readOnly;
        this.docs.set(path, data);
      },
      delete: async () => {
        this.check(path);
        if (this.readOnly) throw this.readOnly;
        this.docs.delete(path);
      },
      collection: (name: string) => this.collection(`${path}/${name}`),
    };
  }

  private snapshot(path: string) {
    return {
      id: path.split('/').pop() as string,
      exists: this.docs.has(path),
      data: () => this.docs.get(path),
    };
  }

  collection(path: string) {
    return {
      doc: (id: string) => this.doc(`${path}/${id}`),
      get: async () => {
        this.check(path);
        const children = [...this.docs.keys()].filter(
          (key) => key.startsWith(`${path}/`) && !key.slice(path.length + 1).includes('/'),
        );
        return { docs: children.sort().map((key) => this.snapshot(key)) };
      },
    };
  }

  asFirestore(): Firestore {
    return this as unknown as Firestore;
  }
}

const AT = '2026-12-01T09:00:00.000Z';

export function memberDoc(email: string, name: string) {
  return { id: email, schemaVersion: 1, name, email, admin: false, sortOrder: 0, updatedAt: AT };
}

export function listDoc(id: string, name: string) {
  return { id, name, schemaVersion: 1, createdAt: AT, updatedAt: AT };
}

export function itemDoc(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    rawText: 'milk',
    notes: '',
    sources: [{ kind: 'manual', addedBy: 'Sam' }],
    canonId: 'canon-milk',
    matchState: 'matched',
    checked: false,
    needsCheck: false,
    schemaVersion: 1,
    createdAt: AT,
    updatedAt: AT,
    ...overrides,
  };
}
