/** Le carnet: souvenirs, collections, settings. Opens over whatever is on screen. */
import { sound } from '../engine/audio';
import { save } from '../engine/save';
import { stage } from '../engine/stage';
import { esc, h } from '../engine/util';
import { DOUDOUS } from '../game/common';

const SOUVENIRS: { id: string; title: string; when: string }[] = [
  { id: 'prologue', title: 'Un phare au milieu de l\'océan', when: 'Avril 2023' },
  { id: 'ch1', title: 'Rue Gambetta, le premier rendez-vous', when: 'Avril 2023' },
  { id: 'ch2', title: 'Le premier bisou, arrêt Hôpital', when: '9 mai 2023' },
  { id: 'ch3', title: 'Babylone et la petite ruelle', when: 'Mai et juin 2023' },
  { id: 'ch4', title: 'Ligne 86', when: '2023-2024' },
  { id: 'ch5', title: 'La cabane', when: 'Début 2024' },
  { id: 'ch6', title: 'Le panier garni', when: '2024' },
  { id: 'ch7', title: 'Dix-huit bougies', when: '24 janvier 2025' },
];
const SOON = ['Les 18 ans de Sam', 'La Corse', 'Lyon', 'Clem au volant', 'La neige', 'L\'Angleterre', 'Cette année'];

const rose = (on: boolean) =>
  `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}"><path d="M12 22v-8" stroke="${on ? '#6fae86' : '#d9cfc4'}" stroke-width="2"/><circle cx="12" cy="9" r="6" fill="${on ? '#fff' : '#efe7de'}" stroke="${on ? '#e9c9cf' : '#e0d6cc'}" stroke-width="1.3"/><path d="M9.3 9q2.7-3.4 5.4 0q-2.7 2.2-5.4 0z" fill="${on ? '#f3dde1' : '#e8dfd6'}"/></svg>`;

export function openCarnet() {
  const wrap = h('div', 'carnet-wrap');
  const book = h('div', 'carnet');
  wrap.append(book);
  let tab = 0;
  const render = () => {
    const d = save.data;
    const tabs = ['Souvenirs', 'Collection', 'Réglages'];
    let body = '';
    if (tab === 0) {
      body = `<ol class="souv">${SOUVENIRS.map((s) => {
        const ok = d.souvenirs.includes(s.id);
        return `<li class="${ok ? 'ok' : ''}"><span class="souv-w">${esc(s.when)}</span><b>${esc(ok ? s.title : '???')}</b></li>`;
      }).join('')}</ol><p class="carnet-soon">Bientôt : ${SOON.map(esc).join(', ')}.</p>`;
    } else if (tab === 1) {
      body = `<h3>Roses blanches <small>${d.roses.length} / 20</small></h3><div class="roses">${Array.from({ length: 20 }, (_, i) => rose(i < d.roses.length)).join('')}</div>
<div class="stats"><div><b>${d.darons.length}</b><span>darons notés</span></div><div><b>${d.secrets.length}</b><span>secrets trouvés</span></div><div><b>${d.fous || 0}</b><span>fous rires</span></div></div>
<h3>Doudous <small>${(d.doudous || []).length} / 7</small></h3><ul class="ach">${Object.entries(DOUDOUS).map(([id, x]) => `<li>${(d.doudous || []).includes(id) ? esc(x.name) + ' · <i>' + esc(x.line) + '</i>' : '???'}</li>`).join('')}</ul>
<h3>Succès</h3>${d.achievements.length ? `<ul class="ach">${d.achievements.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : '<p class="carnet-soon">Aucun pour l\'instant.</p>'}`;
    } else {
      const eco = !!d.flags.eco;
      body = `<div class="set-row"><span>Son</span><button class="big-b ${d.sound ? '' : 'ghost'} set-sound">${d.sound ? 'Activé' : 'Coupé'}</button></div>
<div class="set-row"><span>Mode économie<small class="set-sub">Moins d'effets, pour un téléphone qui chauffe</small></span><button class="big-b ${eco ? '' : 'ghost'} set-eco">${eco ? 'Activé' : 'Désactivé'}</button></div>
<div class="set-row"><span>Recommencer depuis le début</span><button class="big-b ghost set-reset">Effacer</button></div>
<p class="carnet-soon">Comme un phare · version de test 0.5 · chapitres 1 à 7 · ta progression est enregistrée sur ce téléphone.</p>`;
    }
    book.innerHTML = `<div class="carnet-head"><b>Le carnet</b><button class="carnet-x" aria-label="Fermer">×</button></div>
<div class="carnet-tabs">${tabs.map((t, i) => `<button class="${i === tab ? 'on' : ''}" data-t="${i}">${t}</button>`).join('')}</div>
<div class="carnet-body">${body}</div>`;
    book.querySelector('.carnet-x')!.addEventListener('click', close);
    book.querySelectorAll('[data-t]').forEach((b) =>
      b.addEventListener('click', () => {
        sound.sfx('click');
        tab = Number((b as HTMLElement).dataset.t);
        render();
      }),
    );
    book.querySelector('.set-eco')?.addEventListener('click', () => {
      save.set('eco', !save.data.flags.eco);
      document.body.classList.toggle('eco', !!save.data.flags.eco);
      render();
    });
    book.querySelector('.set-sound')?.addEventListener('click', () => {
      sound.setSound(!save.data.sound);
      render();
    });
    const reset = book.querySelector('.set-reset') as HTMLButtonElement | null;
    reset?.addEventListener('click', () => {
      if (reset.dataset.sure) {
        save.reset();
        location.reload();
        return;
      }
      reset.dataset.sure = '1';
      reset.textContent = 'Sûre ? Touche encore';
    });
  };
  const close = () => {
    sound.sfx('click');
    wrap.classList.add('out');
    setTimeout(() => wrap.remove(), 300);
  };
  wrap.addEventListener('click', (e) => {
    if (e.target === wrap) close();
  });
  render();
  stage.ui.append(wrap);
}
