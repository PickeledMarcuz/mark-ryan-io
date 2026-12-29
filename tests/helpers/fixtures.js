export const NOW = Date.parse('2030-01-15T12:00:00.000Z');
export const submission = (overrides = {}) => ({
  name: 'Test Visitor',
  email: 'visitor@example.com',
  message: 'Architecture review',
  submissionId: '01234567-1234-4123-8123-012345678901',
  submittedAt: new Date(NOW).toISOString(),
  requestedAt: '2030-02-01T14:00:00.000Z',
  ...overrides,
});

// Restore only the settings changed by a test, never replace process.env wholesale.
export function environment(t, values) {
  const previous = Object.fromEntries(
    Object.keys(values).map((key) => [key, process.env[key]]),
  );
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
}

export function response() {
  return {
    headers: {},
    statusCode: 200,
    setHeader(key, value) {
      this.headers[key] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

export const request = (body, headers = {}) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', ...headers },
  body,
});
