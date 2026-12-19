/**
 * The campus architecture.
 *
 * Every landmark is a `Building`: an origin, a depth baseline, ground
 * footprints that nobody may walk into, and wall `faces`. Windows are placed
 * on a face in that face's own coordinates, so they can only exist where
 * there is wall. A window's frame, glass and lighting all come from one
 * definition (`winPixel`).
 *
 * Each building is painted into its own transparent layer. The map is drawn
 * back to front by baseline, so people walk behind buildings as well as in
 * front of them. After everything is composed, each window records which of
 * its glass pixels are actually visible, and lighting only ever touches those.
 */
import { C } from './palette';
import { E, R, make, type G } from './px';
import { clump, LEAVES } from './characters';
import {
  BLAIR, BLAIR_D, BLAIR_L, BRICK, BRICK_D, BRICK_L, BRONZE, BRONZE_L, CHAPEL, CHAPEL_D, CHAPEL_L, FALL, FIRE, FIRE_D, GLASS, GLASS_L, GOLDLEAF,
  LIME, LIME_D, LOGGIA, MARBLE, MARBLE_D, NASSAU, NASSAU_D, NASSAU_L, ORANGE, ORANGE_D, PATH_D, SLATE, SLATE_D, SLATE_L, STONE, STONE_D, STONE_L,
  STUCCO, STUCCO_D, TH, TRIM, TW, banner, bike, chimney, crenels, farBankY, gableHalf, hipRoof, inRect, isLand, ivy, lakeY, pinnacle, quoins,
  rectsHit, slateBand, stone, stoneGable, steps, towY, tudor, type Pt, type Rect, type Weather,
} from './campusBase';
import { markWalk, paintWalkways } from './walkways';
import { hash } from './px';

/* ───────────── Types ───────────── */

export interface Face {
  building: string; name: string;
  x: number; y: number; w: number; h: number; // world
  /** Optional gable above the rectangle: rows (base-h … base-1), centred on cx. */
  gable?: { cx: number; base: number; half: number; h: number };
  /** Areas of the face that windows must stay clear of (world). */
  keep: Rect[];
}
export interface Win {
  i: number; building: string; face: string;
  x: number; y: number; w: number; h: number; // world, glass area
  lx: number; ly: number; // in its face's coordinates
  pointed?: boolean; round?: boolean; stained?: boolean;
  /** Mullion columns and transom rows, in window coordinates. */
  bars?: { v?: number[]; h?: number[] };
  place?: string;
  /** Visible glass pixels after composition: flattened [x, y, c, r, …]. */
  px: number[];
  hiddenPx: number;
}
export interface Light { box: Rect; draw: (g: G, t: number, weather: Weather) => void }
export interface Building {
  id: string; label: string;
  ox: number; oy: number;
  /** Depth: anyone whose feet are above this line is behind the building. */
  base: number; order: number;
  place?: string;
  footprint: Rect[];
  faces: Face[]; windows: Win[];
  draw: (g: G, b: Building) => void;
  /** Animated details painted with the building (smoke, flags). */
  dyn?: (g: G, t: number, weather: Weather) => void;
  lights: Light[];
  layer?: HTMLCanvasElement;
  bbox: Rect;
}

export const WINDOWS: Win[] = [];
const building0 = (id: string) => BUILDINGS.find((b) => b.id === id)!;
export const BUILDINGS: Building[] = [];

/* ───────────── Windows ───────────── */

type Shape = { w: number; h: number; pointed?: boolean; round?: boolean };
/** Row inset for arched heads: equilateral Gothic point, or a semicircle. */
export function insetAt(s: Shape, r: number) {
  const half = Math.floor((s.w - 1) / 2);
  if (s.pointed) {
    const H = Math.round(s.w * 0.866);
    if (r >= H) return 0;
    return Math.min(half, Math.floor(s.w - Math.sqrt(s.w * s.w - (H - r) ** 2)));
  }
  if (s.round) {
    const rad = s.w / 2;
    if (r >= rad) return 0;
    return Math.min(half, Math.floor(rad - Math.sqrt(rad * rad - (rad - r - 0.5) ** 2)));
  }
  return 0;
}
export const inShape = (s: Shape, c: number, r: number) => { const k = insetAt(s, r); return c >= k && c < s.w - k && r >= 0 && r < s.h; };
function tracery(w: Win, c: number, r: number) {
  const H = Math.round(w.w * 0.866);
  if (c % 3 === 0 && c > 0 && c < w.w - 1 && r >= Math.min(H, w.h - 1) - 1) return true;
  if (r === Math.floor(w.h * 0.62)) return true;
  if (w.w >= 11) {
    const cx = Math.floor(w.w / 2), cy = Math.floor(H * 0.55);
    if ((r === cy && Math.abs(c - cx) <= 1) || (c === cx && Math.abs(r - cy) <= 1)) return true;
  }
  return false;
}
const STAINED = ['#f6cf6b', '#e59a9a', '#8fb3d4', '#b6a6d6', '#f6cf6b', '#a8d08d'];
export type WinMode = 'glass' | 'dark' | 'lit';
/** The colour of one glass pixel of a window, in any state. One source of truth. */
export function winPixel(w: Win, c: number, r: number, mode: WinMode): string {
  if (w.stained) {
    if (tracery(w, c, r)) return C.ink;
    return mode === 'lit' ? STAINED[(Math.floor(c / 2) + Math.floor(r / 2)) % STAINED.length] : mode === 'dark' ? '#3b4370' : GLASS;
  }
  if (w.bars?.v?.includes(c) || w.bars?.h?.includes(r)) return mode === 'lit' ? '#d89f3a' : C.ink;
  const arched = w.pointed || w.round;
  const glint = arched ? c === Math.floor(w.w / 2) && r === 1 : r === 0;
  if (mode === 'glass') return glint ? GLASS_L : GLASS;
  if (mode === 'dark') return c === Math.floor(w.w / 2) && r === (arched ? 1 : 0) ? '#56608f' : '#3b4370';
  return c === Math.floor(w.w / 2) && r === (arched ? 1 : 0) ? '#fff0b8' : '#f6cf6b';
}

/* ───────────── Building helpers ───────────── */

