// npm run bake: paints every place with the real art code in Chromium and saves WebP layers to public/baked.
const { execSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
execSync('npx vite build --config vite.bake.config.ts', { cwd: root, stdio: 'inherit' });
const dir = path.join(root, 'dist-bake');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const file = path.join(dir, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(dir) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
server.listen(4180, async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  pg.on('pageerror', (e) => console.error('page error:', e.message));
  await pg.goto('http://localhost:4180/bake.html');
  await pg.waitForFunction(() => window.__bake || window.__bakeErr, null, { timeout: 600000 });
  const err = await pg.evaluate(() => window.__bakeErr);
  if (err) throw new Error(err);
  const items = await pg.evaluate(() => window.__bake);
  const outDir = path.join(root, 'public', 'baked');
  fs.mkdirSync(outDir, { recursive: true });
  let total = 0;
  for (const { key, data } of items) {
    const buf = Buffer.from(data.split(',')[1], 'base64');
    fs.writeFileSync(path.join(outDir, key + '.webp'), buf);
    total += buf.length;
  }
  fs.writeFileSync(path.join(root, 'src', 'baked.json'), JSON.stringify(items.map((i) => i.key).sort(), null, 1) + '\n');
  console.log(`baked ${items.length} layers, ${(total / 1048576).toFixed(1)} MB`);
  await b.close();
  server.close();
});
