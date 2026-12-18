/**
 * The seaside town: the site's map. Everything is drawn in code at 320×200
 * "art pixels" and scaled up with hard edges.
 *
 * Static ground and buildings are painted once; small living details
 * (water, smoke, lights, the cat, the frog, the seal, gulls, rain) are drawn
 * each frame by renderTown(). Interaction state lives in TOWN so the map and
 * the page headers share the same cat, the same lit windows, and so on.
 */
import { C } from './palette';
import { E, R, hash, make, type G } from './px';
import { clump, LEAVES, LEAVES_LAV } from './characters';

export const TW = 320, TH = 200;
export type Weather = 'day' | 'night' | 'rain';

/* ───────────── Terrain ───────────── */

export const shoreY = (x: number) =>
  x <= 248 ? 146 + 7 * Math.sin(x / 23) + 4 * Math.sin(x / 9 + 1) : 146 - (x - 248) * 1.9 + 4 * Math.sin(x / 9 + 1);
const ROCK = { x: 298, y: 60, rx: 15, ry: 11 };
const inRock = (x: number, y: number) => ((x - ROCK.x) / ROCK.rx) ** 2 + ((y - ROCK.y) / ROCK.ry) ** 2 < 1 + 0.12 * Math.sin(x * 0.7 + y * 0.3);
export const isLand = (x: number, y: number) => y < shoreY(x) || inRock(x, y);
const POND = { x: 228, y: 89, rx: 10, ry: 4 };
const inPond = (x: number, y: number) => ((x - POND.x) / POND.rx) ** 2 + ((y - POND.y) / POND.ry) ** 2 < 1;
export const PUDDLES: [number, number, number][] = [[28, 106, 5], [114, 104, 4], [212, 106, 6], [150, 104, 3]];
const inPuddle = (x: number, y: number) => PUDDLES.find(([px, py, r]) => ((x - px) / r) ** 2 + ((y - py) / 1.6) ** 2 < 1);

/* ───────────── Places (the site's sections) ───────────── */

export interface Place {
  id: string;
  path: string;
  name: string;
  /** clickable area in art pixels: x, y, w, h */
  rect: [number, number, number, number];
  /** zoom target */
  focus: [number, number];
  /** where the label sits */
  label: [number, number];
}
export const PLACES: Place[] = [
  { id: 'about', path: '/about', name: 'About Us', rect: [32, 14, 56, 52], focus: [62, 42], label: [62, 68] },
  { id: 'officers', path: '/officers', name: 'Officers', rect: [266, 2, 48, 70], focus: [292, 36], label: [290, 74] },
  { id: 'projects', path: '/projects', name: 'Projects', rect: [164, 148, 52, 48], focus: [190, 170], label: [190, 194] },
  { id: 'events', path: '/events', name: 'Events', rect: [150, 58, 66, 40], focus: [182, 82], label: [182, 98] },
  { id: 'join', path: '/join', name: 'Join Us', rect: [26, 144, 54, 52], focus: [52, 170], label: [52, 194] },
  { id: 'contact', path: '/contact', name: 'Contact', rect: [106, 48, 46, 36], focus: [128, 68], label: [128, 86] },
];

/* ───────────── Shared interactive state ───────────── */

interface Win { x: number; y: number; w: number; h: number; place?: string }
type CatState = 'sleep' | 'stretch' | 'hop' | 'sit';
export const CAT_SPOTS: { x: number; y: number; face: 1 | -1 }[] = [
  { x: 96, y: 63, face: -1 },   // bench beside the clubhouse
  { x: 104, y: 97, face: 1 },   // the corner by the hedge, near the post office
  { x: 214, y: 92, face: 1 },   // by the pond, watching the frog
];

export const TOWN = {
  windows: [] as Win[],
  lit: new Map<number, boolean>(),
  ripples: [] as { x: number; y: number; t: number; big: boolean }[],
  cat: { state: 'sleep' as CatState, t: 0, spot: 0, from: 0, face: -1 as 1 | -1 },
  frog: { hop: 0, onPad: false },
  seal: { x: 120, y: 182, t: -30, state: 'hidden' as 'hidden' | 'up' | 'dive', dur: 0 },
  gull: { perched: true, t: 0, x: 306, y: 18 },
  flock: { x: -999, y: 30, next: 18 },
  clock: 0,
};

/** Windows are lit by default in rain and at night; a click overrides. */
export function isLit(i: number, weather: Weather) {
  const o = TOWN.lit.get(i);
  if (o !== undefined) return o;
  if (weather === 'day') return false;
  return hash(i * 3.3) > 0.22;
}

/* ───────────── Drawing helpers ───────────── */

