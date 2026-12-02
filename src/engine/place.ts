/**
 * An explorable place: layered watercolour panorama, tap-to-walk, Sam following,
 * hotspots, people, little animals and weather. Content files only describe; this runs it.
 */
import { CLEM, SAM, Look, Mood } from '../art/people';
import { MoodP } from '../art/kit';
import { Actor } from './actor';
import { sound, ThemeId } from './audio';
import { FxLayer, Fx } from './fx';
import { nav } from './nav';
import { buildLayerEls, freeLayer, LayerEl } from './layers';
import { save } from './save';
import { Screen, stage } from './stage';
import { say, choose, toast, banner, hold, narrate, Line } from './ui';
import { clamp, h, wait, tween } from './util';

export interface Layers {
  sky: string;
  far?: string;
  mid?: string;
  ground: string;
  front?: string;
}

export interface Hot {
  id: string;
  x: number;
  y: number;
  r?: number;
  stand?: { x: number; y: number };
  spark?: boolean;
  act: (c: Ctx) => Promise<void> | void;
}

export interface Npc {
  id: string;
  look: Look;
  x: number;
  y: number;
  dir?: 1 | -1;
  mood?: Mood;
  wander?: [number, number];
  act?: (c: Ctx) => Promise<void> | void;
}

export interface Sprite {
  id: string;
  vb: string;
  svg: string;
  x: number;
  y: number;
  w: number;
  hgt: number;
  act?: (c: Ctx) => Promise<void> | void;
}

export interface HudBtn {
  label: string;
  icon: string;
  act: (c: Ctx) => Promise<void> | void;
}

export interface PlaceDef {
  id: string;
  name: string;
  sub: string;
  w: number;
  music: (c: Ctx) => ThemeId;
  amb?: (c: Ctx) => 'rain' | 'birds' | 'sea' | 'night' | 'none';
  mood: (c: Ctx) => string;
  /** Every mood this place can show, so each one can be baked. */
  moods: string[];
  art: (m: MoodP, mood: string, w: number) => Layers;
  walk: { x0: number; x1: number; y0: number; y1: number };
  spawn: { x: number; y: number };
  withSam: (c: Ctx) => boolean;
  hots: (c: Ctx) => Hot[];
  npcs?: (c: Ctx) => Npc[];
  sprites?: (c: Ctx) => Sprite[];
  fx?: (mood: string, c: Ctx) => Fx[];
  pigeons?: { x: number; y: number }[];
  hud?: (c: Ctx) => HudBtn[];
  enter?: (c: Ctx) => Promise<void>;
  onLeave?: (c: Ctx) => void;
}

export interface Ctx {
  place: PlaceScreen;
  say: (lines: Line[]) => Promise<void>;
  off: (...t: string[]) => Promise<void>;
  choose: typeof choose;
  narrate: typeof narrate;
  hold: typeof hold;
  banner: typeof banner;
  toast: typeof toast;
  wait: (ms: number) => Promise<void>;
  flag: (k: string) => number | string | boolean | undefined;
  set: (k: string, v?: number | string | boolean) => void;
  rose: (id: string) => void;
  secret: (id: string, label: string) => void;
  souvenir: (id: string, label: string) => void;
  achieve: (label: string, sub?: string) => void;
  daron: (id: string, intro?: string) => Promise<void>;
  go: (id: string, spawn?: { x: number; y: number }) => Promise<void>;
  toMap: () => Promise<void>;
  walk: (x: number, y: number) => Promise<void>;
  samWalk: (x: number, y: number) => Promise<void>;
  faceEachOther: () => void;
  clem: Actor;
  sam: Actor | null;
  npc: (id: string) => Actor | undefined;
  setMood: (m: string) => Promise<void>;
  fx: (list: Fx[]) => void;
  fxLayer: FxLayer;
  refresh: () => void;
  camTo: (x: number, ms?: number) => Promise<void>;
  camFree: () => void;
  minigame: (id: string) => Promise<number>;
}

type Walker = { a: Actor; tx: number; ty: number; done: () => void } | null;

