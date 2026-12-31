import { onRequest, type HttpsOptions, type Request } from 'firebase-functions/https';
import { flushServerObservability } from '@salt/observability/server';
import { reportServerError } from './observability/reportServerError.js';

// ─── The HTTP entrypoint (issue #1731) ────────────────────────────────────────
//
// The `onRequest` sibling of `makeCallable` (tracedCallable.ts) and
// `withFirestoreTrigger` (triggers/triggerEntrypoint.ts), for the same reason
// (#920): the report-on-throw catch and the observability flush belong to the
// wrapper, not to each function that remembers them. A bare `onRequest` anywhere
// else in src fails tests/entrypointFactory.test.ts.
//
// The handler RETURNS its response instead of writing to `res`, because the flush
// has to happen before the response is sent. Cloud Run may withdraw the CPU as soon
// as a response completes, so a flush that starts afterwards can be lost. The body
// is read to the end before anything is sent, which rules out streaming handlers.
//
// NO AUTH AND NO APP CHECK. `onRequest` has neither, and neither does this wrapper:
// a handler built on it is reachable by anyone and must do its own check.
export interface HttpFunctionConfig {
  options: HttpsOptions;
  handler: (request: Request) => Promise<Response>;
}

export function makeHttpFunction({ options, handler }: HttpFunctionConfig) {
  return onRequest(options, async (request, res) => {
    let status = 500;
    let headers: [string, string][] = [['content-type', 'application/json']];
    let body = JSON.stringify({ error: 'Internal error' });
    try {
      const response = await handler(request);
      body = await response.text();
      status = response.status;
      headers = [...response.headers];
    } catch (err) {
      reportServerError(err);
    } finally {
      await flushServerObservability();
    }
    res.status(status);
    for (const [name, value] of headers) res.setHeader(name, value);
    res.end(body);
  });
}
