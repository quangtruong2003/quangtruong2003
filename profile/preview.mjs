import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const port = 4173;
createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  const html = path === '/' || path === '/preview.html';
  if (!html && !/^\/cards\/[a-z0-9-]+\.svg$/.test(path)) return res.writeHead(404).end();
  try {
    const file = await readFile(new URL(html ? 'preview.html' : path.slice(1), import.meta.url));
    res.writeHead(200, { 'Content-Type': html ? 'text/html; charset=utf-8' : 'image/svg+xml' });
    res.end(file);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => console.log(`Preview: http://127.0.0.1:${port}/`));
