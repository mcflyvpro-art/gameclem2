/** Dialogues, choices, notifications, zone banners, full-screen narration. */
import { portrait, Look, Mood } from '../art/people';
import { sound } from './audio';
import { stage } from './stage';
import { h, esc, wait } from './util';

export type Line = [who: string, text: string, mood?: Mood];

const SPEAKERS: Record<string, { name: string; look?: Look; sheet?: string }> = {
  clem: { name: 'Clem', sheet: 'sprites/clem.png' },
  sam: { name: 'Sam', sheet: 'sprites/sam.png' },
};

export function speaker(id: string, name: string, look?: Look) {
  SPEAKERS[id] = { name, look };
}

/** A speaker drawn from a pixel sprite sheet (the portrait is the head of the idle frame). */
export function pixelSpeaker(id: string, name: string, sheet: string) {
  SPEAKERS[id] = { name, sheet };
}

/** Lines of dialogue. 'off' is Sam's voice-over, talking to her. */
export function say(lines: Line[]) {
  return new Promise<void>((resolve) => {
    const wrap = h('div', 'dlg-wrap');
    const box = h('div', 'dlg');
    const pt = h('div', 'dlg-pt');
    const body = h('div', 'dlg-body');
    const name = h('div', 'dlg-name');
    const text = h('p', 'dlg-text');
    const next = h('div', 'dlg-next', '<svg viewBox="0 0 12 8"><path d="M1 1l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>');
    body.append(name, text);
    box.append(pt, body, next);
    wrap.append(box);
    stage.ui.append(wrap);
    let i = -1;
    let full = '';
    let shown = 0;
    let typing = 0;
    const show = () => {
      i++;
      if (i >= lines.length) {
        wrap.classList.add('out');
        setTimeout(() => wrap.remove(), 250);
        resolve();
        return;
      }
      const [who, line, mood] = lines[i];
      const sp = SPEAKERS[who];
      box.className = 'dlg ' + (who === 'off' ? 'off' : 'talk') + ' who-' + who;
      pt.innerHTML = sp?.sheet ? `<div class="ppt" style="background-image:url('${sp.sheet}')"></div>` : sp?.look ? portrait(sp.look, mood || 'happy') : '';
      pt.hidden = !sp?.look && !sp?.sheet;
      name.textContent = who === 'off' ? '' : sp?.name || who;
      name.hidden = who === 'off';
      full = line;
      shown = 0;
      next.classList.remove('on');
      clearInterval(typing);
      text.textContent = '';
      typing = window.setInterval(() => {
        shown += 1;
        text.textContent = full.slice(0, shown);
        if (who !== 'off' && shown % 4 === 0) sound.sfx('blip');
        if (shown >= full.length) {
          clearInterval(typing);
          typing = 0;
          next.classList.add('on');
        }
      }, who === 'off' ? 34 : 26);
    };
    wrap.addEventListener('pointerup', () => {
      if (typing) {
        clearInterval(typing);
        typing = 0;
        text.textContent = full;
        next.classList.add('on');
        return;
      }
      sound.sfx('click');
      show();
    });
    show();
  });
}

/** Buttons to pick from; resolves with the chosen index. */
export function choose(options: string[], prompt = '') {
  return new Promise<number>((resolve) => {
    const wrap = h('div', 'choose-wrap');
    const box = h('div', 'choose');
    if (prompt) box.append(h('p', 'choose-q', esc(prompt)));
    options.forEach((o, k) => {
      const b = h('button', 'choose-b', esc(o));
      b.addEventListener('click', () => {
        sound.sfx('tap');
        wrap.classList.add('out');
        setTimeout(() => wrap.remove(), 200);
        resolve(k);
      });
      box.append(b);
    });
    wrap.append(box);
    stage.ui.append(wrap);
  });
}

const ICONS: Record<string, string> = {
  rose: '<svg viewBox="0 0 24 24"><path d="M12 21v-8" stroke="#6fae86" stroke-width="2"/><path d="M12 15c-3-1-5-1-6 1 2 1 4 1 6-1z" fill="#8cc79c"/><circle cx="12" cy="8.5" r="5.5" fill="#fff" stroke="#e9c9cf" stroke-width="1.2"/><path d="M9.5 8.5q2.5-3 5 0q-2.5 2-5 0z" fill="#f3dde1"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.4 7 .7-5.3 4.7 1.6 6.9L12 17.2 5.8 20.7l1.6-6.9L2.1 9.1l7-.7z" fill="#f3c26b"/></svg>',
  secret: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#b9a7e8"/><text x="12" y="16.5" font-size="13" text-anchor="middle" fill="#fff" font-family="Fredoka">?</text></svg>',
  item: '<svg viewBox="0 0 24 24"><rect x="4" y="7" width="16" height="13" rx="3" fill="#f2b38f"/><path d="M9 7V5h6v2" stroke="#c98463" stroke-width="2" fill="none"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20C3 14 4 6 9 6c2 0 3 1.5 3 1.5S13 6 15 6c5 0 6 8-3 14z" fill="#ff7a99"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-7v15h7z" fill="#8fb7e8"/></svg>',
};

