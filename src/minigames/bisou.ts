/**
 * Le faux bisou, at the cinema: Sam pretends to kiss Clem at the least romantic moments of the film.
 * Tap during an explosion: point. Tap during a love scene: too easy, it doesn't count.
 */
import { sound } from '../engine/audio';
import { stage } from '../engine/stage';
import { esc, h } from '../engine/util';

const SCENES: { t: string; love: boolean; bg: string }[] = [
  { t: 'Une explosion géante', love: false, bg: 'radial-gradient(circle at 50% 60%, #fff3b0 0 10%, #ffb03b 22%, #e2452c 45%, #3a1020 75%)' },
  { t: 'Coucher de soleil sur la plage', love: true, bg: 'linear-gradient(#ff8fab, #ffc38a 55%, #3a6fb0 56%, #24406a)' },
  { t: 'Un plombier tombe dans un tuyau', love: false, bg: 'linear-gradient(#5ec3ff, #5ec3ff 70%, #3aa548 70%)' },
  { t: 'Une demande en mariage', love: true, bg: 'radial-gradient(circle at 50% 50%, #ffe0ea 0 25%, #f28aa8 60%, #6a2a48)' },
  { t: 'Un dragon éternue', love: false, bg: 'radial-gradient(circle at 30% 70%, #8bd16a 0 20%, #2f7a4a 45%, #102a20)' },
  { t: 'Course-poursuite en tracteur', love: false, bg: 'linear-gradient(#a8dcff 0 45%, #e3c86a 45% 70%, #8a6a3a 70%)' },
  { t: 'Baiser sous la pluie', love: true, bg: 'repeating-linear-gradient(100deg, #6c7a9c 0 3px, #8392b0 3px 14px)' },
  { t: 'Le méchant rate son train', love: false, bg: 'linear-gradient(#2c2a3a 0 60%, #6a6a7a 60%)' },
  { t: 'Une tortue géante attaque', love: false, bg: 'radial-gradient(circle at 50% 80%, #a6d46a 0 25%, #3f7a2a 55%, #18301a)' },
  { t: 'Déclaration au clair de lune', love: true, bg: 'radial-gradient(circle at 70% 25%, #fff6d0 0 8%, #4a4f8a 30%, #151833)' },
  { t: 'Un champignon qui parle', love: false, bg: 'radial-gradient(circle at 50% 40%, #ff5a5a 0 22%, #fff 23% 26%, #5ec3ff 27%)' },
  { t: 'Bataille de poireaux', love: false, bg: 'linear-gradient(90deg, #6fbf5a, #e8f0c0, #6fbf5a)' },
];
const OK = ['Arrête !', 'T\'es nul.', 'Pfff.', 'Ça marche pas, Sam.', 'Les gens nous regardent…', 'Le monsieur devant a vu.'];
const NOPE = ['Là, c\'est trop facile.', 'Pendant une scène d\'amour ? Ça compte pas.', 'Trop romantique, raté.'];

export function bisouGame(): Promise<number> {
  return new Promise((resolve) => {
    const wrap = h('div', 'mg bisou');
    wrap.innerHTML = `<div class="mg-top"><b>Le faux bisou</b><span class="mg-score">0</span></div>
<p class="mg-rule">Fais semblant de l'embrasser au <b>pire</b> moment du film. Pendant les scènes romantiques, ça ne compte pas.</p>
<div class="cine-screen"><div class="scene"><span></span></div></div>
<div class="seats"><div class="spr sp-clem" style="background-image:url('sprites/clem.png')"></div><div class="spr sp-sam" style="background-image:url('sprites/sam.png')"></div></div>
<p class="mg-say" aria-live="polite"></p>
<button class="big-b bisou-b">Faux bisou</button>`;
    stage.ui.append(wrap);
    const scene = wrap.querySelector('.scene') as HTMLElement;
    const label = scene.querySelector('span')!;
    const scoreEl = wrap.querySelector('.mg-score')!;
    const sam = wrap.querySelector('.sp-sam') as HTMLElement;
    const sayEl = wrap.querySelector('.mg-say') as HTMLElement;
    const order = [...SCENES].sort(() => Math.random() - 0.5).slice(0, 10);
    let i = -1;
    let score = 0;
    let used = false;
    let started = false;
    const line = (t: string) => {
      sayEl.textContent = t;
      sayEl.classList.remove('on');
      void sayEl.offsetWidth;
      sayEl.classList.add('on');
    };
    const next = () => {
      i++;
      used = false;
      if (i >= order.length) return end();
      scene.style.background = order[i].bg;
      label.textContent = order[i].t;
      scene.classList.remove('cut');
      void scene.offsetWidth;
      scene.classList.add('cut');
      setTimeout(next, 1700);
    };
    const end = () => {
      const stars = score >= 6 ? 3 : score >= 4 ? 2 : 1;
      sound.sfx(stars === 3 ? 'success' : 'pick');
      wrap.innerHTML = `<div class="mg-end"><b>Fin du film</b><p class="mg-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</p><p>${score} faux bisous réussis</p><button class="big-b">Continuer</button></div>`;
      wrap.querySelector('button')!.addEventListener('click', () => {
        sound.sfx('tap');
        wrap.classList.add('out');
        setTimeout(() => wrap.remove(), 300);
        resolve(stars);
      });
    };
    const btn = wrap.querySelector('.bisou-b') as HTMLButtonElement;
    btn.textContent = 'Le film commence';
    btn.addEventListener('click', () => {
      if (!started) {
        started = true;
        btn.textContent = 'Faux bisou';
        next();
        return;
      }
      if (used || i < 0 || i >= order.length) return;
      used = true;
      sam.classList.add('turn');
      setTimeout(() => sam.classList.remove('turn'), 600);
      if (order[i].love) {
        score = Math.max(0, score - 1);
        sound.sfx('error');
        line(NOPE[Math.floor(Math.random() * NOPE.length)]);
      } else {
        score++;
        sound.sfx('heart');
        line(OK[Math.floor(Math.random() * OK.length)]);
      }
      scoreEl.textContent = esc(String(score));
    });
  });
}
