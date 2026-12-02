/** The chapters in order, with the maps each one needs (loaded with the chapter). */
import { chapter1 } from './chapter1';
import { chapter2 } from './chapter2';
import { chapter3 } from './chapter3';
import { SALON_MAPS, type World } from './world';
import type { ThemeId } from '../engine/audio';

export interface Chapter {
  id: string;
  title: string;
  map: string;
  maps: string[];
  music: ThemeId;
  run: (w: World) => Promise<void>;
}

export const CHAPTERS: Chapter[] = [
  { id: 'ch1', title: 'Le premier rendez-vous', map: 'salon', maps: SALON_MAPS, music: 'salon', run: chapter1 },
  { id: 'ch2', title: 'Arrêt Hôpital', map: 'salon', maps: SALON_MAPS, music: 'pluie', run: chapter2 },
  { id: 'ch3', title: 'Babylone', map: 'salon', maps: [...SALON_MAPS, 'ruelles'], music: 'babylone', run: chapter3 },
];

/** Every map, for the free walk once the written chapters are done. */
export const ALL_MAPS = [...new Set(CHAPTERS.flatMap((c) => c.maps))];
