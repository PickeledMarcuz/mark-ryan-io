import express from 'express';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import contact from './api/contact.js';
import booking from './api/booking.js';
import { MAX_BODY_BYTES } from './server/validation.js';

const directory = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const development = process.argv.includes('--dev');
app.disable('x-powered-by');
app.use((request, response, next) => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production')
    response.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
});
app.use('/api', express.json({ limit: MAX_BODY_BYTES }));
app.all('/api/contact', contact);
app.all('/api/booking', booking);
app.use('/api', (request, response) =>
  response.status(404).json({ error: 'Endpoint not found.' }),
);
// Match the temporary redirect configured in vercel.json.
app.get('/blog', (request, response) => response.redirect(307, '/about'));
if (development) {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
  });
  app.use(vite.middlewares);
  app.get('*', async (request, response, next) => {
    try {
      const { routes } = await vite.ssrLoadModule('/src/routes.js');
      const route = routes.find(
        (entry) => entry.path === (request.path.replace(/\/+$/, '') || '/'),
      );
      const template = await readFile(
        path.join(directory, 'index.html'),
        'utf8',
      );
      response
        .status(route ? 200 : 404)
        .type('html')
        .send(
          await vite.transformIndexHtml(
            request.originalUrl,
            template.replace(
              '<!--metadata-->',
              `<title>${route?.title || 'Page not found | Mark Ryan'}</title>`,
            ),
          ),
        );
    } catch (error) {
      next(error);
    }
  });
} else {
  const dist = path.join(directory, 'dist');
  for (const route of ['/about', '/services', '/contact']) {
    app.get(route, (request, response) =>
      response.sendFile(path.join(dist, route, 'index.html')),
    );
  }
  app.use(express.static(dist, { redirect: false }));
  app.get('*', (request, response) =>
    response.status(404).sendFile(path.join(dist, '404.html')),
  );
}
// Express parser errors also use the public JSON contract.
app.use((error, request, response, next) => {
  if (response.headersSent) return next(error);
  const status =
    error.type === 'entity.too.large'
      ? 413
      : error.type === 'entity.parse.failed'
        ? 400
        : 500;
  response
    .status(status)
    .json({
      error:
        status === 413
          ? 'The message is too large.'
          : status === 400
            ? 'Invalid JSON request.'
            : 'Something went wrong. Please try again shortly.',
    });
});
const port = process.env.PORT || process.env.APP_PORT || 3000;
app.listen(port, '127.0.0.1', () =>
  console.log(`Website ready at http://127.0.0.1:${port}`),
);