export class PlaceScreen implements Screen {
  el = h('div', 'screen place');
  private layerEls: { el: LayerEl; f: number; key: string }[] = [];
  private lastFrame = 0;
  private lastCam = -1;
  private slowFrames = 0;
  private world = h('div', 'world');
  private actorsEl = h('div', 'actors');
  private marks = h('div', 'marks');
  private hudEl = h('div', 'hud');
  fx = new FxLayer();
  private s = 1;
  private vw = 400;
  camX = 0;
  private camTarget: number | null = null;
  clem = new Actor(CLEM);
  sam: Actor | null = null;
  private npcs = new Map<string, { a: Actor; def: Npc }>();
  private sprites = new Map<string, { el: HTMLElement; def: Sprite }>();
  private pigeons: { el: HTMLElement; x: number; y: number; gone: boolean; placed?: boolean }[] = [];
  private hots: Hot[] = [];
  private walkC: Walker = null;
  private walkS: Walker = null;
  private raf = 0;
  private last = 0;
  busy = false;
  private moodKey = '';
  private alive = false;
  ctx: Ctx;

  constructor(public def: PlaceDef, private spawnAt?: { x: number; y: number }) {
    this.ctx = this.makeCtx();
    this.el.append(this.world, this.fx.canvas, this.hudEl);
    this.world.append(this.actorsEl, this.marks);
    this.el.addEventListener('pointerup', (e) => this.tap(e));
  }

  // ------------------------------------------------------------ lifecycle

  async enter() {
    this.alive = true;
    this.s = stage.h / 900;
    this.vw = stage.w / this.s;
    this.fx.resize(stage.w, stage.h);
    this.moodKey = this.def.mood(this.ctx);
    await this.buildLayers(this.moodKey);
    this.world.style.width = this.def.w * this.s + 'px';
    const sp = this.spawnAt || this.def.spawn;
    this.clem.x = sp.x;
    this.clem.y = sp.y;
    this.actorsEl.append(this.clem.el);
    if (this.def.withSam(this.ctx)) this.addSam();
    this.refresh();
    this.spawnPigeons();
    this.camX = clamp(this.clem.x - this.vw / 2, 0, Math.max(0, this.def.w - this.vw));
    this.fx.set(save.flag('eco') ? [] : this.def.fx?.(this.moodKey, this.ctx) || []);
    this.fx.onJetSecret = () => this.ctx.secret('patrouille', 'La Patrouille de France dessine un cœur');
    this.buildHud();
    save.data.place = this.def.id;
    save.persist();
    sound.music(this.def.music(this.ctx));
    sound.ambience(this.def.amb?.(this.ctx) || 'none');
    this.last = performance.now();
    this.raf = requestAnimationFrame((t) => this.loop(t));
    this.applyTransforms();
    setTimeout(() => this.afterEnter(), 450);
  }

  private async afterEnter() {
    if (!this.alive) return;
    const first = !save.flag('seen:' + this.def.id);
    banner(this.def.name, this.def.sub);
    if (first) save.set('seen:' + this.def.id);
    if (this.def.enter) {
      this.busy = true;
      await wait(900);
      await this.def.enter(this.ctx);
      this.busy = false;
      this.refresh();
    }
  }

  leave() {
    this.alive = false;
    this.def.onLeave?.(this.ctx);
    cancelAnimationFrame(this.raf);
    for (const l of this.layerEls) freeLayer(l.el);
    this.layerEls = [];
  }

  private maxRes() {
    return this.s * Math.min(window.devicePixelRatio || 1, 2);
  }

  private sizeLayer(el: LayerEl) {
    el.style.width = this.def.w * this.s + 'px';
    el.style.height = 900 * this.s + 'px';
  }

  private async buildLayers(mood: string) {
    const made = await buildLayerEls(this.def, mood, this.maxRes());
    for (const l of made) {
      this.sizeLayer(l.el);
      if (l.key === 'ground') this.world.prepend(l.el);
      else this.el.insertBefore(l.el, this.world);
    }
    this.layerEls = made;
  }

  /** Change the light (golden hour, rain, night) with a crossfade. */
  async setMood(mood: string) {
    if (mood === this.moodKey) return;
    this.moodKey = mood;
    const keep = this.layerEls;
    const made = await buildLayerEls(this.def, mood, this.maxRes());
    for (const l of made) {
      this.sizeLayer(l.el);
      l.el.style.opacity = '0';
      const twin = keep.find((k) => k.key === l.key);
      if (twin) twin.el.after(l.el);
      else if (l.key === 'ground') this.world.prepend(l.el);
      else this.el.insertBefore(l.el, this.world);
    }
    this.layerEls = [...keep, ...made];
    this.lastCam = -1;
    this.applyTransforms();
    await tween(1400, (t) => made.forEach((l) => (l.el.style.opacity = String(t))));
    for (const k of keep) freeLayer(k.el);
    this.layerEls = made;
  }

  // ------------------------------------------------------------ actors

