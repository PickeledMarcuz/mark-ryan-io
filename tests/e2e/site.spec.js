import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const paths = ['/', '/about', '/services', '/contact'];
const titles = {
  '/': 'Mark Ryan | Cybersecurity Expert, Senior Software Engineer, Management Consultant',
  '/about': 'Profile | Mark Ryan',
  '/services': 'Advisory Services | Mark Ryan',
  '/contact': 'Contact | Mark Ryan',
};
for (const path of paths) {
  test(`${path}: prerendering, refresh, metadata and accessibility in both themes`, async ({
    page,
    request,
  }) => {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain(`<title>${titles[path]}</title>`);
    expect(html).toContain('<h1');
    expect(html).not.toContain('name="robots" content="noindex');
    await page.goto(path);
    await page.reload();
    await expect(page).toHaveTitle(titles[path]);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `https://mark-ryan.io${path}`,
    );
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      'content',
      titles[path],
    );
    await expect(
      page.locator('nav:visible [aria-current="page"]'),
    ).toHaveAttribute('href', path);
    for (const theme of ['light', 'dark']) {
      if ((await page.locator('html').getAttribute('data-theme')) !== theme) {
        await page
          .getByRole('button', { name: `Switch to ${theme} theme` })
          .click();
      }
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      expect(results.violations).toEqual([]);
    }
    expect(errors).toEqual([]);
  });
}

test('native navigation, anchors, skip links, history and missing pages work', async ({
  page,
  request,
  browserName,
}) => {
  await page.goto('/');
  // WebKit on macOS uses Option-Tab to include links in keyboard traversal.
  // https://github.com/microsoft/playwright/issues/5609
  await page.keyboard.press(
    browserName === 'webkit' && process.platform === 'darwin'
      ? 'Alt+Tab'
      : 'Tab',
  );
  await expect(
    page.getByRole('link', { name: 'Skip to content' }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
  await page
    .locator('nav:visible')
    .getByRole('link', { name: 'Contact', exact: true })
    .click();
  await expect(page).toHaveURL(/\/contact$/);
  await page.getByRole('link', { name: 'Request a call' }).click();
  await expect(page).toHaveURL(/#book-intro$/);
  const bounds = await page.locator('#book-intro').boundingBox();
  const header = await page.locator('header').boundingBox();
  expect(bounds.y).toBeGreaterThanOrEqual(header.y + header.height);
  await page.goBack();
  await expect(page).toHaveURL(/\/contact$/);
  await page.goForward();
  await expect(page).toHaveURL(/#book-intro$/);
  const missing = await page.goto('/does-not-exist');
  expect(missing.status()).toBe(404);
  await expect(
    page.getByRole('heading', { name: 'Page not found' }),
  ).toBeVisible();
  const oldBlog = await request.get('/blog', { maxRedirects: 0 });
  expect(oldBlog.status()).toBe(307);
  expect(oldBlog.headers().location).toBe('/about');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    'noindex, nofollow',
  );
});

test('contact retries keep identity and booking serializes the chosen timezone', async ({
  page,
}) => {
  await page.goto('/contact');
  const contact = page.locator('form').nth(1);
  await contact.getByLabel('Name', { exact: true }).fill('Test Visitor');
  await contact.getByLabel('Your email').fill('visitor@example.com');
  await contact
    .getByLabel('Message', { exact: true })
    .fill('Please discuss an architecture review.');
  const bodies = [];
  await page.route('**/api/contact', async (route) => {
    bodies.push(route.request().postDataJSON());
    await route.fulfill({
      status: bodies.length === 1 ? 503 : 200,
      json:
        bodies.length === 1
          ? { error: 'Please try again shortly.' }
          : { ok: true },
    });
  });
  await contact.getByRole('button').click();
  await expect(contact.getByRole('status')).toContainText(
    'Please try again shortly',
  );
  await contact.getByRole('button').click();
  await expect(contact.getByRole('status')).toContainText('Message received');
  expect(bodies[0]).toEqual(bodies[1]);
  const booking = page.locator('form').first();
  await booking.getByLabel('Name', { exact: true }).fill('Test Visitor');
  await booking.getByLabel('Your email').fill('visitor@example.com');
  const future =
    new Date(Date.now() + 86_400_000).toISOString().slice(0, 10) + 'T14:00';
  await booking.locator('input[type="datetime-local"]').fill(future);
  const expected = await page.evaluate(
    (value) => new Date(value).toISOString(),
    future,
  );
  let sent;
  await page.route('**/api/booking', async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({ json: { ok: true } });
  });
  await booking.getByRole('button').click();
  await expect(booking.getByRole('status')).toContainText('Request received');
  expect(sent.requestedAt).toBe(expected);
});

test('theme survives navigation and unavailable storage; reduced motion is respected', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await page.goto('/about');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    ),
  ).toBe('auto');
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Storage disabled');
      },
    });
  });
  await page.goto('/contact');
  await expect(
    page.getByRole('button', { name: /Switch to .* theme/ }),
  ).toBeEnabled();
  await page.getByRole('button', { name: /Switch to .* theme/ }).click();
});

test('API routes never return page HTML and reject malformed JSON', async ({
  request,
}) => {
  const response = await request.get('/api/contact');
  expect(response.status()).toBe(405);
  expect(response.headers().allow).toBe('POST');
  const invalid = await request.post('/api/contact', {
    headers: { 'content-type': 'application/json' },
    data: '{',
  });
  expect(invalid.status()).toBe(400);
  expect(await invalid.json()).toHaveProperty('error');
  const unknown = await request.get('/api/missing');
  expect(unknown.status()).toBe(404);
  expect(await unknown.json()).toHaveProperty('error');
  const oversized = await request.post('/api/contact', {
    data: { message: 'x'.repeat(17000) },
  });
  expect(oversized.status()).toBe(413);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('content, navigation and disabled forms work before hydration', async ({
    page,
    request,
  }) => {
    await page.goto('/services');
    await expect(
      page.getByRole('heading', { name: 'Cybersecurity advisory' }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Discuss your priorities' }).click();
    await expect(page).toHaveURL(/\/contact#book-intro$/);
    for (const form of await page.locator('form').all())
      await expect(form.getByRole('button')).toBeDisabled();
    expect((await request.get('/social-preview.png')).status()).toBe(200);
    const sitemap = await (await request.get('/sitemap.xml')).text();
    for (const path of paths)
      expect(sitemap).toContain(`<loc>https://mark-ryan.io${path}</loc>`);
    expect(sitemap).not.toContain('/blog');
    expect(await (await request.get('/robots.txt')).text()).toContain(
      'Sitemap: https://mark-ryan.io/sitemap.xml',
    );
  });
});

for (const preference of ['missing', 'invalid']) {
  test(`a ${preference} theme preference follows the system dark scheme`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    if (preference === 'invalid')
      await page.addInitScript(() =>
        localStorage.setItem('mrio-theme', 'invalid-theme'),
      );
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(
      page.getByRole('button', { name: 'Switch to light theme' }),
    ).toBeVisible();
  });
}

test('direct links with trailing slashes and queries preserve the correct page', async ({
  page,
}) => {
  const response = await page.goto('/services/?source=test');
  expect(response.status()).toBe(200);
  await expect(page).toHaveTitle('Advisory Services | Mark Ryan');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://mark-ryan.io/services',
  );
});
