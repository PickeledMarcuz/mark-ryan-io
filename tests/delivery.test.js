import test from 'node:test';
import assert from 'node:assert/strict';
import { sendEmail } from '../server/emailClient.js';
import { createFormHandler } from '../server/formHandler.js';
import { HttpError } from '../server/validation.js';
import {
  environment,
  NOW,
  submission,
  request,
  response,
} from './helpers/fixtures.js';

const config = {
  RESEND_API_KEY: 'test-only-key',
  CONTACT_FROM_EMAIL: 'site@example.com',
  CONTACT_TO_EMAIL: 'owner@example.com',
};
for (const missing of Object.keys(config)) {
  test(`missing ${missing} prevents any provider request`, async (t) => {
    environment(t, { ...config, [missing]: undefined });
    t.mock.method(globalThis, 'fetch', async () =>
      assert.fail('Must not contact provider'),
    );
    await assert.rejects(
      sendEmail({ subject: 'Test' }, 'test-id'),
      /configuration missing/,
    );
  });
}

test('provider rejection exposes a diagnostic status code but never its response body', async (t) => {
  environment(t, config);
  t.mock.method(
    globalThis,
    'fetch',
    async () =>
      new Response('secret recipient and API details', { status: 422 }),
  );
  await assert.rejects(
    sendEmail({ subject: 'Test' }, 'test-id'),
    (error) =>
      error.code === 'provider_422' && !error.message.includes('secret'),
  );
});

test('a pending provider request is cancellable through the configured timeout signal', async (t) => {
  environment(t, config);
  const controller = new AbortController();
  t.mock.method(AbortSignal, 'timeout', (milliseconds) => {
    assert.equal(milliseconds, 10_000);
    return controller.signal;
  });
  t.mock.method(
    globalThis,
    'fetch',
    async (_url, options) =>
      new Promise((_resolve, reject) => {
        options.signal.addEventListener(
          'abort',
          () => reject(options.signal.reason),
          { once: true },
        );
      }),
  );
  const pending = sendEmail({ subject: 'Test' }, 'test-id');
  controller.abort(new DOMException('Test timeout', 'TimeoutError'));
  await assert.rejects(pending, { name: 'TimeoutError' });
});

for (const kind of ['contact', 'booking']) {
  test(`${kind}: successful delivery has the correct recipient, reply address and attachment contract`, async (t) => {
    environment(t, config);
    t.mock.method(Date, 'now', () => NOW);
    let payload;
    t.mock.method(globalThis, 'fetch', async (_url, options) => {
      payload = JSON.parse(options.body);
      assert.equal(options.headers.Authorization, 'Bearer test-only-key');
      assert.ok(options.headers['Idempotency-Key'].startsWith(`${kind}/`));
      return Response.json({ id: 'mock-delivery-id' });
    });
    const handler = createFormHandler(kind, { limit: async () => {} });
    const res = response();
    await handler(request(submission()), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers['Cache-Control'], 'no-store');
    assert.deepEqual(payload.to, ['owner@example.com']);
    assert.equal(payload.reply_to, 'visitor@example.com');
    assert.equal(payload.from, 'site@example.com');
    if (kind === 'booking') {
      assert.equal(payload.attachments.length, 1);
      assert.ok(
        Buffer.from(payload.attachments[0].content, 'base64')
          .toString()
          .includes('BEGIN:VCALENDAR'),
      );
    } else assert.equal(payload.attachments, undefined);
  });
}

test('rate-limited submissions return retry guidance and never attempt email delivery', async () => {
  const handler = createFormHandler('contact', {
    limit: async () => {
      throw new HttpError(429, 'Please wait.');
    },
    deliver: async () => assert.fail('Unexpected delivery'),
  });
  const res = response();
  await handler(request(submission()), res);
  assert.equal(res.statusCode, 429);
  assert.equal(res.headers['Retry-After'], '600');
  assert.equal(res.headers['Cache-Control'], 'no-store');
});

test('UTF-8 body-size checks work without trusting content-length', async () => {
  const handler = createFormHandler('contact', {
    limit: async () => assert.fail('Oversize must be rejected early'),
    deliver: async () => assert.fail('Unexpected delivery'),
  });
  const res = response();
  // 5000 characters, but more than 16 KiB on the wire.
  await handler(request(submission({ extra: '😀'.repeat(5000) })), res);
  assert.equal(res.statusCode, 413);
});

test('delivery error logs omit submitted content and provider response details', async (t) => {
  t.mock.method(Date, 'now', () => NOW);
  const logger = t.mock.method(console, 'error', () => {});
  const handler = createFormHandler('contact', {
    limit: async () => {},
    deliver: async () => {
      throw new Error('private-provider-response');
    },
  });
  const res = response();
  await handler(
    request(submission({ message: 'private-client-message' })),
    res,
  );
  const logged = JSON.stringify(
    logger.mock.calls.map((call) => call.arguments),
  );
  for (const privateText of [
    'visitor@example.com',
    'private-client-message',
    'private-provider-response',
  ]) {
    assert.ok(!logged.includes(privateText));
    assert.ok(!JSON.stringify(res.body).includes(privateText));
  }
});