function roof(g: G, x: number, y: number, w: number, h: number, col: string, dark: string) {
  const top = Math.round(w * 0.3);
  R(g, x - 2 + top, y - h - 1, w + 4 - top * 2, 1, C.ink); // outline along the ridge
  for (let i = 0; i < h; i++) {
    const inset = Math.round(((h - i) * w * 0.3) / h);
    const ry = y - h + i;
    R(g, x - 3 + inset, ry, w + 6 - inset * 2, 1, C.ink);
    R(g, x - 2 + inset, ry, w + 4 - inset * 2, 1, i > h - 3 ? dark : col);
    if (i % 3 === 1) for (let k = x + inset + 1; k < x + w - inset; k += 4) R(g, k, ry, 1, 1, dark);
  }
  R(g, x - 3, y - 1, w + 6, 1, C.ink);
}
function walls(g: G, x: number, y: number, w: number, h: number, col: string, dark: string, planks = false) {
  R(g, x - 1, y - 1, w + 2, h + 2, C.ink);
  R(g, x, y, w, h, col);
  if (planks) for (let i = 2; i < h; i += 3) R(g, x, y + i, w, 1, dark);
  R(g, x, y + h - 2, w, 2, dark);
}
function win(g: G, x: number, y: number, w = 5, h = 5, place?: string) {
  R(g, x - 1, y - 1, w + 2, h + 2, C.ink);
  R(g, x, y, w, h, '#a9c6e0');
  R(g, x, y, w, 1, C.white);
  TOWN.windows.push({ x, y, w, h, place });
}
function door(g: G, cx: number, y: number, w = 6, h = 8, col: string = C.woodD) {
  R(g, cx - (w >> 1) - 1, y - h - 1, w + 2, h + 1, C.ink);
  R(g, cx - (w >> 1), y - h, w, h, col);
  R(g, cx + (w >> 1) - 2, y - (h >> 1), 1, 1, C.gold);
}
function chimney(g: G, x: number, y: number) { R(g, x, y, 5, 8, C.ink); R(g, x + 1, y + 1, 3, 7, C.roseD); }
function lamp(g: G, x: number, y: number) { R(g, x, y - 9, 1, 9, C.ink); R(g, x - 1, y - 11, 3, 2, C.ink); R(g, x, y - 10, 1, 1, '#e9d9a0'); }

export const LAMPS: [number, number][] = [[14, 99], [56, 99], [100, 99], [146, 99], [216, 99], [244, 99], [200, 147], [176, 147]];
export const TREES: { x: number; y: number; v: number; r: number }[] = [
  { x: 10, y: 22, v: 0, r: 8 }, { x: 22, y: 40, v: 2, r: 7 }, { x: 8, y: 48, v: 0, r: 6 }, { x: 102, y: 12, v: 0, r: 7 },
  { x: 140, y: 14, v: 2, r: 8 }, { x: 196, y: 14, v: 0, r: 7 }, { x: 250, y: 22, v: 0, r: 9 }, { x: 236, y: 40, v: 2, r: 6 },
  { x: 98, y: 76, v: 0, r: 6 }, { x: 246, y: 76, v: 0, r: 7 }, { x: 260, y: 92, v: 2, r: 5 }, { x: 6, y: 90, v: 0, r: 6 },
  { x: 120, y: 120, v: 0, r: 6 }, { x: 228, y: 120, v: 2, r: 6 }, { x: 88, y: 124, v: 0, r: 5 },
];

/* ───────────── Static layer ───────────── */