let ACTIVE: Building | null = null;
function def(id: string, label: string, ox: number, oy: number, base: number, order: number, opts: { place?: string; footprint: Rect[]; dyn?: Building['dyn'] }, draw: Building['draw']) {
  const b: Building = { id, label, ox, oy, base, order, place: opts.place, footprint: opts.footprint, faces: [], windows: [], draw, dyn: opts.dyn, lights: [], bbox: [0, 0, 0, 0] };
  BUILDINGS.push(b);
  return b;
}
/** A wall face, in the building's own coordinates. */
function face(b: Building, name: string, lx: number, ly: number, w: number, h: number, gable?: Face['gable']): Face {
  const f: Face = { building: b.id, name, x: b.ox + lx, y: b.oy + ly, w, h, gable, keep: [] };
  b.faces.push(f);
  return f;
}
/** Mark part of a face as off-limits to windows, in face coordinates. */
const keep = (f: Face, lx: number, ly: number, w: number, h: number) => f.keep.push([f.x + lx, f.y + ly, w, h]);
const fstone = (g: G, f: Face, base: string, dark: string, light: string, seed: number) => stone(g, f.x, f.y, f.w, f.h, base, dark, light, seed);
/** True if a world pixel lies on the face (its rectangle or its gable). */
export function onFace(f: Face, x: number, y: number) {
  if (x >= f.x && x < f.x + f.w && y >= f.y && y < f.y + f.h) return true;
  const gb = f.gable;
  if (!gb) return false;
  const i = y - (gb.base - gb.h);
  if (i < 0 || i >= gb.h) return false;
  return Math.abs(x - gb.cx) <= gableHalf(i, gb.h, gb.half);
}
/** A window on a face, positioned in the face's own coordinates. */
function win(g: G, f: Face, lx: number, ly: number, w: number, h: number, opts: Partial<Pick<Win, 'pointed' | 'round' | 'stained' | 'bars'>> = {}) {
  const b = ACTIVE!;
  const wd: Win = { i: WINDOWS.length, building: b.id, face: f.name, x: f.x + lx, y: f.y + ly, w, h, lx, ly, place: b.place, px: [], hiddenPx: 0, ...opts };
  // frame: the same shape grown by one pixel
  const fr = { w: w + 2, h: h + 2, pointed: wd.pointed, round: wd.round };
  for (let r = 0; r < fr.h; r++) for (let c = 0; c < fr.w; c++) if (inShape(fr, c, r)) R(g, wd.x - 1 + c, wd.y - 1 + r, 1, 1, C.ink);
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (inShape(wd, c, r)) R(g, wd.x + c, wd.y + r, 1, 1, winPixel(wd, c, r, 'glass'));
  WINDOWS.push(wd);
  b.windows.push(wd);
  return wd;
}
function arch(g: G, x: number, y: number, w: number, h: number, col: string, s: Partial<Shape> = { pointed: true }) {
  const sh = { w, h, ...s };
  for (let r = 0; r < h; r++) { const k = insetAt(sh, r); R(g, x + k, y + r, w - 2 * k, 1, col); }
}

/* ───────────── FitzRandolph Gate ───────────── */

/** FitzRandolph Gate (1905): four limestone piers, eagles on the centre pair,
 *  urns on the outer pair, a wrought-iron double gate with a lantern overthrow. */
const GATE = def('gate', 'FitzRandolph Gate', 136, 0, 20, 0, {
  place: 'join',
  footprint: [[135, 17, 7, 4], [146, 17, 9, 4], [166, 17, 9, 4], [178, 17, 8, 4]],
}, (g) => {
  for (const px of [147, 167]) {
    R(g, px - 1, 4, 8, 16, C.ink); R(g, px, 5, 6, 14, STONE_L);
    R(g, px + 1, 8, 4, 8, STONE); R(g, px + 1, 8, 4, 1, STONE_D);
    R(g, px - 1, 4, 8, 2, C.ink); R(g, px, 4, 6, 1, STONE);
    R(g, px + 2, 1, 2, 3, C.ink); R(g, px, 0, 2, 3, C.ink); R(g, px + 4, 0, 2, 3, C.ink); R(g, px + 1, 1, 1, 1, BRONZE_L); R(g, px + 4, 1, 1, 1, BRONZE_L);
  }
  for (const px of [136, 179]) {
    R(g, px - 1, 8, 7, 12, C.ink); R(g, px, 9, 5, 10, STONE_L); R(g, px + 1, 11, 3, 6, STONE);
    R(g, px + 1, 6, 3, 2, C.ink); R(g, px, 4, 5, 2, C.ink); R(g, px + 1, 4, 3, 1, STONE); R(g, px + 2, 3, 1, 1, C.ink);
  }
  // the centre gates stand open; the overthrow carries a lantern
  for (const x of [154, 156, 164, 166]) R(g, x, 8, 1, 11, C.ink);
  R(g, 154, 8, 3, 1, C.ink); R(g, 164, 8, 3, 1, C.ink); R(g, 154, 12, 3, 1, C.ink); R(g, 164, 12, 3, 1, C.ink);
  for (let x = 154; x < 167; x++) R(g, x, 7 - Math.round(Math.sin(((x - 154) / 12) * Math.PI) * 2), 1, 1, C.ink);
  R(g, 159, 2, 3, 4, C.ink); R(g, 160, 3, 1, 2, '#6b6358'); R(g, 160, 1, 1, 1, C.ink);
  for (const [a, b] of [[142, 146], [174, 178]]) { for (let x = a; x <= b; x += 2) R(g, x, 10, 1, 9, C.ink); R(g, a, 10, b - a + 1, 1, C.ink); }
});
GATE.lights.push({ box: [160, 3, 1, 2], draw: (g, _t, w) => { if (w !== 'day') R(g, 160, 3, 1, 2, '#fff3c0'); } });

/* ───────────── Blair Arch & Blair Hall ─────────────
 * Drawn from the staircase side: the tower with two tall turrets, clock, a
 * mullioned window bay and carved panels over a Tudor arch; Blair Hall's
 * slate-roofed wings on a raised terrace. Four layers, so people can walk up
 * the steps and *into* the arch:
 *   passage (back) → wings → tower (with the arch opening cut out) → terrace (front)
 */
const PASSAGE: { x: number; y: number; w: number; h: number } = { x: 44, y: 51, w: 11, h: 12 };

def('blair-passage', 'Blair Arch passage', 44, 51, 50, 0, { place: 'officers', footprint: [] }, (g) => {
  tudor(g, 44, 51, 11, 12, '#2f2c41');
  R(g, 45, 52, 2, 1, '#4a4562'); R(g, 52, 52, 2, 1, '#4a4562'); R(g, 47, 51, 5, 1, '#4a4562');
  tudor(g, 46, 55, 7, 8, '#cfd6c8'); R(g, 47, 59, 5, 4, '#a3cd88'); R(g, 47, 59, 5, 1, '#8fbf78');
  R(g, 44, 62, 11, 1, '#4a4562');
});

