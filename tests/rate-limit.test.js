import test from 'node:test';
import assert from 'node:assert/strict';
import { checkRateLimit } from '../server/rateLimit.js';
import { environment, NOW } from './helpers/fixtures.js';

const settings = {
  VERCEL: '1',
  NODE_ENV: 'production',
  UPSTASH_REDIS_REST_URL: 'https://redis.example',
  UPSTASH_REDIS_REST_TOKEN: 'test-token',
};
const req = { headers: { 'x-vercel-forwarded-for': '192.0.2.10' } };

for (const [name, fetcher] of [
  [
    'network failure',
    async () => {
      throw new Error('private upstream details');
    },
  ],
  [
    'timeout',
    async () => {
      throw new DOMException('Timed out', 'TimeoutError');
    },
  ],
  ['HTTP rejection', async () => Response.json({ result: 1 }, { status: 401 })],
  ['non-JSON response', async () => new Response('<html>unavailable</html>')],
  [
    'Redis error',
    async () => Response.json({ error: 'private Redis details' }),
  ],
  ['missing counter', async () => Response.json({})],
  ['invalid counter', async () => Response.json({ result: '1' })],
  ['zero counter', async () => Response.json({ result: 0 })],
]) {
  test(`distributed rate limiting fails closed on ${name}`, async (t) => {
    environment(t, settings);
    t.mock.method(globalThis, 'fetch', fetcher);
    await assert.rejects(
      checkRateLimit(req),
      (error) => error.status === 503 && !/private/.test(error.message),
    );
  });
}

test('hosted requests without a trusted client address cannot use a spoofed forwarded header', async (t) => {
  environment(t, settings);
  t.mock.method(globalThis, 'fetch', async () =>
    assert.fail('Must reject before contacting Redis'),
  );
  await assert.rejects(
    checkRateLimit({ headers: { 'x-forwarded-for': 'spoofed' } }),
    (error) => error.status === 503,
  );
});

test('Redis counters are shared per client, isolated between clients and contain no raw IP', async (t) => {
  environment(t, settings);
  const keys = [];
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    const command = JSON.parse(options.body);
    keys.push(command[3]);
    assert.equal(command.at(-1), '600');
    return Response.json({ result: 1 });
  });
  await checkRateLimit(req);
  await checkRateLimit({
    headers: { ...req.headers, 'x-forwarded-for': 'spoofed' },
  });
  await checkRateLimit({ headers: { 'x-vercel-forwarded-for': '192.0.2.11' } });
  assert.equal(keys[0], keys[1]);
  assert.notEqual(keys[0], keys[2]);
  assert.ok(keys.every((key) => !key.includes('192.0.2')));
});

test('standalone production requires shared rate limiting too', async (t) => {
  environment(t, {
    ...settings,
    VERCEL: undefined,
    UPSTASH_REDIS_REST_TOKEN: undefined,
  });
  t.mock.method(globalThis, 'fetch', async () =>
    assert.fail('No configured service'),
  );
  await assert.rejects(
    checkRateLimit({ headers: {}, socket: { remoteAddress: '127.0.0.1' } }),
    (error) => error.status === 503,
  );
});

test('local limits reset after expiry and ignore client-supplied forwarding headers', async (t) => {
  environment(t, {
    VERCEL: undefined,
    NODE_ENV: 'test',
    UPSTASH_REDIS_REST_URL: undefined,
    UPSTASH_REDIS_REST_TOKEN: undefined,
  });
  let now = NOW;
  t.mock.method(Date, 'now', () => now);
  t.mock.method(globalThis, 'fetch', async () =>
    assert.fail('Local limiter should not use the network'),
  );
  const local = { headers: {}, socket: { remoteAddress: '192.0.2.90' } };
  for (let i = 0; i < 5; i++) await checkRateLimit(local);
  await assert.rejects(
    checkRateLimit({
      ...local,
      headers: { 'x-forwarded-for': 'different-client' },
    }),
    (error) => error.status === 429,
  );
  await checkRateLimit({ ...local, socket: { remoteAddress: '192.0.2.91' } });
  now += 600_000;
  await checkRateLimit(local);
});