let STATIC: HTMLCanvasElement | null = null;
/** 1 where the finished static picture shows open water (not pier, jetty, arcade, rocks or boats). */
const WATER = new Uint8Array(TW * TH);
const WATER_COLORS = new Set(['#b9d3e6', '#9dbfdc', '#8fb3d4', '#7a9fc4', '#86aacb']);
const wet = (x: number, y: number) => {
  x = Math.round(x); y = Math.round(y);
  return x >= 0 && y >= 0 && x < TW && y < TH && WATER[y * TW + x] === 1;
};
/** A horizontal run of pixels that only paints over water. */
function wetRun(g: G, x: number, y: number, w: number, col: string, also?: (x: number, y: number) => unknown) {
  x = Math.round(x); y = Math.round(y);
  for (let k = 0; k < Math.max(1, Math.round(w)); k++) if (wet(x + k, y) || also?.(x + k, y)) R(g, x + k, y, 1, 1, col);
}
function buildWaterMask(c: HTMLCanvasElement) {
  const d = c.getContext('2d')!.getImageData(0, 0, TW, TH).data;
  const hex = (i: number) => '#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
  for (let i = 0; i < TW * TH; i++) {
    const x = i % TW, y = (i / TW) | 0;
    WATER[i] = (!isLand(x, y) || inPond(x, y)) && WATER_COLORS.has(hex(i * 4)) ? 1 : 0;
  }
}
export function townStatic(): HTMLCanvasElement {
  if (STATIC) return STATIC;
  TOWN.windows.length = 0;
  STATIC = make(TW, TH, (g) => {
    // ground & sea
    for (let y = 0; y < TH; y++)
      for (let x = 0; x < TW; x++) {
        if (inRock(x, y) && y >= shoreY(x) - 2) {
          R(g, x, y, 1, 1, hash(x * 7 + y * 13) > 0.7 ? '#8a8ea3' : hash(x + y * 3) > 0.5 ? C.grey : '#b8bccb');
          continue;
        }
        if (!isLand(x, y)) {
          const d = y - shoreY(x);
          R(g, x, y, 1, 1, d < 4 ? '#b9d3e6' : d < 14 && (x + y) % 2 ? '#9dbfdc' : d < 26 ? C.blue : (x + y) % 2 && d < 34 ? C.blue : '#7a9fc4');
          continue;
        }
        let sand = false;
        for (let k = 1; k <= 5 && !sand; k++) if (!isLand(x, y + k) || !isLand(x + k, y + k)) sand = true;
        if (sand) R(g, x, y, 1, 1, hash(x * 3 + y) > 0.85 ? C.parch : C.cream2);
        else R(g, x, y, 1, 1, hash(x * 31 + y) > 0.94 ? C.greenD : hash(x + y * 57) > 0.96 ? '#bde0a3' : C.green);
      }
    // promenade boardwalk along the beach
    for (let x = 0; x < 250; x++) {
      const y = Math.round(shoreY(x)) - 12;
      R(g, x, y - 1, 1, 1, C.ink); R(g, x, y, 1, 4, x % 4 === 0 ? C.woodD : C.wood); R(g, x, y + 4, 1, 1, C.woodD);
      if (x % 10 === 0) { R(g, x, y - 4, 1, 3, C.woodD); }
      if (x % 10 < 9) R(g, x, y - 4, 1, 1, C.woodD);
    }
    // main street
    R(g, 0, 99, 252, 11, C.parch);
    R(g, 0, 100, 252, 9, '#ddd2bb');
    for (let x = 0; x < 252; x += 6) for (let y = 101; y < 108; y += 3) R(g, x + ((y / 3) % 2) * 3, y, 3, 1, '#cfc3a8');
    // path to the lighthouse
    for (let i = 0; i <= 60; i++) { const x = 246 + i * 0.7, y = 104 - i * 0.68; E(g, x, y, 3, 2, C.parch); }
    for (let i = 0; i <= 60; i++) { const x = 246 + i * 0.7, y = 104 - i * 0.68; E(g, x, y, 2, 1, '#ddd2bb'); }
    // side paths
    const path = (x: number, y0: number, y1: number, w = 5) => { R(g, x - 1, y0, w + 2, y1 - y0, C.parch); R(g, x, y0, w, y1 - y0, '#ddd2bb'); };
    path(60, 62, 99); path(125, 82, 99); path(41, 110, Math.round(shoreY(43)) - 12); path(186, 110, Math.round(shoreY(188)) - 12, 7);
    // town square
    R(g, 151, 75, 60, 25, C.parch); R(g, 152, 76, 58, 24, '#e4d9c2');
    for (let x = 154; x < 208; x += 8) for (let y = 78; y < 98; y += 8) R(g, x, y, 1, 1, '#cfc3a8');
    // pond with lily pads
    E(g, POND.x, POND.y, POND.rx + 1, POND.ry + 1, C.greenD);
    E(g, POND.x, POND.y, POND.rx, POND.ry, '#86aacb');
    E(g, POND.x + 4, POND.y + 1, 2, 1, C.greenDeep); E(g, POND.x - 5, POND.y - 1, 2, 1, C.greenDeep);
    // hedges along the street
    for (const [x0, x1] of [[2, 26], [74, 98], [152, 176], [218, 240]] as const) for (let x = x0; x < x1; x += 4) { E(g, x, 95, 3, 2, C.greenDeep); E(g, x - 1, 94, 2, 1, C.greenD); }
    // flowers
    for (let i = 0; i < 120; i++) {
      const x = hash(i * 4.1) * TW, y = hash(i * 9.3) * 140;
      if (isLand(x, y + 8) && y < shoreY(x) - 16 && !(y > 96 && y < 112)) R(g, x, y, 1, 1, [C.lav, C.white, C.rose, C.gold][i % 4]);
    }

    /* buildings */
    // house far left
    walls(g, 4, 62, 24, 16, C.cream, C.cream2); roof(g, 4, 62, 24, 10, C.blue, C.blueD); win(g, 8, 66); win(g, 20, 66); door(g, 16, 78, 5, 7);
    // house A (behind the clubhouse)
    walls(g, 104, 26, 24, 15, C.wood, C.woodD, true); roof(g, 104, 26, 24, 10, C.lav, C.lavD); win(g, 108, 30); win(g, 120, 30); chimney(g, 120, 12);
    // house B
    walls(g, 150, 34, 30, 17, C.cream, C.cream2); roof(g, 150, 34, 30, 12, C.roseD, '#8a4a57'); win(g, 154, 38); win(g, 170, 38); win(g, 162, 38, 3, 5); door(g, 165, 51, 5, 7, C.blueD); chimney(g, 154, 18);
    // house C
    walls(g, 208, 44, 28, 16, '#d9e3ea', C.sky); roof(g, 208, 44, 28, 11, C.greenD, C.greenDeep); win(g, 212, 48); win(g, 226, 48); door(g, 221, 60, 5, 7);
    // keeper's cottage by the lighthouse
    walls(g, 268, 52, 16, 12, C.cream, C.cream2); roof(g, 268, 52, 16, 7, C.roseD, '#8a4a57'); win(g, 272, 55, 4, 4, 'officers');

    // CLUBHOUSE (About Us)
    walls(g, 38, 38, 48, 24, C.cream, C.cream2);
    for (let i = 0; i < 3; i++) R(g, 39, 43 + i * 6, 46, 1, '#efe2c3');
    roof(g, 38, 38, 48, 18, C.lav, C.lavD);
    chimney(g, 70, 16);
    win(g, 43, 43, 6, 6, 'about'); win(g, 53, 43, 6, 6, 'about'); win(g, 69, 43, 6, 6, 'about'); win(g, 77, 43, 5, 6, 'about');
    E(g, 62, 30, 3, 3, C.ink); E(g, 62, 30, 2, 2, C.gold);
    door(g, 62, 62, 8, 11);
    R(g, 54, 62, 16, 2, C.ink); R(g, 55, 62, 14, 1, C.wood); // step
    R(g, 90, 59, 13, 1, C.ink); R(g, 91, 58, 11, 1, C.wood); R(g, 91, 60, 1, 3, C.ink); R(g, 101, 60, 1, 3, C.ink); // bench
    // POST OFFICE (Contact)
    walls(g, 112, 64, 30, 18, C.cream, C.cream2); roof(g, 112, 64, 30, 10, C.rose, C.roseD);
    win(g, 116, 68, 6, 5, 'contact');
    R(g, 130, 67, 9, 6, C.ink); R(g, 131, 68, 7, 4, C.white); R(g, 131, 68, 1, 1, C.roseD); R(g, 137, 68, 1, 1, C.roseD); R(g, 132, 69, 5, 1, C.roseD);
    door(g, 124, 82, 6, 9, C.blueD);
    R(g, 146, 77, 2, 9, C.ink); R(g, 143, 72, 8, 6, C.ink); R(g, 144, 73, 6, 4, C.blueD); R(g, 144, 73, 6, 1, C.blue); R(g, 151, 72, 1, 3, C.roseD);
    // BANDSTAND (Events)
    E(g, 181, 93, 19, 5, C.ink); E(g, 181, 92, 18, 4, C.wood); E(g, 181, 91, 16, 3, '#c9976b');
    for (const px of [166, 174, 188, 196]) { R(g, px, 77, 2, 14, C.ink); R(g, px, 77, 1, 14, C.white); }
    for (let i = 0; i < 12; i++) { const half = 3 + Math.round(i * 1.5); R(g, 181 - half - 1, 64 + i, half * 2 + 3, 1, C.ink); R(g, 181 - half, 64 + i, half * 2 + 1, 1, i % 3 === 2 ? C.lavD : C.lav); }
    R(g, 162, 76, 39, 2, C.ink); R(g, 163, 76, 37, 1, C.lavD);
    R(g, 178, 63, 5, 1, C.ink);
    R(g, 180, 61, 2, 3, C.ink); R(g, 181, 60, 1, 1, C.gold);
    // notice board beside it
    R(g, 204, 74, 2, 14, C.ink); R(g, 214, 74, 2, 14, C.ink); R(g, 202, 72, 16, 10, C.ink); R(g, 203, 73, 14, 8, C.wood);
    R(g, 204, 74, 4, 3, C.cream); R(g, 209, 74, 3, 4, C.white); R(g, 213, 75, 3, 3, C.sky); R(g, 205, 78, 5, 2, C.white);

    // PIER + ARCADE (Projects)
    const py0 = Math.round(shoreY(188)) - 12;
    R(g, 183, py0, 13, 160 - py0, C.ink); R(g, 184, py0, 11, 160 - py0, C.wood);
    for (let y = py0; y < 160; y += 3) R(g, 184, y, 11, 1, C.woodD);
    for (let y = py0 + 8; y < 160; y += 10) { R(g, 182, y, 2, 4, C.woodD); R(g, 195, y, 2, 4, C.woodD); }
    for (const x of [172, 182, 198, 208]) R(g, x, 178, 2, 14, C.woodD);
    R(g, 168, 176, 44, 3, C.ink); R(g, 169, 176, 42, 2, C.wood);
    walls(g, 172, 162, 36, 14, C.lavDeep, '#4a3d6b');
    roof(g, 172, 162, 36, 8, C.blueD, '#45658e');
    R(g, 171, 161, 38, 4, C.ink); R(g, 172, 162, 36, 2, C.inkSoft);
    R(g, 176, 166, 8, 7, C.ink); R(g, 177, 167, 6, 5, '#3d4d82'); TOWN.windows.push({ x: 177, y: 167, w: 6, h: 5, place: 'projects' });
    R(g, 196, 166, 8, 7, C.ink); R(g, 197, 167, 6, 5, '#3d4d82'); TOWN.windows.push({ x: 197, y: 167, w: 6, h: 5, place: 'projects' });
    door(g, 190, 176, 6, 9, C.ink);

    // JETTY (Join Us)
    const jy0 = Math.round(shoreY(43)) - 12;
    R(g, 39, jy0, 9, 188 - jy0, C.ink); R(g, 40, jy0, 7, 188 - jy0, C.wood);
    for (let y = jy0; y < 188; y += 3) R(g, 40, y, 7, 1, C.woodD);
    for (let y = jy0 + 10; y < 190; y += 10) { R(g, 38, y, 2, 4, C.woodD); R(g, 47, y, 2, 4, C.woodD); }
    R(g, 48, 180, 2, 6, C.ink); // bollard
    // a little sign at the jetty
    R(g, 34, jy0 - 10, 1, 10, C.ink); R(g, 29, jy0 - 14, 12, 6, C.ink); R(g, 30, jy0 - 13, 10, 4, C.cream); R(g, 32, jy0 - 12, 6, 1, C.blueD); R(g, 32, jy0 - 10, 4, 1, C.blueD);

    // LIGHTHOUSE (Officers)
    for (let y = 22; y < 62; y++) {
      const half = 4 + Math.round((y - 22) * 0.08);
      R(g, 298 - half - 1, y, half * 2 + 3, 1, C.ink);
      R(g, 298 - half, y, half * 2 + 1, 1, Math.floor((y - 22) / 7) % 2 ? C.roseD : C.white);
      R(g, 298 + half - 1, y, 2, 1, Math.floor((y - 22) / 7) % 2 ? '#8a4a57' : C.cream2);
    }
    R(g, 296, 52, 5, 8, C.ink); R(g, 297, 53, 3, 7, C.blueD);
    R(g, 297, 32, 3, 3, C.ink); R(g, 298, 33, 1, 1, '#a9c6e0'); TOWN.windows.push({ x: 297, y: 32, w: 3, h: 3, place: 'officers' });
    R(g, 290, 19, 17, 3, C.ink); R(g, 291, 20, 15, 1, C.grey);
    for (let x = 291; x < 306; x += 3) R(g, x, 17, 1, 3, C.ink);
    R(g, 292, 11, 13, 8, C.ink); R(g, 293, 12, 11, 6, '#e8edf3');
    for (let i = 0; i < 6; i++) R(g, 298 - i - 1, 5 + i, i * 2 + 3, 1, C.ink), R(g, 298 - i, 5 + i, i * 2 + 1, 1, C.roseD);
    R(g, 298, 3, 1, 2, C.ink);

    // lamp posts
    for (const [x, y] of LAMPS) lamp(g, x, y);
  });
  buildWaterMask(STATIC);
  return STATIC;
}

