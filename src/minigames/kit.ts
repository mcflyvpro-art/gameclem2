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
