import { createHash } from 'node:crypto';
import { HttpError, MAX_BODY_BYTES, validateSubmission } from './validation.js';
import { checkRateLimit } from './rateLimit.js';
import { sendEmail } from './emailClient.js';
import { createCalendarNote } from './calendar.js';

export function createFormHandler(
  kind,
  { deliver = sendEmail, limit = checkRateLimit } = {},
) {
  return async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST');
      return response.status(405).json({ error: 'Method not allowed.' });
    }
    try {
      if (
        !/^application\/json(?:\s*;|$)/i.test(
          request.headers['content-type'] || '',
        )
      )
        throw new HttpError(415, 'Send the form as JSON.');
      if (request.headers['sec-fetch-site'] === 'cross-site')
        throw new HttpError(403, 'Submit this form from the website.');
      if (
        Number(request.headers['content-length']) > MAX_BODY_BYTES ||
        Buffer.byteLength(JSON.stringify(request.body ?? null)) > MAX_BODY_BYTES
      )
        throw new HttpError(413, 'The message is too large.');
      await limit(request);
      if (request.body?.website)
        throw new HttpError(400, 'Unable to submit this form.');
      const values = validateSubmission(request.body, kind);
      const payload = {
        reply_to: values.email,
        subject:
          kind === 'booking'
            ? `Intro request from ${values.name}`
            : `Website enquiry from ${values.name}`,
        text: [
          `Name: ${values.name}`,
          `Email: ${values.email}`,
          kind === 'booking'
            ? `Preferred time: ${values.requestedAt} (UTC)\nThis time is not confirmed.`
            : '',
          '',
          values.message,
        ].join('\n'),
      };
      if (kind === 'booking')
        payload.attachments = [
          {
            filename: 'intro-request.ics',
            content: Buffer.from(createCalendarNote(values)).toString('base64'),
          },
        ];
      const key = `${kind}/${createHash('sha256').update(JSON.stringify(values)).digest('hex')}`;
      await deliver(payload, key);
      return response.status(200).json({ ok: true });
    } catch (error) {
      const status = error instanceof HttpError ? error.status : 503;
      if (status === 429) response.setHeader('Retry-After', '600');
      // Avoid recording submitted content, email addresses, or provider response bodies.
      if (status >= 500)
        console.error('Form delivery failed', {
          kind,
          status,
          code: error.code || error.name,
        });
      return response
        .status(status)
        .json({
          error:
            error instanceof HttpError
              ? error.message
              : 'Unable to send right now. Please try again shortly.',
        });
    }
  };
}
