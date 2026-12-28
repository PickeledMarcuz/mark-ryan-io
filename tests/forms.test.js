import test from 'node:test';
import assert from 'node:assert/strict';
import ICAL from 'ical.js';
import { createFormHandler } from '../server/formHandler.js';
import { sendEmail } from '../server/emailClient.js';
import { checkRateLimit } from '../server/rateLimit.js';
import { createCalendarNote } from '../server/calendar.js';
import { postForm } from '../src/lib/forms.js';

const valid = () => ({
  name: 'Test Visitor',
  email: 'visitor@example.com',
  message: 'Architecture review',
  submissionId: '01234567-1234-4123-8123-012345678901',
  submittedAt: new Date().toISOString(),
  requestedAt: new Date(Date.now() + 86_400_000).toISOString(),
});
function response() {
  return {
    headers: {},
    statusCode: 200,
    setHeader(key, value) {
      this.headers[key] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}
const request = (body, extra = {}) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body,
  ...extra,
});

test('handlers reject invalid submissions before attempting delivery', async () => {
  let deliveries = 0;
  const handler = createFormHandler('booking', {
    limit: async () => {},
    deliver: async () => {
      deliveries++;
    },
  });
  for (const body of [
    null,
    [],
    { ...valid(), name: {} },
    { ...valid(), email: 'invalid' },
    { ...valid(), name: 'x'.repeat(121) },
    { ...valid(), email: 'test@example.com\r\nInjected: value' },
    { ...valid(), requestedAt: '2020-01-01T10:00:00Z' },
    { ...valid(), requestedAt: 'not a date' },
    { ...valid(), website: 'bot.example' },
    { ...valid(), submissionId: '' },
  ]) {
    const res = response();
    await handler(request(body), res);
    assert.equal(res.statusCode, 400);
  }
  assert.equal(deliveries, 0);
});

test('methods, content type, size and cross-site requests are restricted', async () => {
  const handler = createFormHandler('contact', {
    limit: async () => {},
    deliver: async () => assert.fail('Unexpected delivery'),
  });
  for (const [extra, expected] of [
    [{ method: 'GET' }, 405],
    [{ headers: { 'content-type': 'text/plain' } }, 415],
    [
      {
        headers: {
          'content-type': 'application/json',
          'content-length': '17000',
        },
      },
      413,
    ],
    [
      {
        headers: {
          'content-type': 'application/json',
          'sec-fetch-site': 'cross-site',
        },
      },
      403,
    ],
  ]) {
    const res = response();
    await handler(request(valid(), extra), res);
    assert.equal(res.statusCode, expected);
    if (expected === 405) assert.equal(res.headers.Allow, 'POST');
  }
});

test('booking retries preserve payload and idempotency key, changed requests differ', async () => {
  const sent = [];
  const handler = createFormHandler('booking', {
    limit: async () => {},
    deliver: async (...args) => sent.push(args),
  });
  const body = valid();
  for (const values of [
    body,
    body,
    { ...body, message: 'Different context' },
  ]) {
    const res = response();
    await handler(request(values), res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { ok: true });
  }
  assert.deepEqual(sent[0], sent[1]);
  assert.notEqual(sent[0][1], sent[2][1]);
});

test('provider failures and timeouts never expose internal details', async (t) => {
  t.mock.method(console, 'error', () => {});
  for (const error of [
    new Error('secret provider response'),
    new DOMException('secret timeout', 'TimeoutError'),
  ]) {
    const handler = createFormHandler('contact', {
      limit: async () => {},
      deliver: async () => {
        throw error;
      },
    });
    const res = response();
    await handler(request(valid()), res);
    assert.equal(res.statusCode, 503);
    assert.equal(
      res.body.error,
      'Unable to send right now. Please try again shortly.',
    );
  }
});

test('calendar parses as a tentative UTC event with exact Unicode text and one-hour duration', () => {
  const values = {
    ...valid(),
    name: 'Zoë, Example; Inc',
    message: 'First line\nSecond line; comma, slash \\ ' + 'é'.repeat(150),
  };
  const text = createCalendarNote(values);
  for (const line of text.split('\r\n'))
    assert.ok(Buffer.byteLength(line) <= 75);
  const calendar = new ICAL.Component(ICAL.parse(text));
  const component = calendar.getFirstSubcomponent('vevent');
  const event = new ICAL.Event(component);
  assert.equal(calendar.getFirstPropertyValue('method'), null);
  assert.equal(component.getFirstPropertyValue('status'), 'TENTATIVE');
  assert.equal(component.getFirstPropertyValue('organizer'), null);
  assert.equal(
    event.endDate.toJSDate() - event.startDate.toJSDate(),
    3_600_000,
  );
  assert.equal(
    event.startDate.toJSDate().getTime(),
    Math.floor(Date.parse(values.requestedAt) / 1000) * 1000,
  );
  assert.ok(event.description.includes(values.message));
});

test('delivery uses provider idempotency, a bounded signal, and fixed configured recipients', async (t) => {
  const saved = { ...process.env };
  t.after(() => {
    process.env = saved;
  });
  Object.assign(process.env, {
    RESEND_API_KEY: 'test-key',
    CONTACT_FROM_EMAIL: 'site@example.com',
    CONTACT_TO_EMAIL: 'owner@example.com',
  });
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.resend.com/emails');
    assert.equal(options.headers['Idempotency-Key'], 'test-id');
    assert.ok(options.signal instanceof AbortSignal);
    assert.deepEqual(JSON.parse(options.body).to, ['owner@example.com']);
    return new Response('{}', { status: 200 });
  });
  await sendEmail(
    { to: ['untrusted@example.com'], subject: 'Test', text: 'Test' },
    'test-id',
  );
});

test('distributed limit rejects excess traffic and fails closed when unconfigured in production', async (t) => {
  const saved = { ...process.env };
  t.after(() => {
    process.env = saved;
  });
  Object.assign(process.env, {
    VERCEL: '1',
    UPSTASH_REDIS_REST_URL: 'https://redis.example',
    UPSTASH_REDIS_REST_TOKEN: 'test-token',
  });
  let count = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://redis.example');
    const command = JSON.parse(options.body);
    assert.equal(command[0], 'EVAL');
    assert.ok(!command[3].includes('192.0.2.1'));
    return Response.json({ result: ++count });
  });
  const req = request(valid(), {
    headers: { 'x-vercel-forwarded-for': '192.0.2.1' },
  });
  for (let i = 0; i < 5; i++) await checkRateLimit(req);
  await assert.rejects(checkRateLimit(req), (error) => error.status === 429);
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  await assert.rejects(checkRateLimit(req), (error) => error.status === 503);
});

test('frontend handles JSON errors, HTML gateway failures, timeouts, and malformed success', async () => {
  await assert.rejects(
    postForm(
      '/api/contact',
      {},
      async () => new Response('<html>Error</html>', { status: 502 }),
    ),
    /Unable to send/,
  );
  await assert.rejects(
    postForm('/api/contact', {}, async () =>
      Response.json({ error: 'Please wait.' }, { status: 429 }),
    ),
    /Please wait/,
  );
  await assert.rejects(
    postForm('/api/contact', {}, async () => {
      throw new DOMException('Timeout', 'TimeoutError');
    }),
    /Unable to confirm/,
  );
  await assert.rejects(
    postForm('/api/contact', {}, async () => Response.json({})),
    /Unable to confirm/,
  );
  await postForm('/api/contact', {}, async () => Response.json({ ok: true }));
});
