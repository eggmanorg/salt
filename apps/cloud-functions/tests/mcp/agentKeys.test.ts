import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeDb, memberDoc } from '../support/fakeShoppingDb.js';

const mockLogger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
vi.mock('firebase-functions', () => ({ logger: mockLogger }));

const mockReport = vi.fn();
vi.mock('@salt/observability/server', () => ({
  flushServerObservability: vi.fn(),
  createServerObservabilityErrorReportingAdapter: () => ({ report: mockReport }),
}));

const { authenticateAgent, matchAgentKey, parseAgentKeys } =
  await import('../../src/mcp/agentKeys.js');

const GEMINI_KEY = 'g'.repeat(40);
const CLAUDE_KEY = 'c'.repeat(40);
const KEYS = JSON.stringify([
  { agent: 'Gemini', member: 'Daniel@example.com', key: GEMINI_KEY },
  { agent: 'Claude', member: 'sam@example.com', key: CLAUDE_KEY },
]);

let db: FakeDb;
const authenticate = (raw: string, header: string | undefined) =>
  authenticateAgent(db.asFirestore(), raw, header);

beforeEach(() => {
  vi.clearAllMocks();
  db = new FakeDb();
  db.docs.set('members/daniel@example.com', memberDoc('daniel@example.com', 'Daniel Example'));
  db.docs.set('members/sam@example.com', memberDoc('sam@example.com', 'Sam Example'));
});

describe('parseAgentKeys', () => {
  it('yields no keys for an empty array, an empty secret, malformed JSON or a non-array', () => {
    for (const raw of ['[]', '', '[{"agent":', '{"agent":"Gemini"}', 'null']) {
      expect(parseAgentKeys(raw)).toEqual([]);
    }
  });

  it('drops an invalid entry and keeps the others', () => {
    const raw = JSON.stringify([
      { agent: 'Short', member: 'a@example.com', key: 'too-short' },
      { agent: 'Path', member: 'a/b/c', key: GEMINI_KEY },
      { agent: 'Claude', member: 'sam@example.com', key: CLAUDE_KEY },
    ]);
    expect(parseAgentKeys(raw).map((entry) => entry.agent)).toEqual(['Claude']);
  });

  it('never logs key material, even from a secret it cannot parse', () => {
    parseAgentKeys(`${GEMINI_KEY}`);
    parseAgentKeys(`[{"agent":"x","key":"${GEMINI_KEY}"`);
    parseAgentKeys(JSON.stringify([{ agent: 1, member: 2, key: GEMINI_KEY }]));

    expect(mockLogger.error).toHaveBeenCalledTimes(3);
    // A fragment, because JSON.parse quotes only part of what it choked on.
    expect(JSON.stringify(mockLogger.error.mock.calls)).not.toContain(GEMINI_KEY.slice(0, 5));
  });
});

describe('matchAgentKey', () => {
  it('finds the entry whose key was presented, wherever it sits', () => {
    const keys = parseAgentKeys(KEYS);
    expect(matchAgentKey(keys, GEMINI_KEY)?.agent).toBe('Gemini');
    expect(matchAgentKey(keys, CLAUDE_KEY)?.agent).toBe('Claude');
    expect(matchAgentKey(keys, `${CLAUDE_KEY}x`)).toBeNull();
    expect(matchAgentKey([], CLAUDE_KEY)).toBeNull();
  });
});

describe('authenticateAgent', () => {
  it('resolves a valid key to the agent and its owner’s first name', async () => {
    // The secret spells the email with a capital; member documents are keyed lowercase.
    expect(await authenticate(KEYS, `Bearer ${GEMINI_KEY}`)).toEqual({
      kind: 'ok',
      value: { agent: 'Gemini', memberFirstName: 'Daniel' },
    });
  });

  it.each([
    ['no header', undefined],
    ['an empty bearer token', 'Bearer '],
    ['another scheme', `Basic ${GEMINI_KEY}`],
    ['an unknown key', `Bearer ${'z'.repeat(40)}`],
  ])('refuses %s', async (_name, header) => {
    expect(await authenticate(KEYS, header)).toEqual({ kind: 'ok', value: null });
  });

  it('refuses everyone when the key list is empty', async () => {
    expect(await authenticate('[]', `Bearer ${GEMINI_KEY}`)).toEqual({ kind: 'ok', value: null });
  });

  it('refuses a key whose member was removed, and leaves the others working', async () => {
    db.docs.delete('members/daniel@example.com');
    expect(await authenticate(KEYS, `Bearer ${GEMINI_KEY}`)).toEqual({ kind: 'ok', value: null });
    expect(await authenticate(KEYS, `Bearer ${CLAUDE_KEY}`)).toMatchObject({
      value: { agent: 'Claude' },
    });
  });

  it('refuses a key whose member document is invalid', async () => {
    db.docs.set('members/daniel@example.com', { name: 'Daniel' });
    expect(await authenticate(KEYS, `Bearer ${GEMINI_KEY}`)).toEqual({ kind: 'ok', value: null });
  });

  it('reports a failed member read as a failure, not as a bad key', async () => {
    db.failure = new Error('unavailable');
    expect((await authenticate(KEYS, `Bearer ${GEMINI_KEY}`)).kind).toBe('err');
    expect(mockReport).toHaveBeenCalledWith(db.failure, 'StorageError');
  });
});
