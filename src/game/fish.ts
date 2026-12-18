import { C } from '../pixel/palette';
import { fishSprite } from '../pixel/characters';
import { icon } from '../pixel/icons';
import { seal } from '../pixel/characters';

export interface Species {
  id: string;
  name: string;
  weight: number;       // how common
  minCm: number;
  maxCm: number;
  difficulty: number;   // 0 easy → 1 hard
  text: string;
  release?: boolean;
  sprite: () => HTMLCanvasElement;
}

/** What lives off the dock. Loosely inspired by real Caspian Sea species (plus some junk). */
export const SPECIES: Species[] = [
  { id: 'sprat', name: 'Caspian sprat', weight: 30, minCm: 8, maxCm: 14, difficulty: 0.1, text: 'Tiny, shiny and in a hurry. Like a game jam build.',
    sprite: () => fishSprite('sprat', { len: 10, h: 4, body: '#c9d6e6', belly: C.white, fin: C.blueD, stripe: C.blue }) },
  { id: 'goby', name: 'Round goby', weight: 22, minCm: 9, maxCm: 20, difficulty: 0.2, text: 'Grumpy face. Big personality. Would make a great NPC.',
    sprite: () => fishSprite('goby', { len: 12, h: 7, body: '#a59a7c', belly: C.cream2, fin: C.woodD }) },
  { id: 'roach', name: 'Caspian roach', weight: 20, minCm: 15, maxCm: 30, difficulty: 0.35, text: 'Locals call it vobla. It calls you "the one with the stick".',
    sprite: () => fishSprite('roach', { len: 14, h: 7, body: '#c7c9d6', belly: C.white, fin: C.roseD }) },
  { id: 'kutum', name: 'Caspian kutum', weight: 12, minCm: 30, maxCm: 60, difficulty: 0.55, text: 'A proper fish. You feel like a proper angler.',
    sprite: () => fishSprite('kutum', { len: 18, h: 8, body: '#9fb0c8', belly: C.cream, fin: C.blueD, stripe: '#b8c6d8' }) },
  { id: 'beluga', name: 'Beluga sturgeon', weight: 3, minCm: 140, maxCm: 300, difficulty: 0.85, release: true,
    text: 'Critically endangered and older than the club. You admire it, then gently let it go.',
    sprite: () => fishSprite('beluga', { len: 26, h: 7, body: '#8d93a8', belly: '#d3d6df', fin: C.greyD, snout: true }) },
  { id: 'seal', name: 'Caspian seal', weight: 1.5, minCm: 100, maxCm: 140, difficulty: 0.7, release: true,
    text: "That's not a fish. It boops your nose and swims off. 10/10 encounter.",
    sprite: () => seal('happy') },
  { id: 'boot', name: 'Old boot', weight: 7, minCm: 26, maxCm: 30, difficulty: 0.05, text: 'Size 10. Smells faintly of a merge conflict.', sprite: () => icon('boot') },
  { id: 'floppy', name: 'Floppy disk', weight: 4, minCm: 9, maxCm: 9, difficulty: 0.15, text: "Labelled 'FINAL_final_v3_REAL'. Do not open.", sprite: () => icon('floppy') },
];

export function rollSpecies(power: number): Species {
  // Long casts reach deeper water, where the rare things live.
  const weights = SPECIES.map((s) => s.weight * (s.difficulty > 0.5 ? 0.4 + power * 1.6 : 1.3 - power * 0.5));
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < SPECIES.length; i++) { r -= weights[i]; if (r <= 0) return SPECIES[i]; }
  return SPECIES[0];
}