def('blair-wings', 'Blair Hall', 2, 40, 63, 1, {
  place: 'officers',
  footprint: [[1, 31, 32, 33], [66, 31, 31, 33]],
  dyn: (g, t, w) => smoke(g, t, w, [[5, 21], [70, 21]]),
}, (g, b) => {
  chimney(g, 4, 22, 9); chimney(g, 26, 23, 8); chimney(g, 69, 22, 9);
  slateBand(g, 1, 31, 33, 9); slateBand(g, 65, 31, 32, 9);
  const west = face(b, 'west wing', 0, 0, 31, 24);
  const east = face(b, 'east wing', 64, 0, 30, 24);
  fstone(g, west, BLAIR, BLAIR_D, BLAIR_L, 211);
  fstone(g, east, BLAIR, BLAIR_D, BLAIR_L, 213);
  quoins(g, 2, 40, 24); quoins(g, 95, 40, 24, true);
  // gabled dormers in the west wing roof
  for (const [k, dx] of [[1, 7], [2, 18]] as const) {
    for (let i = 0; i < 4; i++) { R(g, dx + 2 - i - 1, 28 + i, i * 2 + 3, 1, C.ink); R(g, dx + 2 - i, 28 + i, i * 2 + 1, 1, BLAIR_L); }
    R(g, dx - 2, 32, 9, 6, C.ink); R(g, dx - 1, 32, 7, 5, BLAIR);
    win(g, face(b, `dormer ${k}`, dx - 3, -8, 7, 5), 2, 1, 3, 3);
  }
  // the east wing's front-facing gable, with a two-light window
  for (let i = 0; i < 14; i++) { const hw = Math.round((i / 13) * 7); R(g, 88 - hw - 1, 26 + i, hw * 2 + 3, 1, C.ink); R(g, 88 - hw, 26 + i, hw * 2 + 1, 1, i % 3 ? BLAIR : BLAIR_D); }
  R(g, 88, 24, 1, 2, C.ink);
  const gf = face(b, 'east gable', 83, -9, 7, 8);
  win(g, gf, 1, 1, 2, 4); win(g, gf, 4, 1, 2, 4);
  // oriel bay on the east wing
  keep(east, 6, 3, 11, 14);
  R(g, 72, 43, 11, 12, C.ink); R(g, 73, 44, 9, 10, TRIM);
  R(g, 74, 55, 7, 1, C.ink); R(g, 75, 55, 5, 1, TRIM); R(g, 76, 56, 3, 1, C.ink);
  const oriel = face(b, 'oriel', 71, 4, 9, 10);
  win(g, oriel, 1, 2, 2, 5); win(g, oriel, 4, 2, 1, 5); win(g, oriel, 6, 2, 2, 5);
  // paired windows with drip moulds, two floors, and a few ground-floor lights
  for (const fx of [3, 10, 17, 24]) for (const ly of [4, 12]) {
    R(g, west.x + fx - 1, west.y + ly - 2, 7, 1, TRIM);
    win(g, west, fx, ly, 2, 4); win(g, west, fx + 3, ly, 2, 4);
  }
  for (const fx of [18, 24]) for (const ly of [4, 12]) win(g, east, fx, ly, 2, 4);
  win(g, west, 4, 18, 3, 3); win(g, west, 18, 18, 3, 3);
  win(g, east, 4, 18, 3, 3); win(g, east, 20, 18, 3, 3);
});

def('blair-tower', 'Blair Arch', 39, 13, 63, 2, {
  place: 'officers',
  footprint: [[31, 40, 36, 11], [31, 51, 13, 12], [55, 51, 12, 12]],
}, (g, b) => {
  const tower = face(b, 'tower', 0, 0, 21, 50);
  fstone(g, tower, BLAIR, BLAIR_D, BLAIR_L, 221); crenels(g, 39, 13, 21, BLAIR);
  R(g, 39, 15, 21, 1, TRIM); R(g, 39, 26, 21, 1, TRIM);
  // clock flanked by small windows
  keep(tower, 6, 4, 9, 9);
  E(g, 49, 21, 3, 3, C.ink); E(g, 49, 21, 2, 2, '#f4eedd'); R(g, 49, 19, 1, 2, C.ink); R(g, 50, 21, 1, 1, C.ink);
  win(g, tower, 2, 6, 2, 4); win(g, tower, 5, 6, 1, 4); win(g, tower, 15, 6, 1, 4); win(g, tower, 17, 6, 2, 4);
  // the mullioned window bay on its corbelled base
  keep(tower, 3, 15, 15, 14);
  R(g, 42, 28, 15, 11, C.ink); R(g, 43, 29, 13, 9, TRIM);
  const bay = face(b, 'window bay', 4, 16, 13, 9);
  for (const fx of [1, 4, 7, 10]) win(g, bay, fx, 1, 2, 7);
  R(g, 43, 39, 13, 1, C.ink); R(g, 44, 39, 11, 1, TRIM); R(g, 45, 40, 9, 1, C.ink); R(g, 46, 40, 7, 1, TRIM); R(g, 47, 41, 5, 1, C.ink);
  // carved heraldic panels
  keep(tower, 1, 29, 19, 5);
  for (const x of [41, 47, 54]) { R(g, x - 1, 42, 6, 5, C.ink); R(g, x, 43, 4, 3, TRIM); R(g, x + 1, 44, 2, 1, BLAIR_D); }
  R(g, 46, 42, 1, 1, C.ink);
  // the Tudor arch: dark ink, limestone voussoirs, ink reveal
  keep(tower, 1, 34, 19, 16);
  tudor(g, 40, 47, 19, 16, C.ink); tudor(g, 41, 48, 17, 15, TRIM); tudor(g, 43, 50, 13, 13, C.ink);
  // the two tall corner turrets
  for (const tx of [32, 59]) {
    stone(g, tx, 5, 8, 58, BLAIR, BLAIR_D, BLAIR_L, 231 + tx); crenels(g, tx, 5, 8, BLAIR);
    R(g, tx, 5, 2, 58, BLAIR_D); R(g, tx + 7, 5, 1, 58, BLAIR_L);
    quoins(g, tx + 2, 9, 53); quoins(g, tx + 6, 11, 51, true);
    R(g, tx - 1, 8, 10, 2, C.ink); R(g, tx, 8, 8, 1, TRIM);
    for (const y of [13, 30, 46]) R(g, tx, y, 8, 1, TRIM);
    for (const y of [18, 34, 51]) R(g, tx + 4, y, 1, 3, C.ink);
  }
  // open the arch: the passage layer shows through
  g.save(); g.globalCompositeOperation = 'destination-out'; tudor(g, PASSAGE.x, PASSAGE.y, PASSAGE.w, PASSAGE.h, '#000'); g.restore();
  // the lantern hangs in the mouth of the arch, in front of anyone inside
  R(g, 49, 51, 1, 1, C.ink); R(g, 48, 52, 3, 2, C.ink); R(g, 49, 52, 1, 1, C.gold);
});

def('blair-terrace', 'Blair Hall terrace', 2, 63, 77, 3, {
  place: 'officers',
  footprint: [[1, 63, 33, 14], [65, 63, 32, 14]],
}, (g) => {
  stone(g, 2, 64, 31, 12, BLAIR_D, '#6f6961', BLAIR, 201); R(g, 2, 63, 31, 1, TRIM);
  stone(g, 66, 64, 30, 12, BLAIR_D, '#6f6961', BLAIR, 203); R(g, 66, 63, 30, 1, TRIM);
  ivy(g, 2, 66, 30, 10, 205); ivy(g, 68, 66, 28, 10, 207);
});

