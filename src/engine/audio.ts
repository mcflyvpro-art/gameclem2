/**
 * Sound: a small generative music box (so the game has music before the real MP3s
 * arrive), synthesised effects, and ambiences (rain, birds, sea).
 * Real tracks can replace a theme later with music({ url }).
 */
import { save } from './save';

export type ThemeId = 'title' | 'salon' | 'pluie' | 'sunset' | 'night' | 'phone' | 'babylone';
type Theme = { bpm: number; root: number; minor?: boolean; prog: number[][]; density: number; pad: number };

const THEMES: Record<ThemeId, Theme> = {
  title: { bpm: 64, root: 62, prog: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]], density: 0.45, pad: 0.05 },
  salon: { bpm: 84, root: 65, prog: [[0, 2, 4], [4, 6, 8], [5, 7, 9], [3, 5, 7]], density: 0.6, pad: 0.035 },
  pluie: { bpm: 58, root: 57, minor: true, prog: [[0, 2, 4], [5, 7, 9], [2, 4, 6], [6, 8, 10]], density: 0.4, pad: 0.05 },
  sunset: { bpm: 70, root: 64, prog: [[3, 5, 7, 9], [0, 2, 4, 6], [4, 6, 8], [5, 7, 9]], density: 0.5, pad: 0.05 },
  night: { bpm: 56, root: 60, prog: [[0, 2, 4, 6], [3, 5, 7], [5, 7, 9], [4, 6, 8]], density: 0.32, pad: 0.05 },
  phone: { bpm: 74, root: 63, prog: [[5, 7, 9, 11], [3, 5, 7, 9], [0, 2, 4, 6], [4, 6, 8]], density: 0.5, pad: 0.04 },
  babylone: { bpm: 66, root: 67, prog: [[0, 2, 4], [3, 5, 7], [5, 7, 9], [4, 6, 8]], density: 0.5, pad: 0.045 },
};
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const freq = (m: number) => 440 * 2 ** ((m - 69) / 12);

class Sound {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private ambBus!: GainNode;
  private verb!: AudioNode;
  private theme: Theme | null = null;
  private themeId: string | null = null;
  private step = 0;
  private nextT = 0;
  private timer = 0;
  private amb: { stop: () => void } | null = null;
  private ambId = '';
  private noise: AudioBuffer | null = null;
  private track: { el: HTMLAudioElement; gain: GainNode } | null = null;

  unlock() {
    if (this.ctx) {
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const nav = navigator as Navigator & { audioSession?: { type: string } };
      if (nav.audioSession) nav.audioSession.type = 'playback';
    } catch {
      /* older iOS */
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = save.data.sound ? 0.9 : 0;
    this.master.connect(ctx.destination);
    // A soft echo instead of a convolution reverb: a fraction of the CPU, which matters on a phone.
    const inGain = ctx.createGain();
    inGain.gain.value = 0.35;
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.26;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 1700;
    inGain.connect(delay).connect(tone).connect(fb).connect(delay);
    tone.connect(this.master);
    this.verb = inGain;
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0.5;
    this.musicBus.connect(this.master);
    this.musicBus.connect(this.verb);
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 0.55;
    this.sfxBus.connect(this.master);
    this.sfxBus.connect(this.verb);
    this.ambBus = ctx.createGain();
    this.ambBus.gain.value = 0.6;
    this.ambBus.connect(this.master);
    const b = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = b;
    src.connect(ctx.destination);
    src.start(0);
    ctx.resume().catch(() => {});
    if (this.pendingTheme) this.music(this.pendingTheme);
    if (this.pendingAmb) this.ambience(this.pendingAmb);
  }

  private pendingTheme: ThemeId | null = null;
  private pendingAmb: 'rain' | 'birds' | 'sea' | 'night' | 'none' | null = null;

  /** Called when the app goes to the background: stop all audio work. */
  pause() {
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
  }
  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setSound(on: boolean) {
    save.data.sound = on;
    save.persist();
    if (this.ctx) this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.1);
  }

  private noiseBuf() {
    if (this.noise) return this.noise;
    const ctx = this.ctx!;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    return buf;
  }

