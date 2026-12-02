/**
 * The playable world. Several maps (the town, the shops...) share one Phaser scene:
 * a baked ground image, props sorted by their base line so Clem walks behind or in front of them,
 * a collision grid of 8 px cells, doors that lead from one map to another with a fade,
 * Sam following her steps, passers-by, pigeons, cars, and an objective marker that finds its way through doors.
 */
import Phaser from 'phaser';
import { Hud } from './hud';
import { save } from '../engine/save';
import { Screen, stage } from '../engine/stage';
import { say, Line } from '../engine/ui';
import { h } from '../engine/util';

export type Dir = 'up' | 'left' | 'down' | 'right';
const ROW: Record<Dir, number> = { up: 0, left: 1, down: 2, right: 3 };
export const SHEETS = ['clem', 'sam', 'p_curly', 'p_brown', 'p_tee', 'p_dark', 'p_girl', 'daron', 'walker1', 'walker2',
  'virginie', 'seb', 'oscar', 'jeanne', 'maman', 'papa', 'surveillant', 'eleve1', 'eleve2', 'eleve3', 'eleve4', 'controleur', 'clem_ete', 'sam_ete',
  'aurelie', 'benoit', 'justin', 'mamie_conte', 'mamie_triche', 'sam_hiver', 'clem_hiver'];
/** Animal sheets: four rows (up, left, down, right), three walk frames and an idle frame. */
export const ANIMALS: Record<string, number> = { bianca: 32, quino: 32, tahaa: 32, horse: 64 };
export const SALON_MAPS = ['salon', 'monoprix', 'columbus', 'cinema', 'weldom', 'boulangerie', 'sushi'];
export type Mood = null | 'rain' | 'golden' | 'night' | 'dusk' | 'dream' | 'snow';
const MOODS: Record<string, { mul: number; add?: number; addA?: number }> = {
  rain: { mul: 0x8f9bb8 },
  golden: { mul: 0xffc48a, add: 0x4a1e08, addA: 0.42 },
  dusk: { mul: 0xe0a0b4, add: 0x2a0a24, addA: 0.3 },
  night: { mul: 0x5c6aa8 },
  dream: { mul: 0xd8c8ff, add: 0x201040, addA: 0.4 },
  snow: { mul: 0xdfe6f6 },
};
const T = 32;
const SPEED = 96;
const OVER = 1_000_000;

type Rect = [number, number, number, number];
interface Warp { id: string; rect: Rect; to: string; spawn: string; dir: Dir; label?: string | null }
interface MapData {
  key: string;
  name: string;
  w: number;
  h: number;
  cell: number;
  solid: string;
  props: [string, number, number, number, number, number][];
  spots: Record<string, [number, number]>;
  warps: Warp[];
  zones: { name: string; rect: Rect }[];
  music?: string;
  interior?: boolean;
}
interface MapState { data: MapData; grid: Uint8Array; cw: number; ch: number }

/** A place: a spot name ('monoprix', or 'salon:monoprix' for another map) or tile coordinates. */
export type Where = string | [number, number];
interface Pos { map: string; x: number; y: number }

export interface Use {
  id: string;
  map: string;
  x: number;
  y: number;
  r: number;
  label: string;
  fn: () => Promise<void> | void;
}

interface Npc {
  id: string;
  map: string;
  key: string;
  x: number;
  y: number;
  dir: Dir;
  path?: [number, number][];
  pi: number;
  pause: number;
  busy: boolean;
  spr: Phaser.GameObjects.Sprite | null;
}

interface Car { spr: Phaser.GameObjects.Image; vx: number; lane: number; w: number; stop: number }
interface Bird { spr: Phaser.GameObjects.Sprite; hx: number; hy: number; state: 'idle' | 'fly' | 'gone'; t: number; vx: number; vy: number }

export class World extends Phaser.Scene {
  maps = new Map<string, MapState>();
  cur!: MapState;
  player!: Phaser.GameObjects.Sprite;
  /** Sheet of the character the player controls ('clem', 'sam', 'clem_ete'...). */
  playerKey = 'clem';
  dir: Dir = 'up';
  follower: Phaser.GameObjects.Sprite | null = null;
  private followerKey = '';
  private trail: { x: number; y: number }[] = [];
  private npcs = new Map<string, Npc>();
  private uses = new Map<string, Use>();
  private doors = new Map<string, () => Promise<boolean | void> | boolean | void>();
  private enterHooks: { map: string; fn: () => void }[] = [];
  private current: Use | null = null;
  private locked = 0;
  private transit = false;
  private target: Pos | null = null;
  private marker!: Phaser.GameObjects.Graphics;
  private keys?: Phaser.Types.Input.Keyboard.CursorKeys;
  private space?: Phaser.Input.Keyboard.Key;
  private reachers: { map: string; x: number; y: number; r: number; done: () => void }[] = [];
  private layer: Phaser.GameObjects.GameObject[] = [];
  private anims2: { spr: Phaser.GameObjects.Image; frames: string[]; i: number }[] = [];
  private cars: Car[] = [];
  private watchers = new Map<string, { range: number; fov: number; onSee: () => void; cool: number }>();
  private cones!: Phaser.GameObjects.Graphics;
  private moodMul: Phaser.GameObjects.Rectangle | null = null;
  private moodAdd: Phaser.GameObjects.Rectangle | null = null;
  private rain: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private splash: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  mood: Mood = null;
  private birds: Bird[] = [];
  private zoneName = '';
  private animT = 0;
  private cullT = 0;
  private t = 0;
  chapter = '';
  private onReady!: () => void;
  ready = new Promise<void>((r) => (this.onReady = r));

  constructor(public hud: Hud, public startMap: string, public mapList: string[] = SALON_MAPS) {
    super('world');
  }

