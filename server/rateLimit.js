import { createHmac } from 'node:crypto';
import { HttpError } from './validation.js';

const localBuckets = new Map();
const WINDOW_SECONDS = 600;
const LIMIT = 5;
const script =
  "local n = redis.call('INCR', KEYS[1]); if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end; return n";

export async function checkRateLimit(request) {
  const hosted = process.env.VERCEL || process.env.NODE_ENV === 'production';
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  // Only trust the platform-owned header on Vercel; never arbitrary forwarded headers.
  const ip = process.env.VERCEL
    ? request.headers['x-vercel-forwarded-for']?.split(',')[0].trim()
    : request.socket?.remoteAddress;
  if (!ip)
    throw new HttpError(
      503,
      'The form is temporarily unavailable. Please try again later.',
    );
  if (!url || !token) {
    if (hosted)
      throw new HttpError(
        503,
        'The form is temporarily unavailable. Please try again later.',
      );
    const now = Date.now();
    for (const [key, bucket] of localBuckets)
      if (bucket.expires <= now) localBuckets.delete(key);
    const bucket = localBuckets.get(ip) || {
      count: 0,
      expires: now + WINDOW_SECONDS * 1000,
    };
    bucket.count += 1;
    localBuckets.set(ip, bucket);
    if (bucket.count > LIMIT)
      throw new HttpError(
        429,
        'Too many requests. Please try again in 10 minutes.',
      );
    return;
  }
  try {
    // Pseudonymous keys expire after ten minutes; no raw IP is stored in Redis.
    const key = `forms:${createHmac('sha256', token).update(ip).digest('hex')}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['EVAL', script, '1', key, String(WINDOW_SECONDS)]),
      signal: AbortSignal.timeout(3000),
    });
    const data = await response.json();
    if (
      !response.ok ||
      data.error ||
      !Number.isInteger(data.result) ||
      data.result < 1
    )
      throw new Error('Rate limit service unavailable');
    if (data.result > LIMIT)
      throw new HttpError(
        429,
        'Too many requests. Please try again in 10 minutes.',
      );
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(
      503,
      'The form is temporarily unavailable. Please try again later.',
    );
  }
}