  /** One plucked note, a soft music-box / piano blend. */
  private note(m: number, t: number, vel: number, dur = 1.6, bus?: AudioNode) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 2400;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    const o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = freq(m);
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = freq(m) * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.18;
    o1.connect(g);
    o2.connect(g2).connect(g);
    g.connect(f).connect(bus || this.musicBus);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  }

  private padChord(ms: number[], t: number, dur: number, vel: number) {
    const ctx = this.ctx!;
    for (const m of ms) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq(m);
      o.detune.value = (Math.random() - 0.5) * 8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vel, t + dur * 0.35);
      g.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(g).connect(this.musicBus);
      o.start(t);
      o.stop(t + dur + 0.1);
    }
  }

  music(id: ThemeId | null) {
    this.pendingTheme = id;
    if (!this.ctx) return;
    if (id === this.themeId) return;
    this.themeId = id;
    const now = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setTargetAtTime(0, now, 0.4);
    clearInterval(this.timer);
    if (!id) return;
    window.setTimeout(() => {
      if (this.themeId !== id || !this.ctx) return;
      this.theme = THEMES[id];
      this.step = 0;
      this.nextT = this.ctx.currentTime + 0.1;
      this.musicBus.gain.setTargetAtTime(0.5, this.ctx.currentTime, 0.8);
      this.timer = window.setInterval(() => this.schedule(), 40);
    }, 900);
  }

  private schedule() {
    const ctx = this.ctx;
    const th = this.theme;
    if (!ctx || !th) return;
    const stepDur = 60 / th.bpm / 2;
    const scale = th.minor ? MINOR : MAJOR;
    const deg = (d: number) => th.root + scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
    while (this.nextT < ctx.currentTime + 0.25) {
      const bar = Math.floor(this.step / 8) % th.prog.length;
      const chord = th.prog[bar];
      const s = this.step % 8;
      const t = this.nextT;
      if (s === 0) {
        this.note(deg(chord[0]) - 24, t, 0.2, 3);
        this.padChord(chord.map((d) => deg(d) - 12), t, stepDur * 8.5, th.pad);
      }
      if (s === 4 && Math.random() < 0.5) this.note(deg(chord[0]) - 12, t, 0.1, 2);
      if (Math.random() < th.density * (s % 2 === 0 ? 1 : 0.55)) {
        const d = chord[Math.floor(Math.random() * chord.length)] + (Math.random() < 0.35 ? 7 : 0);
        this.note(deg(d), t + (Math.random() - 0.5) * 0.015, 0.06 + Math.random() * 0.05);
      }
      this.nextT += stepDur;
      this.step++;
    }
  }

  /** Real MP3 tracks, once the links arrive. */
  track_(url: string | null) {
    if (!this.ctx) return;
    if (this.track) {
      const old = this.track;
      old.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.5);
      setTimeout(() => old.el.pause(), 2500);
      this.track = null;
    }
    if (!url) return;
    const el = new Audio(url);
    el.loop = true;
    el.crossOrigin = 'anonymous';
    const src = this.ctx.createMediaElementSource(el);
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    src.connect(gain).connect(this.master);
    el.play().catch(() => {});
    gain.gain.setTargetAtTime(0.8, this.ctx.currentTime, 0.8);
    this.track = { el, gain };
  }

  ambience(id: 'rain' | 'birds' | 'sea' | 'night' | 'none') {
    this.pendingAmb = id;
    if (!this.ctx || id === this.ambId) return;
    this.ambId = id;
    this.amb?.stop();
    this.amb = null;
    if (id === 'none') return;
    const ctx = this.ctx;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(this.ambBus);
    out.gain.setTargetAtTime(1, ctx.currentTime, 0.8);
    const stops: (() => void)[] = [];
    if (id === 'rain' || id === 'sea') {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf();
      src.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = id === 'rain' ? 'highpass' : 'lowpass';
      bp.frequency.value = id === 'rain' ? 900 : 600;
      const g = ctx.createGain();
      g.gain.value = id === 'rain' ? 0.13 : 0.2;
      src.connect(bp).connect(g).connect(out);
      if (id === 'sea') {
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.12;
        const lg = ctx.createGain();
        lg.gain.value = 0.14;
        lfo.connect(lg).connect(g.gain);
        lfo.start();
        stops.push(() => lfo.stop());
      }
      src.start();
      stops.push(() => src.stop());
    }
    if (id === 'birds' || id === 'night') {
      let alive = true;
      const chirp = () => {
        if (!alive || !this.ctx) return;
        const t = ctx.currentTime;
        const n = id === 'birds' ? 2 + Math.floor(Math.random() * 4) : 1;
        for (let i = 0; i < n; i++) {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          const f0 = id === 'birds' ? 2600 + Math.random() * 1800 : 4200;
          o.frequency.setValueAtTime(f0, t + i * 0.09);
          o.frequency.exponentialRampToValueAtTime(f0 * (id === 'birds' ? 1.4 : 1.02), t + i * 0.09 + 0.06);
          g.gain.setValueAtTime(0, t + i * 0.09);
          g.gain.linearRampToValueAtTime(id === 'birds' ? 0.025 : 0.012, t + i * 0.09 + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0005, t + i * 0.09 + 0.08);
          o.connect(g).connect(out);
          o.start(t + i * 0.09);
          o.stop(t + i * 0.09 + 0.1);
        }
        window.setTimeout(chirp, (id === 'birds' ? 1800 : 900) + Math.random() * 4000);
      };
      chirp();
      stops.push(() => (alive = false));
    }
    this.amb = {
      stop: () => {
        out.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
        setTimeout(() => stops.forEach((s) => s()), 2000);
      },
    };
  }

  sfx(name: 'tap' | 'pick' | 'rose' | 'open' | 'error' | 'blip' | 'heart' | 'success' | 'whoosh' | 'click') {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const seq = (notes: number[], gap: number, vel: number, dur = 0.8) =>
      notes.forEach((m, i) => this.note(m, t + i * gap, vel, dur, this.sfxBus));
    switch (name) {
      case 'tap':
        seq([84], 0, 0.06, 0.25);
        break;
      case 'click':
        seq([91], 0, 0.04, 0.12);
        break;
      case 'blip':
        seq([96 + Math.floor(Math.random() * 3)], 0, 0.012, 0.06);
        break;
      case 'pick':
        seq([79, 86], 0.07, 0.12, 0.7);
        break;
      case 'heart':
        seq([88, 93], 0.05, 0.08, 0.5);
        break;
      case 'rose':
        seq([84, 88, 91, 96, 100], 0.07, 0.11, 1.4);
        break;
      case 'success':
        seq([72, 76, 79, 84], 0.09, 0.14, 1.2);
        break;
      case 'error':
        seq([62, 58], 0.12, 0.12, 0.4);
        break;
      case 'open':
      case 'whoosh': {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf();
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.Q.value = 1.2;
        f.frequency.setValueAtTime(name === 'open' ? 400 : 1500, t);
        f.frequency.exponentialRampToValueAtTime(name === 'open' ? 2400 : 300, t + 0.35);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.12, t + 0.08);
        g.gain.linearRampToValueAtTime(0, t + 0.4);
        src.connect(f).connect(g).connect(this.sfxBus);
        src.start(t);
        src.stop(t + 0.45);
        break;
      }
    }
  }
}

export const sound = new Sound();
