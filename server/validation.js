export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const MAX_BODY_BYTES = 16 * 1024;

function field(body, key, max, required = true, multiline = false) {
  const value = body[key] ?? '';
  const invalidControl =
    typeof value === 'string' &&
    Array.from(value).some((character) => {
      const code = character.codePointAt(0);
      return (
        code === 127 ||
        (code < 32 && !(multiline && [9, 10, 13].includes(code)))
      );
    });
  if (typeof value !== 'string' || value.length > max || invalidControl) {
    throw new HttpError(400, `Please check the ${key} field.`);
  }
  const trimmed = value.trim();
  if (required && !trimmed)
    throw new HttpError(400, `The ${key} field is required.`);
  return trimmed;
}

export function validateSubmission(body, kind, now = Date.now()) {
  if (!body || typeof body !== 'object' || Array.isArray(body))
    throw new HttpError(400, 'A JSON object is required.');
  const name = field(body, 'name', 120);
  const email = field(body, 'email', 180);
  if (!/^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]+$/.test(email)) {
    throw new HttpError(400, 'Enter a valid email address.');
  }
  const message = field(
    body,
    'message',
    kind === 'booking' ? 1200 : 3000,
    kind !== 'booking',
    true,
  );
  const submissionId = field(body, 'submissionId', 36);
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      submissionId,
    )
  ) {
    throw new HttpError(400, 'Reload the page and try again.');
  }
  const submittedAt = field(body, 'submittedAt', 30);
  const timestamp = Date.parse(submittedAt);
  if (
    !Number.isFinite(timestamp) ||
    timestamp > now + 60_000 ||
    timestamp < now - 86_400_000
  ) {
    throw new HttpError(
      400,
      'This request has expired. Reload the page and try again.',
    );
  }
  const values = {
    name,
    email,
    message,
    submissionId,
    submittedAt: new Date(timestamp).toISOString(),
  };
  if (kind === 'booking') {
    const requestedAt = field(body, 'requestedAt', 30);
    const start = Date.parse(requestedAt);
    if (
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(requestedAt) ||
      !Number.isFinite(start) ||
      new Date(start).toISOString() !==
        (requestedAt.includes('.')
          ? requestedAt
          : requestedAt.replace('Z', '.000Z')) ||
      start <= now ||
      start > now + 366 * 86_400_000
    ) {
      throw new HttpError(400, 'Choose a future time within the next year.');
    }
    values.requestedAt = new Date(start).toISOString();
  }
  return values;
}
