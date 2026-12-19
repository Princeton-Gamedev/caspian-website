/**
 * Shared foundations for the campus map: size, palette, terrain and small
 * drawing helpers. Everything is in art pixels (320×200), scaled up later.
 */
import { C } from './palette';
import { R, hash, type G } from './px';

export const TW = 320, TH = 200;
export type Weather = 'day' | 'night' | 'rain';
export type Pt = [number, number];
/** x, y, w, h in world (art-pixel) coordinates. */
export type Rect = [number, number, number, number];

/* ───────────── Palette (Princeton accents kept subtle) ───────────── */

export const ORANGE = '#e0823a';
export const ORANGE_D = '#b45f2a';
export const STONE = '#cdc3b0', STONE_D = '#a99e8a', STONE_L = '#e0d8c7';
export const NASSAU = '#bb9e7f', NASSAU_D = '#977b5f', NASSAU_L = '#d3bb9b';
export const SLATE = '#6f7389', SLATE_D = '#565a71', SLATE_L = '#8a8ea3';
export const BRICK = '#a86a5c', BRICK_D = '#87524a', BRICK_L = '#bf8473';
export const GLASS = '#a3b4c8', GLASS_L = '#c9d6e4';
export const PATH = '#d8cfbd', PATH_D = '#bdb29c';
export const TOW = '#cfc2a6';
export const BRONZE = '#7a6446', BRONZE_L = '#a08660';
// Blair: mottled grey walling with pale limestone dressings
export const BLAIR = '#a49d93', BLAIR_D = '#837c73', BLAIR_L = '#bfb8ad', TRIM = '#e2dccf';
// Chapel: pale Pennsylvania sandstone with limestone trim
export const CHAPEL = '#ddd4c1', CHAPEL_D = '#bcb19c', CHAPEL_L = '#eee8db';
// Firestone: grey Collegiate Gothic stone
export const FIRE = '#b3ada2', FIRE_D = '#948e84';
// Whig & Clio: white Greek Revival marble
export const MARBLE = '#f0ece4', MARBLE_D = '#cfc9bd';
// Boathouse: cream stucco, red-painted loggia
export const STUCCO = '#e9ddba', STUCCO_D = '#cbbb92', LOGGIA = '#9a4b3d';
// E-Quad: modernist red brick on a limestone base
export const LIME = '#d9d3c5', LIME_D = '#b8b1a2';
export const FALL = ['#8a4a2a', '#c06a34', '#e0a050'];
export const GOLDLEAF = ['#8a6a24', '#c9922f', '#efc35a'];

/* ───────────── Terrain ───────────── */

export const lakeY = (x: number) => 152 + 3 * Math.sin(x / 23) + 2 * Math.sin(x / 9 + 1);
export const farBankY = (x: number) => 191 + 2 * Math.sin(x / 17 + 2);
export const isLand = (x: number, y: number) => y < lakeY(x) || y > farBankY(x);
/** Centre line of the lakeside towpath. */
export const towY = (x: number) => Math.round(lakeY(x)) - 6;
/** Cannon Green's oval path. */
export const GREEN = { cx: 160, cy: 105, rx: 30, ry: 12 };

/* ───────────── Geometry ───────────── */

export const rectsHit = (a: Rect, b: Rect) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
export const inRect = (x: number, y: number, r: Rect) => x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3];

/* ───────────── Drawing helpers ───────────── */

export function stone(g: G, x: number, y: number, w: number, h: number, base: string, dark: string, light: string, seed = 1) {
  R(g, x - 1, y - 1, w + 2, h + 2, C.ink);
  R(g, x, y, w, h, base);
  for (let r = 2; r < h; r += 3) {
    R(g, x, y + r, w, 1, dark);
    for (let c = (r % 6 ? 1 : 4); c < w; c += 6) R(g, x + c, y + r - 2, 1, 2, dark);
  }
  for (let i = 0; i < (w * h) / 14; i++) R(g, x + hash(seed + i) * w, y + hash(seed * 3 + i) * h, 1, 1, i % 2 ? light : dark);
  R(g, x, y + h - 1, w, 1, dark);
}