/** The broad staircase (on the ground layer, so people can climb it). */
function blairSteps(g: G, obst: (r: Rect) => void) {
  R(g, 40, 62, 19, 1, '#cbc6bc'); markWalk(40, 62, 19, 1);
  for (let i = 0; i < 7; i++) {
    const y = 63 + i * 2, l = 41 - i, r = 58 + i;
    // solid stone cheek walls from the terrace to the treads
    R(g, 33, y, l - 33, 2, BLAIR_D); R(g, l - 3, y, 1, 2, C.ink); R(g, 33, y, 1, 2, '#6f6961');
    R(g, r + 1, y, 66 - r, 2, BLAIR_D); R(g, r + 3, y, 1, 2, C.ink); R(g, 66, y, 1, 2, '#6f6961');
    R(g, 34, y, l - 37, 1, BLAIR); R(g, r + 4, y, Math.max(0, 62 - r), 1, BLAIR);
    R(g, l, y, r - l + 1, 1, '#cbc6bc'); R(g, l, y + 1, r - l + 1, 1, '#a39d92');
    for (const rx of [l + 1, 46, 53, r - 1]) R(g, rx, y, 1, 1, '#5d5a6e');
    markWalk(l, y, r - l + 1, 2); obst([33, y, l - 33, 2]); obst([r + 1, y, 67 - r - 1, 2]);
  }
  R(g, 33, 77, 34, 1, C.ink);
  // the passage floor
  markWalk(PASSAGE.x + 2, PASSAGE.y + 2, PASSAGE.w - 4, PASSAGE.h - 2);
}

/* ───────────── Nassau Hall ─────────────
 * Seen from Cannon Green: the south front with its projecting pavilion,
 * pediment and tall round-arched Faculty Room window; Notman's cupola with
 * clock and ogee dome. The bronze tigers really guard the north steps; they
 * have been brought round so they can be seen. */
def('nassau', 'Nassau Hall', 100, 44, 77, 0, {
  place: 'about',
  footprint: [[97, 33, 127, 44]],
  dyn: (g, t, w) => smoke(g, t, w, [[116, 30], [208, 30]]),
}, (g, b) => {
  hipRoof(g, 100, 44, 120, 8);
  for (const cx of [114, 206]) { R(g, cx - 1, 31, 5, 7, C.ink); R(g, cx, 32, 3, 6, NASSAU_D); }
  const front = face(b, 'south front', 0, 0, 120, 30);
  fstone(g, front, NASSAU, NASSAU_D, NASSAU_L, 37);
  const pav = face(b, 'pavilion', 48, -2, 24, 32);
  fstone(g, pav, NASSAU_L, NASSAU, '#e6d4b8', 41);
  keep(front, 47, -2, 26, 32);
  for (let i = 0; i < 8; i++) { const hw = 12 - i * 1.5; R(g, 160 - hw - 1, 42 - i, hw * 2 + 3, 1, C.ink); R(g, 160 - hw, 42 - i, hw * 2 + 1, 1, NASSAU_L); }
  E(g, 160, 38, 2, 2, C.ink); E(g, 160, 38, 1, 1, GLASS_L);
  // cupola: square base with clock, arched belfry, ogee dome, lantern and vane
  R(g, 153, 29, 15, 7, C.ink); R(g, 154, 30, 13, 6, C.cream); R(g, 154, 34, 13, 2, C.cream2);
  R(g, 159, 30, 3, 1, C.ink); R(g, 158, 31, 1, 2, C.ink); R(g, 162, 31, 1, 2, C.ink); R(g, 159, 33, 3, 1, C.ink);
  R(g, 159, 31, 3, 2, '#f7f1e2'); R(g, 160, 31, 1, 1, C.ink); R(g, 161, 32, 1, 1, C.ink);
  R(g, 154, 22, 13, 8, C.ink); R(g, 155, 23, 11, 6, C.cream);
  for (const [ox, w] of [[156, 2], [159, 3], [163, 2]]) { R(g, ox, 24, w, 5, '#3a3550'); R(g, ox, 23, w, 1, C.cream2); }
  R(g, 153, 22, 15, 1, C.ink);
  [3, 7, 9, 11].forEach((w, i) => { R(g, 160 - (w >> 1) - 1, 18 + i, w + 2, 1, C.ink); R(g, 160 - (w >> 1), 18 + i, w, 1, i > 1 ? SLATE_D : SLATE); });
  R(g, 156, 20, 1, 1, SLATE_L); R(g, 159, 17, 3, 1, C.ink);
  R(g, 159, 15, 3, 2, C.ink); R(g, 160, 15, 1, 1, C.cream); R(g, 160, 12, 1, 3, C.ink); R(g, 159, 13, 3, 1, C.ink);
  // ivy first, so it grows around the windows rather than over them
  ivy(g, 100, 54, 16, 20, 17); ivy(g, 204, 52, 16, 22, 29); ivy(g, 132, 62, 10, 12, 31);
  // five evenly spaced bays either side of the pavilion, three floors
  for (const fx of [4, 13, 22, 31, 40, 77, 86, 95, 104, 113]) for (const ly of [4, 12, 20]) win(g, front, fx, ly, 3, 4);
  for (const fx of [2, 19]) for (const ly of [6, 14, 22]) win(g, pav, fx, ly, 3, 4);
  // the Faculty Room window in its limestone surround
  keep(pav, 9, 25, 7, 7); // the door under the Faculty Room window
  R(g, 155, 44, 11, 23, C.ink); R(g, 156, 45, 9, 22, '#e9dcc4');
  arch(g, 155, 44, 11, 3, NASSAU_L, { round: true });
  win(g, pav, 9, 4, 7, 20, { round: true, bars: { v: [3], h: [7, 14] } });
  R(g, 157, 67, 7, 7, C.ink); R(g, 158, 68, 5, 6, C.woodD); R(g, 160, 68, 1, 6, C.ink); R(g, 161, 71, 1, 1, C.gold);
  for (let i = 0; i < 3; i++) { R(g, 150 - i * 2, 74 + i, 21 + i * 4, 1, C.ink); R(g, 151 - i * 2, 74 + i, 19 + i * 4, 1, STONE_L); }
  for (const [tx, f] of [[144, 1], [176, -1]] as const) {
    R(g, tx - 3, 70, 7, 4, C.ink); R(g, tx - 2, 71, 5, 2, BRONZE);
    R(g, tx + f * 3 - 1, 68, 3, 3, C.ink); R(g, tx + f * 3, 69, 1, 1, BRONZE_L);
    R(g, tx - f * 4, 69, 1, 2, C.ink);
    R(g, tx - 4, 74, 9, 2, C.ink); R(g, tx - 3, 74, 7, 1, STONE);
  }
});

/* ───────────── University Chapel (with Firestone behind) ─────────────
 * No tower: a cruciform Gothic church. West front with octagonal pinnacled
 * turrets, the Great West Window and a deep portal; the buttressed nave runs
 * east to the south transept, whose gable faces us. Firestone Library's
 * tower rises behind, to the north. */
