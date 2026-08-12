import express from 'express';
import path from 'node:path';
import serveStatic from 'serve-static';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const distPath = path.join(__dirname, 'dist');

app.use(serveStatic(distPath));
app.get('*', (request, response) => {
  response.sendFile(path.join(distPath, 'index.html'));
});

const port = process.env.APP_PORT || 80;

app.listen(port, () => {
  console.log(`mark-ryan-io listening on port ${port}`);
});
