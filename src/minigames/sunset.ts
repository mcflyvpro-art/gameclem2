/** Le coucher de soleil: slide the sun down, catch the perfect light, keep the photo. */
import { sound } from '../engine/audio';
import { stage } from '../engine/stage';
import { clamp, h, mix } from '../engine/util';

const KEYS: [number, [string, string, string]][] = [
  [0, ['#9fd3f0', '#cde9f0', '#fff3d8']],
  [0.5, ['#ffb07a', '#ffcf9a', '#ffe9b0']],
  [0.76, ['#e46f8c', '#ff946e', '#ffd27a']],
  [1, ['#3c3f86', '#9a6c9c', '#ef9c84']],
];

function skyAt(k: number): [string, string, string] {
  for (let i = 1; i < KEYS.length; i++) {
    const [k1, c1] = KEYS[i];
    const [k0, c0] = KEYS[i - 1];
    if (k <= k1) {
      const t = (k - k0) / (k1 - k0);
      return [mix(c0[0], c1[0], t), mix(c0[1], c1[1], t), mix(c0[2], c1[2], t)];
    }
  }
  return KEYS[KEYS.length - 1][1];
}

export function sunsetGame(caption = 'La ruelle · juin 2023'): Promise<number> {
  return new Promise((resolve) => {
    const target = 0.72 + Math.random() * 0.08;
    let k = 0.15;
    const wrap = h('div', 'sunset');
    wrap.innerHTML = `<svg viewBox="0 0 400 700" preserveAspectRatio="xMidYMid slice" class="ss-svg">
<defs><linearGradient id="ss-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="s0"/><stop offset=".6" class="s1"/><stop offset="1" class="s2"/></linearGradient>
<radialGradient id="ss-halo"><stop offset="0" stop-color="#fff0b0" stop-opacity=".95"/><stop offset=".4" stop-color="#ffc277" stop-opacity=".45"/><stop offset="1" stop-color="#ffb070" stop-opacity="0"/></radialGradient></defs>
<rect width="400" height="700" fill="url(#ss-sky)"/>
<g class="ss-sun"><circle r="150" fill="url(#ss-halo)"/><circle r="34" fill="#fff2c0"/></g>
<path class="ss-far" d="M0 520 L0 470 L40 470 L52 452 L64 470 L110 470 L110 440 L150 440 L150 480 L200 480 L214 430 L228 480 L280 480 L280 456 L330 456 L344 438 L358 456 L400 456 V700 H0Z"/>
<path class="ss-near" d="M0 700 V560 H160 V520 H230 V560 H400 V700Z"/>
<g class="ss-cpl"><circle cx="150" cy="498" r="15"/><path d="M134 520 q16 -14 32 0 v40 h-32z"/><circle cx="186" cy="494" r="16"/><path d="M168 518 q18 -14 36 0 v42 h-36z"/><path d="M148 486 q14 -18 28 -2" fill="none" stroke-width="7" class="ss-hair"/></g>
</svg>
<p class="ss-tip">Fais glisser le soleil du doigt.<br>Prends la photo au moment parfait.</p>
<div class="ss-meter"><span>Lumière</span><i><b></b></i></div>
<button class="ss-shot" aria-label="Prendre la photo"></button>`;
    stage.ui.append(wrap);
    const svg = wrap.querySelector('svg')!;
    const stops = ['.s0', '.s1', '.s2'].map((s) => svg.querySelector(s) as SVGStopElement);
    const sun = svg.querySelector('.ss-sun')!;
    const far = svg.querySelector('.ss-far') as SVGPathElement;
    const near = svg.querySelector('.ss-near') as SVGPathElement;
    const cpl = svg.querySelector('.ss-cpl') as SVGGElement;
    const bar = wrap.querySelector('.ss-meter b') as HTMLElement;
    const quality = () => Math.max(0, 1 - Math.abs(k - target) / 0.28);
    const draw = () => {
      const c = skyAt(k);
      stops.forEach((s, i) => s.setAttribute('stop-color', c[i]));
      sun.setAttribute('transform', `translate(${250 - k * 40} ${110 + k * 430})`);
      far.setAttribute('fill', mix('#b48aa8', '#4a3858', k));
      near.setAttribute('fill', mix('#8a6a7a', '#2a1f36', k));
      cpl.setAttribute('fill', mix('#6a4a5a', '#1d1628', k));
      (cpl.querySelector('.ss-hair') as SVGPathElement).setAttribute('stroke', mix('#c9a86a', '#3a2c30', k));
      const q = quality();
      bar.style.width = q * 100 + '%';
      bar.style.background = q > 0.9 ? '#ffd27a' : q > 0.65 ? '#ffb38a' : '#d9b8c4';
    };
    draw();
    let lastY: number | null = null;
    wrap.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('button')) return;
      lastY = e.clientY;
    });
    wrap.addEventListener('pointermove', (e) => {
      if (lastY === null) return;
      k = clamp(k + (e.clientY - lastY) / (stage.h * 0.75), 0, 1);
      lastY = e.clientY;
      draw();
    });
    const up = () => (lastY = null);
    wrap.addEventListener('pointerup', up);
    wrap.addEventListener('pointercancel', up);
    wrap.querySelector('.ss-shot')!.addEventListener('click', () => {
      const q = quality();
      const stars = q > 0.9 ? 3 : q > 0.65 ? 2 : 1;
      sound.sfx('whoosh');
      const flash = h('div', 'flash');
      wrap.append(flash);
      setTimeout(() => flash.remove(), 600);
      const pol = h('div', 'polaroid');
      pol.innerHTML = `<div class="pol-card"><div class="pol-img">${svg.outerHTML}</div><p class="pol-cap">${caption}</p><p class="pol-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</p></div>
<div class="pol-act"><button class="big-b ghost pol-again">Reprendre</button><button class="big-b pol-keep">Garder</button></div>`;
      wrap.append(pol);
      sound.sfx(stars === 3 ? 'success' : 'pick');
      pol.querySelector('.pol-again')!.addEventListener('click', () => {
        sound.sfx('tap');
        pol.remove();
      });
      pol.querySelector('.pol-keep')!.addEventListener('click', () => {
        sound.sfx('tap');
        wrap.classList.add('out');
        setTimeout(() => wrap.remove(), 400);
        resolve(stars);
      });
    });
  });
}