def('chapel', 'University Chapel', 230, 12, 77, 0, {
  footprint: [[229, 22, 91, 56]],
}, (g, b) => {
  const fire = face(b, 'Firestone tower', 40, -8, 17, 22);
  fstone(g, fire, FIRE, FIRE_D, '#cbc5ba', 301); crenels(g, 272, 4, 13, FIRE);
  for (const px of [270, 286]) { R(g, px - 1, 0, 3, 6, C.ink); R(g, px, 1, 1, 5, FIRE); }
  win(g, fire, 4, 5, 3, 10, { pointed: true }); win(g, fire, 10, 5, 3, 10, { pointed: true });
  // nave roof and wall
  slateBand(g, 263, 23, 56, 13);
  const nave = face(b, 'nave', 33, 24, 56, 38);
  fstone(g, nave, CHAPEL, CHAPEL_D, CHAPEL_L, 311);
  for (const bx of [274, 285, 312]) keep(nave, bx - 1 - nave.x, 0, 4, 38);
  keep(nave, 287 - nave.x, 0, 27, 38); // the transept stands in front
  win(g, nave, 4, 8, 5, 20, { pointed: true, bars: { v: [2] } }); win(g, nave, 15, 8, 5, 20, { pointed: true, bars: { v: [2] } });
  win(g, nave, 52, 8, 3, 20, { pointed: true });
  for (const bx of [274, 285, 312]) { R(g, bx - 1, 37, 4, 37, C.ink); R(g, bx, 38, 2, 36, CHAPEL_L); R(g, bx, 38, 1, 36, CHAPEL); pinnacle(g, bx + 1, 31, 6, CHAPEL_L); }
  // south transept, gable towards us
  const tr = face(b, 'south transept', 59, 18, 23, 44, { cx: 300, base: 30, half: 12, h: 15 });
  fstone(g, tr, CHAPEL, CHAPEL_D, CHAPEL_L, 321);
  stoneGable(g, 300, 30, 12, 15, CHAPEL, CHAPEL_L);
  keep(tr, 7, 30, 9, 14);
  win(g, tr, 4, -9, 15, 27, { pointed: true, stained: true });
  arch(g, 296, 60, 9, 14, C.ink); arch(g, 297, 61, 7, 13, C.woodD); R(g, 300, 64, 1, 10, C.ink);
  for (const px of [288, 312]) { R(g, px - 1, 22, 3, 52, C.ink); R(g, px, 23, 1, 51, CHAPEL_L); pinnacle(g, px, 15, 7, CHAPEL_L); }
  // west front
  const west = face(b, 'west front', 6, 16, 23, 46, { cx: 247, base: 29, half: 12, h: 18 });
  fstone(g, west, CHAPEL, CHAPEL_D, CHAPEL_L, 331);
  stoneGable(g, 247, 29, 12, 18, CHAPEL, CHAPEL_L);
  keep(west, 1, 16, 21, 3); keep(west, 3, 21, 17, 25);
  win(g, west, 4, -13, 15, 28, { pointed: true, stained: true });
  R(g, 237, 44, 21, 3, C.ink); R(g, 237, 45, 21, 1, CHAPEL_L); for (let x = 238; x < 258; x += 2) R(g, x, 44, 1, 1, CHAPEL_L);
  arch(g, 239, 49, 17, 25, C.ink); arch(g, 240, 50, 15, 24, CHAPEL_L); arch(g, 242, 52, 11, 22, C.ink); arch(g, 243, 53, 9, 9, CHAPEL_D);
  R(g, 245, 58, 5, 1, CHAPEL_L); R(g, 247, 56, 1, 2, CHAPEL_L);
  R(g, 243, 62, 9, 1, C.ink); R(g, 243, 63, 9, 11, C.woodD); R(g, 247, 63, 1, 11, CHAPEL_L); R(g, 245, 68, 1, 1, C.gold); R(g, 249, 68, 1, 1, C.gold);
  steps(g, 238, 74, 19, 3, STONE_L, STONE_D);
  // octagonal corner turrets with crocketed pinnacles
  for (const tx of [230, 258]) {
    stone(g, tx, 12, 7, 62, CHAPEL, CHAPEL_D, CHAPEL_L, 341 + tx);
    R(g, tx, 12, 2, 62, CHAPEL_D); R(g, tx + 6, 12, 1, 62, CHAPEL_L);
    for (const y of [28, 47]) R(g, tx, y, 7, 1, CHAPEL_L);
    for (const y of [18, 34, 53]) R(g, tx + 3, y, 1, 4, C.ink);
    pinnacle(g, tx + 3, 2, 10, CHAPEL_L);
    for (let y = 4; y < 11; y += 2) { R(g, tx + 1, y, 1, 1, C.ink); R(g, tx + 5, y, 1, 1, C.ink); }
  }
});

/* ───────────── Cannon Green: kiosk, tent, Whig & Clio ───────────── */

def('kiosk', 'Posting kiosk', 23, 91, 120, 0, { place: 'contact', footprint: [[22, 116, 13, 5], [35, 115, 10, 5]] }, (g) => {
  R(g, 23, 98, 11, 22, C.ink); R(g, 24, 99, 9, 21, C.cream2);
  R(g, 25, 101, 3, 4, C.rose); R(g, 29, 100, 3, 5, C.white); R(g, 25, 106, 4, 3, C.sky); R(g, 30, 106, 3, 4, ORANGE);
  R(g, 25, 110, 3, 3, C.lav); R(g, 29, 111, 3, 3, C.white); R(g, 26, 115, 5, 3, C.green);
  E(g, 28, 97, 7, 2, C.ink); E(g, 28, 96, 6, 1, C.greenD); R(g, 28, 92, 1, 3, C.ink); R(g, 27, 91, 3, 1, C.ink);
  R(g, 36, 108, 8, 10, C.ink); R(g, 37, 109, 6, 6, C.blueD); R(g, 37, 109, 6, 1, C.blue); R(g, 38, 111, 4, 1, C.ink); R(g, 39, 115, 2, 4, C.ink);
});

/** A small event tent inside the oval, clear of the path. */
export const TENT = { cx: 175, top: 95, poleL: 168, poleR: 182, bottom: 108 };
def('tent', 'Event tent', 167, 95, 108, 0, { place: 'events', footprint: [[167, 100, 16, 9]] }, (g) => {
  const { cx, top } = TENT;
  for (let i = 0; i < 6; i++) {
    const hw = 2 + Math.round(i * 1.1), y = top + i;
    R(g, cx - hw - 1, y, hw * 2 + 3, 1, C.ink);
    for (let k = -hw; k <= hw; k++) R(g, cx + k, y, 1, 1, Math.floor((k + 21) / 3) % 2 ? C.cream : k === 0 ? ORANGE : C.lav);
  }
  R(g, TENT.poleL, top + 6, 1, 8, C.ink); R(g, TENT.poleR, top + 6, 1, 8, C.ink); R(g, TENT.poleL + 1, top + 6, 13, 1, C.ink);
  R(g, 171, 104, 9, 3, C.woodD); R(g, 171, 103, 9, 1, C.wood);
});