/* ───────────── Small sprites ───────────── */

function drawCat(g: G, x: number, y: number, state: CatState, face: 1 | -1, t: number) {
  const body = '#e39a55', stripe = '#b86d35';
  const px = (dx: number, dy: number, w: number, h: number, c: string) => R(g, face === 1 ? x + dx : x - dx - w + 1, y + dy, w, h, c);
  if (state === 'sleep') {
    const br = Math.sin(t * 2) > 0 ? 1 : 0; // breathing
    px(-4, -3 - br, 8, 4 + br, C.ink); px(-3, -2 - br, 6, 3 + br, body); px(-1, -2 - br, 1, 2, stripe); px(1, -2 - br, 1, 2, stripe);
    px(2, -3, 3, 3, C.ink); px(2, -2, 2, 2, body); px(2, -4, 1, 1, C.ink); px(4, -4, 1, 1, C.ink);
    px(-5, -1, 2, 1, C.ink); // tail
  } else if (state === 'stretch') {
    px(-5, -4, 4, 4, C.ink); px(-4, -3, 2, 2, body);       // raised rear
    px(-2, -3, 7, 3, C.ink); px(-1, -2, 5, 1, body); px(1, -2, 1, 1, stripe);
    px(4, -2, 3, 2, C.ink); px(4, -1, 2, 1, body);         // stretched front paws
    px(-6, -6, 1, 3, C.ink);                                 // tail up
    px(3, -4, 2, 1, C.ink);
  } else if (state === 'sit') {
    px(-2, -6, 5, 6, C.ink); px(-1, -5, 3, 5, body); px(0, -4, 1, 3, stripe);
    px(-1, -8, 4, 3, C.ink); px(0, -7, 2, 2, body); px(-1, -9, 1, 1, C.ink); px(2, -9, 1, 1, C.ink);
    px(-3, -1, 2, 1, C.ink);
    if (Math.sin(t * 1.3) > 0.9) px(1, -7, 1, 1, C.ink); else px(1, -7, 1, 1, '#2f5a3a');
  } else {
    px(-3, -4, 7, 3, C.ink); px(-2, -3, 5, 1, body); px(0, -3, 1, 1, stripe);
    px(3, -6, 3, 3, C.ink); px(4, -5, 1, 1, body);
    px(-4, -6, 1, 3, C.ink);
    const leg = Math.floor(t * 12) % 2;
    px(-2, -1, 1, 1 + leg, C.ink); px(2, -1, 1, 2 - leg, C.ink);
  }
}