  preload() {
    this.load.atlas('props', 'maps/props.png', 'maps/props.json');
    for (const k of this.mapList) {
      this.load.image('g:' + k, `maps/${k}/ground.png`);
      this.load.json('m:' + k, `maps/${k}/map.json`);
    }
    for (const s of SHEETS) this.load.spritesheet(s, `sprites/${s}.png`, { frameWidth: 64, frameHeight: 64 });
    for (const [s, f] of Object.entries(ANIMALS)) this.load.spritesheet(s, `sprites/${s}.png`, { frameWidth: f, frameHeight: f });
  }

  create() {
    for (const k of this.mapList) {
      const data = this.cache.json.get('m:' + k) as MapData;
      const cw = (data.w * T) / data.cell, ch = (data.h * T) / data.cell;
      const bits = Uint8Array.from(atob(data.solid), (c) => c.charCodeAt(0));
      const grid = new Uint8Array(cw * ch);
      for (let i = 0; i < grid.length; i++) grid[i] = (bits[i >> 3] >> (i & 7)) & 1;
      this.maps.set(k, { data, grid, cw, ch });
    }
    for (const s of SHEETS)
      for (const d of Object.keys(ROW) as Dir[]) {
        const r = ROW[d];
        this.anims.create({ key: `${s}-walk-${d}`, frames: this.anims.generateFrameNumbers(s, { start: r * 9 + 1, end: r * 9 + 8 }), frameRate: 11, repeat: -1 });
        this.anims.create({ key: `${s}-idle-${d}`, frames: this.anims.generateFrameNumbers(s, { frames: [(4 + r) * 9, (4 + r) * 9 + 1] }), frameRate: 1.5, repeat: -1 });
      }
    for (const s of Object.keys(ANIMALS))
      for (const d of Object.keys(ROW) as Dir[]) {
        const r = ROW[d];
        this.anims.create({ key: `${s}-walk-${d}`, frames: this.anims.generateFrameNumbers(s, { frames: [r * 4, r * 4 + 1, r * 4 + 2, r * 4 + 1] }), frameRate: 9, repeat: -1 });
        this.anims.create({ key: `${s}-idle-${d}`, frames: this.anims.generateFrameNumbers(s, { frames: [r * 4 + 3] }), frameRate: 1, repeat: -1 });
      }
    this.makeCritterTextures();
    this.cones = this.add.graphics().setDepth(-OVER + 1);
    this.marker = this.add.graphics().setDepth(OVER * 3);
    this.cameras.main.setRoundPixels(true);
    this.keys = this.input.keyboard?.createCursorKeys();
    this.space = this.input.keyboard?.addKey('SPACE');
    this.player = this.add.sprite(0, 0, 'clem').setOrigin(0.5, 0.94);
    this.cameras.main.startFollow(this.player, true, 0.14, 0.14, 0, 16);
    this.buildMap(this.startMap);
    this.hud.onTap = (x, y) => this.tap(x, y);
    this.onReady();
  }

  // ------------------------------------------------------------ maps

  private buildMap(key: string) {
    for (const o of this.layer) o.destroy();
    this.layer = [];
    this.anims2 = [];
    this.cars = [];
    this.birds = [];
    for (const n of this.npcs.values()) {
      n.spr?.destroy();
      n.spr = null;
    }
    const st = this.maps.get(key)!;
    this.cur = st;
    const d = st.data;
    this.layer.push(this.add.image(0, 0, 'g:' + key).setOrigin(0).setDepth(-OVER));
    const tex = this.textures.get('props');
    for (const [frame, x, y, over, depth, flip] of d.props) {
      if (frame.endsWith('#1') || frame.endsWith('#2')) continue;
      const img = this.add.image(x, y, 'props', frame).setDepth(over ? OVER + y : y + depth);
      if (flip) img.setFlipX(true);
      this.layer.push(img);
      if (frame.endsWith('#0')) {
        const base = frame.slice(0, -1);
        const frames = [0, 1, 2, 3].map((i) => base + i).filter((f) => tex.has(f));
        this.anims2.push({ spr: img, frames, i: 0 });
      }
    }
    for (const n of this.npcs.values()) if (n.map === key) this.showNpc(n);
    for (const q of this.pickups) if (q.map === key) this.showPickup(q);
    const zoom = this.cameras.main.zoom || 1;
    const vw = this.scale.width / zoom, vh = this.scale.height / zoom;
    const mw = d.w * T, mh = d.h * T;
    this.cameras.main.setBounds(Math.min(0, (mw - vw) / 2), Math.min(0, (mh - vh) / 2), Math.max(mw, vw), Math.max(mh, vh));
    this.cameras.main.setBackgroundColor(d.interior ? '#0e0a10' : '#1b1420');
    if (key === 'salon') this.townLife();
    this.zoneName = '';
  }

  /** Moves to another map (through a door) with a fade. */
  async goto(key: string, spawn: Where, dir: Dir = 'down') {
    this.transit = true;
    this.lock();
    const cam = this.cameras.main;
    await new Promise<void>((r) => {
      cam.fadeOut(170, 14, 10, 16);
      cam.once('camerafadeoutcomplete', () => r());
    });
    if (key !== this.cur.data.key) this.buildMap(key);
    this.placePlayer(spawn, dir);
    cam.fadeIn(200, 14, 10, 16);
    this.hud.place(this.cur.data.name);
    this.unlock();
    this.transit = false;
    for (const hk of this.enterHooks) if (hk.map === key) hk.fn();
  }

  /** Runs fn every time Clem enters the map (and now if she is already there). */
  onEnter(map: string, fn: () => void) {
    this.enterHooks.push({ map, fn });
  }

  /** Intercepts a door: fn decides what happens (return true to let Clem through). */
  door(id: string, fn: (() => Promise<boolean | void> | boolean | void) | null) {
    if (fn) this.doors.set(id, fn);
    else this.doors.delete(id);
  }

  // ------------------------------------------------------------ positions

