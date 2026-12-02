/** On-screen controls drawn in HTML over the game: joystick, action button, objective, menu. */
import { sound } from '../engine/audio';
import { h, esc } from '../engine/util';

export class Hud {
  el = h('div', 'hud2');
  /** Joystick direction, each axis between -1 and 1. */
  joy = { x: 0, y: 0 };
  private zone = h('div', 'joy-zone');
  private base = h('div', 'joy-base', '<div class="joy-knob"></div>');
  private action = h('button', 'act-b');
  private obj = h('div', 'obj');
  private placeTag = h('div', 'place-tag');
  private placeTimer = 0;
  private onAction: (() => void) | null = null;
  /** A quick tap on the screen (not a joystick drag), in client coordinates. */
  onTap: ((x: number, y: number) => void) | null = null;
  private phone = h('button', 'hud-b hud-phone', '<svg viewBox="0 0 24 24"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.5 18.5h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>');
  private onPhone: (() => void) | null = null;
  book = h('button', 'hud-b hud-book', '<svg viewBox="0 0 24 24"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>');

  constructor() {
    this.base.hidden = true;
    this.action.hidden = true;
    this.phone.hidden = true;
    this.obj.hidden = true;
    this.placeTag.hidden = true;
    this.el.append(this.zone, this.base, this.obj, this.placeTag, this.phone, this.book, this.action);
    let id: number | null = null;
    let ox = 0, oy = 0, t0 = 0, moved = 0;
    const R = 46;
    const knob = this.base.firstElementChild as HTMLElement;
    this.zone.addEventListener('pointerdown', (e) => {
      if (id !== null) return;
      id = e.pointerId;
      ox = e.clientX;
      oy = e.clientY;
      t0 = performance.now();
      moved = 0;
      const r = this.el.getBoundingClientRect();
      this.base.style.left = ox - r.left + 'px';
      this.base.style.top = oy - r.top + 'px';
      knob.style.transform = 'translate(-50%,-50%)';
      this.base.hidden = false;
      this.zone.setPointerCapture(e.pointerId);
    });
    this.zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      let dx = e.clientX - ox, dy = e.clientY - oy;
      const d = Math.hypot(dx, dy);
      moved = Math.max(moved, d);
      if (d > R) {
        dx = (dx / d) * R;
        dy = (dy / d) * R;
      }
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      const k = d < 8 ? 0 : 1;
      this.joy.x = (dx / R) * k;
      this.joy.y = (dy / R) * k;
    });
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = null;
      if (moved < 10 && performance.now() - t0 < 300) this.onTap?.(ox, oy);
      this.joy.x = this.joy.y = 0;
      this.base.hidden = true;
    };
    this.zone.addEventListener('pointerup', end);
    this.zone.addEventListener('pointercancel', end);
    this.action.addEventListener('click', () => {
      sound.sfx('tap');
      this.onAction?.();
    });
    this.phone.addEventListener('click', () => {
      sound.sfx('tap');
      this.onPhone?.();
    });
  }

  setAction(label: string | null, fn: (() => void) | null) {
    this.onAction = fn;
    this.action.hidden = !label;
    if (label && this.action.textContent !== label) this.action.textContent = label;
  }

  setObjective(text: string | null, chapter = '') {
    this.obj.hidden = !text;
    if (!text) return;
    this.obj.innerHTML = `${chapter ? `<small>${esc(chapter)}</small>` : ''}<b>${esc(text)}</b>`;
    this.obj.classList.remove('pop');
    void this.obj.offsetWidth;
    this.obj.classList.add('pop');
  }

  /** Shows the name of the place Clem just walked into. */
  place(name: string) {
    if (!name) return;
    this.placeTag.textContent = name;
    this.placeTag.hidden = false;
    this.placeTag.classList.remove('show');
    void this.placeTag.offsetWidth;
    this.placeTag.classList.add('show');
    clearTimeout(this.placeTimer);
    this.placeTimer = window.setTimeout(() => (this.placeTag.hidden = true), 2800);
  }

  setPhone(fn: (() => void) | null) {
    this.onPhone = fn;
    this.phone.hidden = !fn;
  }

  /** While a dialogue or cutscene plays, the controls step aside. */
  setLocked(on: boolean) {
    this.el.classList.toggle('locked', on);
    if (on) {
      this.joy.x = this.joy.y = 0;
      this.base.hidden = true;
    }
  }
}