/* ───────────── Interaction ───────────── */

export type Hit = { kind: 'window'; i: number } | { kind: 'cat' } | { kind: 'frog' } | { kind: 'seal' } | { kind: 'water' } | null;

export function hitTest(x: number, y: number): Hit {
  const cs = CAT_SPOTS[TOWN.cat.spot];
  if (TOWN.cat.state !== 'hop' && Math.abs(x - cs.x) < 6 && y > cs.y - 9 && y < cs.y + 2) return { kind: 'cat' };
  const fx = TOWN.frog.onPad ? POND.x + 4 : POND.x - 12;
  if (Math.abs(x - fx) < 4 && Math.abs(y - (POND.y - 1)) < 4) return { kind: 'frog' };
  const s = TOWN.seal;
  if (s.state === 'up' && Math.abs(x - s.x) < 5 && Math.abs(y - s.y) < 5) return { kind: 'seal' };
  const wi = TOWN.windows.findIndex((w) => !w.place && x >= w.x - 1 && x <= w.x + w.w && y >= w.y - 1 && y <= w.y + w.h);
  if (wi >= 0) return { kind: 'window', i: wi };
  townStatic();
  if (wet(x, y) || inPuddle(x, y)) return { kind: 'water' };
  return null;
}

export function poke(h: Hit, x: number, y: number, weather: Weather): string | null {
  if (!h) return null;
  if (h.kind === 'window') { TOWN.lit.set(h.i, !isLit(h.i, weather)); return 'light'; }
  if (h.kind === 'water') { TOWN.ripples.push({ x, y, t: 0, big: true }); return 'drip'; }
  if (h.kind === 'frog') { TOWN.frog.hop = 0.5; return 'ribbit'; }
  if (h.kind === 'seal') { TOWN.seal.state = 'dive'; TOWN.seal.dur = 0; TOWN.ripples.push({ x: TOWN.seal.x, y: TOWN.seal.y + 1, t: 0, big: true }); return 'splash'; }
  if (h.kind === 'cat') {
    const c = TOWN.cat;
    if (c.state === 'sleep') { c.state = 'stretch'; c.t = 0; return 'purr'; }
    if (c.state === 'sit') { c.state = 'hop'; c.t = 0; c.from = c.spot; c.spot = (c.spot + 1) % CAT_SPOTS.length; return 'boop'; }
  }
  return null;
}

