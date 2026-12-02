/** Title screen and the secret question. */
import { sound } from '../engine/audio';
import { save } from '../engine/save';
import { Screen } from '../engine/stage';
import { h } from '../engine/util';

export function lighthouseSvg() {
  let stars = '';
  for (let i = 0; i < 70; i++) {
    const x = (i * 97) % 600, y = (i * 53) % 520;
    stars += `<circle cx="${x}" cy="${y}" r="${0.6 + ((i * 7) % 10) / 8}" fill="#fff" opacity="${0.3 + ((i * 13) % 10) / 14}"/>`;
  }
  return `<svg viewBox="0 0 600 1000" preserveAspectRatio="xMidYMid slice" class="lh">
<defs>
<linearGradient id="lh-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141a3a"/><stop offset=".55" stop-color="#3a3470"/><stop offset=".8" stop-color="#9a6a9a"/><stop offset="1" stop-color="#f0a890"/></linearGradient>
<linearGradient id="lh-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f4a8a"/><stop offset="1" stop-color="#151a3a"/></linearGradient>
<linearGradient id="lh-beam" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="650" y2="0"><stop offset="0" stop-color="#fff3c4" stop-opacity=".7"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></linearGradient><linearGradient id="lh-beam2" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="-650" y2="0"><stop offset="0" stop-color="#fff3c4" stop-opacity=".7"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></linearGradient>
<radialGradient id="lh-glow"><stop offset="0" stop-color="#fff6d0" stop-opacity=".95"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
</defs>
<rect width="600" height="1000" fill="url(#lh-sky)"/>
${stars}
<circle cx="140" cy="170" r="34" fill="#fff8e6" opacity=".95"/><circle cx="154" cy="160" r="30" fill="#2b2f5c" opacity=".25"/>
<rect y="700" width="600" height="300" fill="url(#lh-sea)"/>
<g><path d="M-600 760 q30 -10 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0" stroke="#8fa0e0" stroke-opacity=".35" stroke-width="3" fill="none"/><path d="M-600 830 q40 -12 80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0" stroke="#8fa0e0" stroke-opacity=".25" stroke-width="3" fill="none"/></g>
<path d="M330 1000 C340 860 380 780 440 760 C500 744 560 760 620 780 V1000Z" fill="#1d1b36"/>
<path d="M392 770 C400 740 470 736 520 752 L520 770Z" fill="#2a2748"/>
<g transform="translate(470 520)">
<circle r="70" fill="url(#lh-glow)"/>
</g>
<path d="M440 760 L452 560 H488 L500 760Z" fill="#f4ede4"/>
<path d="M446 700 h48 l2 22 h-52z M450 630 h40 l1.5 22 h-43z" fill="#e2557f"/>
<rect x="446" y="540" width="48" height="22" rx="3" fill="#3a2a40"/>
<rect x="452" y="518" width="36" height="24" fill="#fff3c4"/>
<path d="M446 518 L470 494 L494 518Z" fill="#e2557f"/>
<path d="M440 562 h60" stroke="#3a2a40" stroke-width="4"/>
</svg>`;
}

/** The rotating beam lives outside the big SVG so turning it never repaints the scene. */
function beam(host: HTMLElement) {
  const b = h('div', 'lh-beam');
  host.append(b);
  const place = () => {
    const W = host.clientWidth || window.innerWidth, H = host.clientHeight || window.innerHeight;
    const k = Math.max(W / 600, H / 1000);
    b.style.left = (W - 600 * k) / 2 + 470 * k + 'px';
    b.style.top = (H - 1000 * k) / 2 + 520 * k + 'px';
  };
  requestAnimationFrame(place);
}

export class TitleScreen implements Screen {
  el = h('div', 'screen title');
  constructor(private onStart: () => void) {
    const started = save.data.unlocked && !!save.flag('prologue');
    this.el.innerHTML = `${lighthouseSvg()}
<div class="title-txt">
  <p class="title-pre">Pour tes 20 ans</p>
  <h1>Comme un phare</h1>
  <p class="title-sub">L'histoire de Clem & Sam</p>
</div>
<button class="big-b title-go">${started ? 'Continuer' : 'Commencer'}</button>
<p class="title-hint">Mets le son. Installe-le sur ton écran d'accueil pour jouer en plein écran.</p>`;
    beam(this.el);
    this.el.querySelector('.title-go')!.addEventListener('click', () => {
      sound.unlock();
      sound.sfx('open');
      this.onStart();
    });
  }
  enter() {
    sound.music('title');
    sound.ambience('sea');
  }
}

function okAnswer(raw: string) {
  const s = raw.toLowerCase().trim();
  const d = s.replace(/\D/g, '');
  if (s.includes('mai') && /(^|\D)0?9(\D|$)/.test(s)) return true;
  return /^(0?9)(0?5)(\d{2}|\d{4})?$/.test(d);
}

export class GateScreen implements Screen {
  el = h('div', 'screen gate');
  constructor(private onOk: () => void) {
    this.el.innerHTML = `${lighthouseSvg()}
<form class="gate-card" autocomplete="off">
  <p class="gate-pre">Une question avant d'entrer</p>
  <label for="gate-a" class="gate-q">Notre premier bisou, c'était quel jour ?</label>
  <input id="gate-a" class="gate-in" inputmode="text" placeholder="jour et mois" autocapitalize="off" spellcheck="false">
  <p class="gate-hint" aria-live="polite"></p>
  <button class="big-b" type="submit">Entrer</button>
</form>`;
    let tries = 0;
    const form = this.el.querySelector('form')!;
    const input = this.el.querySelector('input')!;
    const hint = this.el.querySelector('.gate-hint')!;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (okAnswer(input.value)) {
        sound.sfx('success');
        save.data.unlocked = true;
        save.persist();
        input.blur();
        this.onOk();
        return;
      }
      tries++;
      sound.sfx('error');
      form.classList.remove('shake');
      void form.offsetWidth;
      form.classList.add('shake');
      hint.textContent = tries >= 4 ? 'Indice : en mai, sous la pluie.' : tries >= 2 ? 'Indice : il pleuvait.' : 'Hmm… essaie encore.';
    });
  }
  enter() {
    sound.music('title');
  }
}