/** Whig and Clio Halls: twin white marble temples with six-column Ionic porticoes. */
function temple(id: string, label: string, x: number) {
  def(id, label, x, 89, 121, 0, { footprint: [[x - 3, 99, 38, 22]] }, (g) => {
    const cx = x + 15;
    for (let i = 0; i < 9; i++) {
      const hw = Math.round((i / 8) * 16);
      R(g, cx - hw - 1, 89 + i, hw * 2 + 3, 1, C.ink); R(g, cx - hw, 89 + i, hw * 2 + 1, 1, MARBLE);
      if (hw > 3 && i < 8) R(g, cx - hw + 3, 89 + i, hw * 2 - 5, 1, MARBLE_D);
    }
    R(g, x - 1, 98, 33, 4, C.ink); R(g, x, 98, 31, 3, MARBLE); R(g, x, 100, 31, 1, MARBLE_D);
    R(g, x - 1, 101, 1, 16, C.ink); R(g, x + 31, 101, 1, 16, C.ink);
    R(g, x, 102, 31, 15, '#b9b2a4'); R(g, x + 13, 106, 5, 11, '#6b6358'); R(g, x + 13, 105, 5, 1, C.ink);
    for (let k = 0; k < 6; k++) {
      const c = x + 2 + k * 5;
      R(g, c - 1, 101, 4, 1, MARBLE); R(g, c - 1, 101, 1, 1, MARBLE_D); R(g, c + 2, 101, 1, 1, MARBLE_D);
      R(g, c, 102, 2, 15, MARBLE); R(g, c + 1, 102, 1, 15, MARBLE_D);
    }
    steps(g, x, 117, 31, 3, MARBLE, MARBLE_D);
  });
}
temple('whig', 'Whig Hall', 87);
temple('clio', 'Clio Hall', 201);

/* ───────────── Engineering Quadrangle ─────────────
 * Flat roof, four storeys of red brick with punched windows on a limestone
 * base, and a limestone entrance block with a thin canopy over a glass lobby. */
def('equad', 'Engineering Quad', 244, 90, 129, 0, {
  place: 'projects',
  footprint: [[242, 83, 78, 46]],
}, (g, b) => {
  R(g, 289, 82, 14, 5, C.ink); R(g, 290, 83, 12, 4, '#a8a49a');
  R(g, 243, 86, 77, 4, C.ink); R(g, 244, 87, 76, 2, '#b4b0a6'); R(g, 244, 87, 76, 1, '#d2cec4');
  const upper = face(b, 'brick storeys', 0, 0, 76, 26);
  const base = face(b, 'limestone base', 0, 26, 76, 10);
  fstone(g, upper, BRICK, BRICK_D, BRICK_L, 401);
  fstone(g, base, LIME, LIME_D, '#e8e3d8', 403);
  const entrance: Rect = [257, 106, 31, 21];
  upper.keep.push(entrance); base.keep.push(entrance);
  for (const ly of [2, 10, 18]) for (let fx = 3; fx < 72; fx += 6) {
    const frame: Rect = [upper.x + fx - 1, upper.y + ly - 1, 5, 7];
    if (rectsHit(frame, entrance)) continue;
    R(g, frame[0], frame[1] - 1, 5, 9, LIME);
    win(g, upper, fx, ly, 3, 5);
  }
  for (const fx of [3, 8, 49, 55, 61, 67]) win(g, base, fx, 3, 4, 3);
  // entrance block, lobby glass, canopy
  stone(g, 258, 107, 29, 19, LIME, LIME_D, '#e8e3d8', 407);
  R(g, 261, 112, 23, 14, C.ink); R(g, 262, 113, 21, 12, '#34405a');
  for (let x = 266; x < 283; x += 4) R(g, x, 113, 1, 12, C.ink);
  R(g, 263, 114, 3, 3, ORANGE); R(g, 264, 115, 1, 1, '#c25b8a'); R(g, 268, 116, 2, 2, '#c25b8a');
  R(g, 279, 115, 3, 1, '#5fae7a'); R(g, 279, 116, 1, 2, '#5fae7a');
  R(g, 273, 118, 5, 4, C.ink); R(g, 274, 119, 3, 2, C.sky); R(g, 274, 122, 3, 3, C.woodD);
  R(g, 256, 109, 33, 3, C.ink); R(g, 257, 110, 31, 1, '#efebe2');
  steps(g, 260, 126, 25, 2, LIME, LIME_D);
});

building0('equad').lights.push(
  // warm light spilling from the lobby onto the steps, and the arcade screen inside flickering
  { box: [257, 123, 31, 8], draw: (g, _t, w) => { g.globalAlpha = w === 'night' ? 0.3 : 0.15; E(g, 272, 127, 15, 4, C.gold); g.globalAlpha = 1; } },
  { box: [274, 119, 3, 2], draw: (g, t) => { if (Math.floor(t * 4) % 7 !== 0) R(g, 274, 119, 3, 2, Math.floor(t) % 2 ? C.sky : '#d7e5f0'); } },
);

/* ───────────── Boathouse ─────────────
 * Cream stucco, low hipped roofs, a square crenellated tower with a flagpole
 * right of centre, pointed boat bays below a red-painted upper loggia. */
def('boathouse', 'Boathouse', 122, 116, 154, 0, {
  footprint: [[120, 124, 80, 31]],
  dyn: (g, t) => { if (Math.sin(t * 1.7) > 0.3) R(g, 181, 113, 1, 1, ORANGE_D); },
}, (g, b) => {
  hipRoof(g, 122, 141, 14, 4, SLATE, SLATE_D);
  const pav = face(b, 'pavilion', 0, 25, 14, 9);
  fstone(g, pav, STUCCO, STUCCO_D, '#f4ead0', 501);
  win(g, pav, 3, 3, 2, 3); win(g, pav, 8, 3, 2, 3);
  hipRoof(g, 138, 132, 58, 6, SLATE, SLATE_D);
  const main = face(b, 'main range', 16, 16, 58, 19);
  fstone(g, main, STUCCO, STUCCO_D, '#f4ead0', 503);
  keep(main, 0, 1, 34, 6); keep(main, 0, 8, 58, 11);
  R(g, 138, 133, 34, 6, C.ink); R(g, 139, 134, 32, 4, LOGGIA);
  for (let x = 140; x < 170; x += 4) R(g, x, 135, 2, 2, '#e6d4a8');
  win(g, main, 50, 2, 2, 3); win(g, main, 54, 2, 2, 3);
  for (const bx of [140, 146, 152, 158, 164, 188]) { arch(g, bx - 1, 141, 7, 10, C.ink); arch(g, bx, 142, 5, 9, '#3a3550'); }
  const tower = face(b, 'tower', 50, 0, 14, 35);
  fstone(g, tower, STUCCO, STUCCO_D, '#f4ead0', 507); crenels(g, 172, 116, 14, STUCCO);
  win(g, tower, 5, 5, 3, 4); win(g, tower, 5, 13, 3, 4);
  arch(g, 174, 140, 9, 11, C.ink); arch(g, 175, 141, 7, 10, '#3a3550');
  R(g, 179, 106, 1, 8, C.ink); banner(g, 180, 107);
  R(g, 134, 151, 66, 3, C.ink); R(g, 135, 151, 64, 2, C.wood);
  for (const x of [140, 162, 186]) R(g, x, 154, 2, 4, C.woodD);
});

