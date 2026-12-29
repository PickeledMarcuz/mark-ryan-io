import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function fillContact(page) {
  await page.goto('/contact');
  const form = page.locator('form').nth(1);
  await form.getByLabel('Name', { exact: true }).fill('Test Visitor');
  await form.getByLabel('Your email').fill('visitor@example.com');
  await form
    .getByLabel('Message', { exact: true })
    .fill('Please discuss an architecture review.');
  return form;
}

test('pending contact submissions disable controls and cannot be sent twice', async ({
  page,
}) => {
  const form = await fillContact(page);
  let finish;
  const gate = new Promise((resolve) => {
    finish = resolve;
  });
  const bodies = [];
  await page.route('**/api/contact', async (route) => {
    bodies.push(route.request().postDataJSON());
    await gate;
    await route.fulfill({ json: { ok: true } });
  });
  try {
    await form.getByRole('button').click();
    await expect.poll(() => bodies.length).toBe(1);
    await expect(form.getByRole('button')).toBeDisabled();
    await expect(form.getByLabel('Name', { exact: true })).toBeDisabled();
    // Exercise the handler guard as well as native disabled controls.
    await form.dispatchEvent('submit');
    finish();
    await expect(form.getByRole('status')).toContainText('Message received');
    expect(bodies).toHaveLength(1);
    await expect(form.getByLabel('Message', { exact: true })).toHaveValue('');
    await expect(form.getByLabel('Name', { exact: true })).toHaveValue(
      'Test Visitor',
    );
    await expect(form.getByRole('button')).toBeEnabled();
  } finally {
    finish();
  }
});

test('failed submissions retain fields; editing a retry creates a new submission identity', async ({
  page,
}) => {
  const form = await fillContact(page);
  const bodies = [];
  await page.route('**/api/contact', async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({
      status: bodies.length === 1 ? 429 : 200,
      json:
        bodies.length === 1
          ? { error: 'Please wait before retrying.' }
          : { ok: true },
    });
  });
  await form.getByRole('button').click();
  await expect(form.getByRole('status')).toContainText('Please wait');
  await expect(form.getByLabel('Message', { exact: true })).toHaveValue(
    'Please discuss an architecture review.',
  );
  await form.getByLabel('Message', { exact: true }).fill('A revised question.');
  await form.getByRole('button').click();
  await expect(form.getByRole('status')).toContainText('Message received');
  expect(bodies[1].submissionId).not.toBe(bodies[0].submissionId);
  expect(bodies[1].message).toBe('A revised question.');
});

for (const failure of ['network', 'HTML gateway']) {
  test(`${failure} failure re-enables the form and displays a useful error`, async ({
    page,
  }) => {
    const form = await fillContact(page);
    await page.route('**/api/contact', async (route) => {
      if (failure === 'network') await route.abort('failed');
      else
        await route.fulfill({
          status: 502,
          contentType: 'text/html',
          body: '<html>Bad gateway</html>',
        });
    });
    await form.getByRole('button').click();
    await expect(form.getByRole('status')).toContainText(
      /Unable to (send|confirm)/,
    );
    await expect(form.getByRole('button')).toBeEnabled();
    await expect(form.getByLabel('Your email')).toHaveValue(
      'visitor@example.com',
    );
  });
}

test('invalid browser input cannot start a request', async ({ page }) => {
  await page.goto('/contact');
  let requests = 0;
  await page.route('**/api/**', async (route) => {
    requests++;
    await route.fulfill({ json: { ok: true } });
  });
  const form = page.locator('form').nth(1);
  await form.getByRole('button').click();
  expect(await form.evaluate((element) => element.checkValidity())).toBe(false);
  await form.getByLabel('Name', { exact: true }).fill('Test Visitor');
  await form.getByLabel('Your email').fill('not-an-email');
  await form.getByLabel('Message', { exact: true }).fill('A question.');
  await form.getByRole('button').click();
  expect(
    await form
      .getByLabel('Your email')
      .evaluate((element) => element.validity.typeMismatch),
  ).toBe(true);
  expect(requests).toBe(0);
});

test('expired booking times are rejected even after the page was left open', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2030-01-15T12:00:00Z'));
  await page.goto('/contact');
  const form = page.locator('form').first();
  await form.getByLabel('Name', { exact: true }).fill('Test Visitor');
  await form.getByLabel('Your email').fill('visitor@example.com');
  await form.locator('input[type="datetime-local"]').fill('2030-01-15T13:00');
  await page.clock.setFixedTime(new Date('2030-01-15T14:00:00Z'));
  let requests = 0;
  await page.route('**/api/booking', async (route) => {
    requests++;
    await route.fulfill({ json: { ok: true } });
  });
  await form.getByRole('button').click();
  await expect(form.getByRole('status')).toContainText(
    'Choose a future date and time',
  );
  expect(requests).toBe(0);
});

for (const [label, localTime, utcTime] of [
  ['winter', '2030-01-16T14:00', '2030-01-16T19:00:00.000Z'],
  ['summer daylight saving', '2030-07-16T14:00', '2030-07-16T18:00:00.000Z'],
]) {
  test.describe(`booking from New York in ${label}`, () => {
    test.use({ timezoneId: 'America/New_York' });
    test('converts the visitor time to the independently expected UTC instant', async ({
      page,
    }) => {
      await page.clock.setFixedTime(new Date('2030-01-01T12:00:00Z'));
      await page.goto('/contact');
      const form = page.locator('form').first();
      await expect(page.locator('#booking-timezone')).toContainText(
        'America/New_York',
      );
      await form.getByLabel('Name', { exact: true }).fill('Test Visitor');
      await form.getByLabel('Your email').fill('visitor@example.com');
      await form.locator('input[type="datetime-local"]').fill(localTime);
      let sent;
      await page.route('**/api/booking', async (route) => {
        sent = route.request().postDataJSON();
        await route.fulfill({ json: { ok: true } });
      });
      await form.getByRole('button').click();
      await expect(form.getByRole('status')).toContainText('Request received');
      expect(sent.requestedAt).toBe(utcTime);
      await expect(form.locator('input[type="datetime-local"]')).toHaveValue(
        '',
      );
    });
  });
}

test('form errors and success announcements remain accessible in dark mode', async ({
  page,
}) => {
  const form = await fillContact(page);
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  let attempt = 0;
  await page.route('**/api/contact', async (route) => {
    attempt++;
    await route.fulfill({
      status: attempt === 1 ? 503 : 200,
      json:
        attempt === 1 ? { error: 'Please try again shortly.' } : { ok: true },
    });
  });
  for (const expected of ['Please try again shortly', 'Message received']) {
    await form.getByRole('button').click();
    await expect(form.getByRole('status')).toContainText(expected);
    await expect(form.getByRole('status')).toHaveAttribute(
      'aria-live',
      'polite',
    );
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(result.violations).toEqual([]);
  }
});
