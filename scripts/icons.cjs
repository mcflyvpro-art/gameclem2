// Renders the home-screen icon (a lighthouse at night) to PNG with the preinstalled Chromium.
const { chromium } = require('playwright');
const path = require('path');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2148"/><stop offset=".7" stop-color="#4a3c7c"/><stop offset="1" stop-color="#e8a090"/></linearGradient>
<linearGradient id="b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff3c4" stop-opacity=".85"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></linearGradient></defs>
<rect width="512" height="512" fill="url(#s)"/>
<circle cx="120" cy="120" r="34" fill="#fff6dc"/>
<polygon points="300,170 520,90 520,250" fill="url(#b)"/>
<path d="M0 420 Q128 400 256 420 T512 420 V512 H0Z" fill="#2b2f66"/>
<path d="M230 440 L246 210 H290 L306 440Z" fill="#f6efe6"/>
<path d="M238 380 h60 l3 26 h-66z M242 300 h52 l2 24 h-56z" fill="#e2557f"/>
<rect x="236" y="186" width="64" height="28" rx="4" fill="#3a2a40"/><rect x="246" y="160" width="44" height="28" fill="#fff3c4"/>
<path d="M236 162 L268 128 L300 162Z" fill="#e2557f"/>
<path d="M150 470 C150 446 180 440 190 460 C200 440 230 446 230 470 C230 496 190 506 190 506 C190 506 150 496 150 470Z" fill="#ff8fab" transform="translate(140 -40) scale(.55)"/>
</svg>`;
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 512, height: 512 } });
  await pg.setContent(`<html><body style="margin:0">${svg}</body></html>`);
  for (const size of [512, 180]) {
    await pg.setViewportSize({ width: size, height: size });
    await pg.evaluate((s) => { const e = document.querySelector('svg'); e.setAttribute('width', s); e.setAttribute('height', s); }, size);
    await pg.screenshot({ path: path.join(__dirname, '..', 'public', `icon-${size}.png`) });
  }
  await b.close();
})();
