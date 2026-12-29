import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { render, routes, siteOrigin } from '../.prerender/entry-server.js';

const template = await readFile('dist/index.html', 'utf8');
const escape = (text) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
const preview =
  process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production';
for (const route of [
  ...routes,
  {
    path: '/404',
    title: 'Page not found | Mark Ryan',
    description: 'This page could not be found.',
  },
]) {
  const url = `${siteOrigin}${route.path}`;
  const metadata = `<title>${escape(route.title)}</title>
    <meta name="description" content="${escape(route.description)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${escape(route.title)}" />
    <meta property="og:description" content="${escape(route.description)}" />
    <meta property="og:image" content="${siteOrigin}/social-preview.png" />
    <meta property="og:image:alt" content="Mark Ryan — Cybersecurity, Engineering, Advisory" />
    <meta name="twitter:card" content="summary_large_image" />
    ${preview || route.path === '/404' ? '<meta name="robots" content="noindex, nofollow" />' : ''}`;
  const html = template
    .replace('<!--metadata-->', metadata)
    .replace(
      '<div id="app"></div>',
      `<div id="app">${await render(route.path)}</div>`,
    );
  const target =
    route.path === '/'
      ? 'dist/index.html'
      : route.path === '/404'
        ? 'dist/404.html'
        : `dist${route.path}/index.html`;
  if (!['/', '/404'].includes(route.path))
    await mkdir(`dist${route.path}`, { recursive: true });
  await writeFile(target, html);
}
await writeFile(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map((r) => `<url><loc>${siteOrigin}${r.path}</loc></url>`).join('')}</urlset>\n`,
);
await writeFile(
  'dist/robots.txt',
  preview
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\nSitemap: ${siteOrigin}/sitemap.xml\n`,
);
await rm('.prerender', { recursive: true, force: true });
