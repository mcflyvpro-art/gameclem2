/**
 * The playable world: a pixel-art map, Clem moved with the joystick, Sam following her steps,
 * passers-by, things to use, and an objective marker that always shows where to go.
 */
import Phaser from 'phaser';
import { Hud } from './hud';
import { save } from '../engine/save';
import { Screen, stage } from '../engine/stage';
import { say, Line } from '../engine/ui';
import { h } from '../engine/util';

export type Dir = 'up' | 'left' | 'down' | 'right';
const ROW: Record<Dir, number> = { up: 0, left: 1, down: 2, right: 3 };
export const SHEETS = ['clem', 'sam', 'p_curly', 'p_brown', 'p_tee', 'p_dark', 'p_girl', 'daron', 'walker1', 'walker2'];
const T = 32;
const SPEED = 92;

interface MapData {
  tile: number;
  w: number;
  h: number;
  solid: string[];
  spots: Record<string, [number, number]>;
  doors: Record<string, [number, number, number, number]>;
}

export interface Use {
  id: string;
  x: number;
  y: number;
  r: number;
  label: string;
  fn: () => Promise<void> | void;
}

interface Npc {
  id: string;
  spr: Phaser.GameObjects.Sprite;
  key: string;
  dir: Dir;
  path?: [number, number][];
  pi: number;
  pause: number;
  busy: boolean;
}

export type Where = string | [number, number];

export class World extends Phaser.Scene {
  map!: MapData;
  player!: Phaser.GameObjects.Sprite;
  dir: Dir = 'up';
  follower: Phaser.GameObjects.Sprite | null = null;
  private followerKey = '';
  private trail: { x: number; y: number }[] = [];
  private npcs = new Map<string, Npc>();
  private uses = new Map<string, Use>();
  private current: Use | null = null;
  private locked = 0;
  private target: { x: number; y: number } | null = null;
  private marker!: Phaser.GameObjects.Graphics;
  private keys?: Phaser.Types.Input.Keyboard.CursorKeys;
  private space?: Phaser.Input.Keyboard.Key;
  private reachers: { x: number; y: number; r: number; done: () => void }[] = [];
  private t = 0;
  chapter = '';
  private onReady!: () => void;
  ready = new Promise<void>((r) => (this.onReady = r));

  constructor(public hud: Hud, public mapKey: string) {
    super('world');
  }

  preload() {
    const base = `maps/${this.mapKey}/`;
    this.load.image('ground', base + 'ground.png');
    this.load.image('over', base + 'over.png');
    this.load.json('map', base + 'map.json');
    for (const s of SHEETS) this.load.spritesheet(s, `sprites/${s}.png`, { frameWidth: 64, frameHeight: 64 });
  }

  create() {
    this.map = this.cache.json.get('map');
    this.add.image(0, 0, 'ground').setOrigin(0).setDepth(-10);
    this.add.image(0, 0, 'over').setOrigin(0).setDepth(100000);
    for (const s of SHEETS)
      for (const d of Object.keys(ROW) as Dir[]) {
        const r = ROW[d];
        this.anims.create({ key: `${s}-walk-${d}`, frames: this.anims.generateFrameNumbers(s, { start: r * 9 + 1, end: r * 9 + 8 }), frameRate: 11, repeat: -1 });
        this.anims.create({ key: `${s}-idle-${d}`, frames: this.anims.generateFrameNumbers(s, { frames: [(4 + r) * 9, (4 + r) * 9 + 1] }), frameRate: 1.5, repeat: -1 });
      }
    this.marker = this.add.graphics().setDepth(100001);
    this.cameras.main.setBounds(0, 0, this.map.w * T, this.map.h * T);
    this.cameras.main.setRoundPixels(true);
    this.keys = this.input.keyboard?.createCursorKeys();
    this.space = this.input.keyboard?.addKey('SPACE');
    this.onReady();
  }

  // ------------------------------------------------------------ helpers

  pt(w: Where): [number, number] {
    const s = typeof w === 'string' ? this.map.spots[w] : w;
    return [s[0] * T, s[1] * T];
  }

  private solidAt(x: number, y: number) {
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (tx < 0 || ty < 0 || tx >= this.map.w || ty >= this.map.h) return true;
    return this.map.solid[ty][tx] === '1';
  }

  private blocked(x: number, y: number) {
    if (this.solidAt(x - 7, y - 6) || this.solidAt(x + 7, y - 6) || this.solidAt(x - 7, y) || this.solidAt(x + 7, y)) return true;
    for (const n of this.npcs.values()) {
      const d = Math.hypot(n.spr.x - x, n.spr.y - y), d0 = Math.hypot(n.spr.x - this.player.x, n.spr.y - this.player.y);
      if (d < 14 && d < d0) return true;
    }
    return false;
  }

