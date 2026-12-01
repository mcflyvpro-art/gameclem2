/**
 * Le premier message: rebuild the real first message from shuffled word tiles.
 * Decoy tiles are terrible pick-up lines; Sam's inner voice reacts.
 */
import { sound } from '../engine/audio';
import { Screen } from '../engine/stage';
import { esc, h, wait } from '../engine/util';

const REAL = ['Je suis pas', 'un pirate,', 'mais je prends', 'le risque', 'de t\'aborder.', 'Comme un phare', 'au milieu', 'de l\'océan,', 't\'éblouis tout.'];
const DECOYS: Record<string, string> = {
  'Wesh': 'Non. Elle mérite mieux que « wesh ».',
  't\'as un 06 ?': 'Direct le numéro ? Calme-toi.',
  'Salut ça va ?': 'Comme les quatre cents autres. Sois original.',
  'Coucou toi': '« Coucou toi » ? Qui écrit comme ça ?',
  'je t\'ai vue au bus': 'Un peu flippant, non ?',
};
const REPLIES = [
  { t: 'Sam, en seconde à Adam de Craponne', ok: false, why: 'Trop administratif.' },
  { t: 'un homme qui veut conquérir ton cœur', ok: true, why: '' },
  { t: 'ton futur mari', ok: false, why: 'Trop tôt. Beaucoup trop tôt.' },
];

export class MessageGame implements Screen {
  el = h('div', 'screen msg');
  private bank: string[];
  private built: string[] = [];
  private errors = 0;
  private resolve!: (stars: number) => void;
  done = new Promise<number>((r) => (this.resolve = r));

  constructor() {
    this.bank = [...REAL, ...Object.keys(DECOYS)].sort(() => Math.random() - 0.5);
    this.el.innerHTML = `
<div class="msg-top"><span class="msg-back">‹</span><span class="phone-av">c</span><div><b>clem</b><small>Vous ne vous êtes jamais parlé</small></div></div>
<div class="msg-thread"><p class="msg-empty">Écris-lui. Pas de pression.</p></div>
<div class="msg-voice" aria-live="polite"></div>
<div class="msg-compose"><div class="msg-built"><span class="msg-ph">Touche les mots dans l'ordre…</span></div><button class="msg-send" disabled>Envoyer</button></div>
<div class="msg-bank"></div>`;
    this.render();
    this.el.querySelector('.msg-send')!.addEventListener('click', () => this.send());
  }

  private voice(t: string) {
    const v = this.el.querySelector('.msg-voice')!;
    v.textContent = t;
    v.classList.remove('on');
    void (v as HTMLElement).offsetWidth;
    v.classList.add('on');
  }

  private render() {
    const built = this.el.querySelector('.msg-built')!;
    const bank = this.el.querySelector('.msg-bank')!;
    built.innerHTML = this.built.length ? '' : '<span class="msg-ph">Touche les mots dans l\'ordre…</span>';
    this.built.forEach((w, i) => {
      const b = h('button', 'chip on', esc(w));
      b.addEventListener('click', () => {
        sound.sfx('click');
        this.built.splice(i, 1);
        this.bank.push(w);
        this.render();
      });
      built.append(b);
    });
    bank.innerHTML = '';
    this.bank.forEach((w, i) => {
      const b = h('button', 'chip', esc(w));
      b.addEventListener('click', () => {
        sound.sfx('tap');
        this.bank.splice(i, 1);
        this.built.push(w);
        this.render();
      });
      bank.append(b);
    });
    (this.el.querySelector('.msg-send') as HTMLButtonElement).disabled = !this.built.length;
  }

  private async send() {
    const decoy = this.built.find((w) => DECOYS[w]);
    const ok = !decoy && this.built.length === REAL.length && this.built.every((w, i) => w === REAL[i]);
    if (!ok) {
      this.errors++;
      sound.sfx('error');
      if (decoy) this.voice(DECOYS[decoy]);
      else if (this.built.length < REAL.length) this.voice('Il manque des mots. Tu avais tout préparé, souviens-toi.');
      else {
        let good = 0;
        while (good < REAL.length && this.built[good] === REAL[good]) good++;
        this.voice(good ? `Les ${good} premiers morceaux sont bons. Le reste est dans le désordre.` : 'Dans le désordre, ça fait poème raté.');
      }
      if (this.errors === 3) {
        this.voice('Allez, je t\'aide : ça commence par « Je suis pas un pirate ».');
      }
      return;
    }
    sound.sfx('success');
    const thread = this.el.querySelector('.msg-thread')!;
    thread.innerHTML = '';
    this.el.querySelector('.msg-compose')!.remove();
    this.el.querySelector('.msg-bank')!.remove();
    this.el.querySelector('.msg-voice')!.textContent = '';
    const bubble = (t: string, me: boolean) => {
      const b = h('div', 'bubble ' + (me ? 'me' : 'them'), esc(t));
      thread.append(b);
      return b;
    };
    bubble(REAL.join(' '), true);
    await wait(900);
    const seen = h('div', 'msg-seen', 'Vu');
    thread.append(seen);
    await wait(1100);
    const dots = h('div', 'bubble them typing', '<i></i><i></i><i></i>');
    thread.append(dots);
    await wait(1700);
    dots.remove();
    seen.remove();
    sound.sfx('heart');
    bubble('t\'es qui ?', false);
    await wait(700);
    const pick = h('div', 'msg-replies');
    this.el.append(pick);
    await new Promise<void>((done) => {
      for (const r of REPLIES) {
        const b = h('button', 'chip', esc(r.t));
        b.addEventListener('click', () => {
          if (!r.ok) {
            this.errors++;
            sound.sfx('error');
            this.voice(r.why);
            return;
          }
          sound.sfx('tap');
          pick.remove();
          bubble(r.t, true);
          done();
        });
        pick.append(b);
      }
    });
    await wait(1400);
    this.resolve(this.errors <= 1 ? 3 : this.errors <= 3 ? 2 : 1);
  }
}