/* ───────────── Lamps, trees and ground props ───────────── */

export interface Lamp { x: number; y: number; banner?: 1 | -1 }
export const LAMPS: Lamp[] = [
  { x: 26, y: 77 }, { x: 70, y: 77 }, { x: 98, y: 77, banner: 1 }, { x: 222, y: 77, banner: -1 }, { x: 300, y: 77 },
  { x: 124, y: 94 }, { x: 196, y: 94 }, { x: 130, y: 118 }, { x: 190, y: 118 },
  ...[40, 104, 214, 290].map((x) => ({ x, y: towY(x) - 3 })),
];
export function drawLamp(g: G, l: Lamp) {
  R(g, l.x, l.y - 9, 1, 9, C.ink); R(g, l.x - 1, l.y - 12, 3, 3, C.ink); R(g, l.x, l.y - 11, 1, 1, '#e9d9a0');
  if (l.banner) { R(g, l.x + (l.banner > 0 ? 1 : -1), l.y - 8, l.banner > 0 ? 2 : 1, 1, C.ink); banner(g, l.banner > 0 ? l.x + 2 : l.x - 4, l.y - 8); }
}
export const lampFoot = (l: Lamp): Rect => [l.x, l.y - 1, 1, 2];

export interface Tree { x: number; y: number; r: number; fall: 0 | 1 | 2 }
export const TREES: Tree[] = [
  { x: 8, y: 100, r: 6, fall: 1 }, { x: 64, y: 98, r: 6, fall: 0 }, { x: 102, y: 134, r: 5, fall: 2 },
  { x: 214, y: 134, r: 7, fall: 1 }, { x: 14, y: 130, r: 7, fall: 2 }, { x: 44, y: 136, r: 6, fall: 0 },
  { x: 78, y: 130, r: 6, fall: 1 }, { x: 228, y: 140, r: 6, fall: 0 }, { x: 304, y: 138, r: 7, fall: 2 },
  { x: 284, y: 137, r: 5, fall: 0 },
];
export const TREE_TONES = [LEAVES, FALL, GOLDLEAF];
export const treeFoot = (t: Tree): Rect => [t.x - 1, t.y + 2, 3, 3];

/* ───────────── Footprints & obstacles ───────────── */

/** 1 wherever nobody may stand: building footprints, trunks, lamp posts, props. */
export const OBST = new Uint8Array(TW * TH);
export const GROUND_PROPS: { name: string; r: Rect }[] = [];
function markObst(r: Rect) {
  for (let y = Math.max(0, Math.floor(r[1])); y < Math.min(TH, r[1] + r[3]); y++)
    for (let x = Math.max(0, Math.floor(r[0])); x < Math.min(TW, r[0] + r[2]); x++) OBST[y * TW + x] = 1;
}
export const blocked = (x: number, y: number) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < TW && y < TH && OBST[y * TW + x] === 1; };
/** Does a box of the given half-width at these feet hit anything solid? */
export function feetBlocked(x: number, y: number, halfW: number) {
  for (let dx = -halfW; dx <= halfW; dx++) for (const dy of [0, -1]) if (blocked(x + dx, y + dy)) return true;
  return false;
}

/* ───────────── Composition ───────────── */

let GROUND: HTMLCanvasElement | null = null;
let COMPOSITE: HTMLCanvasElement | null = null;

function smoke(g: G, t: number, weather: Weather, at: Pt[]) {
  for (const [cx, cy] of at) for (let i = 0; i < 3; i++) {
    const p = (t * 0.3 + i / 3 + cx * 0.01) % 1;
    g.globalAlpha = (1 - p) * (weather === 'rain' ? 0.55 : 0.8);
    E(g, cx + Math.sin(p * 5 + i) * 2 + p * 5, cy - p * 12, 1 + Math.round(p * 2), 1, weather === 'night' ? '#8f92b0' : C.white);
    g.globalAlpha = 1;
  }
}

function groundProp(name: string, r: Rect) { GROUND_PROPS.push({ name, r }); markObst(r); }

function paintGround(g: G) {
  /* grass, lake, far bank */
  for (let y = 0; y < TH; y++)
    for (let x = 0; x < TW; x++) {
      if (y > lakeY(x) && y <= farBankY(x)) {
        const d = y - lakeY(x), d2 = farBankY(x) - y;
        R(g, x, y, 1, 1, d < 2 || d2 < 2 ? '#b9d3e6' : d < 7 && (x + y) % 2 ? '#9dbfdc' : d < 14 ? C.blue : (x + y) % 3 === 0 ? C.blue : '#7a9fc4');
      } else if (y > farBankY(x)) {
        R(g, x, y, 1, 1, hash(x * 13 + y) > 0.8 ? C.greenDeep : C.greenD);
      } else {
        const stripe = Math.floor(y / 4) % 2 === 0;
        R(g, x, y, 1, 1, hash(x * 31 + y) > 0.95 ? C.greenD : stripe ? '#a3cd88' : C.green);
      }
    }
  for (let x = 0; x < TW; x++) { const y = Math.round(lakeY(x)); R(g, x, y - 1, 1, 1, C.greenDeep); if (hash(x) > 0.85) R(g, x, y - 1, 2, 1, STONE_D); }
  for (let i = 0; i < 26; i++) clump(g, i * 13 + hash(i) * 6, 196 + hash(i + 2) * 3, 5 + Math.round(hash(i + 5) * 2), TREE_TONES[i % 3], i * 7 + 2);
  // the lake itself is out of bounds
  for (let x = 0; x < TW; x++) markObst([x, Math.round(lakeY(x)), 1, TH]);

  /* Nassau Street, sidewalk, iron fence */
  R(g, 0, 0, TW, 9, '#8d8ea6');
  for (let x = 4; x < TW; x += 12) R(g, x, 4, 6, 1, C.cream2);
  R(g, 0, 9, TW, 4, '#cfc6b4'); R(g, 0, 9, TW, 1, '#b9ae98');
  for (let x = 0; x < TW; x += 9) R(g, x, 10, 1, 3, '#b9ae98');
  R(g, 0, 13, 141, 1, C.ink); R(g, 0, 16, 141, 1, C.ink); R(g, 180, 13, 140, 1, C.ink); R(g, 180, 16, 140, 1, C.ink);
  for (let x = 0; x < TW; x += 2) { if (x > 140 && x < 180) continue; R(g, x, 13, 1, 4, C.ink); }
  for (const px of [10, 50, 90, 124, 196, 230, 270, 310]) { R(g, px - 2, 10, 5, 8, C.ink); R(g, px - 1, 11, 3, 6, STONE); R(g, px - 2, 9, 5, 1, C.ink); }
  groundProp('Railings (west)', [0, 9, 141, 9]); groundProp('Railings (east)', [180, 9, 140, 9]);

  /* paths, steps */
  paintWalkways(g);
  blairSteps(g, (r) => markObst(r));
  // the gate opening itself is walkable
  markWalk(154, 13, 13, 8);

  /* Cannon Green: the buried Big Cannon and two benches */
  E(g, 160, 106, 7, 3, PATH_D); E(g, 160, 106, 6, 2, '#cfc6b3');
  R(g, 158, 99, 5, 9, C.ink); R(g, 159, 100, 3, 7, '#3a3550'); R(g, 159, 100, 1, 7, '#5d577e');
  R(g, 158, 103, 5, 1, C.ink); R(g, 159, 97, 3, 2, C.ink); R(g, 160, 96, 1, 1, C.ink);
  groundProp('Big Cannon', [152, 101, 17, 9]);
  for (const [bx, by] of [[140, 100], [144, 106]] as const) {
    R(g, bx, by, 8, 1, C.ink); R(g, bx, by - 1, 8, 1, C.wood); R(g, bx, by + 1, 1, 2, C.ink); R(g, bx + 7, by + 1, 1, 2, C.ink);
    groundProp('Bench', [bx, by - 1, 8, 4]);
  }
  /* parked bikes */
  for (const bx of [52, 61]) bike(g, bx, 124, [C.blueD, ORANGE_D][(bx / 9) % 2 | 0]);
  R(g, 51, 125, 20, 1, C.inkSoft);
  groundProp('Bike rack', [50, 119, 22, 7]);
  for (const bx of [296, 306]) bike(g, bx, 133, [ORANGE_D, C.blueD][(bx / 10) % 2]);
  groundProp('Bike rack', [295, 128, 19, 6]);

  /* fallen leaves, on the ground only */
  for (let i = 0; i < 260; i++) {
    const x = hash(i * 4.1) * TW, y = 18 + hash(i * 9.3) * 132;
    if (y < lakeY(x) - 2) R(g, x, y, 1, 1, [FALL[1], FALL[2], GOLDLEAF[1], FALL[0]][i % 4]);
  }
  for (const t of TREES) for (let i = 0; i < 10; i++) R(g, t.x - 8 + hash(t.x + i) * 16, t.y + 2 + hash(t.y + i) * 5, 1, 1, TREE_TONES[t.fall][1 + (i % 2)]);
}

