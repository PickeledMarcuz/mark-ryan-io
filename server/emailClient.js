const resendEndpoint = 'https://api.resend.com/emails';

export function getMailConfig() {
  return {
    apiKey: process.env.RESEND_API_KEY,
    fromEmail: process.env.CONTACT_FROM_EMAIL || 'Mark Ryan Website <onboarding@resend.dev>',
    toEmail: process.env.CONTACT_TO_EMAIL,
  };
}

export async function sendEmail(payload) {
  const config = getMailConfig();

  if (!config.apiKey || !config.toEmail) {
    throw new Error('Email delivery is not configured.');
  }

  const response = await fetch(resendEndpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
      'User-Agent': 'mark-ryan-io/1.0',
    },
    body: JSON.stringify({
      from: config.fromEmail,
      to: [config.toEmail],
      ...payload,
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Email provider rejected the request: ${details}`);
  }
}

export function requirePost(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    response.status(405).json({ error: 'Method not allowed.' });
    return false;
  }

  return true;
}

export function normalizeText(value, maxLength = 2000) {
  return String(value || '').trim().slice(0, maxLength);
}