  private anim(spr: Phaser.GameObjects.Sprite, key: string, walking: boolean, dir: Dir) {
    const a = `${key}-${walking ? 'walk' : 'idle'}-${dir}`;
    if (spr.anims.currentAnim?.key !== a) spr.play(a);
  }

  private dirOf(dx: number, dy: number): Dir {
    return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
  }

  // ------------------------------------------------------------ actors

  spawnPlayer(at: Where, dir: Dir = 'up') {
    const [x, y] = this.pt(at);
    if (!this.player) {
      this.player = this.add.sprite(x, y, 'clem').setOrigin(0.5, 0.94);
      this.cameras.main.startFollow(this.player, true, 0.14, 0.14, 0, 16);
    }
    this.player.setPosition(x, y);
    this.dir = dir;
    this.anim(this.player, 'clem', false, dir);
    this.trail = [];
  }

  addNpc(o: { id: string; sheet: string; at: Where; dir?: Dir; path?: [number, number][] }) {
    const [x, y] = this.pt(o.at);
    const spr = this.add.sprite(x, y, o.sheet).setOrigin(0.5, 0.94).setDepth(y);
    const n: Npc = { id: o.id, spr, key: o.sheet, dir: o.dir || 'down', path: o.path?.map((p) => [p[0] * T, p[1] * T]), pi: 0, pause: Math.random() * 3, busy: false };
    this.anim(spr, o.sheet, false, n.dir);
    this.npcs.set(o.id, n);
    return n;
  }

  npc(id: string) {
    return this.npcs.get(id)?.spr;
  }

  removeNpc(id: string) {
    this.npcs.get(id)?.spr.destroy();
    this.npcs.delete(id);
    this.uses.delete(id);
  }

  /** An NPC becomes the follower (Sam, once found). */
  makeFollower(id: string) {
    const n = this.npcs.get(id);
    if (!n) return;
    this.npcs.delete(id);
    this.uses.delete(id);
    this.follower = n.spr;
    this.followerKey = n.key;
    this.trail = [];
    const fx = n.spr.x, fy = n.spr.y, px = this.player.x, py = this.player.y;
    for (let i = 0; i <= 20; i++) this.trail.push({ x: fx + ((px - fx) * i) / 20, y: fy + ((py - fy) * i) / 20 });
  }

  face(spr: Phaser.GameObjects.Sprite, key: string, toward: Phaser.GameObjects.Sprite) {
    const d = this.dirOf(toward.x - spr.x, toward.y - spr.y);
    this.anim(spr, key, false, d);
    return d;
  }

  faceEachOther(other: Phaser.GameObjects.Sprite, otherKey: string) {
    this.dir = this.face(this.player, 'clem', other);
    this.face(other, otherKey, this.player);
  }

  /** Scripted walk for cutscenes. */
  moveTo(spr: Phaser.GameObjects.Sprite, key: string, at: Where, speed = 70) {
    const [x, y] = this.pt(at);
    const d = Math.hypot(x - spr.x, y - spr.y);
    if (d < 1) return Promise.resolve();
    const dir = this.dirOf(x - spr.x, y - spr.y);
    this.anim(spr, key, true, dir);
    if (spr === this.player) this.dir = dir;
    return new Promise<void>((done) =>
      this.tweens.add({
        targets: spr,
        x,
        y,
        duration: (d / speed) * 1000,
        onUpdate: () => spr.setDepth(spr.y),
        onComplete: () => {
          this.anim(spr, key, false, dir);
          done();
        },
      }),
    );
  }

  /** A little bubble above someone: '!' surprise, '♥' love, '?' puzzled, '…' silence. */
  emote(spr: Phaser.GameObjects.Sprite, mark: string) {
    const c = this.add.container(spr.x, spr.y - 66).setDepth(100002);
    const g = this.add.graphics();
    g.fillStyle(0x2a1a33, 1).fillRoundedRect(-11, -12, 22, 20, 6);
    g.fillStyle(0xffffff, 1).fillRoundedRect(-10, -11, 20, 18, 5);
    g.fillTriangle(-3, 7, 3, 7, 0, 11);
    const txt = this.add.text(0, -2, mark, { fontFamily: 'Pixelify Sans, monospace', fontSize: '14px', color: mark === '♥' ? '#e2557f' : '#2a1a33', fontStyle: 'bold' }).setOrigin(0.5);
    c.add([g, txt]);
    c.setScale(0.4);
    this.tweens.add({ targets: c, scale: 1, duration: 180, ease: 'Back.Out' });
    this.tweens.add({ targets: c, y: c.y - 6, alpha: 0, delay: 1100, duration: 400, onComplete: () => c.destroy() });
  }

