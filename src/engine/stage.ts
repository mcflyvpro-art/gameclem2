import { h, wait, frame } from './util';

export interface Screen {
  el: HTMLElement;
  enter?(): Promise<void> | void;
  leave?(): void;
}

/** Holds the current screen and fades between screens. */
class Stage {
  app!: HTMLElement;
  view!: HTMLElement;
  ui!: HTMLElement;
  private fade!: HTMLElement;
  current: Screen | null = null;

  init(app: HTMLElement) {
    this.app = app;
    this.view = h('div', 'view');
    this.ui = h('div', 'ui');
    this.fade = h('div', 'fade');
    app.append(this.view, this.ui, this.fade);
  }

  get w() {
    return this.app.clientWidth;
  }
  get h() {
    return this.app.clientHeight;
  }

  async fadeOut(color = '#1b1420', ms = 450) {
    this.fade.style.background = color;
    this.fade.style.transitionDuration = ms + 'ms';
    this.fade.classList.add('on');
    await wait(ms);
  }

  async fadeIn(ms = 450) {
    this.fade.style.transitionDuration = ms + 'ms';
    await frame();
    this.fade.classList.remove('on');
    await wait(ms);
  }

  async go(next: Screen, color = '#1b1420') {
    await this.fadeOut(color);
    this.current?.leave?.();
    this.current?.el.remove();
    this.current = next;
    this.view.append(next.el);
    await next.enter?.();
    await this.fadeIn();
  }
}

export const stage = new Stage();
