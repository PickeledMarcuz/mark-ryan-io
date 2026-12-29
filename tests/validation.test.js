import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSubmission } from '../server/validation.js';
import { NOW, submission } from './helpers/fixtures.js';

const validate = (values, kind = 'contact') =>
  validateSubmission(values, kind, NOW);
const invalid = (values, kind) =>
  assert.throws(
    () => validate(values, kind),
    (error) => error.status === 400,
  );

test('valid input is trimmed without mutating the caller or discarding message formatting', () => {
  const body = submission({
    name: '  Zoë Example  ',
    email: ' visitor+advisory@example.com ',
    message: '  First line\r\n\tSecond line  ',
  });
  const original = { ...body };
  const result = validate(body);
  assert.equal(result.name, 'Zoë Example');
  assert.equal(result.email, 'visitor+advisory@example.com');
  assert.equal(result.message, 'First line\r\n\tSecond line');
  assert.deepEqual(body, original);
});

for (const [field, maximum, kind] of [
  ['name', 120, 'contact'],
  ['message', 3000, 'contact'],
  ['message', 1200, 'booking'],
]) {
  test(`${kind}: ${field} accepts the length limit and rejects one character beyond it`, () => {
    assert.equal(
      validate(submission({ [field]: 'x'.repeat(maximum) }), kind)[field]
        .length,
      maximum,
    );
    invalid(submission({ [field]: 'x'.repeat(maximum + 1) }), kind);
  });
}

test('email maximum length is enforced independently of format', () => {
  const email = 'a'.repeat(60) + '@' + 'b'.repeat(60) + '.' + 'c'.repeat(58);
  assert.equal(email.length, 180);
  assert.equal(validate(submission({ email })).email, email);
  invalid(submission({ email: `a${email}` }));
});

test('required fields reject blank text and non-string JSON values', () => {
  for (const field of [
    'name',
    'email',
    'message',
    'submissionId',
    'submittedAt',
  ]) {
    for (const value of ['', ' \t ', null, undefined, 7, false, {}, []])
      invalid(submission({ [field]: value }));
  }
});

test('booking context is optional but the preferred time is mandatory', () => {
  assert.equal(
    validate(submission({ message: undefined }), 'booking').message,
    '',
  );
  invalid(submission({ requestedAt: undefined }), 'booking');
  invalid(submission({ message: undefined }), 'contact');
});

test('control characters are rejected while ordinary multiline messages are retained', () => {
  for (const character of ['\0', '\x01', '\x7f']) {
    for (const field of ['name', 'email', 'message'])
      invalid(submission({ [field]: `a${character}b` }));
  }
  for (const field of ['name', 'email'])
    invalid(submission({ [field]: 'first\nsecond' }));
  assert.equal(
    validate(submission({ message: 'first\nsecond\r\n\tthird' })).message,
    'first\nsecond\r\n\tthird',
  );
});

test('email rejects missing domains, address lists and display-name syntax', () => {
  for (const email of [
    'a@',
    '@example.com',
    'a@example',
    'a@@example.com',
    'a b@example.com',
    'a@example.com,b@example.com',
    'Name <a@example.com>',
  ])
    invalid(submission({ email }));
});

test('submission identity requires a version-4 UUID', () => {
  for (const submissionId of [
    '',
    'not-a-uuid',
    '01234567-1234-1123-8123-012345678901',
    '01234567-1234-4123-0123-012345678901',
  ])
    invalid(submission({ submissionId }));
});

test('submission timestamp expiry and clock-skew boundaries are explicit', () => {
  for (const offset of [-86_400_000, 60_000])
    validate(submission({ submittedAt: new Date(NOW + offset).toISOString() }));
  for (const offset of [-86_400_001, 60_001])
    invalid(submission({ submittedAt: new Date(NOW + offset).toISOString() }));
  invalid(submission({ submittedAt: 'not a date' }));
});

test('booking window excludes the present and includes the final allowed instant', () => {
  invalid(submission({ requestedAt: new Date(NOW).toISOString() }), 'booking');
  for (const offset of [1, 366 * 86_400_000])
    validate(
      submission({ requestedAt: new Date(NOW + offset).toISOString() }),
      'booking',
    );
  invalid(
    submission({
      requestedAt: new Date(NOW + 366 * 86_400_000 + 1).toISOString(),
    }),
    'booking',
  );
});

test('booking dates must be real UTC calendar instants, not normalized impossible dates', () => {
  for (const requestedAt of [
    '2030-02-30T14:00:00.000Z',
    '2030-02-01T24:00:00Z',
    '2030-02-01',
    '2030-02-01T14:00:00',
    '2030-02-01T14:00:00+01:00',
  ])
    invalid(submission({ requestedAt }), 'booking');
  assert.equal(
    validate(submission({ requestedAt: '2030-02-01T14:00:00Z' }), 'booking')
      .requestedAt,
    '2030-02-01T14:00:00.000Z',
  );
});
