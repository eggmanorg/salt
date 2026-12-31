# Runbook — MCP shopping-list endpoint on staging

The checklist that has to pass before any **production** agent key exists (issue
#1731). It proves the whole path on staging (`s2-stage-ccb22`): the key check, the four
tools, product matching, and what the family sees in the app.

Not yet run. Record the date and result here when it is.

Endpoint: `https://europe-west2-<project>.cloudfunctions.net/mcp`

## Before the function is first deployed

A function cannot be deployed to a project that lacks a secret it binds, so
`MCP_AGENT_KEYS` must exist in **staging and production** before the PR that adds `mcp`
merges, and in **dev** before that branch, or `main`, is next deployed there. `[]` is a
valid value and refuses everyone:

```bash
echo '[]' | firebase functions:secrets:set MCP_AGENT_KEYS --data-file - -P staging
```

## Setting keys

Format and rules are in the secrets table in [releases.md](../releases.md). Generate a
key with `openssl rand -base64 32`, put the whole array in a file **outside the repo**,
and set it:

```bash
firebase functions:secrets:set MCP_AGENT_KEYS --data-file <file> -P staging
```

When the CLI offers to redeploy the functions using the secret and destroy the stale
version, say yes. Until `mcp` is redeployed the **old** keys go on working, which matters
most when you are revoking one. Delete the file afterwards.

## The checklist

1. Set `MCP_AGENT_KEYS` on staging with two test keys: one issued to your own member
   email, one to an address that is **not** a staging member. Redeploy `mcp`.
2. Send a request with no key, with a wrong key, and with the non-member's key. Each
   gets `401` and lists nothing:

   ```bash
   curl -i -X POST https://europe-west2-s2-stage-ccb22.cloudfunctions.net/mcp -H "Content-Type: application/json" -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
   ```

   Add `-H "Authorization: Bearer <key>"` for the second and third.

3. Create a list named `MCP test` in the staging app, and connect Claude Code:

   ```bash
   claude mcp add --transport http salt-staging https://europe-west2-s2-stage-ccb22.cloudfunctions.net/mcp --header "Authorization: Bearer <key>"
   ```

   Tell the agent to use the `MCP test` list for everything below. Left to itself it
   uses the household default.

4. Ask what is on the list (nothing). Add "2 lemons", "tinned tomatoes" and "toms". In
   the app all three appear live, show you as the adder, and settle to matched within
   about 30 seconds; the lemons show amount 2.
5. Rename "toms" to "cherry tomatoes": it goes back to matching, then matches. Change
   the lemons to 3, add a note, tick off the tomatoes. Each shows live in the app.
6. Edit an item id that does not exist, and add an item with empty text. The agent gets
   a clear error and nothing changes in the app.
7. Remove all three items; they go from the app. Delete the `MCP test` list.
8. Check the **`mcp`** function's logs and PostHog error tracking for the run: no key and
   no item text. Look at `mcp` only. `onShoppingListItemWrite` logs the text of every
   item it matches (`canon.match`, `rawInput`), whoever added it and however; that
   predates this endpoint and is not a failure of this step.
9. Run the probe with your key. It passes with no `SALT_MCP_PROBE_KEY` warning:

   ```bash
   SALT_MCP_PROBE_KEY=<key> pnpm probe mcp-shopping --target staging
   ```

## Then production

Only after all nine pass: set the real keys in production's `MCP_AGENT_KEYS`, redeploy
`mcp`, and repeat steps 2 to 4 and 7 against a throwaway production list. Remove the test
keys from staging, or set it back to `[]`.
