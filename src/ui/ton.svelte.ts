import { layersOf, Sound } from '../engine/sound';
import { atlas } from './state.svelte';

const KEY = 'atlas.ton';

function recall(): boolean {
  try {
    return localStorage.getItem(KEY) === 'an';
  } catch {
    return false;
  }
}

/** Whether the atlas is heard, and what of. Silent until somebody asks for it. */
class Ton {
  on = $state(recall());
  private sound = new Sound();

  constructor() {
    // wished for last time: browsers allow it with the first click or key press
    const first = ['pointerdown', 'pointerup', 'keydown'] as const;
    const go = (): void => {
      for (const e of first) removeEventListener(e, go, true);
      if (this.on) this.sound.start();
    };
    for (const e of first) addEventListener(e, go, true);
  }

  toggle(): void {
    this.on = !this.on;
    if (this.on) this.sound.start();
    else this.sound.stop();
    try {
      localStorage.setItem(KEY, this.on ? 'an' : 'aus');
    } catch {
      // private window: silent again next time
    }
  }

  /** Runs in an effect: the open world in its light, otherwise the open sea. */
  follow(): void {
    const m = atlas.meta;
    if (m) this.sound.play(layersOf(m.sound ?? [], m.moods[atlas.mood]), m.id);
    else this.sound.play(['sea', 'ship'], 'karte');
    this.sound.duck(atlas.view === 'map' || atlas.view === 'world' ? 1 : 0.35);
  }

  arrive(): void {
    this.sound.arrive();
  }
}

export const ton = new Ton();
