import { C } from './palette';
import { E, R, cached, hash, make } from './px';
import { clump, LEAVES, person, slime } from './characters';

/* The attract screen for the fishing cabinet. */
export function fishingScreen(): HTMLCanvasElement {
  return cached('cab:fishing', () => make(64, 44, (g) => {
    R(g, 0, 0, 64, 20, '#aecde3'); R(g, 0, 20, 64, 24, C.blue);
    for (let x = 0; x < 64; x++) R(g, x, 17 + Math.round(Math.sin(x / 6) * 1), 1, 3, '#86b98a');
    for (let i = 0; i < 8; i++) R(g, hash(i) * 58, 24 + hash(i + 4) * 18, 5, 1, '#a9c6e0');
    R(g, 0, 21, 22, 3, C.wood); R(g, 5, 24, 2, 8, C.woodD); R(g, 15, 24, 2, 8, C.woodD);
    g.drawImage(person('right', 0), 6, 3);
    for (let i = 0; i <= 14; i++) R(g, 17 + i * 1.4, 7 - Math.sin(i / 14 * Math.PI) * 4 + i * 0.4, 1, 1, C.woodD);
    for (let i = 0; i <= 14; i++) R(g, 37 + i * 0.5, 13 + i * 0.6, 1, 1, C.white);
    R(g, 44, 21, 3, 2, C.white); R(g, 44, 23, 3, 1, C.roseD);
    R(g, 46, 32, 8, 4, C.gold); R(g, 54, 31, 2, 6, C.goldD); R(g, 47, 33, 1, 1, C.ink);
  }));
}

/* Generated "attract mode" screen for each arcade cabinet. */
export function cabinetScreen(id: string): HTMLCanvasElement {
  return cached('cab:' + id, () => make(64, 44, (g) => {
    const seed = [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
    const r = (i: number) => hash(seed + i);
    if (id.includes('snack')) {
      // jungle with a hungry orange cat
      R(g, 0, 0, 64, 44, '#9cc3e6'); R(g, 0, 22, 64, 22, '#2f6e3d');
      for (let i = 0; i < 6; i++) clump(g, i * 12 + 4, 22, 7, ['#1f4a33', '#2f6e3d', '#4c9446'], i + 3);
      R(g, 0, 36, 64, 8, '#6f4730'); R(g, 0, 36, 64, 2, '#7cac3c');
      E(g, 30, 32, 7, 4, C.ink); E(g, 30, 32, 6, 3, '#ffa02e'); E(g, 38, 29, 4, 4, C.ink); E(g, 38, 29, 3, 3, '#ffa02e');
      R(g, 26, 30, 1, 3, C.ink); R(g, 30, 30, 1, 3, C.ink); R(g, 39, 28, 1, 1, C.ink);
      E(g, 50, 31, 3, 3, '#ff8c1a'); R(g, 50, 27, 1, 2, C.woodD);
      return;
    }
    const themes = ['meadow', 'sea', 'night', 'dungeon', 'snow'] as const;
    const th = themes[Math.floor(r(1) * themes.length)];
    const sky = { meadow: '#aecde3', sea: '#cbdeea', night: '#25284d', dungeon: '#2e2a4a', snow: '#d9e6ec' }[th];
    const ground = { meadow: C.green, sea: C.blue, night: '#2f4d55', dungeon: '#5a4b80', snow: C.white }[th];
    R(g, 0, 0, 64, 44, sky);
    if (th === 'night') for (let i = 0; i < 14; i++) R(g, r(i + 9) * 64, r(i + 30) * 22, 1, 1, C.white);
    if (th === 'dungeon') for (let y = 0; y < 30; y += 5) { R(g, 0, y, 64, 1, '#3d3666'); for (let x = (y % 10) * 0.6; x < 64; x += 8) R(g, x, y, 1, 5, '#3d3666'); }
    for (let x = 0; x < 64; x++) R(g, x, 30 + Math.round(Math.sin(x / 7 + r(2) * 6) * 2), 1, 14, ground);
    if (th === 'meadow' || th === 'snow') { clump(g, 10, 26, 5, th === 'snow' ? ['#a3a7b8', C.white, C.white] : LEAVES, seed); clump(g, 54, 25, 6, th === 'snow' ? ['#a3a7b8', C.white, C.white] : LEAVES, seed + 1); }
    if (th === 'sea') { R(g, 0, 30, 64, 14, C.blue); for (let i = 0; i < 8; i++) R(g, r(i + 40) * 60, 32 + r(i + 50) * 10, 4, 1, C.white); R(g, 20, 24, 16, 4, C.woodD); R(g, 27, 12, 1, 12, C.ink); R(g, 28, 13, 7, 8, C.white); }
    const hero = person('right', 0);
    g.drawImage(hero, 22, 30 - 17);
    g.drawImage(slime(0), 38, 22 + 2);
    // HUD hearts + score
    for (let i = 0; i < 3; i++) { R(g, 3 + i * 5, 3, 3, 2, C.rose); R(g, 4 + i * 5, 5, 1, 1, C.rose); }
    for (let i = 0; i < 4; i++) R(g, 45 + i * 4, 3, 3, 4, C.white);
  }));
}
