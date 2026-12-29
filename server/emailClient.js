export async function sendEmail(payload, idempotencyKey) {
  const {
    RESEND_API_KEY: apiKey,
    CONTACT_FROM_EMAIL: from,
    CONTACT_TO_EMAIL: to,
  } = process.env;
  if (!apiKey || !from || !to) throw new Error('Email configuration missing');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({ ...payload, from, to: [to] }),
  });
  if (!response.ok) {
    const error = new Error('Email delivery failed');
    error.code = `provider_${response.status}`;
    throw error;
  }
}
