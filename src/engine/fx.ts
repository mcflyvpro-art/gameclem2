/** Screen-space effects: rain, petals, golden dust, fireflies, birds, and the Patrouille de France. */

export type Fx = 'rain' | 'petals' | 'dust' | 'fireflies' | 'jets' | 'birds' | 'leaves';

interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  s: number;
  r: number;
  vr: number;
  c: string;
  ph: number;
}
interface Jet {
  x: number;
  y: number;
  vx: number;
  trail: { x: number; y: number }[];
  smoke: string;
}

export class FxLayer {
  canvas = document.createElement('canvas');
  private ctx = this.canvas.getContext('2d')!;
  private w = 0;
  private h = 0;
  private r = 1;
  kinds = new Set<Fx>();
  private parts: Record<string, P[]> = {};
  private jets: Jet[] = [];
  private jetIn = 7;
  private birdIn = 4;
  private birds: { x: number; y: number; vx: number; ph: number }[] = [];
  private heart: { t: number } | null = null;
  timeScale = 1;
  jetTaps = 0;
  onJetSecret: (() => void) | null = null;
  private glowSprite: HTMLCanvasElement;

  constructor() {
    this.canvas.className = 'fx';
    this.glowSprite = document.createElement('canvas');
    this.glowSprite.width = this.glowSprite.height = 32;
    const g = this.glowSprite.getContext('2d')!;
    const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255,248,190,1)');
    grad.addColorStop(0.3, 'rgba(255,236,140,.55)');
    grad.addColorStop(1, 'rgba(255,220,120,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 32, 32);
  }

  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.r = Math.min(window.devicePixelRatio || 1, 1.5);
    this.canvas.width = Math.round(w * this.r);
    this.canvas.height = Math.round(h * this.r);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
  }

  /** Is there anything to draw at all? When not, the canvas is left alone. */
  active() {
    const busy = this.kinds.size > 0 || this.jets.length > 0 || this.birds.length > 0 || !!this.heart;
    if (!busy && this.dirty) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.dirty = false;
    }
    if (busy) this.dirty = true;
    return busy;
  }

  /** Halve every particle set, used when the phone struggles. */
  lighten() {
    for (const k in this.parts) this.parts[k] = this.parts[k].slice(0, Math.ceil(this.parts[k].length / 2));
  }

  private dirty = false;

  set(list: Fx[]) {
    this.kinds = new Set(list);
    for (const k of list) if (!this.parts[k]) this.parts[k] = this.spawn(k);
  }

  private spawn(k: Fx): P[] {
    const n = { rain: 110, petals: 14, dust: 22, fireflies: 14, leaves: 7, jets: 0, birds: 0 }[k];
    const out: P[] = [];
    for (let i = 0; i < n; i++) out.push(this.one(k, true));
    return out;
  }

  private one(k: Fx, init = false): P {
    const W = this.w || 400, H = this.h || 800;
    const rnd = Math.random;
    switch (k) {
      case 'rain':
        return { x: rnd() * W * 1.2, y: init ? rnd() * H : -20, vx: -60, vy: 900 + rnd() * 400, s: 10 + rnd() * 14, r: 0, vr: 0, c: '', ph: 0 };
      case 'petals':
      case 'leaves':
        return { x: rnd() * W, y: init ? rnd() * H : -20, vx: 10 + rnd() * 30, vy: 25 + rnd() * 35, s: k === 'leaves' ? 6 + rnd() * 4 : 4 + rnd() * 3, r: rnd() * 6, vr: (rnd() - 0.5) * 3, c: k === 'leaves' ? (rnd() < 0.5 ? '#b9cf7d' : '#e0b864') : rnd() < 0.6 ? '#ffd3de' : '#fff6f8', ph: rnd() * 6 };
      case 'dust':
        return { x: rnd() * W, y: rnd() * H, vx: (rnd() - 0.5) * 8, vy: -4 - rnd() * 8, s: 1 + rnd() * 2, r: 0, vr: 0, c: '', ph: rnd() * 6 };
      case 'fireflies':
        return { x: rnd() * W, y: H * 0.35 + rnd() * H * 0.6, vx: 0, vy: 0, s: 10 + rnd() * 10, r: 0, vr: 0, c: '', ph: rnd() * 6 };
      default:
        return { x: 0, y: 0, vx: 0, vy: 0, s: 0, r: 0, vr: 0, c: '', ph: 0 };
    }
  }

  update(dt0: number, camShiftPx: number) {
    const dt = dt0 * this.timeScale;
    const W = this.w, H = this.h;
    for (const k of this.kinds) {
      const arr = this.parts[k];
      if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const p = arr[i];
        p.ph += dt;
        p.x -= camShiftPx * (k === 'rain' ? 1 : 0.9);
        if (k === 'rain') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y > H) arr[i] = this.one(k);
        } else if (k === 'petals' || k === 'leaves') {
          p.x += (p.vx + Math.sin(p.ph * 1.6) * 30) * dt;
          p.y += p.vy * dt;
          p.r += p.vr * dt;
          if (p.y > H + 20 || p.x > W + 30) arr[i] = this.one(k);
          if (p.x < -30) p.x += W + 50;
        } else if (k === 'dust') {
          p.x += (p.vx + Math.sin(p.ph) * 6) * dt;
          p.y += p.vy * dt;
          if (p.y < -10) p.y = H + 10;
          if (p.x < -10) p.x += W + 20;
          if (p.x > W + 10) p.x -= W + 20;
        } else if (k === 'fireflies') {
          p.x += Math.cos(p.ph * 0.7 + i) * 14 * dt;
          p.y += Math.sin(p.ph * 0.9 + i * 2) * 10 * dt;
          if (p.x < -10) p.x += W + 20;
          if (p.x > W + 10) p.x -= W + 20;
        }
      }
    }
    if (this.kinds.has('jets')) {
      this.jetIn -= dt0;
      if (this.jetIn < 0 && !this.jets.length) {
        this.jetIn = 40 + Math.random() * 25;
        const dir = Math.random() < 0.5 ? 1 : -1;
        const y0 = H * (0.08 + Math.random() * 0.1);
        const smokes = ['#3b6fd1', '#ffffff', '#e8434f'];
        for (let i = 0; i < 7; i++) {
          const row = Math.floor((i + 1) / 2), side = i % 2 ? 1 : -1;
          this.jets.push({ x: dir > 0 ? -60 - row * 26 : W + 60 + row * 26, y: y0 + side * row * 9, vx: dir * 170, trail: [], smoke: i < 3 ? smokes[i] : smokes[i % 3] });
        }
        this.jetTaps = 0;
      }
      for (const j of this.jets) {
        j.x += j.vx * dt0;
        j.x -= camShiftPx * 0.15;
        j.trail.push({ x: j.x, y: j.y });
        if (j.trail.length > 140) j.trail.shift();
        for (const t of j.trail) t.x -= camShiftPx * 0.15;
      }
      if (this.jets.length && this.jets.every((j) => (j.vx > 0 ? j.x > W + 400 : j.x < -400))) this.jets = [];
    }
    if (this.kinds.has('birds')) {
      this.birdIn -= dt0;
      if (this.birdIn < 0) {
        this.birdIn = 12 + Math.random() * 14;
        const n = 3 + Math.floor(Math.random() * 3);
        const dir = Math.random() < 0.5 ? 1 : -1;
        for (let i = 0; i < n; i++)
          this.birds.push({ x: dir > 0 ? -20 - i * 22 : W + 20 + i * 22, y: H * (0.1 + Math.random() * 0.15) + i * 6, vx: dir * (60 + Math.random() * 20), ph: Math.random() * 6 });
      }
      for (const bd of this.birds) {
        bd.x += bd.vx * dt0 - camShiftPx * 0.3;
        bd.ph += dt0 * 9;
      }
      this.birds = this.birds.filter((bd) => bd.x > -60 && bd.x < W + 60);
    }
    if (this.heart) {
      this.heart.t += dt0;
      if (this.heart.t > 6) this.heart = null;
    }
  }

  draw() {
    const c = this.ctx;
    c.setTransform(this.r, 0, 0, this.r, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    for (const j of this.jets) {
      if (j.trail.length < 2) continue;
      c.strokeStyle = j.smoke;
      c.globalAlpha = 0.5;
      c.lineWidth = 7;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(j.trail[0].x, j.trail[0].y);
      for (const t of j.trail) c.lineTo(t.x, t.y);
      c.stroke();
    }
    c.globalAlpha = 1;
    for (const j of this.jets) {
      c.save();
      c.translate(j.x, j.y);
      c.scale(j.vx > 0 ? 1 : -1, 1);
      c.fillStyle = '#e9eef6';
      c.beginPath();
      c.moveTo(12, 0);
      c.lineTo(-10, -3);
      c.lineTo(-14, -8);
      c.lineTo(-12, 0);
      c.lineTo(-14, 6);
      c.lineTo(-10, 3);
      c.closePath();
      c.fill();
      c.fillStyle = '#3b6fd1';
      c.fillRect(-4, -1.5, 9, 3);
      c.restore();
    }
    if (this.heart) {
      const k = Math.min(1, this.heart.t / 2);
      const a = this.heart.t > 4 ? Math.max(0, 1 - (this.heart.t - 4) / 2) : 1;
      const cx = this.w / 2, cy = this.h * 0.18, R = 70;
      const cols = ['#3b6fd1', '#ffffff', '#e8434f'];
      cols.forEach((col, i) => {
        c.strokeStyle = col;
        c.globalAlpha = 0.65 * a;
        c.lineWidth = 7;
        c.beginPath();
        const n = Math.floor(80 * k);
        for (let s = 0; s <= n; s++) {
          const t = (s / 80) * Math.PI * 2;
          const x = 16 * Math.sin(t) ** 3, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
          const sc = R / 16 + (i - 1) * 0.5;
          if (s === 0) c.moveTo(cx + x * sc, cy + y * sc);
          else c.lineTo(cx + x * sc, cy + y * sc);
        }
        c.stroke();
      });
      c.globalAlpha = 1;
    }
    for (const k of this.kinds) {
      const arr = this.parts[k];
      if (!arr) continue;
      if (k === 'rain') {
        c.strokeStyle = 'rgba(225,232,250,.55)';
        c.lineWidth = 1.2;
        c.beginPath();
        for (const p of arr) {
          const len = p.s * Math.max(0.25, this.timeScale);
          c.moveTo(p.x, p.y);
          c.lineTo(p.x - len * 0.07, p.y - len);
        }
        c.stroke();
        c.fillStyle = 'rgba(225,232,250,.35)';
        for (let i = 0; i < 6; i++) {
          const x = Math.random() * this.w, y = this.h * (0.8 + Math.random() * 0.2);
          c.fillRect(x, y, 3, 1.2);
        }
      } else if (k === 'petals' || k === 'leaves') {
        for (const p of arr) {
          c.save();
          c.translate(p.x, p.y);
          c.rotate(p.r);
          c.fillStyle = p.c;
          c.globalAlpha = 0.9;
          c.beginPath();
          c.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, Math.PI * 2);
          c.fill();
          c.restore();
        }
        c.globalAlpha = 1;
      } else if (k === 'dust') {
        for (const p of arr) {
          c.globalAlpha = 0.3 + 0.3 * Math.sin(p.ph * 2);
          c.drawImage(this.glowSprite, p.x - p.s * 2, p.y - p.s * 2, p.s * 4, p.s * 4);
        }
        c.globalAlpha = 1;
      } else if (k === 'fireflies') {
        for (const p of arr) {
          c.globalAlpha = 0.45 + 0.55 * Math.max(0, Math.sin(p.ph * 2.2));
          c.drawImage(this.glowSprite, p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
        }
        c.globalAlpha = 1;
      }
    }
    if (this.birds.length) {
      c.strokeStyle = 'rgba(70,60,80,.7)';
      c.lineWidth = 1.6;
      c.beginPath();
      for (const bd of this.birds) {
        const f = Math.sin(bd.ph) * 4;
        c.moveTo(bd.x - 7, bd.y - f);
        c.quadraticCurveTo(bd.x - 3, bd.y - 3, bd.x, bd.y);
        c.quadraticCurveTo(bd.x + 3, bd.y - 3, bd.x + 7, bd.y - f);
      }
      c.stroke();
    }
  }

  /** Tap on the jets: three taps draws a heart in the sky. */
  hitJets(x: number, y: number) {
    if (!this.jets.length) return false;
    const hit = this.jets.some((j) => Math.hypot(j.x - x, j.y - y) < 44);
    if (!hit) return false;
    this.jetTaps++;
    if (this.jetTaps === 3) {
      this.heart = { t: 0 };
      this.onJetSecret?.();
    }
    return true;
  }
}