  where(w: Where, map?: string): Pos {
    if (Array.isArray(w)) return { map: map || this.cur.data.key, x: w[0] * T, y: w[1] * T };
    let m = map || this.cur.data.key, s = w;
    if (w.includes(':')) [m, s] = w.split(':');
    let sp = this.maps.get(m)?.data.spots[s];
    if (!sp)
      for (const [k, st] of this.maps)
        if (st.data.spots[s]) {
          m = k;
          sp = st.data.spots[s];
          break;
        }
    if (!sp) throw new Error('unknown spot ' + w);
    return { map: m, x: sp[0] * T, y: sp[1] * T };
  }

  pt(w: Where): [number, number] {
    const p = this.where(w);
    return [p.x, p.y];
  }

  private solidAt(x: number, y: number, st = this.cur) {
    const c = st.data.cell;
    const cx = Math.floor(x / c), cy = Math.floor(y / c);
    if (cx < 0 || cy < 0 || cx >= st.cw || cy >= st.ch) return true;
    return st.grid[cy * st.cw + cx] === 1;
  }

  private blocked(x: number, y: number, who: Phaser.GameObjects.Sprite = this.player) {
    if (this.solidAt(x - 6, y - 5) || this.solidAt(x + 6, y - 5) || this.solidAt(x - 6, y) || this.solidAt(x + 6, y) || this.solidAt(x, y - 5)) return true;
    for (const n of this.npcs.values()) {
      if (!n.spr || n.spr === who) continue;
      const d = Math.hypot(n.spr.x - x, n.spr.y - y), d0 = Math.hypot(n.spr.x - who.x, n.spr.y - who.y);
      if (d < 13 && d < d0) return true;
    }
    for (const c of this.cars) if (x > c.spr.x - c.w / 2 && x < c.spr.x + c.w / 2 && y > c.spr.y - 24 && y < c.spr.y + 4) return true;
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

  private placePlayer(at: Where, dir: Dir) {
    const p = this.where(at);
    if (p.map !== this.cur.data.key) this.buildMap(p.map);
    this.player.setPosition(p.x, p.y);
    this.dir = dir;
    this.anim(this.player, this.playerKey, false, dir);
    this.trail = [];
    if (this.follower) {
      const side = { up: [22, 6], down: [-22, -6], left: [20, 4], right: [-20, 4] }[dir];
      let fx = p.x + side[0], fy = p.y + side[1];
      if (this.blocked(fx, fy, this.follower)) {
        fx = p.x - side[0];
        fy = p.y + side[1];
      }
      this.follower.setPosition(fx, fy);
      this.anim(this.follower, this.followerKey, false, dir);
      this.trail = [{ x: fx, y: fy }, { x: p.x, y: p.y }];
    }
    this.cameras.main.centerOn(p.x, p.y - 16);
  }

  spawnPlayer(at: Where, dir: Dir = 'up') {
    this.placePlayer(at, dir);
    this.hud.place(this.cur.data.name);
  }

  private showNpc(n: Npc) {
    n.spr = this.add.sprite(n.x, n.y, n.key).setOrigin(0.5, ANIMALS[n.key] === 32 ? 0.88 : 0.94).setDepth(n.y);
    this.anim(n.spr, n.key, false, n.dir);
  }

  addNpc(o: { id: string; sheet: string; at: Where; dir?: Dir; path?: [number, number][]; map?: string }) {
    const p = this.where(o.at, o.map);
    const n: Npc = { id: o.id, map: p.map, key: o.sheet, x: p.x, y: p.y, dir: o.dir || 'down', path: o.path?.map((q) => [q[0] * T, q[1] * T]), pi: 0, pause: Math.random() * 3, busy: false, spr: null };
    this.npcs.set(o.id, n);
    if (p.map === this.cur?.data.key) this.showNpc(n);
    return n;
  }

  npc(id: string) {
    return this.npcs.get(id)?.spr || undefined;
  }

  removeNpc(id: string) {
    this.npcs.get(id)?.spr?.destroy();
    this.npcs.delete(id);
    this.uses.delete(id);
  }

  /** Changes who the player controls (Clem, Sam, summer outfits...). */
  setPlayer(key: string) {
    this.playerKey = key;
    this.player.setTexture(key);
    this.anim(this.player, key, false, this.dir);
  }

  /** Lets the follower go (he stays where he is, or disappears). */
  dropFollower(remove = true) {
    if (!this.follower) return;
    if (remove) this.follower.destroy();
    this.follower = null;
    this.trail = [];
  }

  /** Turns an NPC (for the stealth scenes: parents who look up from their book). */
  turn(id: string, dir: Dir) {
    const n = this.npcs.get(id);
    if (!n) return;
    n.dir = dir;
    if (n.spr) this.anim(n.spr, n.key, false, dir);
  }

  /** An NPC becomes the follower (Sam, once found): he goes through doors with Clem. */
  makeFollower(id: string) {
    const n = this.npcs.get(id);
    if (!n || !n.spr) return;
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
    this.dir = this.face(this.player, this.playerKey, other);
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
    const npc = [...this.npcs.values()].find((n) => n.spr === spr);
    if (npc) npc.busy = true;
    return new Promise<void>((done) =>
      this.tweens.add({
        targets: spr,
        x,
        y,
        duration: (d / speed) * 1000,
        onUpdate: () => spr.setDepth(spr.y),
        onComplete: () => {
          this.anim(spr, key, false, dir);
          if (npc) {
            npc.busy = false;
            npc.x = spr.x;
            npc.y = spr.y;
            npc.dir = dir;
          }
          done();
        },
      }),
    );
  }

  /** A little bubble above someone: '!' surprise, '♥' love, '?' puzzled, '…' silence, '♪' music. */
  emote(spr: Phaser.GameObjects.Sprite, mark: string) {
    const top = ANIMALS[spr.texture.key] === 32 ? 30 : 66;
    const c = this.add.container(spr.x, spr.y - top).setDepth(OVER * 2);
    const color = mark === '♥' ? '#e2557f' : '#2a1a33';
    const txt = this.add.text(0, -2, mark, { fontFamily: 'Pixelify Sans, monospace', fontSize: '14px', color, fontStyle: 'bold' }).setOrigin(0.5);
    const hw = Math.max(11, Math.ceil(txt.width / 2) + 5);
    const g = this.add.graphics();
    g.fillStyle(0x2a1a33, 1).fillRect(-hw, -12, hw * 2, 20);
    g.fillStyle(0xffffff, 1).fillRect(-hw + 1, -11, hw * 2 - 2, 18);
    g.fillStyle(0x2a1a33, 1).fillRect(-2, 8, 4, 2);
    g.fillStyle(0xffffff, 1).fillRect(-1, 7, 2, 3);
    c.add([g, txt]);
    c.setScale(0.4);
    this.tweens.add({ targets: c, scale: 1, duration: 160, ease: 'Back.Out' });
    this.tweens.add({ targets: c, y: c.y - 6, alpha: 0, delay: 1100, duration: 400, onComplete: () => c.destroy() });
  }

  // ------------------------------------------------------------ script API

  use(u: { id: string; x?: number; y?: number; at?: Where; r?: number; label: string; fn: () => Promise<void> | void; map?: string }) {
    const p = u.at !== undefined ? this.where(u.at, u.map) : { map: u.map || this.cur.data.key, x: u.x!, y: u.y! };
    this.uses.set(u.id, { id: u.id, map: p.map, x: p.x, y: p.y, r: u.r ?? 40, label: u.label, fn: u.fn });
  }

  unuse(id: string) {
    this.uses.delete(id);
  }

  /** Talk to an NPC: walking up to it shows a "Parler" button. */
  talkTo(id: string, fn: () => Promise<void> | void, label = 'Parler') {
    const n = this.npcs.get(id);
    if (!n) return;
    this.uses.set(id, {
      id,
      map: n.map,
      x: n.x,
      y: n.y,
      r: 46,
      label,
      fn: async () => {
        n.busy = true;
        if (n.spr) this.faceEachOther(n.spr, n.key);
        await fn();
        n.busy = false;
      },
    });
  }

  objective(text: string | null, target: Where | null = null) {
    this.hud.setObjective(text, this.chapter);
    this.target = target ? this.where(target) : null;
  }

  reach(at: Where, r = 40) {
    const p = this.where(at);
    return new Promise<void>((done) => this.reachers.push({ map: p.map, x: p.x, y: p.y, r, done }));
  }

  lock() {
    this.locked++;
    this.hud.setLocked(true);
  }

  unlock() {
    this.locked = Math.max(0, this.locked - 1);
    if (!this.locked) this.hud.setLocked(false);
  }

  get mapKey() {
    return this.cur.data.key;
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

  // ------------------------------------------------------------ town life

  // ------------------------------------------------------------ taps on Clem: the fou rire

  private tickles: number[] = [];
  /** Called when Clem bursts out laughing (3 quick taps on her). */
  onLaugh: (() => void) | null = null;

  private tap(cx: number, cy: number) {
    const r = this.game.canvas.getBoundingClientRect();
    const p = this.cameras.main.getWorldPoint(cx - r.left, cy - r.top);
    if (Math.abs(p.x - this.player.x) > 22 || p.y > this.player.y + 6 || p.y < this.player.y - 56) return;
    const now = this.time.now;
    this.tickles = this.tickles.filter((t) => now - t < 1400);
    this.tickles.push(now);
    if (this.tickles.length < 3) {
      this.emote(this.player, this.tickles.length === 1 ? 'hé' : 'hihi');
      return;
    }
    this.tickles = [];
    save.data.fous = (save.data.fous || 0) + 1;
    save.persist();
    const marks = ['HA', 'HAHA', 'HAHAHA'];
    marks.forEach((m, i) => this.time.delayedCall(i * 420, () => this.emote(this.player, m)));
    this.tweens.add({ targets: this.player, y: this.player.y - 3, duration: 90, yoyo: true, repeat: 5 });
    if (this.follower) this.time.delayedCall(700, () => this.follower && this.emote(this.follower, '♥'));
    for (const n of this.npcs.values())
      if (n.spr && Math.hypot(n.spr.x - this.player.x, n.spr.y - this.player.y) < 120) this.time.delayedCall(500 + Math.random() * 500, () => n.spr && this.emote(n.spr, 'ha'));
    this.onLaugh?.();
  }

  // ------------------------------------------------------------ pickups (roses, doudous, secrets)

  private pickups: { id: string; map: string; x: number; y: number; tex: string; fn: () => void; spr: Phaser.GameObjects.Image | null }[] = [];

  /** Something shiny to pick up by walking on it. */
  pickup(o: { id: string; at: Where; map?: string; tex: 'rose' | 'doudou' | 'star' | 'note'; fn: () => void }) {
    const p = this.where(o.at, o.map);
    this.pickups = this.pickups.filter((q) => q.id !== o.id);
    const q = { id: o.id, map: p.map, x: p.x, y: p.y, tex: o.tex, fn: o.fn, spr: null as Phaser.GameObjects.Image | null };
    this.pickups.push(q);
    if (p.map === this.cur?.data.key) this.showPickup(q);
  }

  private showPickup(q: { x: number; y: number; tex: string; spr: Phaser.GameObjects.Image | null }) {
    q.spr = this.add.image(q.x, q.y - 6, 'pk-' + q.tex).setOrigin(0.5, 1).setDepth(q.y);
    this.layer.push(q.spr);
  }

  private checkPickups() {
    for (const q of [...this.pickups]) {
      if (q.map !== this.cur.data.key || !q.spr) continue;
      // a gentle bob, without a never-ending tween (those would keep the game at 60 fps)
      q.spr.y = q.y - 6 - Math.round((Math.sin(this.t * 4) + 1) * 2.5);
      if (Math.hypot(q.x - this.player.x, q.y - this.player.y) < 20) {
        this.pickups.splice(this.pickups.indexOf(q), 1);
        this.tweens.add({ targets: q.spr, y: q.spr.y - 26, alpha: 0, duration: 400, onComplete: () => q.spr?.destroy() });
        q.fn();
      }
    }
  }

  private makeCritterTextures() {
    const g = this.add.graphics();
    const px = (rows: string[], pal: Record<string, number>, key: string) => {
      g.clear();
      rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch] !== undefined) g.fillStyle(pal[ch], 1).fillRect(x, y, 1, 1); }));
      g.generateTexture(key, rows[0].length, rows.length);
    };
    const O = 0x2a1a33;
    px(['....OOO....', '...OwwwO...', '..OwwvwwO..', '..OwvwvwO..', '..OwwwwwO..', '...OwwwO...', '....OOO....', '.....g.....', '...gg g....', '.....g.gg..', '.....g.....'], { O, w: 0xffffff, v: 0xe8dfe8, g: 0x5fa86a }, 'pk-rose');
    px(['...g.g.g...', '..ggggggg..', '.OrrrrrrrO.', 'OrrwrrrwrrO', 'OrrrrrrrrrO', 'OrrkrrrkrrO', '.OrrrmrrrO.', '..OrrrrrO..', '...OrrrO...', '....OOO....'], { O, g: 0x5fa86a, r: 0xf0566e, w: 0xfff0a0, k: 0x2a1a33, m: 0xffa0b0 }, 'pk-doudou');
    px(['.....O.....', '....OyO....', '....OyO....', 'OOOOOyOOOOO', '.OyyyyyyyO.', '..OyyyyyO..', '..OyyOyyO..', '.OyO...OyO.', '.OO.....OO.'], { O, y: 0xffd34d }, 'pk-star');
    px(['OOOOOOOOO', 'OwwwwwwwO', 'OwkkkkwwO', 'OwwwwwwwO', 'OwkkkkkwO', 'OwwwwwwwO', 'OwkkkwwwO', 'OOOOOOOOO'], { O, w: 0xfff6e6, k: 0x9a8aa0 }, 'pk-note');
    const pigeon = (key: string, peck: boolean, wings: boolean) => {
      g.clear();
      g.fillStyle(0x3a3542, 0.35).fillRect(1, 9, 9, 2);
      g.fillStyle(0x8d8f9c, 1).fillRect(2, 4, 7, 5);
      g.fillStyle(0x6f7180, 1).fillRect(2, 7, 7, 2);
      g.fillStyle(0x5d5f6c, 1).fillRect(0, 5, 2, 2);
      const hx = peck ? 9 : 8, hy = peck ? 6 : 2;
      g.fillStyle(0x7a7d8c, 1).fillRect(hx, hy, 3, 3);
      g.fillStyle(0x6fae8a, 1).fillRect(hx, hy + 2, 2, 1);
      g.fillStyle(0xd8a35a, 1).fillRect(hx + 3, hy + 1, 1, 1);
      g.fillStyle(0x1c1a20, 1).fillRect(hx + 1, hy, 1, 1);
      if (wings) {
        g.fillStyle(0xa3a6b3, 1).fillRect(1, 0, 4, 4);
        g.fillStyle(0xa3a6b3, 1).fillRect(6, 0, 3, 3);
      }
      g.fillStyle(0xd8735a, 1).fillRect(4, 9, 1, 1).fillRect(6, 9, 1, 1);
      g.generateTexture(key, 13, 11);
    };
    g.clear();
    g.fillStyle(0xc8dcf0, 0.9).fillRect(0, 0, 1, 7);
    g.fillStyle(0xffffff, 0.9).fillRect(0, 0, 1, 2);
    g.generateTexture('drop', 1, 7);
    g.clear();
    g.lineStyle(1, 0xd8e8f8, 0.9).strokeEllipse(5, 2, 9, 3);
    g.generateTexture('splash', 11, 5);
    g.clear();
    g.fillStyle(0xffffff, 1).fillRect(1, 0, 1, 3).fillRect(0, 1, 3, 1);
    g.generateTexture('flake', 3, 3);
    pigeon('pigeon0', false, false);
    pigeon('pigeon1', true, false);
    pigeon('pigeon2', false, true);
    g.destroy();
  }

  private townLife() {
    // traffic on the Cours Carnot: westbound on the north lane, eastbound on the south lane
    const lanes = [
      { y: 43.75 * T, vx: -58, cars: ['car_blue_l', 'car_yellow_l', 'car_grey_l'] },
      { y: 45.75 * T, vx: 62, cars: ['car_red', 'car_green', 'car_olive'] },
    ];
    lanes.forEach((ln, li) =>
      ln.cars.forEach((name, k) => {
        const x = ((k * 23 + li * 9) % 56) * T;
        const spr = this.add.image(x, ln.y, 'props', name).setDepth(ln.y);
        this.layer.push(spr);
        this.cars.push({ spr, vx: ln.vx, lane: ln.y, w: spr.width - 10, stop: 0 });
      }),
    );
    // pigeons on the squares
    const flocks: [number, number, number][] = [[30, 31.4, 6], [46, 8.4, 5], [27, 46.9, 3], [20, 62.6, 4]];
    for (const [fx, fy, n] of flocks)
      for (let i = 0; i < n; i++) {
        const hx = (fx + Math.random() * 3 - 1.5) * T, hy = (fy + Math.random() * 1.6 - 0.8) * T;
        const spr = this.add.sprite(hx, hy, 'pigeon0').setOrigin(0.5, 1).setDepth(hy).setFlipX(Math.random() < 0.5);
        this.layer.push(spr);
        this.birds.push({ spr, hx, hy, state: 'idle', t: Math.random() * 3, vx: 0, vy: 0 });
      }
  }

  private updateLife(dt: number) {
    const px = this.player.x, py = this.player.y;
    for (const c of this.cars) {
      const ahead = c.vx > 0 ? 1 : -1;
      const front = c.spr.x + (ahead * c.w) / 2;
      let blockedBy = false;
      for (const s of [this.player, this.follower]) {
        if (!s) continue;
        const dx = (s.x - front) * ahead;
        if (dx > -10 && dx < 70 && Math.abs(s.y - c.lane) < 30) blockedBy = true;
      }
      for (const o of this.cars)
        if (o !== c && o.lane === c.lane) {
          const dx = (o.spr.x - c.spr.x) * ahead;
          if (dx > 0 && dx < c.w / 2 + o.w / 2 + 30) blockedBy = true;
        }
      if (blockedBy) continue;
      c.spr.x += c.vx * dt;
      const W = this.cur.data.w * T;
      if (c.vx > 0 && c.spr.x - c.w / 2 > W + 40) c.spr.x = -c.w / 2 - 40 - Math.random() * 300;
      if (c.vx < 0 && c.spr.x + c.w / 2 < -40) c.spr.x = W + c.w / 2 + 40 + Math.random() * 300;
    }
    for (const b of this.birds) {
      b.t -= dt;
      if (b.state === 'idle') {
        if (Math.hypot(px - b.spr.x, py - b.spr.y) < 46) {
          b.state = 'fly';
          b.vx = (b.spr.x - px >= 0 ? 1 : -1) * (60 + Math.random() * 40);
          b.vy = -(70 + Math.random() * 40);
          b.spr.setFlipX(b.vx < 0).setDepth(OVER + 1);
          continue;
        }
        if (b.t <= 0) {
          b.t = 0.4 + Math.random() * 1.6;
          const r = Math.random();
          if (r < 0.45) b.spr.setTexture(b.spr.texture.key === 'pigeon1' ? 'pigeon0' : 'pigeon1');
          else if (r < 0.75) {
            const nx = Phaser.Math.Clamp(b.spr.x + (Math.random() * 16 - 8), b.hx - 40, b.hx + 40);
            b.spr.setFlipX(nx < b.spr.x);
            b.spr.x = nx;
            b.spr.setTexture('pigeon0');
          }
        }
      } else if (b.state === 'fly') {
        b.spr.x += b.vx * dt;
        b.spr.y += b.vy * dt;
        b.spr.setTexture(Math.floor(this.t * 12) % 2 ? 'pigeon2' : 'pigeon0');
        if (b.spr.y < b.hy - 260) {
          b.state = 'gone';
          b.t = 12 + Math.random() * 10;
          b.spr.setVisible(false);
        }
      } else if (b.t <= 0 && Math.hypot(px - b.hx, py - b.hy) > 200) {
        b.state = 'idle';
        b.spr.setPosition(b.hx, b.hy).setVisible(true).setDepth(b.hy).setTexture('pigeon0');
      }
    }
    // only what is near the camera is drawn
    this.cullT += dt;
    if (this.cullT > 0.2) {
      this.cullT = 0;
      const v = this.cameras.main.worldView, m = 160;
      for (const o of this.layer) {
        const im = o as Phaser.GameObjects.Image;
        if (!im.getBounds || im.depth === -OVER) continue;
        const b = im.getBounds();
        const vis = b.right > v.x - m && b.x < v.right + m && b.bottom > v.y - m && b.y < v.bottom + m;
        if (vis !== im.visible && !this.birds.some((x) => x.spr === im && x.state === 'gone')) im.setVisible(vis);
      }
    }
    this.animT += dt;
    if (this.animT > 0.16) {
      this.animT = 0;
      for (const a of this.anims2) {
        a.i = (a.i + 1) % a.frames.length;
        a.spr.setFrame(a.frames[a.i]);
      }
    }
  }

  // ------------------------------------------------------------ loop

  update(_t: number, dms: number) {
    const dt = Math.min(0.05, dms / 1000);
    this.t += dt;
    if (!this.player || !this.cur) return;
    const here = this.cur.data.key;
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
      else if (Math.abs(sy) < 0.3 && !this.blocked(x0 + sx, y0 - 3)) this.player.y -= 1;
      if (!this.blocked(this.player.x, y0 + sy)) this.player.y += sy;
      this.dir = this.dirOf(nx, ny);
      this.anim(this.player, this.playerKey, true, this.dir);
      if (Math.hypot(this.player.x - x0, this.player.y - y0) > 0.2) {
        this.trail.push({ x: this.player.x, y: this.player.y });
        if (this.trail.length > 120) this.trail.shift();
      }
    } else if (!this.tweens.isTweening(this.player)) this.anim(this.player, this.playerKey, false, this.dir);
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
      if (!n.spr || !n.path || n.busy || this.locked) continue;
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
      const nx = n.spr.x + (dx / d) * st, ny = n.spr.y + (dy / d) * st;
      if (Math.hypot(nx - this.player.x, ny - this.player.y) < 14) {
        this.anim(n.spr, n.key, false, n.dir);
        continue;
      }
      n.spr.x = nx;
      n.spr.y = ny;
      n.x = nx;
      n.y = ny;
      n.dir = this.dirOf(dx, dy);
      this.anim(n.spr, n.key, true, n.dir);
      n.spr.setDepth(n.spr.y);
      const u = this.uses.get(n.id);
      if (u) {
        u.x = n.spr.x;
        u.y = n.spr.y;
      }
    }

    this.updateLife(dt);
    this.updateWatchers(dt);
    this.checkPickups();

    // 60 frames per second only while something moves; 30 otherwise, to keep the phone cool
    const busy = (mag > 0.15 || this.tweens.getTweens().length > 0) && !save.flag('eco');
    (this.game.loop as unknown as { _limitRate: number })._limitRate = busy ? 1000 / 60 : 1000 / 30;

    for (const r of [...this.reachers])
      if (r.map === here && Math.hypot(r.x - this.player.x, r.y - this.player.y) < r.r) {
        this.reachers.splice(this.reachers.indexOf(r), 1);
        r.done();
      }

    if (!this.locked && !this.transit) this.checkWarps();
    this.checkZones();

    let best: Use | null = null;
    if (!this.locked) {
      let bd = 1e9;
      for (const u of this.uses.values()) {
        if (u.map !== here) continue;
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

  // ------------------------------------------------------------ moods and weather

  /** Colours the whole scene: rain (grey-blue, with drops), golden hour, dusk, night, dream. */
  setMood(m: Mood) {
    this.mood = m;
    this.moodMul?.destroy();
    this.moodAdd?.destroy();
    this.moodMul = this.moodAdd = null;
    this.rain?.destroy();
    this.splash?.destroy();
    this.rain = this.splash = null;
    if (!m) return;
    const cfg = MOODS[m];
    const W = this.scale.width, H = this.scale.height;
    this.moodMul = this.add.rectangle(0, 0, W * 2, H * 2, cfg.mul).setOrigin(0).setScrollFactor(0).setDepth(OVER * 2 - 2).setBlendMode(Phaser.BlendModes.MULTIPLY);
    if (cfg.add) this.moodAdd = this.add.rectangle(0, 0, W * 2, H * 2, cfg.add, cfg.addA).setOrigin(0).setScrollFactor(0).setDepth(OVER * 2 - 1).setBlendMode(Phaser.BlendModes.ADD);
    if (m === 'snow') {
      const zoom = this.cameras.main.zoom || 1;
      this.rain = this.add.particles(0, 0, 'flake', {
        x: { min: -20, max: W / zoom + 20 }, y: -8, lifespan: 6000, speedY: { min: 30, max: 60 }, speedX: { min: -20, max: 20 },
        quantity: 1, frequency: save.flag('eco') ? 260 : 120, alpha: { start: 0.95, end: 0.6 }, scale: { min: 0.6, max: 1.2 },
      }).setScrollFactor(0).setDepth(OVER * 2 - 3);
    }
    if (m === 'rain') {
      const zoom = this.cameras.main.zoom || 1;
      this.rain = this.add.particles(0, 0, 'drop', {
        x: { min: -40, max: W / zoom + 40 }, y: -10, lifespan: 900, speedY: { min: 420, max: 520 }, speedX: -60,
        quantity: save.flag('eco') ? 1 : 2, frequency: 30, alpha: { start: 0.75, end: 0.5 },
      }).setScrollFactor(0).setDepth(OVER * 2 - 3);
      this.splash = this.add.particles(0, 0, 'splash', {
        x: { min: 0, max: W / zoom }, y: { min: 0, max: H / zoom }, lifespan: 260, scale: { start: 0.5, end: 1.3 },
        alpha: { start: 0.7, end: 0 }, quantity: 1, frequency: save.flag('eco') ? 120 : 60,
      }).setScrollFactor(0).setDepth(OVER * 2 - 4);
    }
  }

  /** Fades the mood colouring (1 = full, 0 = none), e.g. when the colours open up during the kiss. */
  moodAlpha(a: number) {
    this.moodMul?.setAlpha(a);
    this.moodAdd?.setAlpha(a * (MOODS[this.mood || '']?.addA ?? 1));
  }

  /** Slows the rain down (1 = normal, 0.05 = almost frozen in the air). */
  rainSpeed(k: number) {
    if (this.rain) this.rain.timeScale = k;
    if (this.splash) this.splash.timeScale = k;
  }

  // ------------------------------------------------------------ stealth

  /** An NPC that must not see Clem: a cone in front of them; onSee fires when she is spotted. */
  watch(id: string, o: { range?: number; fov?: number; onSee: () => void }) {
    this.watchers.set(id, { range: o.range ?? 110, fov: o.fov ?? 0.75, onSee: o.onSee, cool: 0 });
  }

  unwatch(id?: string) {
    if (id) this.watchers.delete(id);
    else this.watchers.clear();
    this.cones.clear();
  }

  private seeLine(x0: number, y0: number, x1: number, y1: number) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 6);
    for (let i = 1; i < n; i++) if (this.solidAt(x0 + ((x1 - x0) * i) / n, y0 - 8 + ((y1 - y0) * i) / n)) return false;
    return true;
  }

  private updateWatchers(dt: number) {
    const g = this.cones;
    g.clear();
    if (!this.watchers.size) return;
    const ang = { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 };
    for (const [id, wt] of this.watchers) {
      const n = this.npcs.get(id);
      if (!n?.spr || n.map !== this.cur.data.key) continue;
      wt.cool = Math.max(0, wt.cool - dt);
      const a0 = ang[n.dir];
      const ox = n.spr.x, oy = n.spr.y - 8;
      // the cone, drawn as a fan that stops at walls
      const pts: [number, number][] = [[ox, oy]];
      for (let k = -6; k <= 6; k++) {
        const a = a0 + (k / 6) * wt.fov;
        let r = 8;
        while (r < wt.range && !this.solidAt(ox + Math.cos(a) * r, oy + Math.sin(a) * r)) r += 6;
        pts.push([ox + Math.cos(a) * r, oy + Math.sin(a) * r]);
      }
      g.fillStyle(wt.cool > 0 ? 0xff5a5a : 0xfff2a0, 0.28);
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) g.lineTo(p[0], p[1]);
      g.closePath();
      g.fillPath();
      if (this.locked || wt.cool > 0) continue;
      const dx = this.player.x - ox, dy = this.player.y - 8 - oy, d = Math.hypot(dx, dy);
      if (d > wt.range) continue;
      let da = Math.atan2(dy, dx) - a0;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      if (Math.abs(da) <= wt.fov && this.seeLine(ox, oy + 8, this.player.x, this.player.y)) {
        wt.cool = 2.5;
        this.emote(n.spr, '!');
        wt.onSee();
      }
    }
  }

  private checkWarps() {
    const x = this.player.x, y = this.player.y;
    for (const wp of this.cur.data.warps) {
      const [rx, ry, rw, rh] = wp.rect;
      if (x < rx || x > rx + rw || y < ry || y > ry + rh) continue;
      const handler = this.doors.get(wp.id) || this.doors.get(`${this.cur.data.key}:${wp.id}`);
      if (handler) {
        // step back out of the doorway, then let the script decide
        const back = wp.dir === 'up' ? 1 : -1;
        this.player.y = wp.dir === 'up' || wp.dir === 'down' ? (back > 0 ? ry + rh + 8 : ry - 8) : this.player.y;
        this.lock();
        Promise.resolve(handler()).then((go) => {
          this.unlock();
          if (go) this.goto(wp.to, `${wp.to}:${wp.spawn}`, wp.dir);
        });
        return;
      }
      this.goto(wp.to, `${wp.to}:${wp.spawn}`, wp.dir);
      return;
    }
  }

  private checkZones() {
    let name = '';
    for (const z of this.cur.data.zones) {
      const [rx, ry, rw, rh] = z.rect;
      if (this.player.x >= rx && this.player.x <= rx + rw && this.player.y >= ry && this.player.y <= ry + rh) name = z.name;
    }
    if (name !== this.zoneName) {
      this.zoneName = name;
      if (name && !this.locked) this.hud.place(name);
    }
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

  /** Where the marker should point in this map to lead toward the target (through doors if needed). */
  private markerPoint(): { x: number; y: number } | null {
    const t = this.target;
    if (!t) return null;
    const here = this.cur.data.key;
    if (t.map === here) return { x: t.x, y: t.y };
    // breadth-first search over the doors
    const prev = new Map<string, { from: string; warp: Warp }>();
    const queue = [here];
    const seen = new Set([here]);
    while (queue.length) {
      const m = queue.shift()!;
      if (m === t.map) break;
      for (const wp of this.maps.get(m)?.data.warps || [])
        if (!seen.has(wp.to) && this.maps.has(wp.to)) {
          seen.add(wp.to);
          prev.set(wp.to, { from: m, warp: wp });
          queue.push(wp.to);
        }
    }
    let m = t.map;
    let step: Warp | null = null;
    while (prev.has(m)) {
      const p = prev.get(m)!;
      if (p.from === here) {
        step = p.warp;
        break;
      }
      m = p.from;
    }
    if (!step) return null;
    return { x: step.rect[0] + step.rect[2] / 2, y: step.rect[1] + step.rect[3] + 10 };
  }

  private drawMarker() {
    const g = this.marker;
    g.clear();
    const tp = this.markerPoint();
    if (!tp || this.locked) return;
    const v = this.cameras.main.worldView;
    const tx = Math.round(tp.x), ty = Math.round(tp.y - 58);
    const inside = tx > v.x + 12 && tx < v.right - 12 && ty > v.y + 60 && ty < v.bottom - 12;
    if (inside) {
      const b = Math.round(Math.sin(this.t * 5) * 3);
      // a chunky pixel arrow
      g.fillStyle(0x2a1a33, 1);
      g.fillRect(tx - 9, ty - 10 + b, 18, 4).fillRect(tx - 7, ty - 6 + b, 14, 3).fillRect(tx - 5, ty - 3 + b, 10, 3).fillRect(tx - 3, ty + b, 6, 3).fillRect(tx - 1, ty + 3 + b, 2, 2);
      g.fillStyle(0xffd34d, 1);
      g.fillRect(tx - 7, ty - 9 + b, 14, 2).fillRect(tx - 5, ty - 6 + b, 10, 3).fillRect(tx - 3, ty - 3 + b, 6, 3).fillRect(tx - 1, ty + b, 2, 2);
      return;
    }
    const cx = v.centerX, cy = v.centerY;
    const a = Math.atan2(ty - cy, tx - cx);
    const m = 26;
    const hw = v.width / 2 - m, hh = v.height / 2 - m;
    const k = Math.min(hw / Math.abs(Math.cos(a) || 1e-6), hh / Math.abs(Math.sin(a) || 1e-6));
    const ax = Math.round(cx + Math.cos(a) * k), ay = Math.round(cy + Math.sin(a) * k);
    const p = (r: number, s: number) => [ax + Math.cos(a + s) * r, ay + Math.sin(a + s) * r] as const;
    const pulse = 1 + Math.sin(this.t * 6) * 0.08;
    const [x1, y1] = p(13 * pulse, 0), [x2, y2] = p(10 * pulse, 2.4), [x3, y3] = p(10 * pulse, -2.4);
    g.fillStyle(0x2a1a33, 0.92).fillRect(ax - 14, ay - 14, 28, 28);
    g.lineStyle(2, 0xffd34d, 1).strokeRect(ax - 13, ay - 13, 26, 26);
    g.fillStyle(0xffd34d, 1).fillTriangle(x1, y1, x2, y2, x3, y3);
  }
}

/** A screen that hosts the Phaser world and runs a chapter script on it. */
export class WorldScreen implements Screen {
  el = h('div', 'screen world');
  hud = new Hud();
  game!: Phaser.Game;
  scene!: World;
  constructor(private mapKey: string, private script: (w: World) => Promise<void>, private mapList: string[] = SALON_MAPS) {}

  async enter() {
    const host = h('div', 'game-host');
    this.el.append(host, this.hud.el);
    this.scene = new World(this.hud, this.mapKey, this.mapList);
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
