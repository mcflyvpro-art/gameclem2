/** The illustrated map of Salon: free to go anywhere, with gentle objectives. */
import { sound } from '../engine/audio';
import { nav } from '../engine/nav';
import { save } from '../engine/save';
import { Screen, stage } from '../engine/stage';
import { esc, h } from '../engine/util';

interface Pin {
  id: string;
  name: string;
  sub: string;
  x: number;
  y: number;
  soon?: boolean;
  hidden?: () => boolean;
  souvenir?: string;
}

const PINS: Pin[] = [
  { id: 'gambetta', name: 'Rue Gambetta', sub: 'Le premier rendez-vous', x: 318, y: 470, souvenir: 'premier-rdv' },
  { id: 'hopital', name: 'Arrêt Hôpital', sub: 'Face au lycée Viala Lacoste', x: 452, y: 250, souvenir: 'arret-hopital' },
  { id: 'ruelle', name: 'La ruelle', sub: 'Le petit escalier', x: 176, y: 560, souvenir: 'ruelle' },
  { id: 'babylone', name: 'Babylone', sub: 'Notre endroit secret', x: 98, y: 700, hidden: () => !save.flag('babylone:found'), souvenir: 'babylone' },
  { id: 'emperi', name: 'Château de l\'Empéri', sub: 'Bientôt', x: 270, y: 310, soon: true },
  { id: 'cinema', name: 'Le cinéma', sub: 'Bientôt', x: 470, y: 640, soon: true },
  { id: 'weldom', name: 'Weldom', sub: 'Bientôt', x: 420, y: 860, soon: true },
];

function mapSvg() {
  let trees = '';
  for (let i = 0; i < 60; i++) {
    const x = (i * 83) % 600, y = 120 + ((i * 131) % 820);
    trees += `<circle cx="${x}" cy="${y}" r="${7 + (i % 4) * 2}" fill="${i % 2 ? '#a9d3a0' : '#bcdcaa'}" opacity=".8"/>`;
  }
  return `<svg viewBox="0 0 600 1000" class="map-svg">
<defs><filter id="mp-wc"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter>
<pattern id="mp-dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#e9dcc8"/></pattern></defs>
<rect width="600" height="1000" fill="#fbf2e4"/><rect width="600" height="1000" fill="url(#mp-dots)"/>
<g filter="url(#mp-wc)">
<path d="M-20 140 C120 200 260 160 360 230 S560 330 640 300" stroke="#a9d8ea" stroke-width="16" fill="none" opacity=".8"/>
<path d="M300 380 C380 380 420 440 420 500 C420 580 360 620 300 620 C220 620 170 570 170 500 C170 430 220 380 300 380Z" fill="#f6dcc0"/>
${trees}
<path d="M200 320 C230 270 310 260 340 300 C330 340 260 350 200 320Z" fill="#e6d3b0"/>
<path d="M0 470 C120 480 200 500 300 500 S480 470 620 480 M318 160 C320 300 316 420 318 520 S330 800 340 1000 M60 980 C140 820 170 660 176 560 C190 470 260 420 330 380 S470 300 620 220 M100 700 C160 680 240 660 330 640 S480 640 620 700" stroke="#fffaf2" stroke-width="18" fill="none" stroke-linecap="round"/>
<path d="M0 470 C120 480 200 500 300 500 S480 470 620 480 M318 160 C320 300 316 420 318 520 S330 800 340 1000 M60 980 C140 820 170 660 176 560 C190 470 260 420 330 380 S470 300 620 220 M100 700 C160 680 240 660 330 640 S480 640 620 700" stroke="#ecdcc4" stroke-width="2" fill="none" stroke-dasharray="2 10"/>
</g>
<text x="70" y="170" font-family="Patrick Hand, cursive" font-size="18" fill="#6aa9c2" transform="rotate(10 70 170)">canal de Craponne</text>
<g transform="translate(250 300)"><rect x="-30" y="-34" width="60" height="34" fill="#e9d6b2" stroke="#b59d7a" stroke-width="2"/><rect x="-10" y="-56" width="22" height="26" fill="#e9d6b2" stroke="#b59d7a" stroke-width="2"/><path d="M-30 -34 v-6 h8 v6 h8 v-6 h8 v6 h8 v-6 h8 v6 h8 v-6 h8 v6" fill="none" stroke="#b59d7a" stroke-width="2"/></g>
<g transform="translate(520 110)"><circle r="34" fill="#fffaf2" stroke="#c9b89a" stroke-width="2"/><path d="M0 -26 L6 0 L0 26 L-6 0Z" fill="#e2557f"/><text y="-36" text-anchor="middle" font-family="Fredoka" font-size="14" fill="#8a7a6a">N</text></g>
</svg>`;
}

