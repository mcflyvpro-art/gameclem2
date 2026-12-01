// Packs dist/ into one content-only HTML page for a private claude.ai preview.
import fs from 'node:fs';
import path from 'node:path';
const dist = path.resolve('dist');
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const cssHref = html.match(/href="\.\/(assets\/[^"]+\.css)"/)[1];
const jsSrc = html.match(/src="\.\/(assets\/[^"]+\.js)"/)[1];
const css = fs.readFileSync(path.join(dist, cssHref), 'utf8');
const js = fs.readFileSync(path.join(dist, jsSrc), 'utf8').replace(/<\/script/gi, '<\\/script');
const fonts = html.match(/<link href="https:\/\/fonts\.googleapis[^>]+>/)[0];
const page = `<title>Comme un phare</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${fonts}
<style>${css}</style>
<div id="app"></div>
<script type="module">${js}</script>
`;
fs.mkdirSync('dist-artifact', { recursive: true });
fs.writeFileSync('dist-artifact/comme-un-phare.html', page);
console.log('dist-artifact/comme-un-phare.html', (page.length / 1024).toFixed(0) + ' KB');
