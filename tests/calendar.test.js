import test from 'node:test';
import assert from 'node:assert/strict';
import ICAL from 'ical.js';
import { createCalendarNote } from '../server/calendar.js';
import { submission } from './helpers/fixtures.js';

for (const [label, start, end] of [
  ['year boundary', '2030-12-31T23:30:00.000Z', '2031-01-01T00:30:00.000Z'],
  ['leap day', '2032-02-29T23:30:00.000Z', '2032-03-01T00:30:00.000Z'],
]) {
  test(`calendar preserves an exact one-hour interval across a ${label}`, () => {
    const calendar = new ICAL.Component(
      ICAL.parse(createCalendarNote(submission({ requestedAt: start }))),
    );
    const event = new ICAL.Event(calendar.getFirstSubcomponent('vevent'));
    assert.equal(event.startDate.toJSDate().toISOString(), start);
    assert.equal(event.endDate.toJSDate().toISOString(), end);
  });
}

test('calendar folding retains four-byte Unicode and escapes all user newlines without creating properties', () => {
  const message =
    '😀'.repeat(60) +
    '\r\nSUMMARY:Untrusted title\rATTENDEE:mailto:other@example.com\nSemicolon; comma, backslash\\';
  const text = createCalendarNote(submission({ message }));
  for (const line of text.split('\r\n'))
    assert.ok(Buffer.byteLength(line) <= 75);
  assert.ok(text.endsWith('\r\n'));
  const component = new ICAL.Component(ICAL.parse(text)).getFirstSubcomponent(
    'vevent',
  );
  assert.equal(component.getAllProperties('summary').length, 1);
  assert.equal(component.getAllProperties('attendee').length, 0);
  assert.ok(
    component
      .getFirstPropertyValue('description')
      .endsWith(message.replace(/\r\n|\r/g, '\n')),
  );
});