export class MapScreen implements Screen {
  el = h('div', 'screen map');
  private card: HTMLElement | null = null;

  enter() {
    this.render();
    sound.music('salon');
    sound.ambience('birds');
  }

  private objectives() {
    const o: string[] = [];
    if (!save.flag('firstDate')) o.push('Rejoindre Sam devant le Monoprix, rue Gambetta.');
    else if (!save.flag('kiss')) o.push('Le ciel se couvre… direction l\'arrêt Hôpital.');
    if (save.flag('firstDate') && !save.has('souvenirs', 'ruelle')) o.push('Un coucher de soleil sur le petit escalier de la ruelle.');
    if (!save.flag('babylone:found')) o.push('Trouver Babylone. Un chat connaît le chemin.');
    else if (!save.has('souvenirs', 'babylone')) o.push('Parler de tout, à Babylone.');
    if (!o.length) o.push('Salon est à vous. La suite arrive bientôt : le ciné, Weldom, l\'Empéri, Avignon…');
    return o;
  }

  private render() {
    this.el.innerHTML = '';
    const scale = Math.max(stage.w / 600, stage.h / 1000);
    const ox = (stage.w - 600 * scale) / 2, oy = (stage.h - 1000 * scale) / 2;
    const art = h('div', 'map-art', mapSvg());
    art.style.cssText = `width:${600 * scale}px;height:${1000 * scale}px;left:${ox}px;top:${oy}px`;
    this.el.append(art);
    for (const p of PINS) {
      const hidden = p.hidden?.();
      const done = p.souvenir && save.has('souvenirs', p.souvenir);
      const pin = h('button', 'pin' + (p.soon ? ' soon' : '') + (hidden ? ' mystery' : '') + (done ? ' done' : ''), `<span class="pin-dot"></span><span class="pin-l">${esc(hidden ? '???' : p.name)}</span>`);
      pin.style.left = ox + p.x * scale + 'px';
      pin.style.top = oy + p.y * scale + 'px';
      pin.addEventListener('click', () => this.openCard(p, !!hidden));
      this.el.append(pin);
    }
    const top = h('div', 'map-top', `<div class="map-title"><b>Salon-de-Provence</b><small>Printemps 2023</small></div>`);
    const book = h('button', 'hud-b', '<svg viewBox="0 0 24 24"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>');
    book.setAttribute('aria-label', 'Carnet');
    book.addEventListener('click', () => {
      sound.sfx('open');
      nav.carnet();
    });
    top.append(book);
    this.el.append(top);
    const obj = h('div', 'map-obj');
    obj.innerHTML = `<div class="map-obj-h"><b>Envies du moment</b><span>${save.data.roses.length}/20 roses blanches</span></div><ul>${this.objectives()
      .map((t) => `<li>${esc(t)}</li>`)
      .join('')}</ul>`;
    this.el.append(obj);
  }

  private openCard(p: Pin, hidden: boolean) {
    sound.sfx('tap');
    this.card?.remove();
    const c = h('div', 'map-card');
    const status = p.soon
      ? 'Ce souvenir arrive dans une prochaine version.'
      : hidden
        ? 'Un endroit secret… quelque part au bout d\'une ruelle.'
        : p.souvenir && save.has('souvenirs', p.souvenir)
          ? 'Souvenir retrouvé. Tu peux y retourner quand tu veux.'
          : 'Pas encore visité.';
    c.innerHTML = `<b>${esc(hidden ? '???' : p.name)}</b><small>${esc(hidden ? 'Introuvable pour l\'instant' : p.sub)}</small><p>${esc(status)}</p>`;
    const row = h('div', 'map-card-row');
    const close = h('button', 'big-b ghost', 'Fermer');
    close.addEventListener('click', () => {
      sound.sfx('tap');
      c.remove();
    });
    row.append(close);
    if (!p.soon && !hidden) {
      const go = h('button', 'big-b', 'Y aller');
      go.addEventListener('click', () => {
        sound.sfx('open');
        nav.toPlace(p.id);
      });
      row.append(go);
    }
    c.append(row);
    this.el.append(c);
    this.card = c;
  }
}