  addSam() {
    if (this.sam) return;
    this.sam = new Actor(SAM);
    this.sam.x = this.clem.x - 70;
    this.sam.y = this.clem.y - 6;
    this.actorsEl.append(this.sam.el);
  }

  removeSam() {
    this.sam?.el.remove();
    this.sam = null;
  }

  refresh() {
    this.hots = this.def.hots(this.ctx);
    const want = this.def.npcs?.(this.ctx) || [];
    for (const [id, n] of this.npcs)
      if (!want.find((w) => w.id === id)) {
        n.a.el.remove();
        this.npcs.delete(id);
      }
    for (const d of want) {
      const ex = this.npcs.get(d.id);
      if (ex) {
        ex.def = d;
        continue;
      }
      const a = new Actor(d.look, d.mood || 'happy');
      a.x = d.x;
      a.y = d.y;
      a.dir = d.dir || 1;
      this.actorsEl.append(a.el);
      this.npcs.set(d.id, { a, def: d });
    }
    const sp = this.def.sprites?.(this.ctx) || [];
    for (const [id, s] of this.sprites)
      if (!sp.find((w) => w.id === id)) {
        s.el.remove();
        this.sprites.delete(id);
      }
    for (const d of sp) {
      if (this.sprites.has(d.id)) {
        this.sprites.get(d.id)!.def = d;
        continue;
      }
      const el = h('div', 'sprite', `<svg viewBox="${d.vb}">${d.svg}</svg>`);
      this.actorsEl.append(el);
      this.sprites.set(d.id, { el, def: d });
    }
    this.marks.innerHTML = '';
    for (const ht of this.hots) {
      if (ht.spark === false) continue;
      const m = h('div', 'spark');
      m.style.left = ht.x * this.s + 'px';
      m.style.top = ht.y * this.s + 'px';
      this.marks.append(m);
    }
    this.buildHud();
  }

  private spawnPigeons() {
    for (const p of this.def.pigeons || []) {
      for (let i = 0; i < 3; i++) {
        const el = h(
          'div',
          'pigeon',
          '<svg viewBox="-14 -14 28 18"><ellipse cx="0" cy="-5" rx="9" ry="6" fill="#9aa0b4"/><circle cx="7" cy="-10" r="4" fill="#8c92a8"/><path d="M10 -10l4 1-4 1z" fill="#e8b45a"/><circle cx="8" cy="-11" r=".9" fill="#222"/><path d="M-8 -6l-6 -2 2 4z" fill="#7c8298"/><path d="M-2 1v3M2 1v3" stroke="#e39a7a" stroke-width="1.2"/></svg>',
        );
        const pg = { el, x: p.x + (i - 1) * 34 + Math.random() * 10, y: p.y + Math.random() * 14, gone: false };
        this.actorsEl.append(el);
        this.pigeons.push(pg);
      }
    }
  }

  // ------------------------------------------------------------ loop

  /** About 30 frames per second is plenty for this game and halves the work on 120 Hz iPhones. */
  private loop(now: number) {
    if (!this.alive) return;
    this.raf = requestAnimationFrame((t) => this.loop(t));
    if (now - this.lastFrame < 26) return;
    const dt = Math.min(0.08, (now - this.last) / 1000);
    this.lastFrame = now;
    this.last = now;
    if (dt > 0.06) {
      if (++this.slowFrames > 45) {
        this.slowFrames = 0;
        this.fx.lighten();
      }
    } else this.slowFrames = Math.max(0, this.slowFrames - 1);
    this.step(dt);
  }

  private moveWalker(w: Walker, speed: number, dt: number): Walker {
    if (!w) return null;
    const a = w.a;
    const dx = w.tx - a.x, dy = w.ty - a.y, d = Math.hypot(dx, dy);
    if (Math.abs(dx) > 1) a.dir = dx > 0 ? 1 : -1;
    const st = speed * dt;
    if (d <= st) {
      a.x = w.tx;
      a.y = w.ty;
      a.walking = false;
      w.done();
      return null;
    }
    a.x += (dx / d) * st;
    a.y += (dy / d) * st;
    a.walking = true;
    return w;
  }

