const formatDate = (value) =>
  new Date(value)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
const escapeText = (value) =>
  value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');

function foldLine(line) {
  let output = '';
  let bytes = 0;
  for (const character of line) {
    const size = Buffer.byteLength(character);
    if (bytes + size > 75) {
      output += '\r\n ';
      bytes = 1;
    }
    output += character;
    bytes += size;
  }
  return output;
}

// A tentative calendar note, not a meeting invitation sent on behalf of a visitor.
// Stable fields ensure retrying the same submission produces an identical email.
export function createCalendarNote({
  name,
  email,
  requestedAt,
  message,
  submittedAt,
  submissionId,
}) {
  const description = [
    `Requested by ${name} (${email}).`,
    'Preferred time only; confirmation is required.',
    message,
  ]
    .filter(Boolean)
    .join('\n\n');
  return (
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Mark Ryan//Intro Request//EN',
      'CALSCALE:GREGORIAN',
        'BEGIN:VEVENT',
      `UID:${submissionId}@mark-ryan.io`,
      `DTSTAMP:${formatDate(submittedAt)}`,
      `DTSTART:${formatDate(requestedAt)}`,
      `DTEND:${formatDate(new Date(new Date(requestedAt).getTime() + 3_600_000))}`,
      'SUMMARY:Intro conversation request — awaiting confirmation',
      'STATUS:TENTATIVE',
      'TRANSP:TRANSPARENT',
      `DESCRIPTION:${escapeText(description)}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ]
      .map(foldLine)
      .join('\r\n') + '\r\n'
  );
}