function alphaBBox(c: HTMLCanvasElement): Rect {
  const d = c.getContext('2d')!.getImageData(0, 0, TW, TH).data;
  let x0 = TW, y0 = TH, x1 = -1, y1 = -1;
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) if (d[(y * TW + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? [0, 0, 0, 0] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}
const hex = (d: Uint8ClampedArray, i: number) => '#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');

export const byDepth = (a: { base: number; order: number }, b: { base: number; order: number }) => a.base - b.base || a.order - b.order;

/** Builds the ground, every building layer, and each window's visible pixels. Runs once. */
export function buildCampus() {
  if (COMPOSITE) return;
  WINDOWS.length = 0;
  GROUND = make(TW, TH, paintGround);
  for (const b of BUILDINGS) {
    b.windows.length = 0; b.faces.length = 0;
    ACTIVE = b;
    b.layer = make(TW, TH, (g) => b.draw(g, b));
    ACTIVE = null;
    b.bbox = alphaBBox(b.layer);
    for (const r of b.footprint) markObst(r);
  }
  for (const l of LAMPS) markObst(lampFoot(l));
  for (const t of TREES) markObst(treeFoot(t));
  // compose back to front, exactly as the map is drawn
  COMPOSITE = make(TW, TH, (g) => {
    g.drawImage(GROUND!, 0, 0);
    for (const b of [...BUILDINGS].sort(byDepth)) g.drawImage(b.layer!, 0, 0);
  });
  // which glass pixels are really visible?
  const d = COMPOSITE.getContext('2d')!.getImageData(0, 0, TW, TH).data;
  for (const w of WINDOWS) {
    w.px = []; w.hiddenPx = 0;
    for (let r = 0; r < w.h; r++) for (let c = 0; c < w.w; c++) {
      if (!inShape(w, c, r)) continue;
      const x = w.x + c, y = w.y + r;
      if (hex(d, (y * TW + x) * 4) === winPixel(w, c, r, 'glass')) w.px.push(x, y, c, r);
      else w.hiddenPx++;
    }
  }
}
export const groundLayer = () => { buildCampus(); return GROUND!; };
export const compositeLayer = () => { buildCampus(); return COMPOSITE!; };
export const building = (id: string) => BUILDINGS.find((b) => b.id === id)!;

const WIN_CACHE = new Map<string, HTMLCanvasElement>();
/** Paints one window's visible glass in the given state (cached per window and state). */
export function paintWindow(g: G, w: Win, mode: WinMode) {
  const key = `${w.i}:${mode}`;
  let c = WIN_CACHE.get(key);
  if (!c) {
    c = make(w.w, w.h, (cg) => { for (let k = 0; k < w.px.length; k += 4) R(cg, w.px[k + 2], w.px[k + 3], 1, 1, winPixel(w, w.px[k + 2], w.px[k + 3], mode)); });
    WIN_CACHE.set(key, c);
  }
  g.drawImage(c, w.x, w.y);
}

/* ───────────── Validation (used by tests and the debug view) ───────────── */

export interface Issue { kind: string; where: string; detail: string }
export function validateArchitecture(): Issue[] {
  buildCampus();
  const out: Issue[] = [];
  for (const w of WINDOWS) {
    const b = building(w.building);
    const f = b.faces.find((x) => x.name === w.face)!;
    const name = `${b.label} · ${w.face} · window ${w.i}`;
    // the frame must sit entirely on its wall
    const fr = { w: w.w + 2, h: w.h + 2, pointed: w.pointed, round: w.round };
    let off = 0;
    for (let r = 0; r < fr.h; r++) for (let c = 0; c < fr.w; c++) if (inShape(fr, c, r) && !onFace(f, w.x - 1 + c, w.y - 1 + r)) off++;
    if (off) out.push({ kind: 'window-off-wall', where: name, detail: `${off} frame pixels are off the wall` });
    // glass must stay clear of doors, panels, other features
    for (const k of f.keep) if (rectsHit([w.x, w.y, w.w, w.h], k)) out.push({ kind: 'window-on-feature', where: name, detail: `overlaps keep-out ${k.join(',')}` });
    // no two windows share glass
    for (const o of WINDOWS) if (o.i > w.i && rectsHit([w.x, w.y, w.w, w.h], [o.x, o.y, o.w, o.h])) out.push({ kind: 'window-overlap', where: name, detail: `overlaps window ${o.i}` });
    // every glass pixel must be visible in the finished picture
    if (w.hiddenPx) out.push({ kind: 'window-occluded', where: name, detail: `${w.hiddenPx} glass pixels are covered by something drawn later` });
  }
  return out;
}
export { inRect, isLand };