/* ───────────── Per-frame update ───────────── */

export function updateTown(dt: number) {
  TOWN.clock += dt;
  const c = TOWN.cat;
  c.t += dt;
  if (c.state === 'stretch' && c.t > 1.1) { c.state = 'hop'; c.t = 0; c.from = c.spot; c.spot = (c.spot + 1) % CAT_SPOTS.length; }
  else if (c.state === 'hop' && c.t > 1.6) { c.state = 'sit'; c.t = 0; c.face = CAT_SPOTS[c.spot].face; }
  else if (c.state === 'sit' && c.t > 5) { c.state = 'sleep'; c.t = 0; }
  const f = TOWN.frog;
  if (f.hop > 0) { f.hop -= dt; if (f.hop <= 0) f.onPad = !f.onPad; }
  TOWN.ripples = TOWN.ripples.filter((r) => (r.t += dt) < (r.big ? 1.4 : 0.7));
  const s = TOWN.seal;
  s.t += dt;
  if (s.state === 'hidden' && s.t > 0) {
    s.state = 'up'; s.dur = 0;
    s.x = 70 + Math.random() * 180;
    s.y = Math.min(194, shoreY(s.x) + 16 + Math.random() * 20);
    if (s.x > 160 && s.x < 222) s.x += 60;
    TOWN.ripples.push({ x: s.x, y: s.y + 1, t: 0, big: false });
  }
  if (s.state === 'up') { s.dur += dt; if (s.dur > 7) { s.state = 'dive'; s.dur = 0; TOWN.ripples.push({ x: s.x, y: s.y + 1, t: 0, big: false }); } }
  if (s.state === 'dive') { s.dur += dt; if (s.dur > 0.5) { s.state = 'hidden'; s.t = -(25 + Math.random() * 35); } }
  const gl = TOWN.gull;
  gl.t += dt;
  if (gl.perched && gl.t > 14 + hash(Math.floor(TOWN.clock / 30)) * 10) { gl.perched = false; gl.t = 0; }
  if (!gl.perched && gl.t > 7) { gl.perched = true; gl.t = 0; }
  const fl = TOWN.flock;
  fl.next -= dt;
  if (fl.next <= 0 && fl.x < -100) { fl.x = TW + 10; fl.y = 20 + Math.random() * 60; }
  if (fl.x > -100) { fl.x -= dt * 22; if (fl.x < -40) { fl.x = -999; fl.next = 40 + Math.random() * 40; } }
}

/* ───────────── Per-frame render ───────────── */