  private step(dt: number) {
    this.walkC = this.moveWalker(this.walkC, 200, dt);
    if (this.sam) {
      if (this.walkS) this.walkS = this.moveWalker(this.walkS, 200, dt);
      else if (!this.busy || this.walkC) {
        const W = this.def.walk;
        let gx = this.clem.x - this.clem.dir * 74;
        if (gx < W.x0 || gx > W.x1) gx = this.clem.x + this.clem.dir * 74;
        const gy = clamp(this.clem.y - 10, W.y0, W.y1);
        const dx = gx - this.sam.x, dy = gy - this.sam.y, d = Math.hypot(dx, dy);
        if (d > 14) {
          const sp = Math.min(240, 60 + d * 2) * dt;
          this.sam.x += (dx / d) * sp;
          this.sam.y += (dy / d) * sp;
          if (Math.abs(dx) > 2) this.sam.dir = dx > 0 ? 1 : -1;
          this.sam.walking = true;
        } else {
          this.sam.walking = false;
          this.sam.dir = this.clem.x > this.sam.x ? 1 : -1;
        }
      }
      this.sam.update(dt);
    }
    this.clem.update(dt);
    for (const n of this.npcs.values()) {
      const wd = n.def.wander;
      const st = n as { tx?: number; pause?: number };
      if (wd && !this.busy && !save.flag('eco')) {
        if ((st.pause ?? 0) > 0) {
          st.pause! -= dt;
          n.a.walking = false;
        } else {
          const tx = st.tx ?? wd[0];
          const dx = tx - n.a.x;
          if (Math.abs(dx) < 3) {
            st.tx = wd[0] + Math.random() * (wd[1] - wd[0]);
            st.pause = 3 + Math.random() * 6;
            n.a.walking = false;
          } else {
            n.a.x += Math.sign(dx) * 55 * dt;
            n.a.dir = dx > 0 ? 1 : -1;
            n.a.walking = true;
          }
        }
      } else if (wd) n.a.walking = false;
      n.a.update(dt);
    }
    const before = this.camX;
    const maxCam = Math.max(0, this.def.w - this.vw);
    const target = this.camTarget ?? clamp(this.clem.x - this.vw / 2 + this.clem.dir * 30, 0, maxCam);
    this.camX += (target - this.camX) * Math.min(1, dt * 3.2);
    if (Math.abs(target - this.camX) < 0.05) this.camX = target;
    this.applyTransforms();
    if (this.fx.active()) {
      this.fx.update(dt, (this.camX - before) * this.s);
      this.fx.draw();
    }
  }

  private placeActor(a: Actor, k = 1) {
    const W = this.def.walk;
    const depth = (0.92 + 0.16 * clamp((a.y - W.y0) / Math.max(1, W.y1 - W.y0), 0, 1)) * k * a.scale;
    const key = `${a.x.toFixed(1)}|${a.y.toFixed(1)}|${depth.toFixed(3)}|${a.hidden}`;
    if (key === a.placed) return;
    a.placed = key;
    a.el.style.width = (120 * this.s * depth).toFixed(1) + 'px';
    a.el.style.height = (172 * this.s * depth).toFixed(1) + 'px';
    a.el.style.transform = `translate3d(${((a.x - 60 * depth) * this.s).toFixed(1)}px,${((a.y - 164 * depth) * this.s).toFixed(1)}px,0)`;
    a.el.style.zIndex = String(Math.round(a.y));
    a.el.style.display = a.hidden ? 'none' : '';
  }

  private applyTransforms() {
    const s = this.s;
    if (Math.abs(this.camX - this.lastCam) > 0.02) {
      this.lastCam = this.camX;
      for (const l of this.layerEls) if (l.key !== 'ground') l.el.style.transform = `translate3d(${(-this.camX * l.f * s).toFixed(1)}px,0,0)`;
      this.world.style.transform = `translate3d(${(-this.camX * s).toFixed(1)}px,0,0)`;
    }
    this.placeActor(this.clem);
    if (this.sam) this.placeActor(this.sam);
    for (const n of this.npcs.values()) this.placeActor(n.a);
    for (const sp of this.sprites.values()) {
      const d = sp.def;
      const key = `${d.x.toFixed(1)}|${d.y.toFixed(1)}`;
      if ((sp as { placed?: string }).placed === key) continue;
      (sp as { placed?: string }).placed = key;
      sp.el.style.width = d.w * s + 'px';
      sp.el.style.height = d.hgt * s + 'px';
      sp.el.style.transform = `translate3d(${((d.x - d.w / 2) * s).toFixed(1)}px,${((d.y - d.hgt) * s).toFixed(1)}px,0)`;
      sp.el.style.zIndex = String(Math.round(d.y));
    }
    for (const p of this.pigeons) {
      if (p.gone || p.placed) continue;
      p.placed = true;
      p.el.style.width = 28 * s + 'px';
      p.el.style.height = 18 * s + 'px';
      p.el.style.transform = `translate3d(${((p.x - 14) * s).toFixed(1)}px,${((p.y - 14) * s).toFixed(1)}px,0)`;
      p.el.style.zIndex = String(Math.round(p.y));
    }
  }

