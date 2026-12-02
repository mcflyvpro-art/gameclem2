/** Progress lives in localStorage: on a home-screen web app it survives reboots. */

export interface SaveData {
  v: 1;
  unlocked: boolean;
  flags: Record<string, number | string | boolean>;
  items: string[];
  roses: string[];
  souvenirs: string[];
  doudous: string[];
  secrets: string[];
  darons: string[];
  achievements: string[];
  fous: number;
  place: string | null;
  sound: boolean;
}

const KEY = 'comme-un-phare:v1';

const fresh = (): SaveData => ({
  v: 1,
  unlocked: false,
  flags: {},
  items: [],
  roses: [],
  souvenirs: [],
  doudous: [],
  secrets: [],
  darons: [],
  achievements: [],
  fous: 0,
  place: null,
  sound: true,
});

function load(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh(), ...JSON.parse(raw) };
  } catch {
    /* private mode or blocked storage: play without saving */
  }
  return fresh();
}

type Listener = () => void;
const listeners = new Set<Listener>();
let timer = 0;

export const save = {
  data: load(),
  persist() {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(save.data));
      } catch {
        /* ignore */
      }
    }, 150);
    listeners.forEach((l) => l());
  },
  on(l: Listener) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  flag(k: string) {
    return save.data.flags[k];
  },
  set(k: string, v: number | string | boolean = true) {
    save.data.flags[k] = v;
    save.persist();
  },
  /** Add `id` to a list; returns true when it is new. */
  add(list: 'items' | 'roses' | 'souvenirs' | 'secrets' | 'darons' | 'achievements' | 'doudous', id: string) {
    const arr = save.data[list];
    if (arr.includes(id)) return false;
    arr.push(id);
    save.persist();
    return true;
  },
  has(list: 'items' | 'roses' | 'souvenirs' | 'secrets' | 'darons' | 'achievements' | 'doudous', id: string) {
    return save.data[list].includes(id);
  },
  reset() {
    save.data = fresh();
    save.persist();
  },
};