export function renderTown(g: G, t: number, weather: Weather, lite = false) {
  const night = weather === 'night', rain = weather === 'rain';
  g.imageSmoothingEnabled = false;
  g.drawImage(townStatic(), 0, 0);

  // sea glints & shoreline foam
  for (let i = 0; i < (lite ? 40 : 80); i++) {
    const x = Math.floor((hash(i * 1.9) * TW + t * (2 + (i % 3))) % TW), y = Math.floor(hash(i * 3.7) * TH);
    if (y > shoreY(x) + 3) wetRun(g, x, y, 3, (Math.floor(t * 1.5 + i) % 4) ? '#a9c6e0' : C.white);
  }
  for (let x = 0; x < TW; x += 2) {
    const y = shoreY(x);
    if (inRock(x, y + 1)) continue;
    const off = Math.round(Math.sin(t * 1.2 + x * 0.15) * 1.2 + 1.5);
    wetRun(g, x, y + off, 2, C.white);
  }
  // rocks get spray now and then
  if (Math.sin(t * 0.9) > 0.85) for (let i = 0; i < 4; i++) wetRun(g, 310 + i * 2 - 4, 70 - Math.abs(Math.sin(t * 3 + i)) * 3, 1, C.white);

  // pond shimmer, puddle reflections
  R(g, POND.x - 3 + Math.round(Math.sin(t) * 2), POND.y - 1, 3, 1, '#b9d3e6');
  for (const [px, py, r] of PUDDLES) {
    E(g, px, py, r, 1, rain ? '#9fb2cf' : night ? '#4a5686' : '#b9d3e6');
    R(g, px - r + 2, py - 1, Math.max(1, r - 2), 1, C.white);
  }

  // ripples (only on water, and under boats and creatures)
  for (const r of TOWN.ripples) {
    const rad = r.t * (r.big ? 7 : 5);
    g.globalAlpha = Math.max(0, 1 - r.t / (r.big ? 1.4 : 0.7));
    const rx2 = Math.round(rad), ry2 = Math.max(1, Math.round(rad * 0.45));
    for (let a = 0; a < 24; a++) { const an = (a / 24) * Math.PI * 2; wetRun(g, r.x + Math.cos(an) * rx2, r.y + Math.sin(an) * ry2, 1, C.white, inPuddle); }
    if (r.big && r.t > 0.3) { const r2 = rad * 0.5; for (let a = 0; a < 16; a++) { const an = (a / 16) * Math.PI * 2; wetRun(g, r.x + Math.cos(an) * r2, r.y + Math.sin(an) * r2 * 0.45, 1, '#e4ecf4', inPuddle); } }
    g.globalAlpha = 1;
  }

  // sailboat at the jetty, rowboat further out
  const by = 178 + Math.round(Math.sin(t * 1.4));
  R(g, 52, by, 20, 1, C.ink); R(g, 53, by + 1, 18, 3, C.blueD); R(g, 54, by + 4, 16, 1, C.ink); R(g, 53, by, 18, 1, C.blue);
  R(g, 61, by - 18, 1, 18, C.ink);
  for (let i = 0; i < 15; i++) R(g, 62, by - 17 + i, Math.round(i * 0.55) + 1, 1, i % 5 === 4 ? C.cream2 : C.white);
  for (let i = 0; i < 4; i++) R(g, 62 + i, by - 19 + Math.round(Math.sin(t * 6 + i)), 1, 2, C.lav);
  const rx = 260 + Math.sin(t * 0.05) * 30, ry = 160 + Math.round(Math.sin(t * 1.1 + 1));
  R(g, rx, ry, 9, 1, C.ink); R(g, rx + 1, ry + 1, 7, 2, C.woodD); R(g, rx + 2, ry + 3, 5, 1, C.ink);

  // chimney smoke
  for (const [cx, cy] of [[72, 14], [122, 10], [156, 16]] as const) {
    for (let i = 0; i < 4; i++) {
      const p = (t * 0.35 + i / 4 + cx * 0.01) % 1;
      g.globalAlpha = (1 - p) * (rain ? 0.6 : 0.85);
      E(g, cx + Math.sin(p * 5 + i) * 2 + p * 6, cy - p * 14, 1 + Math.round(p * 2), 1 + Math.round(p * 1.5), night ? '#8f92b0' : C.white);
      g.globalAlpha = 1;
    }
  }

  // trees
  for (let i = 0; i < TREES.length; i++) {
    const tr = TREES[i];
    const sway = Math.round(Math.sin(t * 0.9 + i * 1.7) * (rain ? 1 : 0.6));
    R(g, tr.x - 1, tr.y, 3, 6, C.ink); R(g, tr.x, tr.y, 1, 6, C.woodD);
    clump(g, tr.x + sway, tr.y - 2, tr.r, tr.v === 2 ? LEAVES_LAV : LEAVES, i * 13 + 5);
  }

  // arcade marquee
  for (let i = 0; i < 9; i++) R(g, 173 + i * 4, 162, 2, 1, (Math.floor(t * 3) + i) % 3 === 0 ? C.gold : i % 2 ? C.rose : C.lav);

  // gulls
  const gl = TOWN.gull;
  if (gl.perched) {
    R(g, 304, 16, 3, 2, C.white); R(g, 306, 15, 2, 1, C.white); R(g, 307, 15, 1, 1, C.gold); R(g, 304, 18, 1, 1, C.ink);
  } else {
    const a = gl.t * 0.9;
    const gx = 298 + Math.cos(a) * 26, gy = 30 + Math.sin(a * 1.3) * 12;
    const flap = Math.sin(t * 10) > 0 ? -1 : 0;
    R(g, gx - 2, gy + flap, 2, 1, C.white); R(g, gx, gy, 1, 1, C.white); R(g, gx + 1, gy + flap, 2, 1, C.white);
  }
  const fl = TOWN.flock;
  if (fl.x > -100) for (let i = 0; i < 3; i++) {
    const fx = fl.x + i * 7, fy = fl.y + (i % 2) * 4 + Math.sin(t * 2 + i) * 1;
    const flap = Math.sin(t * 9 + i) > 0 ? -1 : 0;
    R(g, fx - 2, fy + flap, 2, 1, C.inkSoft); R(g, fx, fy, 1, 1, C.inkSoft); R(g, fx + 1, fy + flap, 2, 1, C.inkSoft);
  }

  // frog by the pond
  const f = TOWN.frog;
  const fx0 = f.onPad ? POND.x + 4 : POND.x - 12, fx1 = f.onPad ? POND.x - 12 : POND.x + 4;
  const k = f.hop > 0 ? 1 - f.hop / 0.5 : 0;
  const fx = fx0 + (fx1 - fx0) * k, fy = POND.y - 1 - Math.sin(k * Math.PI) * 5;
  R(g, fx - 2, fy - 2, 5, 3, C.ink); R(g, fx - 1, fy - 1, 3, 1, C.green);
  R(g, fx - 2, fy - 3, 1, 1, C.ink); R(g, fx + 2, fy - 3, 1, 1, C.ink);
  if (Math.sin(t * 0.7) > 0.97) R(g, fx - 2, fy - 3, 1, 1, C.green);

  // the seal
  const s = TOWN.seal;
  if (s.state === 'up') {
    const bob = Math.round(Math.sin(t * 2) * 0.6);
    E(g, s.x, s.y + bob - 1, 3, 3, C.ink); E(g, s.x, s.y + bob - 1, 2, 2, '#b9bfcd');
    R(g, s.x - 1, s.y + bob - 2, 1, 1, C.ink); R(g, s.x + 1, s.y + bob - 2, 1, 1, C.ink); R(g, s.x, s.y + bob - 1, 1, 1, C.ink);
    R(g, s.x - 3, s.y + 2, 7, 1, '#b9d3e6');
  } else if (s.state === 'dive' && s.dur < 0.25) {
    E(g, s.x, s.y + 1, 2, 1, '#b9bfcd');
  }

  // the cat
  const c = TOWN.cat;
  const spot = CAT_SPOTS[c.spot];
  if (c.state === 'hop') {
    const from = CAT_SPOTS[c.from];
    const k2 = Math.min(1, c.t / 1.6);
    const cx = from.x + (spot.x - from.x) * k2, cy = from.y + (spot.y - from.y) * k2 - Math.sin(k2 * Math.PI) * 3;
    drawCat(g, Math.round(cx), Math.round(cy), 'hop', spot.x > from.x ? 1 : -1, t);
  } else {
    drawCat(g, spot.x, spot.y, c.state, c.face, t);
    if (c.state === 'sleep') {
      const zp = (t * 0.45) % 1;
      g.globalAlpha = 1 - zp;
      R(g, spot.x + 2 + zp * 4, spot.y - 7 - zp * 6, 2, 1, C.white); R(g, spot.x + 3 + zp * 4, spot.y - 6 - zp * 6, 1, 1, C.white); R(g, spot.x + 2 + zp * 4, spot.y - 5 - zp * 6, 2, 1, C.white);
      g.globalAlpha = 1;
    }
  }

  // weather & light
  if (night || rain) {
    g.fillStyle = night ? 'rgba(22,24,64,0.52)' : 'rgba(70,75,115,0.22)';
    g.fillRect(0, 0, TW, TH);
  }
  TOWN.windows.forEach((w, i) => {
    if (!isLit(i, weather)) {
      if (night) { R(g, w.x, w.y, w.w, w.h, '#3b4370'); R(g, w.x, w.y, w.w, 1, '#56608f'); }
      return;
    }
    R(g, w.x, w.y, w.w, w.h, '#f6cf6b');
    R(g, w.x, w.y, w.w, 1, '#fff0b8');
    if (w.w > 3) R(g, w.x + (w.w >> 1), w.y, 1, w.h, '#d89f3a');
    if (night || rain) { g.globalAlpha = night ? 0.22 : 0.14; R(g, w.x - 2, w.y - 1, w.w + 4, w.h + 4, C.gold); g.globalAlpha = 1; }
  });
  if (night || rain) {
    for (const [lx, ly] of LAMPS) { g.globalAlpha = night ? 0.25 : 0.16; E(g, lx, ly - 10, 5, 4, C.gold); g.globalAlpha = 1; R(g, lx, ly - 10, 1, 1, '#fff3c0'); }
    // string lights from the bandstand
    for (const [ex, ey] of [[164, 77], [198, 77]] as const) {
      const tx = ex < 181 ? 146 : 216;
      for (let i = 0; i <= 10; i++) {
        const u = i / 10;
        const x = ex + (tx - ex) * u, y = ey + (89 - ey) * u + Math.sin(u * Math.PI) * 4;
        R(g, x, y, 1, 1, (Math.floor(t * 2) + i) % 4 ? C.gold : C.rose);
      }
    }
    // lighthouse lamp and its sweeping beam
    const a = t * 0.8;
    const dir = Math.cos(a);
    g.globalAlpha = 0.16 + Math.max(0, Math.sin(a * 2)) * 0.05;
    g.fillStyle = '#fff3c0';
    g.beginPath(); g.moveTo(298, 15); g.lineTo(298 + dir * 120, 15 - 14); g.lineTo(298 + dir * 120, 15 + 14); g.closePath(); g.fill();
    g.globalAlpha = 1;
    R(g, 295, 13, 7, 4, '#fff3c0'); R(g, 297, 14, 3, 2, C.white);
    if (night) for (let i = 0; i < 14; i++) {
      const x = (hash(i * 7) * TW + Math.sin(t * 0.5 + i) * 10) % TW, y = 20 + hash(i * 13) * 120 + Math.cos(t * 0.7 + i) * 6;
      if (Math.sin(t * 2 + i) > 0.1 && isLand(x, y)) R(g, x, y, 1, 1, '#f4ffc4');
    }
  } else {
    R(g, 295, 13, 7, 4, '#f3e7b6');
  }
  if (rain) {
    const n = lite ? 70 : 140;
    for (let i = 0; i < n; i++) {
      const x = (hash(i) * TW - t * 28 + 900) % TW, y = (hash(i + 0.5) * TH + t * 130) % TH;
      g.globalAlpha = 0.5; R(g, x, y, 1, 3, '#e4e9f5'); g.globalAlpha = 1;
    }
    for (let i = 0; i < (lite ? 8 : 16); i++) {
      const cyc = Math.floor(t * 1.2 + hash(i));
      const p = (t * 1.2 + hash(i)) % 1;
      const x = hash(i * 3 + cyc) * TW, y = hash(i * 5 + cyc) * TH;
      g.globalAlpha = 1 - p; wetRun(g, x - p * 3, y, p * 6 + 1, C.white, inPuddle); g.globalAlpha = 1;
    }
  }
}

/** Crop rectangle around a place, used by page headers. */
export function cropFor(id: string, w = 160, h = 60): [number, number, number, number] {
  const p = PLACES.find((x) => x.id === id) ?? PLACES[0];
  const x = Math.max(0, Math.min(TW - w, Math.round(p.focus[0] - w / 2)));
  const y = Math.max(0, Math.min(TH - h, Math.round(p.focus[1] - h / 2)));
  return [x, y, w, h];
}