  // ------------------------------------------------------------ script API

  use(u: Omit<Use, 'r'> & { r?: number }) {
    this.uses.set(u.id, { r: 40, ...u });
  }

  unuse(id: string) {
    this.uses.delete(id);
  }

  /** Talk to an NPC: walking up to it shows a "Parler" button. */
  talkTo(id: string, fn: () => Promise<void> | void, label = 'Parler') {
    const n = this.npcs.get(id);
    if (!n) return;
    this.use({
      id,
      x: n.spr.x,
      y: n.spr.y,
      r: 48,
      label,
      fn: async () => {
        n.busy = true;
        this.faceEachOther(n.spr, n.key);
        await fn();
        n.busy = false;
      },
    });
  }

  objective(text: string | null, target: Where | null = null) {
    this.hud.setObjective(text, this.chapter);
    this.target = target ? (() => {
      const [x, y] = this.pt(target);
      return { x, y };
    })() : null;
  }

  reach(at: Where, r = 40) {
    const [x, y] = this.pt(at);
    return new Promise<void>((done) => this.reachers.push({ x, y, r, done }));
  }

  lock() {
    this.locked++;
    this.hud.setLocked(true);
  }

  unlock() {
    this.locked = Math.max(0, this.locked - 1);
    if (!this.locked) this.hud.setLocked(false);
  }

  async say(lines: Line[]) {
    this.lock();
    try {
      await say(lines);
    } finally {
      this.unlock();
    }
  }

  wait(ms: number) {
    return new Promise<void>((r) => this.time.delayedCall(ms, r));
  }

  // ------------------------------------------------------------ loop

  update(_t: number, dms: number) {
    const dt = Math.min(0.05, dms / 1000);
    this.t += dt;
    if (!this.player) return;
    let vx = 0, vy = 0;
    if (!this.locked) {
      vx = this.hud.joy.x;
      vy = this.hud.joy.y;
      const k = this.keys;
      if (k) {
        if (k.left.isDown) vx = -1;
        if (k.right.isDown) vx = 1;
        if (k.up.isDown) vy = -1;
        if (k.down.isDown) vy = 1;
      }
      if (this.space && Phaser.Input.Keyboard.JustDown(this.space) && this.current) this.runUse(this.current);
    }
    const mag = Math.hypot(vx, vy);
    if (mag > 0.15 && !this.tweens.isTweening(this.player)) {
      const nx = vx / Math.max(1, mag), ny = vy / Math.max(1, mag);
      const x0 = this.player.x, y0 = this.player.y;
      const sx = nx * SPEED * dt, sy = ny * SPEED * dt;
      if (!this.blocked(x0 + sx, y0)) this.player.x += sx;
      if (!this.blocked(this.player.x, y0 + sy)) this.player.y += sy;
      this.dir = this.dirOf(nx, ny);
      this.anim(this.player, 'clem', true, this.dir);
      if (Math.hypot(this.player.x - x0, this.player.y - y0) > 0.2) {
        this.trail.push({ x: this.player.x, y: this.player.y });
        if (this.trail.length > 120) this.trail.shift();
      }
    } else if (!this.tweens.isTweening(this.player)) this.anim(this.player, 'clem', false, this.dir);
    this.player.setDepth(this.player.y);

    if (this.follower && !this.tweens.isTweening(this.follower)) {
      const lag = 16;
      const f = this.follower;
      const p = this.trail.length > lag ? this.trail[this.trail.length - lag] : this.trail[0];
      if (p) {
        const dx = p.x - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy);
        if (d > 0.5) {
          const st = Math.min(d, SPEED * 1.15 * dt);
          f.x += (dx / d) * st;
          f.y += (dy / d) * st;
          this.anim(f, this.followerKey, true, this.dirOf(dx, dy));
        } else if (mag <= 0.15) this.anim(f, this.followerKey, false, this.dirOf(this.player.x - f.x, this.player.y - f.y));
      }
      f.setDepth(f.y);
    }

    for (const n of this.npcs.values()) {
      if (!n.path || n.busy || this.locked) continue;
      if (n.pause > 0) {
        n.pause -= dt;
        this.anim(n.spr, n.key, false, n.dir);
        continue;
      }
      const [tx, ty] = n.path[n.pi];
      const dx = tx - n.spr.x, dy = ty - n.spr.y, d = Math.hypot(dx, dy);
      if (d < 1.5) {
        n.pi = (n.pi + 1) % n.path.length;
        n.pause = 1.5 + Math.random() * 3.5;
        continue;
      }
      const st = Math.min(d, 40 * dt);
      n.spr.x += (dx / d) * st;
      n.spr.y += (dy / d) * st;
      n.dir = this.dirOf(dx, dy);
      this.anim(n.spr, n.key, true, n.dir);
      n.spr.setDepth(n.spr.y);
      const u = this.uses.get(n.id);
      if (u) {
        u.x = n.spr.x;
        u.y = n.spr.y;
      }
    }