export function crenels(g: G, x: number, y: number, w: number, col: string) {
  for (let c = 0; c < w; c += 4) { R(g, x + c - 1, y - 3, 4, 3, C.ink); R(g, x + c, y - 2, 2, 2, col); }
}
/** Hipped slate roof seen from the front. */
export function hipRoof(g: G, x: number, y: number, w: number, h: number, col = SLATE, dark = SLATE_D) {
  R(g, x - 2 + h, y - h - 1, w + 4 - h * 2, 1, C.ink);
  for (let i = 0; i < h; i++) {
    const inset = h - i;
    R(g, x - 2 + inset - 1, y - h + i, w + 6 - inset * 2, 1, C.ink);
    R(g, x - 2 + inset, y - h + i, w + 4 - inset * 2, 1, i > h - 3 ? dark : col);
    if (i % 2) for (let k = x + inset; k < x + w - inset; k += 3) R(g, k, y - h + i, 1, 1, dark);
  }
}
/** Slate roof slope running along a facade (ridge parallel to the wall). */
export function slateBand(g: G, x: number, y: number, w: number, h: number) {
  R(g, x - 1, y - 1, w + 2, h + 1, C.ink);
  R(g, x, y, w, h, SLATE);
  for (let r = 1; r < h; r += 2) for (let c = (r % 4 === 1 ? 0 : 2); c < w; c += 4) R(g, x + c, y + r, 2, 1, SLATE_D);
  R(g, x, y, w, 1, SLATE_L); R(g, x, y + h - 1, w, 1, SLATE_D);
}
export function ivy(g: G, x: number, y: number, w: number, h: number, seed: number) {
  for (let c = 0; c < w; c++) {
    const reach = Math.floor(hash(seed + c * 0.37) ** 1.6 * h);
    for (let r = 0; r < reach; r++) if (hash(seed + c * 7 + r * 13) > 0.32) R(g, x + c, y + h - 1 - r, 1, 1, hash(c + r * 3 + seed) > 0.6 ? C.greenDeep : C.greenD);
  }
}
export function banner(g: G, x: number, y: number) {
  R(g, x - 1, y - 1, 5, 8, C.ink);
  R(g, x, y, 3, 6, ORANGE); R(g, x, y + 2, 3, 1, C.ink); R(g, x + 1, y + 6, 1, 1, ORANGE);
}
export function bike(g: G, x: number, y: number, frame: string) {
  const wheel = (wx: number) => { R(g, wx, y - 2, 3, 1, C.ink); R(g, wx, y, 3, 1, C.ink); R(g, wx, y - 1, 1, 1, C.ink); R(g, wx + 2, y - 1, 1, 1, C.ink); };
  wheel(x); wheel(x + 5);
  R(g, x + 1, y - 2, 6, 1, frame); R(g, x + 3, y - 3, 1, 2, frame); R(g, x + 2, y - 4, 2, 1, C.ink); R(g, x + 6, y - 4, 2, 1, C.ink);
}
export function quoins(g: G, x: number, y: number, h: number, right = false) {
  for (let yy = y; yy < y + h - 1; yy += 4) { const w = (yy - y) % 8 ? 2 : 3; R(g, right ? x - w + 1 : x, yy, w, 2, TRIM); }
}
export function chimney(g: G, x: number, y: number, h: number) {
  R(g, x - 1, y - 1, 5, h + 1, C.ink); R(g, x, y, 3, h, BRICK); R(g, x, y + 2, 3, 1, BRICK_D); R(g, x + 2, y, 1, h, BRICK_D);
  R(g, x - 1, y - 2, 5, 1, C.ink);
}
/** Four-centred (Tudor) arch: flatter than a Gothic point. */
export function tudorInset(w: number, r: number) {
  const f = [0.62, 0.4, 0.26, 0.15, 0.08, 0.03];
  return r < f.length ? Math.round((w / 2) * f[r]) : 0;
}
export function tudor(g: G, x: number, y: number, w: number, h: number, col: string) {
  for (let r = 0; r < h; r++) { const inset = tudorInset(w, r); R(g, x + inset, y + r, w - inset * 2, 1, col); }
}
export function steps(g: G, x: number, y: number, w: number, n: number, light: string, dark: string) {
  for (let i = 0; i < n; i++) { R(g, x - i - 1, y + i, w + i * 2 + 2, 1, C.ink); R(g, x - i, y + i, w + i * 2, 1, i % 2 ? dark : light); }
  R(g, x - n, y + n, w + n * 2, 1, C.ink);
}
export function pinnacle(g: G, cx: number, top: number, h: number, col: string) {
  for (let i = 0; i < h; i++) { const w = 1 + 2 * Math.floor((i * 3) / h); R(g, cx - (w >> 1) - 1, top + i, w + 2, 1, C.ink); R(g, cx - (w >> 1), top + i, w, 1, col); }
  R(g, cx, top - 1, 1, 1, C.ink);
}
/** Half-width of a stone gable at row i of h rows. */
export const gableHalf = (i: number, h: number, half: number) => Math.round((i / (h - 1)) * half);
export function stoneGable(g: G, cx: number, base: number, half: number, h: number, col: string, edge: string) {
  for (let i = 0; i < h; i++) {
    const hw = gableHalf(i, h, half), y = base - h + i;
    R(g, cx - hw - 1, y, hw * 2 + 3, 1, C.ink); R(g, cx - hw, y, hw * 2 + 1, 1, col); R(g, cx - hw, y, 1, 1, edge); R(g, cx + hw, y, 1, 1, edge);
  }
  R(g, cx - 1, base - h - 2, 3, 1, C.ink); R(g, cx, base - h - 3, 1, 3, C.ink);
}
