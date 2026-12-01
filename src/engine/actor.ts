import { person, Look, Mood } from '../art/people';
import { svgEl } from './raster';

/** An animated character: walk cycle, breathing, blinking, facing direction. */
export class Actor {
  el: SVGSVGElement;
  x = 0;
  y = 0;
  dir: 1 | -1 = 1;
  walking = false;
  hidden = false;
  scale = 1;
  private t = Math.random() * 10;
  private blinkAt = 2 + Math.random() * 3;
  private parts: Record<string, Element | null> = {};

  constructor(public look: Look, public mood: Mood = 'happy') {
    this.el = svgEl('-60 -164 120 172', '', 'actor');
    this.render();
  }

  private render() {
    this.el.innerHTML = person(this.look, this.mood);
    for (const k of ['legL', 'legR', 'armL', 'armR', 'body', 'head', 'eyes', 'flip'])
      this.parts[k] = this.el.querySelector('.' + k);
  }

  setMood(m: Mood) {
    if (m === this.mood) return;
    this.mood = m;
    this.render();
  }

  setLook(l: Look) {
    this.look = l;
    this.render();
  }

  update(dt: number) {
    this.t += dt;
    const p = this.parts;
    const w = this.walking ? 1 : 0;
    const s = Math.sin(this.t * 9.5);
    const legA = s * 21 * w;
    p.legL?.setAttribute('transform', `rotate(${legA.toFixed(1)} -7.5 -46)`);
    p.legR?.setAttribute('transform', `rotate(${(-legA).toFixed(1)} 7.5 -46)`);
    const armA = s * 17 * w;
    p.armL?.setAttribute('transform', `rotate(${(6 - armA).toFixed(1)} -17 -86)`);
    p.armR?.setAttribute('transform', `rotate(${(-6 + armA).toFixed(1)} 17 -86)`);
    const bob = w ? -Math.abs(s) * 3.2 : Math.sin(this.t * 2.2) * 0.8;
    p.body?.setAttribute('transform', `translate(0 ${bob.toFixed(2)})`);
    const tilt = w ? s * 2 : Math.sin(this.t * 1.1) * 1.6;
    p.head?.setAttribute('transform', `rotate(${tilt.toFixed(2)} 0 -92)`);
    p.flip?.setAttribute('transform', `scale(${this.dir} 1)`);
    if (this.t > this.blinkAt) {
      const k = this.t - this.blinkAt;
      if (k < 0.13) p.eyes?.setAttribute('transform', 'translate(0 -108) scale(1 .12) translate(0 108)');
      else {
        p.eyes?.removeAttribute('transform');
        this.blinkAt = this.t + 2.5 + Math.random() * 3.5;
      }
    }
  }
}
