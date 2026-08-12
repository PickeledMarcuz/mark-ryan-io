import { normalizeText, requirePost, sendEmail } from '../server/emailClient.js';

export default async function handler(request, response) {
  if (!requirePost(request, response)) {
    return;
  }

  const name = normalizeText(request.body?.name, 120);
  const email = normalizeText(request.body?.email, 180);
  const message = normalizeText(request.body?.message, 3000);

  if (!name || !email || !message) {
    response.status(400).json({ error: 'Name, email, and message are required.' });
    return;
  }

  try {
    await sendEmail({
      reply_to: email,
      subject: `Website enquiry from ${name}`,
      text: [
        `Name: ${name}`,
        `Email: ${email}`,
        '',
        'Message:',
        message,
      ].join('\n'),
    });

    response.status(200).json({ ok: true });
  } catch (error) {
    response.status(500).json({ error: error.message });
  }
}
