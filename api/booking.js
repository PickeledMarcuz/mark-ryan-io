import { normalizeText, requirePost, sendEmail } from '../server/emailClient.js';

function formatIcsDate(date) {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(value) {
  return normalizeText(value, 1000)
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function createCalendarInvite({ name, email, startDate, message }) {
  const endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
  const uid = `${Date.now()}-${Math.random().toString(36).slice(2)}@mark-ryan-io`;
  const description = [
    `Requested by ${name} (${email}).`,
    message ? `Context: ${message}` : '',
  ].filter(Boolean).join('\\n\\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mark Ryan Website//Intro Booking//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:REQUEST',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatIcsDate(new Date())}`,
    `DTSTART:${formatIcsDate(startDate)}`,
    `DTEND:${formatIcsDate(endDate)}`,
    'SUMMARY:Intro conversation with Mark Ryan',
    `DESCRIPTION:${escapeIcsText(description)}`,
    `ORGANIZER;CN=${escapeIcsText(name)}:mailto:${email}`,
    `ATTENDEE;CN=Mark Ryan;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION:mailto:${process.env.CONTACT_TO_EMAIL || 'mark@example.com'}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export default async function handler(request, response) {
  if (!requirePost(request, response)) {
    return;
  }

  const name = normalizeText(request.body?.name, 120);
  const email = normalizeText(request.body?.email, 180);
  const requestedAt = normalizeText(request.body?.requestedAt, 80);
  const message = normalizeText(request.body?.message, 1200);
  const startDate = new Date(requestedAt);

  if (!name || !email || Number.isNaN(startDate.getTime())) {
    response.status(400).json({ error: 'Name, email, and a preferred date/time are required.' });
    return;
  }

  const invite = createCalendarInvite({ name, email, startDate, message });

  try {
    await sendEmail({
      reply_to: email,
      subject: `1-hour intro request from ${name}`,
      text: [
        `${name} requested a one-hour intro conversation.`,
        '',
        `Requester email: ${email}`,
        `Preferred time: ${startDate.toUTCString()}`,
        '',
        message ? `Context:\n${message}` : 'No additional context provided.',
      ].join('\n'),
      attachments: [
        {
          filename: 'intro-conversation.ics',
          content: Buffer.from(invite).toString('base64'),
        },
      ],
    });

    response.status(200).json({ ok: true });
  } catch (error) {
    response.status(500).json({ error: error.message });
  }
}
