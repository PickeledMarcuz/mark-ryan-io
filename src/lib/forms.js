export async function postForm(endpoint, body, fetcher = fetch) {
  let response;
  try {
    response = await fetcher(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new Error(
      'Unable to confirm delivery. Check your connection and retry; the same request will not be sent twice.',
    );
  }
  let result;
  try {
    result = await response.json();
  } catch {
    /* Proxy errors may not be JSON. */
  }
  if (!response.ok) {
    throw new Error(
      typeof result?.error === 'string'
        ? result.error
        : 'Unable to send right now. Please try again shortly.',
    );
  }
  if (result?.ok !== true)
    throw new Error('Unable to confirm delivery. Please try again shortly.');
}