  // ------------------------------------------------------------ input

  private tap(e: PointerEvent) {
    if (!this.alive || this.busy) return;
    if ((e.target as HTMLElement).closest('.hud')) return;
    const rect = this.el.getBoundingClientRect();
    const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
    if (this.fx.hitJets(sx, sy)) return;
    const ux = this.camX + sx / this.s, uy = sy / this.s;
    for (const p of this.pigeons)
      if (!p.gone && Math.hypot(p.x - ux, p.y - uy) < 90) {
        this.scatterPigeons();
        break;
      }
    for (const [id, n] of this.npcs) {
      const a = n.a;
      if (n.def.act && Math.abs(ux - a.x) < 38 && uy > a.y - 160 && uy < a.y + 12) return void this.interact(n.def.act, a.x, a.y, id);
    }
    for (const sp of this.sprites.values()) {
      const d = sp.def;
      if (d.act && Math.abs(ux - d.x) < d.w / 2 + 10 && uy > d.y - d.hgt - 10 && uy < d.y + 10) return void this.interact(d.act, d.x, d.y);
    }
    let best: Hot | null = null;
    let bd = 1e9;
    for (const ht of this.hots) {
      const d = Math.hypot(ht.x - ux, ht.y - uy);
      if (d < (ht.r ?? 70) && d < bd) {
        best = ht;
        bd = d;
      }
    }
    if (best) {
      const stand = best.stand ?? { x: clamp(best.x + (this.clem.x < best.x ? -40 : 40), this.def.walk.x0, this.def.walk.x1), y: clamp(best.y + 30, this.def.walk.y0, this.def.walk.y1) };
      return void this.interact(best.act, best.x, best.y, undefined, stand);
    }
    const W = this.def.walk;
    sound.sfx('tap');
    this.ripple(ux, clamp(uy, W.y0, W.y1));
    this.walkTo(clamp(ux, W.x0, W.x1), clamp(uy, W.y0, W.y1));
  }

  private ripple(x: number, y: number) {
    const r = h('div', 'ripple');
    r.style.left = x * this.s + 'px';
    r.style.top = y * this.s + 'px';
    this.marks.append(r);
    setTimeout(() => r.remove(), 700);
  }

  private scatterPigeons() {
    sound.sfx('whoosh');
    for (const p of this.pigeons) {
      if (p.gone) continue;
      p.gone = true;
      const dx = (Math.random() < 0.5 ? -1 : 1) * (200 + Math.random() * 200);
      p.el.classList.add('fly');
      p.el.style.transition = 'transform 1.6s ease-in, opacity 1.6s';
      p.el.style.transform = `translate3d(${((p.x + dx) * this.s).toFixed(0)}px,${((p.y - 600) * this.s).toFixed(0)}px,0)`;
      p.el.style.opacity = '0';
    }
    if (save.add('secrets', 'pigeons')) toast('Secret trouvé', 'secret', 'Les pigeons de Salon');
  }

  private async interact(act: (c: Ctx) => Promise<void> | void, x: number, y: number, npcId?: string, stand?: { x: number; y: number }) {
    this.busy = true;
    sound.sfx('tap');
    const W = this.def.walk;
    const st = stand ?? { x: clamp(x + (this.clem.x < x ? -66 : 66), W.x0, W.x1), y: clamp(y, W.y0, W.y1) };
    if (Math.hypot(st.x - this.clem.x, st.y - this.clem.y) > 8) await this.walkTo(st.x, st.y);
    this.clem.dir = x >= this.clem.x ? 1 : -1;
    if (npcId) {
      const n = this.npcs.get(npcId);
      if (n) n.a.dir = this.clem.x >= n.a.x ? 1 : -1;
    }
    try {
      await act(this.ctx);
    } finally {
      this.busy = false;
      if (this.alive) this.refresh();
    }
  }

  walkTo(x: number, y: number) {
    return new Promise<void>((done) => {
      this.walkC?.done();
      this.walkC = { a: this.clem, tx: x, ty: y, done };
    });
  }

  samWalk(x: number, y: number) {
    return new Promise<void>((done) => {
      if (!this.sam) return done();
      this.walkS?.done();
      this.walkS = { a: this.sam, tx: x, ty: y, done };
    });
  }

