/**
 * The line 86: the only way to travel. It stops in Salon (Cours Carnot, Hôpital) and, as the story goes on,
 * opens the road to Pélissanne, Mérindol, Mallemort, Avignon, Marseille, Lyon and the snow of Samoëns.
 */
import { sound } from '../engine/audio';
import { save } from '../engine/save';
import { stage } from '../engine/stage';
import { esc, h } from '../engine/util';
import { toast } from '../engine/ui';
import type { World } from './world';

export interface Stop { id: string; name: string; spot?: string; note: string }
export const STOPS: Stop[] = [
  { id: 'salon-cours', name: 'Salon · Cours Carnot', spot: 'salon:bus', note: 'Le centre, les terrasses, le Monoprix' },
  { id: 'salon-hopital', name: 'Salon · Hôpital', spot: 'salon:hopital', note: 'Le parc, le canal' },
  { id: 'pelissanne', name: 'Pélissanne', spot: 'pelissanne:arret', note: 'Chez Clem, Tahaa, la piscine' },
  { id: 'mallemort', name: 'Mallemort', spot: 'mallemort:arret', note: 'Chez la mère de Sam, Quino et Bianca' },
  { id: 'merindol', name: 'Mérindol', spot: 'merindol:entry', note: 'Chez le père de Sam, la cabane' },
  { id: 'avignon', name: 'Avignon', spot: 'avignon:quai', note: 'L\'internat, la gare, les remparts' },
  { id: 'marseille', name: 'Marseille', note: 'Bientôt' },
  { id: 'lyon', name: 'Lyon', note: 'Bientôt' },
  { id: 'samoens', name: 'Samoëns', note: 'Bientôt' },
];

export const stopOpen = (s: Stop) => !!s.spot && (s.id.startsWith('salon') || !!save.flag('bus:' + s.id));

/** Opens a stop of the line for good (with a toast). */
export function openStop(id: string) {
  if (save.flag('bus:' + id)) return;
  save.set('bus:' + id);
  const s = STOPS.find((x) => x.id === id);
  if (s) toast('Nouvel arrêt du 86', 'star', s.name);
}

/** The coach drives in along the Cours, stops, opens its door, and Clem steps out. */
export async function busArrives(w: World) {
  const [sx, sy] = w.pt('salon:bus_arrive');
  w.player.setVisible(false);
  w.follower?.setVisible(false);
  const y = 45.85 * 32;
  const bus = w.add.image(-140, y, 'props', 'bus86').setDepth(y);
  w.cameras.main.stopFollow();
  w.cameras.main.centerOn(sx, sy - 40);
  sound.sfx('whoosh');
  await new Promise<void>((r) => w.tweens.add({ targets: bus, x: sx - 40, duration: 2200, ease: 'Cubic.Out', onComplete: () => r() }));
  await w.wait(350);
  sound.sfx('blip');
  w.player.setVisible(true);
  w.follower?.setVisible(true);
  w.cameras.main.startFollow(w.player, true, 0.14, 0.14, 0, 16);
  await w.wait(500);
  w.tweens.add({ targets: bus, x: 56 * 32 + 160, duration: 2600, ease: 'Cubic.In', onComplete: () => bus.destroy() });
}

/** The network map of the line: pick where to go. */
export function openLine86(w: World, here: string) {
  return new Promise<void>((done) => {
    w.lock();
    const wrap = h('div', 'l86-wrap');
    const list = STOPS.map((s) => {
      const open = stopOpen(s);
      const cls = s.id === here ? 'here' : open ? 'open' : 'locked';
      return `<li class="${cls}" data-id="${s.id}"><i></i><span><b>${esc(s.name)}</b><small>${s.id === here ? 'Vous êtes ici' : esc(s.note)}</small></span></li>`;
    }).join('');
    wrap.innerHTML = `<div class="l86"><div class="l86-head"><span class="l86-num">86</span><b>Ligne 86</b><button class="carnet-x" aria-label="Fermer">×</button></div>
<p class="l86-sub">Le seul bus qui va partout. Les arrêts s'ouvrent avec l'histoire.</p><ol class="l86-line">${list}</ol></div>`;
    const close = () => {
      wrap.classList.add('out');
      setTimeout(() => wrap.remove(), 250);
      w.unlock();
      done();
    };
    wrap.querySelector('.carnet-x')!.addEventListener('click', () => {
      sound.sfx('click');
      close();
    });
    wrap.querySelectorAll('li').forEach((li) =>
      li.addEventListener('click', async () => {
        const s = STOPS.find((x) => x.id === (li as HTMLElement).dataset.id)!;
        if (s.id === here) return;
        const map = s.spot!.split(':')[0];
        if (!stopOpen(s) || !w.maps.has(map)) {
          sound.sfx('error');
          li.classList.remove('nope');
          void (li as HTMLElement).offsetWidth;
          li.classList.add('nope');
          return;
        }
        sound.sfx('tap');
        wrap.remove();
        await ride(STOPS.find((x) => x.id === here)!.name, s.name);
        await w.goto(map, s.spot!, 'down');
        w.unlock();
        done();
      }),
    );
    stage.ui.append(wrap);
  });
}

/** A short ride: the coach crossing the screen between two stops. */
export function ride(from: string, to: string) {
  return new Promise<void>((done) => {
    const el = h('div', 'l86-ride');
    el.innerHTML = `<div class="l86-sky"></div><div class="l86-hills"></div><div class="l86-road"></div><img class="l86-bus" src="sprites/bus86.png" alt=""><p><small>${esc(from)}</small><b>${esc(to)}</b></p>`;
    stage.ui.append(el);
    sound.sfx('whoosh');
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => {
        el.remove();
        done();
      }, 350);
    }, 2300);
  });
}
