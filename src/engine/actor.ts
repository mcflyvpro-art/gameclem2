import { person, Look, Mood } from '../art/people';
import { svgEl } from './raster';

/**
 * An animated character. Redrawing an SVG is costly on a phone, so parts are only
 * touched while walking or blinking; a character standing still costs nothing.
 */
export class Actor {
  el: SVGSVGElement;
  x = 0;
  y = 0;
  dir: 1 | -1 = 1;
  walking = false;
  hidden = false;
  scale = 1;
  /** Last placement written by the place, to skip identical style writes. */
  placed = '';
  private t = Math.random() * 10;
  private blinkAt = 2 + Math.random() * 4;
  private blinking = false;
  private wasWalking = true;
  private shownDir = 0;
  private parts: Record<string, Element | null> = {};

  constructor(public look: Look, public mood: Mood = 'happy') {
    this.el = svgEl('-60 -164 120 172', '', 'actor');
    this.render();
  }

  private render() {
    this.el.innerHTML = person(this.look, this.mood);
    for (const k of ['legL', 'legR', 'armL', 'armR', 'body', 'head', 'eyes', 'flip'])
      this.parts[k] = this.el.querySelector('.' + k);
    this.wasWalking = true;
    this.shownDir = 0;
    this.blinking = false;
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
    if (this.dir !== this.shownDir) {
      this.shownDir = this.dir;
      p.flip?.setAttribute('transform', `scale(${this.dir} 1)`);
    }
    if (this.walking) {
      const s = Math.sin(this.t * 9.5);
      const legA = (s * 21).toFixed(0);
      const armA = s * 17;
      p.legL?.setAttribute('transform', `rotate(${legA} -7.5 -46)`);
      p.legR?.setAttribute('transform', `rotate(${-legA} 7.5 -46)`);
      p.armL?.setAttribute('transform', `rotate(${(6 - armA).toFixed(0)} -17 -86)`);
      p.armR?.setAttribute('transform', `rotate(${(-6 + armA).toFixed(0)} 17 -86)`);
      p.body?.setAttribute('transform', `translate(0 ${(-Math.abs(s) * 3.2).toFixed(1)})`);
      this.wasWalking = true;
    } else if (this.wasWalking) {
      this.wasWalking = false;
      p.legL?.removeAttribute('transform');
      p.legR?.removeAttribute('transform');
      p.armL?.setAttribute('transform', 'rotate(6 -17 -86)');
      p.armR?.setAttribute('transform', 'rotate(-6 17 -86)');
      p.body?.removeAttribute('transform');
    }
    if (!this.blinking && this.t > this.blinkAt) {
      this.blinking = true;
      p.eyes?.setAttribute('transform', 'translate(0 -108) scale(1 .12) translate(0 108)');
    } else if (this.blinking && this.t > this.blinkAt + 0.13) {
      this.blinking = false;
      p.eyes?.removeAttribute('transform');
      this.blinkAt = this.t + 3 + Math.random() * 4;
    }
  }
}