  camTo(x: number, ms = 900) {
    const from = this.camX;
    const to = clamp(x - this.vw / 2, 0, Math.max(0, this.def.w - this.vw));
    this.camTarget = from;
    return tween(ms, (t) => (this.camTarget = from + (to - from) * t));
  }

  // ------------------------------------------------------------ hud

  private buildHud() {
    const extra = this.def.hud?.(this.ctx) || [];
    this.hudEl.innerHTML = '';
    const left = h('div', 'hud-l');
    const map = h('button', 'hud-b', '<svg viewBox="0 0 24 24"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="1.8"/></svg>');
    map.setAttribute('aria-label', 'Carte');
    map.addEventListener('click', () => {
      if (this.busy) return;
      sound.sfx('tap');
      nav.toMap();
    });
    left.append(map);
    const right = h('div', 'hud-r');
    for (const b of extra) {
      const el = h('button', 'hud-b hud-x', b.icon);
      el.setAttribute('aria-label', b.label);
      el.addEventListener('click', async () => {
        if (this.busy) return;
        sound.sfx('tap');
        this.busy = true;
        await b.act(this.ctx);
        this.busy = false;
        this.refresh();
      });
      right.append(el);
    }
    const book = h('button', 'hud-b', '<svg viewBox="0 0 24 24"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>');
    book.setAttribute('aria-label', 'Carnet');
    book.addEventListener('click', () => {
      if (this.busy) return;
      sound.sfx('open');
      nav.carnet();
    });
    right.append(book);
    this.hudEl.append(left, right);
  }

  // ------------------------------------------------------------ ctx

  private makeCtx(): Ctx {
    const self = this;
    return {
      place: self,
      say,
      off: (...t: string[]) => say(t.map((x) => ['off', x] as Line)),
      choose,
      narrate,
      hold,
      banner,
      toast,
      wait,
      flag: (k) => save.flag(k),
      set: (k, v = true) => save.set(k, v),
      rose(id) {
        if (save.add('roses', id)) {
          sound.sfx('rose');
          toast('Rose blanche trouvée', 'rose', `${save.data.roses.length} / 20`);
        }
      },
      secret(id, label) {
        if (save.add('secrets', id)) {
          sound.sfx('success');
          toast('Secret trouvé', 'secret', label);
        }
      },
      souvenir(id, label) {
        if (save.add('souvenirs', id)) {
          sound.sfx('success');
          toast('Souvenir ajouté au carnet', 'book', label);
        }
      },
      achieve(label, sub) {
        if (save.add('achievements', label)) {
          sound.sfx('pick');
          toast('Succès : ' + label, 'star', sub || '');
        }
      },
      async daron(id, intro) {
        if (save.has('darons', id)) {
          await say([['clem', 'Lui, je l\'ai déjà noté. Verdict maintenu.', 'smug']]);
          return;
        }
        await say([['clem', intro || 'Regarde ce monsieur… beau gosse, non ?', 'smug']]);
        const k = await choose(['Beau gosse, validé', 'Mouais… pas beau gosse']);
        save.add('darons', id);
        await say([k === 0 ? ['clem', 'Validé. Un daron de qualité.', 'laugh'] : ['clem', 'Bon. On peut pas tous les avoir.', 'smug']]);
        toast('Daron noté', 'heart', `${save.data.darons.length} daron${save.data.darons.length > 1 ? 's' : ''} au carnet`);
        if (save.data.darons.length === 2) self.ctx.achieve('Experte en darons');
      },
      go: (id, spawn) => nav.toPlace(id, spawn),
      toMap: () => nav.toMap(),
      walk: (x, y) => self.walkTo(x, y),
      samWalk: (x, y) => self.samWalk(x, y),
      faceEachOther() {
        if (!self.sam) return;
        self.clem.dir = self.sam.x > self.clem.x ? 1 : -1;
        self.sam.dir = self.clem.x > self.sam.x ? 1 : -1;
      },
      get clem() {
        return self.clem;
      },
      get sam() {
        return self.sam;
      },
      npc: (id) => self.npcs.get(id)?.a,
      setMood: (m) => self.setMood(m),
      fx: (list) => self.fx.set(list),
      get fxLayer() {
        return self.fx;
      },
      refresh: () => self.refresh(),
      camTo: (x, ms) => self.camTo(x, ms),
      camFree: () => (self.camTarget = null),
      minigame: (id) => nav.minigame(id),
    };
  }
}