let toastStack: HTMLElement | null = null;
export function toast(text: string, icon: keyof typeof ICONS = 'star', sub = '') {
  if (!toastStack) {
    toastStack = h('div', 'toasts');
    stage.ui.append(toastStack);
  }
  const t = h('div', 'toast', `<span class="toast-i">${ICONS[icon]}</span><span><b>${esc(text)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>`);
  toastStack.append(t);
  setTimeout(() => t.classList.add('out'), 3200);
  setTimeout(() => t.remove(), 3700);
}

/** Big place-name card, like a road sign appearing. */
export async function banner(title: string, sub = '') {
  const b = h('div', 'banner', `<div class="banner-t">${esc(title)}</div>${sub ? `<div class="banner-s">${esc(sub)}</div>` : ''}`);
  stage.ui.append(b);
  await wait(2600);
  b.classList.add('out');
  setTimeout(() => b.remove(), 900);
}

/** Full-screen lines on a dark or coloured background, one tap each. */
export function narrate(lines: string[], bg = '#120d16') {
  return new Promise<void>((resolve) => {
    const wrap = h('div', 'narrate');
    wrap.style.background = bg;
    const p = h('p', 'narrate-t');
    const hint = h('div', 'narrate-hint', 'touche pour continuer');
    wrap.append(p, hint);
    stage.ui.append(wrap);
    let i = 0;
    const show = () => {
      p.classList.remove('in');
      setTimeout(() => {
        p.textContent = lines[i];
        p.classList.add('in');
      }, 260);
    };
    wrap.addEventListener('pointerup', () => {
      i++;
      if (i >= lines.length) {
        wrap.classList.add('out');
        setTimeout(() => wrap.remove(), 600);
        resolve();
      } else show();
    });
    requestAnimationFrame(() => wrap.classList.add('on'));
    show();
  });
}

/** Keep a finger down for `ms`; onProgress gets 0 → 1. */
export function hold(prompt: string, ms: number, onProgress: (k: number) => void) {
  return new Promise<void>((resolve) => {
    const wrap = h('div', 'hold-wrap');
    const ring = h('div', 'hold', `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" class="hold-bg"/><circle cx="50" cy="50" r="44" class="hold-fg" pathLength="100"/></svg><span>${esc(prompt)}</span>`);
    wrap.append(ring);
    stage.ui.append(wrap);
    const fg = ring.querySelector('.hold-fg') as SVGCircleElement;
    let k = 0;
    let down = false;
    let last = performance.now();
    let done = false;
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      k = Math.max(0, Math.min(1, k + (down ? dt * 1000 / ms : -dt * 0.6)));
      fg.style.strokeDashoffset = String(100 - k * 100);
      onProgress(k);
      if (k >= 1 && !done) {
        done = true;
        wrap.classList.add('out');
        setTimeout(() => wrap.remove(), 400);
        resolve();
        return;
      }
      requestAnimationFrame(loop);
    };
    wrap.addEventListener('pointerdown', () => (down = true));
    wrap.addEventListener('pointerup', () => (down = false));
    wrap.addEventListener('pointercancel', () => (down = false));
    wrap.addEventListener('pointerleave', () => (down = false));
    requestAnimationFrame(loop);
  });
}

/** A big heart that blooms in the middle of the screen. */
export function heartBurst() {
  const el = h('div', 'heartburst', '<svg viewBox="0 0 100 92"><path d="M50 88C10 60 2 36 14 18 26 2 44 6 50 20 56 6 74 2 86 18 98 36 90 60 50 88Z" fill="#ff7a99" stroke="#fff" stroke-width="4"/></svg>');
  for (let i = 0; i < 14; i++) {
    const p = h('span', 'heartbit');
    p.style.setProperty('--a', `${(i / 14) * 360}deg`);
    p.style.setProperty('--d', `${90 + Math.random() * 80}px`);
    el.append(p);
  }
  stage.ui.append(el);
  setTimeout(() => el.remove(), 2400);
}

/** A phone conversation, read-only, closed by a tap on "Fermer". */
export function phoneSheet(name: string, msgs: { me: boolean; text: string }[]) {
  return new Promise<void>((resolve) => {
    const wrap = h('div', 'sheet-wrap');
    const ph = h('div', 'phone');
    ph.innerHTML = `<div class="phone-top"><span class="phone-av">${esc(name[0])}</span><b>${esc(name)}</b></div><div class="phone-msgs"></div><button class="phone-close">Fermer</button>`;
    const box = ph.querySelector('.phone-msgs')!;
    msgs.forEach((m, i) => {
      const b = h('div', 'bubble ' + (m.me ? 'me' : 'them'), esc(m.text));
      b.style.animationDelay = i * 0.18 + 's';
      box.append(b);
    });
    ph.querySelector('.phone-close')!.addEventListener('click', () => {
      sound.sfx('tap');
      wrap.classList.add('out');
      setTimeout(() => wrap.remove(), 250);
      resolve();
    });
    wrap.append(ph);
    stage.ui.append(wrap);
    sound.sfx('open');
  });
}
