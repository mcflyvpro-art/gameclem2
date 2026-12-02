/**
 * Shared frame for the mini-games: a pixel panel with the title, a rule card with a start button,
 * a canvas sized to the screen (crisp pixel art), a line of commentary, and the end card with stars.
 */
import { sound } from '../engine/audio';
import { stage } from '../engine/stage';
import { esc, h } from '../engine/util';

export interface MgOpts {
  title: string;
  rule: string;
  cls?: string;
  /** Text of the start button. */
  go?: string;
  /** Height of the canvas as a fraction of the screen height. */
  tall?: number;
}

export class Mg {
  wrap: HTMLElement;
  cv: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  W = 0;
  H = 0;
  private hud: HTMLElement;
  private sayEl: HTMLElement;
  private raf = 0;
  private resolve!: (stars: number) => void;
  done: Promise<number>;

  constructor(public o: MgOpts) {
    this.done = new Promise((r) => (this.resolve = r));
    this.wrap = h('div', `mg mg2 ${o.cls || ''}`);
    this.wrap.innerHTML = `<div class="mg-top"><b>${esc(o.title)}</b><span class="mg-hud"></span></div>
<div class="mg-stage"><canvas></canvas></div><p class="mg-say" aria-live="polite"></p>`;
    this.hud = this.wrap.querySelector('.mg-hud') as HTMLElement;
    this.sayEl = this.wrap.querySelector('.mg-say') as HTMLElement;
    this.cv = this.wrap.querySelector('canvas') as HTMLCanvasElement;
    this.ctx = this.cv.getContext('2d')!;
    stage.ui.append(this.wrap);
    (window as unknown as { __mg: Mg }).__mg = this; // lets the automated tests finish a game
    const box = this.wrap.querySelector('.mg-stage') as HTMLElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = Math.floor(box.clientWidth);
    this.H = Math.floor(Math.min(box.clientHeight, stage.h * (o.tall ?? 0.68)));
    this.cv.width = this.W * dpr;
    this.cv.height = this.H * dpr;
    this.cv.style.width = this.W + 'px';
    this.cv.style.height = this.H + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  /** Shows the rule over the game and waits for the start tap. */
  intro() {
    return new Promise<void>((go) => {
      const card = h('div', 'mg-intro', `<div class="mg-intro-in"><b>${esc(this.o.title)}</b><p>${esc(this.o.rule)}</p><button class="big-b">${esc(this.o.go || 'C\'est parti')}</button></div>`);
      this.wrap.append(card);
      card.querySelector('button')!.addEventListener('click', () => {
        sound.sfx('tap');
        card.remove();
        go();
      });
    });
  }

  setHud(html: string) {
    this.hud.innerHTML = html;
  }

  say(t: string) {
    this.sayEl.textContent = t;
    this.sayEl.classList.remove('on');
    void this.sayEl.offsetWidth;
    this.sayEl.classList.add('on');
  }

  /** Runs fn(dt, time) every frame until stop(). */
  loop(fn: (dt: number, t: number) => void) {
    let last = performance.now();
    const t0 = last;
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      fn(dt, (now - t0) / 1000);
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  stop() {
    cancelAnimationFrame(this.raf);
  }

  /** Pointer position in canvas pixels for an event. */
  pos(e: PointerEvent) {
    const r = this.cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  /** The end card: stars out of three, a title and a line; resolves the game. */
  end(stars: number, title: string, line: string) {
    this.stop();
    sound.sfx(stars >= 3 ? 'success' : 'pick');
    const card = h('div', 'mg-intro', `<div class="mg-end"><b>${esc(title)}</b><p class="mg-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</p><p>${esc(line)}</p><button class="big-b">Continuer</button></div>`);
    this.wrap.append(card);
    card.querySelector('button')!.addEventListener('click', () => {
      sound.sfx('tap');
      this.wrap.classList.add('out');
      setTimeout(() => this.wrap.remove(), 300);
      this.resolve(stars);
    });
  }
}

/** Loads an image once (sprites for the canvas games). */
const imgs = new Map<string, HTMLImageElement>();
export function img(src: string) {
  let im = imgs.get(src);
  if (!im) {
    im = new Image();
    im.src = src;
    imgs.set(src, im);
  }
  return im;
}

/** Draws frame (col, row) of a 64 px character sheet, scaled. */
export function drawChar(ctx: CanvasRenderingContext2D, sheet: string, col: number, row: number, x: number, y: number, scale = 1, flip = false) {
  const im = img(`sprites/${sheet}.png`);
  if (!im.complete) return;
  ctx.save();
  if (flip) {
    ctx.translate(x + 64 * scale, y);
    ctx.scale(-1, 1);
    ctx.drawImage(im, col * 64, row * 64, 64, 64, 0, 0, 64 * scale, 64 * scale);
  } else ctx.drawImage(im, col * 64, row * 64, 64, 64, x, y, 64 * scale, 64 * scale);
  ctx.restore();
}

export const PX_FONT = (size: number, bold = true) => `${bold ? 700 : 500} ${size}px 'Pixelify Sans', monospace`;

/** Pixel rectangle helper. */
export function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** A small pixel-art icon from text rows (one character per pixel), returned as a data URL. */
export function pixelIcon(rows: string[], pal: Record<string, string>, scale = 3) {
  const c = document.createElement('canvas');
  c.width = rows[0].length * scale;
  c.height = rows.length * scale;
  const x = c.getContext('2d')!;
  rows.forEach((r, j) => [...r].forEach((ch, i) => {
    if (!pal[ch]) return;
    x.fillStyle = pal[ch];
    x.fillRect(i * scale, j * scale, scale, scale);
  }));
  return c.toDataURL();
}

const K = '#2a1a33';
/** Icons for the crafting and the food games. */
export const ICONS: Record<string, [string[], Record<string, string>]> = {
  panier: [['............', '...kkkkkk...', '..k......k..', '..k......k..', 'kkkkkkkkkkkk', 'kbBbBbBbBbBk', 'kBbBbBbBbBbk', '.kbBbBbBbBk.', '.kBbBbBbBbk.', '..kkkkkkkk..'], { k: K, b: '#c8a070', B: '#a07a48' }],
  ruban: [['............', '.kk......kk.', 'krrk....krrk', 'krrrk..krrrk', '.krrrkkrrrk.', '..krrRRrrk..', '.krrrkkrrrk.', 'krrk.kk.krrk', '.kk..kk..kk.', '.....kk.....'], { k: K, r: '#e2557f', R: '#ff8fab' }],
  fromage: [['............', '......kkk...', '....kkyyyk..', '..kkyyyoyyk.', 'kkyyyyyyyyyk', 'kyyoyyyyoyyk', 'kyyyyyoyyyyk', 'kyoyyyyyyoyk', 'kyyyyoyyyyyk', 'kkkkkkkkkkkk'], { k: K, y: '#f0d070', o: '#c8a040' }],
  chocolat: [['............', '.kkkkkkkkkk.', '.kccCccCccCk', '.kcCCcCCcCCk', '.kccCccCccCk', '.kcCCcCCcCCk', '.kwwwwwwwwwk', '.kwkwkwkwkwk', '.kwwwwwwwwwk', '.kkkkkkkkkk.'], { k: K, c: '#6a3a20', C: '#4a2410', w: '#e8e0d0' }],
  calissons: [['............', '.....kk.....', '....kwwk....', '...kwwwwk...', '..kwwwwwwk..', '.kwwwwwwwwk.', '..kooooook..', '...kooook...', '....kook....', '.....kk.....'], { k: K, w: '#f8f2e4', o: '#e8b860' }],
  nutella: [['....kkkk....', '...kwwwwk...', '..kkkkkkkk..', '..kbbbbbbk..', '..kbwrwwbk..', '..kbwwwwbk..', '..kbbbbbbk..', '..kbbbbbbk..', '..kbbbbbbk..', '..kkkkkkkk..'], { k: K, w: '#f8f2e4', b: '#6a3420', r: '#d83c3c' }],
  bonbons: [['............', '.k........k.', 'kpk.kkkk.kpk', '.kpkppppkpk.', '..kpPpPppk..', '..kppPpPpk..', '.kpkppppkpk.', 'kpk.kkkk.kpk', '.k........k.', '............'], { k: K, p: '#ff8fab', P: '#ffd0dc' }],
  tapenade: [['............', '...kkkkkk...', '..kwwwwwwk..', '..kkkkkkkk..', '..kgggggggk.', '..kggGgggk..', '..kgggGggk..', '..kgGggggk..', '..kgggggggk.', '..kkkkkkkk..'], { k: K, w: '#e8e0d0', g: '#3a3a30', G: '#5a5a40' }],
  saucisson: [['............', '...........k', '..........kk', '.kkkkkkkkkr.', 'krrRrrRrrrk.', 'krRrrwrrRrk.', 'krrrRrrRrrk.', '.kkkkkkkkk..', '............', '............'], { k: K, r: '#a04a3a', R: '#c87a6a', w: '#f0e0d0' }],
  sushi: [['............', '...kkkkkk...', '..koooooook.', '.kooOooOoook', '.kwwwwwwwwwk', '.kwwwwwwwwwk', '.kgggggggggk', '..kkkkkkkk..', '............', '............'], { k: K, o: '#f08060', O: '#ffb090', w: '#f8f4ec', g: '#2a3a2a' }],
};

export function icon(name: string, scale = 3) {
  const [rows, pal] = ICONS[name];
  return pixelIcon(rows, pal, scale);
}
