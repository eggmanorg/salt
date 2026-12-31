import { createHash, timingSafeEqual } from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { z } from 'zod';
import { memberFirstName, normaliseMemberEmail } from '@salt/domain';
import { MemberSchema } from '@salt/domain/schemas';
import { failure, success, type DomainError, type ReadResult } from '@salt/shared-types';
import { reportServerError } from '../observability/reportServerError.js';

// Who is calling the MCP endpoint (issue #1731).
//
// `MCP_AGENT_KEYS` is a JSON array of { agent, member, key }: one key per agent,
// each issued to one family member. This check is the endpoint's ONLY gate, since an
// external agent cannot mint an App Check token.
//
// NOTHING here logs a parse error's message. `JSON.parse` quotes the text it choked
// on, and that text is the keys.

// Long enough that guessing is hopeless; `openssl rand -base64 32` gives 44.
const MIN_KEY_LENGTH = 32;

const AgentKeySchema = z.object({
  agent: z.string().min(1),
  // A `members/{email}` document id, so a slash would address a different path.
  member: z.string().regex(/^[^/]+$/),
  key: z.string().min(MIN_KEY_LENGTH),
});

export type AgentKey = z.infer<typeof AgentKeySchema>;

export interface AgentIdentity {
  /** For the function's own logs only; never written to an item. */
  readonly agent: string;
  readonly memberFirstName: string;
}

/**
 * Read the secret's value. An entry that does not parse is dropped on its own, so a
 * typo in one agent's entry does not cut the others off; a value that is not a JSON
 * array yields no keys, which refuses everyone.
 */
export function parseAgentKeys(raw: string): readonly AgentKey[] {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    logger.error('mcp: MCP_AGENT_KEYS is not valid JSON, refusing every agent');
    return [];
  }
  if (!Array.isArray(value)) {
    logger.error('mcp: MCP_AGENT_KEYS is not a JSON array, refusing every agent');
    return [];
  }
  return value.flatMap((entry, index) => {
    const parsed = AgentKeySchema.safeParse(entry);
    if (parsed.success) return [parsed.data];
    logger.error('mcp: ignoring an invalid MCP_AGENT_KEYS entry', {
      index,
      fields: parsed.error.issues.map((issue) => issue.path.join('.')),
    });
    return [];
  });
}

const digest = (value: string): Buffer => createHash('sha256').update(value).digest();

/**
 * The entry whose key was presented. Digests are compared because `timingSafeEqual`
 * needs equal lengths, and every entry is compared so that the time taken does not
 * say which one matched.
 */
export function matchAgentKey(keys: readonly AgentKey[], presented: string): AgentKey | null {
  const presentedDigest = digest(presented);
  let match: AgentKey | null = null;
  for (const entry of keys) {
    if (timingSafeEqual(digest(entry.key), presentedDigest)) match = entry;
  }
  return match;
}

function bearerToken(authorization: string | undefined): string | null {
  return /^Bearer +(\S+)$/i.exec(authorization ?? '')?.[1] ?? null;
}

/**
 * `ok(null)` is a refusal: no key, an unknown key, or a key whose member is gone. A
 * failure means the member could not be read. That refuses the request too, but the
 * caller must not tell the agent its key is bad.
 */
export async function authenticateAgent(
  db: Firestore,
  rawKeys: string,
  authorization: string | undefined,
): Promise<ReadResult<AgentIdentity | null, DomainError>> {
  const token = bearerToken(authorization);
  if (token === null) return success(null);
  const entry = matchAgentKey(parseAgentKeys(rawKeys), token);
  if (entry === null) return success(null);

  try {
    const snap = await db.collection('members').doc(normaliseMemberEmail(entry.member)).get();
    const member = MemberSchema.safeParse(snap.data());
    if (!member.success) {
      logger.warn('mcp: refusing a key whose member is missing or invalid', { agent: entry.agent });
      return success(null);
    }
    return success({ agent: entry.agent, memberFirstName: memberFirstName(member.data.name) });
  } catch (err) {
    logger.error('mcp: member read failed', { agent: entry.agent });
    reportServerError(err, 'StorageError');
    return failure({ kind: 'StorageError', reason: 'unavailable' });
  }
}