    // 60 frames per second only while something moves; 30 otherwise, to keep the phone cool
    const busy = (mag > 0.15 || this.tweens.getTweens().length > 0) && !save.flag('eco');
    (this.game.loop as unknown as { _limitRate: number })._limitRate = busy ? 1000 / 60 : 1000 / 30;

    for (const r of [...this.reachers])
      if (Math.hypot(r.x - this.player.x, r.y - this.player.y) < r.r) {
        this.reachers.splice(this.reachers.indexOf(r), 1);
        r.done();
      }

    let best: Use | null = null;
    if (!this.locked) {
      let bd = 1e9;
      for (const u of this.uses.values()) {
        const d = Math.hypot(u.x - this.player.x, u.y - this.player.y);
        if (d < u.r && d < bd) {
          best = u;
          bd = d;
        }
      }
    }
    if (best !== this.current) {
      this.current = best;
      this.hud.setAction(best ? best.label : null, best ? () => this.runUse(best!) : null);
    }
    this.drawMarker();
  }

  private async runUse(u: Use) {
    if (this.locked) return;
    this.lock();
    this.current = null;
    this.hud.setAction(null, null);
    try {
      await u.fn();
    } finally {
      this.unlock();
    }
  }

  private drawMarker() {
    const g = this.marker;
    g.clear();
    if (!this.target || this.locked) return;
    const v = this.cameras.main.worldView;
    const tx = this.target.x, ty = this.target.y - 58;
    const inside = tx > v.x + 12 && tx < v.right - 12 && ty > v.y + 60 && ty < v.bottom - 12;
    if (inside) {
      const b = Math.sin(this.t * 5) * 3;
      g.fillStyle(0x2a1a33, 1).fillTriangle(tx - 9, ty - 9 + b, tx + 9, ty - 9 + b, tx, ty + 3 + b);
      g.fillStyle(0xffd34d, 1).fillTriangle(tx - 6.5, ty - 7.5 + b, tx + 6.5, ty - 7.5 + b, tx, ty + 0.5 + b);
      return;
    }
    const cx = v.centerX, cy = v.centerY;
    const a = Math.atan2(ty - cy, tx - cx);
    const m = 26;
    const hw = v.width / 2 - m, hh = v.height / 2 - m;
    const k = Math.min(hw / Math.abs(Math.cos(a) || 1e-6), hh / Math.abs(Math.sin(a) || 1e-6));
    const ax = cx + Math.cos(a) * k, ay = cy + Math.sin(a) * k;
    const p = (r: number, s: number) => [ax + Math.cos(a + s) * r, ay + Math.sin(a + s) * r] as const;
    const pulse = 1 + Math.sin(this.t * 6) * 0.08;
    const [x1, y1] = p(14 * pulse, 0), [x2, y2] = p(11 * pulse, 2.4), [x3, y3] = p(11 * pulse, -2.4);
    g.fillStyle(0x2a1a33, 0.9).fillCircle(ax, ay, 15);
    g.fillStyle(0xffd34d, 1).fillTriangle(x1, y1, x2, y2, x3, y3);
  }
}

/** A screen that hosts the Phaser world and runs a chapter script on it. */
export class WorldScreen implements Screen {
  el = h('div', 'screen world');
  hud = new Hud();
  game!: Phaser.Game;
  scene!: World;
  constructor(private mapKey: string, private script: (w: World) => Promise<void>) {}

  async enter() {
    const host = h('div', 'game-host');
    this.el.append(host, this.hud.el);
    this.scene = new World(this.hud, this.mapKey);
    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: host,
      width: stage.w,
      height: stage.h,
      pixelArt: true,
      roundPixels: true,
      backgroundColor: '#1b1420',
      scene: this.scene,
      fps: { target: 60, limit: save.flag('eco') ? 30 : 60 },
      scale: { mode: Phaser.Scale.RESIZE },
      audio: { noAudio: true },
      banner: false,
    });
    await this.scene.ready;
    this.scene.cameras.main.setZoom(Math.max(1, Math.floor(stage.w / 330)));
  }

  /** Starts the chapter once the screen is visible. */
  run() {
    return this.script(this.scene);
  }

  leave() {
    this.game.destroy(true);
  }
}
