import { beforeEach, describe, expect, it, vi } from 'vitest';
import { send } from './support/mcpHarness.js';

vi.mock('firebase-functions/https', () => ({
  onRequest: (_options: unknown, handler: unknown) => handler,
}));

const mockReport = vi.fn();
const mockFlush = vi.fn();
vi.mock('@salt/observability/server', () => ({
  flushServerObservability: mockFlush,
  createServerObservabilityErrorReportingAdapter: () => ({ report: mockReport }),
}));

const { makeHttpFunction } = await import('../src/httpEntrypoint.js');

beforeEach(() => {
  vi.clearAllMocks();
  mockFlush.mockResolvedValue(undefined);
});

describe('makeHttpFunction', () => {
  it('sends the handler’s status, headers and body', async () => {
    const fn = makeHttpFunction({
      options: {},
      handler: async () => new Response('hello', { status: 202, headers: { 'X-Thing': 'yes' } }),
    });
    const reply = await send(fn, {});
    expect(reply).toMatchObject({ status: 202, body: 'hello' });
    expect(reply.headers['x-thing']).toBe('yes');
  });

  it('flushes before anything is sent', async () => {
    let release = () => {};
    mockFlush.mockReturnValue(new Promise<void>((resolve) => (release = resolve)));
    const end = vi.fn();
    const fn = makeHttpFunction({ options: {}, handler: async () => new Response('x') });
    const running = (fn as unknown as (req: unknown, res: unknown) => Promise<void>)(
      {},
      { status: vi.fn(), setHeader: vi.fn(), end },
    );
    await vi.waitFor(() => expect(mockFlush).toHaveBeenCalled());
    expect(end).not.toHaveBeenCalled();
    release();
    await running;
    expect(end).toHaveBeenCalledWith('x');
  });

  it('reports a throw, flushes, and answers 500 without the message', async () => {
    const boom = new Error('details an outsider must not see');
    const fn = makeHttpFunction({ options: {}, handler: () => Promise.reject(boom) });
    const reply = await send(fn, {});
    expect(reply.status).toBe(500);
    expect(reply.body).not.toContain('details');
    expect(mockReport).toHaveBeenCalledWith(boom, undefined);
    expect(mockFlush).toHaveBeenCalledTimes(1);
  });
});
