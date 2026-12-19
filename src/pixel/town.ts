/**
 * The campus map: a condensed, rainy-afternoon Princeton, drawn in code at
 * 320×200 art pixels and scaled up with hard edges.
 *
 *   Nassau Street & FitzRandolph Gate .............. top
 *   Blair Arch · Nassau Hall · Chapel (Firestone) .. north campus
 *   kiosk · Whig · Cannon Green · Clio · E-Quad ..... the middle
 *   boathouse and Lake Carnegie ..................... bottom
 *
 * Architecture lives in campus.ts (one layer per building, windows on wall
 * faces) and paths in walkways.ts (painted paths + the network people use).
 * This file holds the living state and draws each frame back to front:
 * buildings, lamps, trees, people and animals are sorted by where their feet
 * (or footings) meet the ground.
 */
import { C } from './palette';
import { E, R, canvas, hash, type G } from './px';
import { clump } from './characters';
import { GREEN, ORANGE, ORANGE_D, TH, TW, isLand, lakeY, type Pt, type Rect, type Weather } from './campusBase';
import {
  BUILDINGS, LAMPS, TENT, TREES, TREE_TONES, WINDOWS, buildCampus, compositeLayer, drawLamp, feetBlocked, groundLayer,
  paintWindow, validateArchitecture, type Building, type Issue, type Lamp, type Tree,
} from './campus';
import { EDGES, NEIGHBOURS, NODES, PED, covered, edgeLen, walkable } from './walkways';

export { TW, TH, type Weather };
export { isLand, lakeY };

/* ───────────── Places (the site's sections) ───────────── */

export interface Place {
  id: string;
  path: string;
  name: string;
  landmark: string;
  rect: Rect;
  focus: [number, number];
  label: [number, number];
}
export const PLACES: Place[] = [
  { id: 'join', path: '/join', name: 'Join Us', landmark: 'FitzRandolph Gate', rect: [134, 0, 52, 25], focus: [160, 12], label: [122, 22] },
  { id: 'about', path: '/about', name: 'About Us', landmark: 'Nassau Hall', rect: [100, 26, 120, 52], focus: [160, 52], label: [160, 84] },
  { id: 'officers', path: '/officers', name: 'Officers', landmark: 'Blair Arch', rect: [2, 2, 94, 75], focus: [49, 46], label: [49, 84] },
  { id: 'events', path: '/events', name: 'Events', landmark: 'Cannon Green', rect: [124, 88, 74, 30], focus: [160, 105], label: [144, 119] },
  { id: 'contact', path: '/contact', name: 'Contact', landmark: 'Campus kiosk', rect: [16, 86, 34, 36], focus: [32, 106], label: [32, 127] },
  { id: 'projects', path: '/projects', name: 'Projects', landmark: 'Engineering Quad', rect: [242, 82, 77, 50], focus: [280, 108], label: [280, 136] },
];

/* ───────────── Terrain bits used per frame ───────────── */

export const PUDDLES: [number, number, number][] = [[30, 79, 4], [124, 80, 3], [214, 79, 5], [140, 123, 3], [300, 79, 3], [64, 144, 4], [250, 147, 3]];
const inPuddle = (x: number, y: number) => PUDDLES.find(([px, py, r]) => ((x - px) / r) ** 2 + ((y - py) / 1.6) ** 2 < 1);
const WATER = new Uint8Array(TW * TH);
const WATER_COLORS = new Set(['#b9d3e6', '#9dbfdc', '#8fb3d4', '#7a9fc4']);
const wet = (x: number, y: number) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < TW && y < TH && WATER[y * TW + x] === 1; };
function wetRun(g: G, x: number, y: number, w: number, col: string, also?: (x: number, y: number) => unknown) {
  x = Math.round(x); y = Math.round(y);
  for (let k = 0; k < Math.max(1, Math.round(w)); k++) if (wet(x + k, y) || also?.(x + k, y)) R(g, x + k, y, 1, 1, col);
}
let READY = false;
function ready() {
  if (READY) return;
  buildCampus();
  // water effects may only land on open water that nothing stands in front of
  const d = compositeLayer().getContext('2d')!.getImageData(0, 0, TW, TH).data;
  for (let i = 0; i < TW * TH; i++) {
    const x = i % TW, y = (i / TW) | 0, k = i * 4;
    const h = '#' + [d[k], d[k + 1], d[k + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
    WATER[i] = !isLand(x, y) && WATER_COLORS.has(h) ? 1 : 0;
  }
  READY = true;
}

/* ───────────── Living state ───────────── */

type Pt2 = { x: number; y: number };
const OVAL: Pt[] = Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI * 2; return [GREEN.cx + Math.cos(a) * GREEN.rx, GREEN.cy + Math.sin(a) * GREEN.ry] as Pt; });
function polyLen(p: Pt[]) { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; }
function along(p: Pt[], s: number): Pt2 & { dx: number } {
  for (let i = 1; i < p.length; i++) {
    const seg = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (s <= seg || i === p.length - 1) {
      const k = seg ? Math.min(1, s / seg) : 0;
      return { x: p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, y: p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k, dx: p[i][0] - p[i - 1][0] };
    }
    s -= seg;
  }
  return { x: p[0][0], y: p[0][1], dx: 1 };
}

interface Look { coat: string; umb: string; hair: string }
export interface Walker {
  look: Look;
  at: string; to: string; prev: string | null;
  s: number; len: number; v: number;
  wait: number; hidden: boolean; alpha: number;
  twirl: number; face: 1 | -1;
}
const LOOKS: Look[] = [
  { coat: C.blueD, umb: C.lav, hair: '#3b2a2a' }, { coat: C.inkSoft, umb: ORANGE, hair: '#c9922f' },
  { coat: C.greenDeep, umb: C.blue, hair: '#6e4a35' }, { coat: C.roseD, umb: C.cream, hair: '#2b2840' },
  { coat: C.lavDeep, umb: C.rose, hair: '#e8e0d0' }, { coat: C.woodD, umb: C.green, hair: '#3b2a2a' },
  { coat: '#4d6a8a', umb: C.gold, hair: '#6e4a35' },
];
/** Where everyone starts: on an edge of the network, never on a portal. */
const STARTS: [string, string, number][] = [
  ['mainKiosk', 'mainBlair', 0.4], ['mainChapel', 'mainMid', 0.3], ['towW60', 'towW64', 0], ['blairTop', 'mainBlair', 0.2],
  ['northChapel', 'mainChapel', 0.35], ['greenS', 'boatE', 0.5], ['mainEQ', 'eqTurn', 0.6],
];
function walker(i: number): Walker {
  const [at, to, k] = STARTS[i];
  const len = edgeLen(at, to);
  return { look: LOOKS[i], at, to, prev: null, s: len * k, len, v: 5 + hash(i * 3.7) * 4, wait: 0, hidden: false, alpha: 1, twirl: 0, face: NODES[to].x >= NODES[at].x ? 1 : -1 };
}

interface Squirrel { state: 'gone' | 'run' | 'stand'; t: number; from: Pt; to: Pt; next: number }
export const TOWN = {
  lit: new Map<number, boolean>(),
  ripples: [] as { x: number; y: number; t: number; big: boolean }[],
  students: LOOKS.map((_, i) => walker(i)),
  tiger: { s: 20, v: 5, state: 'walk' as 'walk' | 'sit' | 'pet', t: 0, hearts: 0 },
  squirrel: { state: 'gone', t: 0, from: [0, 0], to: [0, 0], next: 8 } as Squirrel,
  shell: { x: -999, next: 14 },
  clock: 0,
};

export function isLit(i: number, weather: Weather) {
  const o = TOWN.lit.get(i);
  if (o !== undefined) return o;
  const w = WINDOWS[i];
  if (w?.stained) return weather !== 'day';
  if (weather === 'day') return hash(i * 5.7) > 0.86;
  return hash(i * 3.3) > 0.2;
}

/* ───────────── Movement ───────────── */

function pickNext(at: string, prev: string | null) {
  const opts = NEIGHBOURS[at].filter((n) => n !== prev);
  const from = opts.length ? opts : NEIGHBOURS[at];
  return from[Math.floor(Math.random() * from.length)];
}
function arrive(st: Walker) {
  st.prev = st.at; st.at = st.to; st.s = 0;
  const n = NODES[st.at];
  st.to = pickNext(st.at, st.prev);
  st.len = edgeLen(st.at, st.to);
  if (n.portal) { st.hidden = true; st.wait = 5 + Math.random() * 10; }
  else if (n.pause) st.wait = n.pause * (0.7 + Math.random() * 0.6);
}
export function studentPos(st: Walker): Pt2 & { dx: number } {
  const a = NODES[st.at], b = NODES[st.to];
  const k = st.len ? Math.min(1, st.s / st.len) : 0;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: b.x - a.x };
}
const onBlairSteps = (p: Pt2) => p.x > 34 && p.x < 66 && p.y > 61 && p.y < 78;

export function tigerPos() { const len = polyLen(OVAL); return along(OVAL, ((TOWN.tiger.s % len) + len) % len); }
function squirrelPos() {
  const q = TOWN.squirrel;
  const k = q.state === 'run' ? Math.min(1, q.t / 1.4) : q.state === 'stand' ? -1 : 1;
  if (k === -1) return { x: (q.from[0] + q.to[0]) / 2, y: (q.from[1] + q.to[1]) / 2 };
  return { x: q.from[0] + (q.to[0] - q.from[0]) * k, y: q.from[1] + (q.to[1] - q.from[1]) * k };
}
/** Squirrels dash across open lawn, from tree to tree. */
export const SQUIRREL_ROUTES: [Pt, Pt][] = [[[84, 138], [96, 141]], [[218, 139], [234, 138]], [[19, 137], [38, 141]], [[96, 141], [84, 138]], [[54, 90], [76, 94]]];

export function updateTown(dt: number) {
  ready();
  TOWN.clock += dt;
  for (const st of TOWN.students) {
    st.alpha = Math.max(0, Math.min(1, st.alpha + (st.hidden ? -dt : dt) * 2.5));
    st.twirl = Math.max(0, st.twirl - dt);
    if (st.wait > 0) { st.wait -= dt; if (st.wait <= 0) st.hidden = false; continue; }
    if (st.twirl > 0) continue;
    const p = studentPos(st);
    st.s += st.v * dt * (onBlairSteps(p) ? 0.6 : 1);
    if (st.s >= st.len) arrive(st);
    const d = NODES[st.to].x - NODES[st.at].x;
    if (Math.abs(d) > 0.5) st.face = d > 0 ? 1 : -1;
  }
  const tg = TOWN.tiger;
  tg.t += dt;
  tg.hearts = Math.max(0, tg.hearts - dt);
  if (tg.state === 'walk') { tg.s += tg.v * dt; if (tg.t > 14 + hash(Math.floor(TOWN.clock / 20)) * 10) { tg.state = 'sit'; tg.t = 0; } }
  else if (tg.state === 'sit' && tg.t > 6) { tg.state = 'walk'; tg.t = 0; }
  else if (tg.state === 'pet' && tg.t > 2.2) { tg.state = 'sit'; tg.t = 3; }
  const q = TOWN.squirrel;
  q.t += dt;
  if (q.state === 'gone') { q.next -= dt; if (q.next <= 0) { const r = SQUIRREL_ROUTES[Math.floor(Math.random() * SQUIRREL_ROUTES.length)]; q.from = r[0]; q.to = r[1]; q.state = 'run'; q.t = 0; } }
  else if (q.state === 'run' && q.t > 1.4) { q.state = 'gone'; q.next = 18 + Math.random() * 20; }
  else if (q.state === 'stand' && q.t > 1.6) { q.from = [(q.from[0] + q.to[0]) / 2, (q.from[1] + q.to[1]) / 2]; q.state = 'run'; q.t = 0; }
  const sh = TOWN.shell;
  if (sh.x < -100) { sh.next -= dt; if (sh.next <= 0) sh.x = -40; }
  else { sh.x += dt * 16; if (sh.x > TW + 40) { sh.x = -999; sh.next = 30 + Math.random() * 25; } }
  TOWN.ripples = TOWN.ripples.filter((r) => (r.t += dt) < (r.big ? 1.4 : 0.7));
}

/* ───────────── Sprites (drawn relative to the feet) ───────────── */

function mir(face: 1 | -1, x: number) { return (dx: number, w: number) => (face === 1 ? x + dx : x - dx - w + 1); }

function drawStudent(g: G, st: Walker, x: number, y: number, t: number, weather: Weather) {
  const X = mir(st.face, Math.round(x));
  x = Math.round(x); y = Math.round(y);
  const moving = st.wait <= 0 && st.twirl <= 0;
  const step = moving ? Math.floor(t * 6 + st.s) % 2 : 0;
  R(g, X(-2, 5), y - 8, 5, 7, C.ink);
  R(g, X(-1, 3), y - 7, 3, 5, st.look.coat);
  R(g, X(-1, 1), y - 2, 1, 2 - step, C.ink); R(g, X(1, 1), y - 2, 1, 1 + step, C.ink);
  R(g, X(-2, 1), y - 6, 1, 3, C.woodD); // backpack
  R(g, X(-1, 3), y - 11, 3, 4, C.ink); R(g, X(0, 2), y - 10, 2, 2, C.skin); R(g, X(-1, 3), y - 11, 3, 1, st.look.hair);
  if (weather === 'rain' && !covered(x, y)) {
    const tw = st.twirl > 0 ? Math.floor(t * 18) % 3 : 0;
    R(g, x - 5, y - 14, 11, 1, C.ink); R(g, x - 4, y - 15, 9, 1, C.ink); R(g, x - 2, y - 16, 5, 1, C.ink);
    R(g, x - 4, y - 14, 9, 1, st.look.umb); R(g, x - 2, y - 15, 5, 1, st.look.umb);
    for (let k = -3 + tw; k <= 3; k += 3) R(g, x + k, y - 14, 1, 1, C.white);
    R(g, x, y - 13, 1, 3, C.ink);
  }
}
const studentBox = (x: number, y: number): Rect => [Math.round(x) - PED.umbHalfW, Math.round(y) - PED.umbH, PED.umbHalfW * 2 + 1, PED.umbH + 1];

function drawTiger(g: G, x: number, y: number, face: 1 | -1, state: 'walk' | 'sit' | 'pet', t: number) {
  x = Math.round(x); y = Math.round(y);
  const X = mir(face, x);
  if (state === 'walk') {
    const leg = Math.floor(t * 8) % 2;
    R(g, X(-5, 10), y - 5, 10, 4, C.ink);
    R(g, X(-4, 8), y - 4, 8, 2, ORANGE);
    R(g, X(-2, 1), y - 4, 1, 2, C.ink); R(g, X(0, 1), y - 4, 1, 2, C.ink); R(g, X(2, 1), y - 4, 1, 1, C.ink);
    R(g, X(-4, 6), y - 2, 6, 1, C.cream);
    R(g, X(3, 4), y - 7, 4, 4, C.ink); R(g, X(4, 2), y - 6, 2, 2, ORANGE); R(g, X(5, 1), y - 5, 1, 1, C.cream);
    R(g, X(3, 1), y - 8, 1, 1, C.ink); R(g, X(6, 1), y - 8, 1, 1, C.ink);
    R(g, X(-6, 1), y - 7 + Math.round(Math.sin(t * 4)), 1, 3, C.ink);
    R(g, X(-4 + leg, 1), y - 1, 1, 1, C.ink); R(g, X(2 - leg, 1), y - 1, 1, 1, C.ink);
  } else {
    R(g, X(-2, 6), y - 7, 6, 7, C.ink); R(g, X(-1, 4), y - 6, 4, 5, ORANGE);
    R(g, X(0, 2), y - 4, 2, 3, C.cream); R(g, X(-1, 1), y - 5, 1, 1, C.ink); R(g, X(2, 1), y - 6, 1, 1, C.ink);
    R(g, X(-1, 5), y - 11, 5, 5, C.ink); R(g, X(0, 3), y - 10, 3, 3, ORANGE); R(g, X(1, 1), y - 8, 1, 1, C.cream);
    R(g, X(-1, 1), y - 12, 1, 1, C.ink); R(g, X(3, 1), y - 12, 1, 1, C.ink);
    if (state === 'pet') { R(g, X(0, 1), y - 9, 1, 1, C.ink); R(g, X(2, 1), y - 9, 1, 1, C.ink); }
    const sw = Math.round(Math.sin(t * (state === 'pet' ? 9 : 2)) * 1.5);
    R(g, X(-4, 3), y - 1, 3, 1, C.ink); R(g, X(-5, 1), y - 2 + sw, 1, 2, C.ink);
  }
}

function drawSquirrel(g: G, x: number, y: number, face: 1 | -1, stand: boolean, t: number) {
  x = Math.round(x); y = Math.round(y);
  const X = mir(face, x);
  const fur = '#8a7564', furL = '#b09a86';
  if (stand) {
    R(g, X(-1, 3), y - 5, 3, 5, C.ink); R(g, X(0, 1), y - 4, 1, 3, fur);
    R(g, X(0, 3), y - 7, 3, 3, C.ink); R(g, X(1, 1), y - 6, 1, 1, fur);
    R(g, X(-3, 2), y - 6, 2, 5, C.ink); R(g, X(-3, 1), y - 5, 1, 3, furL);
    R(g, X(2, 1), y - 4, 1, 1, C.woodD);
  } else {
    const hop = Math.abs(Math.sin(t * 14)) > 0.5 ? 1 : 0;
    R(g, X(-2, 5), y - 3 - hop, 5, 2, C.ink); R(g, X(-1, 3), y - 3 - hop, 3, 1, fur);
    R(g, X(2, 2), y - 4 - hop, 2, 2, C.ink);
    R(g, X(-4, 2), y - 5 - hop, 2, 3, C.ink); R(g, X(-4, 1), y - 4 - hop, 1, 1, furL);
  }
}

const treeSway = (i: number, t: number, rain: boolean) => Math.round(Math.sin(t * 0.9 + i * 1.7) * (rain ? 1 : 0.6));
function drawTree(g: G, tr: Tree, i: number, sway: number) {
  R(g, tr.x - 1, tr.y - 2, 3, 7, C.ink); R(g, tr.x, tr.y - 2, 1, 7, C.woodD);
  clump(g, tr.x + sway, tr.y - 4, tr.r, TREE_TONES[tr.fall], i * 13 + 5);
}

/* ───────────── Interaction ───────────── */

export type Hit =
  | { kind: 'window'; i: number } | { kind: 'tiger' } | { kind: 'squirrel' } | { kind: 'student'; i: number } | { kind: 'water' } | null;

export function hitTest(x: number, y: number): Hit {
  ready();
  const tp = tigerPos();
  if (Math.abs(x - tp.x) < 7 && y > tp.y - 12 && y < tp.y + 2) return { kind: 'tiger' };
  if (TOWN.squirrel.state !== 'gone') { const sp = squirrelPos(); if (Math.abs(x - sp.x) < 6 && y > sp.y - 8 && y < sp.y + 2) return { kind: 'squirrel' }; }
  // whoever is nearest the viewer (drawn on top) gets the click
  let best = -1, bestY = -Infinity;
  for (let i = 0; i < TOWN.students.length; i++) {
    const st = TOWN.students[i];
    if (st.alpha < 0.5) continue;
    const p = studentPos(st);
    if (Math.abs(x - p.x) < 5 && y > p.y - 16 && y < p.y + 1 && p.y > bestY) { best = i; bestY = p.y; }
  }
  if (best >= 0) return { kind: 'student', i: best };
  const wi = WINDOWS.findIndex((w) => !w.place && x >= w.x - 1 && x <= w.x + w.w && y >= w.y - 1 && y <= w.y + w.h);
  if (wi >= 0) return { kind: 'window', i: wi };
  if (wet(x, y) || inPuddle(x, y)) return { kind: 'water' };
  return null;
}

export function poke(h: Hit, x: number, y: number, weather: Weather): string | null {
  if (!h) return null;
  if (h.kind === 'window') { TOWN.lit.set(h.i, !isLit(h.i, weather)); return 'light'; }
  if (h.kind === 'water') { TOWN.ripples.push({ x, y, t: 0, big: true }); return 'drip'; }
  if (h.kind === 'tiger') { const tg = TOWN.tiger; tg.state = 'pet'; tg.t = 0; tg.hearts = 1.6; return 'purr'; }
  if (h.kind === 'student') { TOWN.students[h.i].twirl = 1.2; return 'boop'; }
  if (h.kind === 'squirrel') { const q = TOWN.squirrel; if (q.state === 'run') { const p = squirrelPos(); q.from = [p.x * 2 - q.to[0], p.y * 2 - q.to[1]]; } q.state = 'stand'; q.t = 0; return 'boop'; }
  return null;
}

/* ───────────── Weather tint, applied per layer ─────────────
 * Each layer is tinted as it is drawn, so window lights can be painted right
 * after their own building and still be covered by anyone standing in front. */

const TINT: Record<Weather, string | null> = { day: null, night: 'rgba(22,24,64,0.5)', rain: 'rgba(70,75,115,0.2)' };
const TINTED = new Map<string, HTMLCanvasElement>();
function tintedLayer(b: Building, weather: Weather) {
  const tint = TINT[weather];
  if (!tint) return b.layer!;
  const key = `${b.id}:${weather}`;
  let c = TINTED.get(key);
  if (!c) {
    const [cv, g] = canvas(TW, TH);
    g.drawImage(b.layer!, 0, 0);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.fillRect(0, 0, TW, TH);
    TINTED.set(key, (c = cv));
  }
  return c;
}
let SCRATCH: [HTMLCanvasElement, G] | null = null;
/** Draws `fn` with the weather tint applied to just what it paints. */
function tinted(g: G, weather: Weather, alpha: number, fn: (g: G) => void, shade?: string, box: Rect = [0, 0, TW, TH]) {
  const tint = TINT[weather];
  if (!tint && alpha >= 1 && !shade) { fn(g); return; }
  SCRATCH ??= canvas(TW, TH);
  const [sc, sg] = SCRATCH;
  // only work inside the thing's own box (clamped to the map)
  const x = Math.max(0, Math.floor(box[0])), y = Math.max(0, Math.floor(box[1]));
  const w = Math.min(TW, Math.ceil(box[0] + box[2])) - x, h = Math.min(TH, Math.ceil(box[1] + box[3])) - y;
  if (w <= 0 || h <= 0) return;
  sg.clearRect(x, y, w, h);
  sg.save(); sg.beginPath(); sg.rect(x, y, w, h); sg.clip();
  fn(sg);
  sg.globalCompositeOperation = 'source-atop';
  for (const f of [tint, shade]) if (f) { sg.fillStyle = f; sg.fillRect(x, y, w, h); }
  sg.restore();
  g.globalAlpha = alpha; g.drawImage(sc, x, y, w, h, x, y, w, h); g.globalAlpha = 1;
}

/** Lamps and trees only ever take a few poses, so each pose is drawn (and tinted) once. */
const SPRITES = new Map<string, HTMLCanvasElement>();
function cachedSprite(g: G, key: string, weather: Weather, box: Rect, fn: (g: G) => void) {
  const k = `${key}:${weather}`;
  let c = SPRITES.get(k);
  if (!c) {
    const [cv, cg] = canvas(box[2], box[3]);
    cg.translate(-box[0], -box[1]); fn(cg); cg.setTransform(1, 0, 0, 1, 0, 0);
    const tint = TINT[weather];
    if (tint) { cg.globalCompositeOperation = 'source-atop'; cg.fillStyle = tint; cg.fillRect(0, 0, box[2], box[3]); }
    SPRITES.set(k, (c = cv));
  }
  g.drawImage(c, box[0], box[1]);
}

/* ───────────── Per-frame render ───────────── */

export interface Drawable { key: number; kind: string; label: string; anchor: Pt; box?: Rect; draw: () => void }
let LAST_LIST: Drawable[] = [];
export const lastDrawables = () => LAST_LIST;

export function renderTown(g: G, t: number, weather: Weather, lite = false) {
  ready();
  const night = weather === 'night', rain = weather === 'rain';
  g.imageSmoothingEnabled = false;
  g.drawImage(groundLayer(), 0, 0);

  // lake glints and lapping bank
  for (let i = 0; i < (lite ? 30 : 60); i++) {
    const x = Math.floor((hash(i * 1.9) * TW + t * (1.5 + (i % 3))) % TW), y = Math.floor(150 + hash(i * 3.7) * 44);
    wetRun(g, x, y, 3, (Math.floor(t * 1.5 + i) % 4) ? '#a9c6e0' : C.white);
  }
  for (let x = 0; x < TW; x += 2) wetRun(g, x, lakeY(x) + 1 + Math.round(Math.sin(t * 1.1 + x * 0.17) + 1), 2, '#d7e5f0');
  // puddles, with lamp reflections in the rain
  for (const [px, py, r] of PUDDLES) {
    E(g, px, py, r, 1, rain ? '#9fb2cf' : night ? '#4a5686' : '#b9d3e6');
    R(g, px - r + 2, py - 1, Math.max(1, r - 2), 1, C.white);
    if (rain || night) { const l = LAMPS.find((lp) => Math.abs(lp.x - px) < 8 && Math.abs(lp.y - py) < 8); if (l) { g.globalAlpha = 0.7; R(g, l.x, py - 1, 1, 3, '#f6cf6b'); g.globalAlpha = 1; } }
  }
  for (const r of TOWN.ripples) {
    const rad = r.t * (r.big ? 7 : 5);
    g.globalAlpha = Math.max(0, 1 - r.t / (r.big ? 1.4 : 0.7));
    const rx2 = Math.round(rad), ry2 = Math.max(1, Math.round(rad * 0.45));
    for (let a = 0; a < 24; a++) { const an = (a / 24) * Math.PI * 2; wetRun(g, r.x + Math.cos(an) * rx2, r.y + Math.sin(an) * ry2, 1, C.white, inPuddle); }
    g.globalAlpha = 1;
  }
  // ducks and the rowing shell
  for (const [dx0, dy0, ph] of [[60, 170, 0], [70, 174, 2], [276, 182, 4]] as const) {
    const dx = dx0 + Math.sin(t * 0.2 + ph) * 8, dy = dy0 + Math.round(Math.sin(t * 1.3 + ph) * 0.5);
    R(g, dx - 2, dy - 2, 5, 3, C.ink); R(g, dx - 1, dy - 1, 3, 1, C.white); R(g, dx + 1, dy - 3, 2, 2, C.ink); R(g, dx + 1, dy - 3, 1, 1, C.greenDeep); R(g, dx + 3, dy - 2, 1, 1, C.gold);
    wetRun(g, dx - 4, dy + 1, 8, '#d7e5f0');
  }
  const sh = TOWN.shell;
  if (sh.x > -100) {
    const sy = 178, sx = Math.round(sh.x);
    R(g, sx - 1, sy - 1, 30, 3, C.ink); R(g, sx, sy, 28, 1, C.white);
    const stroke = Math.floor(t * 3) % 2;
    for (let k = 0; k < 8; k++) {
      const rx = sx + 4 + k * 3;
      R(g, rx, sy - 2, 1, 1, k % 2 ? C.inkSoft : ORANGE_D);
      R(g, rx - (stroke ? 1 : 0), k % 2 ? sy - 3 - stroke : sy + 2 + stroke, 1, 1, C.ink);
    }
    R(g, sx + 28, sy - 2, 1, 1, C.ink);
    for (let k = 0; k < 6; k++) wetRun(g, sx - 6 - k * 4, sy + 2 + (k % 2), 3, C.white);
  }
  if (TINT[weather]) { g.fillStyle = TINT[weather]!; g.fillRect(0, 0, TW, TH); }

  /* everything that stands on the ground, back to front by its footing */
  const list: Drawable[] = [];
  for (const b of BUILDINGS) list.push({
    key: b.base - 0.5 + b.order * 0.01, kind: 'building', label: b.label, anchor: [b.bbox[0] + b.bbox[2] / 2, b.base], box: b.bbox,
    draw: () => {
      g.drawImage(tintedLayer(b, weather), 0, 0);
      if (b.dyn) tinted(g, weather, 1, (sg) => b.dyn!(sg, t, weather), undefined, [b.bbox[0] - 4, 0, b.bbox[2] + 8, b.bbox[1] + b.bbox[3]]);
      for (const w of b.windows) {
        if (isLit(w.i, weather)) paintWindow(g, w, 'lit');
        else if (night) paintWindow(g, w, 'dark');
      }
      for (const l of b.lights) l.draw(g, t, weather);
    },
  });
  for (const l of LAMPS) list.push({
    key: l.y - 0.5, kind: 'lamp', label: 'Lamp', anchor: [l.x, l.y], box: [l.x - 4, l.y - 12, 9, 12],
    draw: () => { const sway = !!l.banner && Math.sin(t * 1.7 + l.x) > 0.3; cachedSprite(g, `lamp${l.x},${l.y}:${sway}`, weather, [l.x - 5, l.y - 13, 11, 14], (sg) => drawLampWithSway(sg, l, sway)); if (night || rain) R(g, l.x, l.y - 11, 1, 1, '#fff3c0'); },
  });
  TREES.forEach((tr, i) => list.push({
    key: tr.y + 4, kind: 'tree', label: 'Tree', anchor: [tr.x, tr.y + 4], box: [tr.x - tr.r - 2, tr.y - tr.r - 4, tr.r * 2 + 4, tr.r + 9],
    draw: () => { const sway = treeSway(i, t, rain); cachedSprite(g, `tree${i}:${sway}`, weather, [tr.x - tr.r - 4, tr.y - tr.r * 2 - 4, tr.r * 2 + 9, tr.r * 2 + 12], (sg) => drawTree(sg, tr, i, sway)); },
  }));
  TOWN.students.forEach((st, i) => {
    if (night && i % 2 === 1) return;
    if (st.alpha <= 0) return;
    const p = studentPos(st);
    const inside = p.y < 63 && covered(p.x, p.y);
    list.push({
      key: p.y, kind: 'person', label: `Student ${i}`, anchor: [p.x, p.y], box: studentBox(p.x, p.y),
      draw: () => {
        // inside the vaulted passage people fall into shadow
        tinted(g, weather, st.alpha, (sg) => drawStudent(sg, st, p.x, p.y, t, weather), inside ? 'rgba(34,31,52,0.45)' : undefined, studentBox(p.x, p.y));
      },
    });
  });
  const tp = tigerPos(), tg = TOWN.tiger;
  list.push({
    key: tp.y, kind: 'animal', label: 'Tiger', anchor: [tp.x, tp.y], box: [Math.round(tp.x) - 6, Math.round(tp.y) - 12, 13, 13],
    draw: () => tinted(g, weather, 1, (sg) => {
      drawTiger(sg, tp.x, tp.y, tp.dx >= 0 ? 1 : -1, tg.state, t);
      if (tg.hearts > 0) {
        const k = 1 - tg.hearts / 1.6, hx = Math.round(tp.x) - 1, hy = Math.round(tp.y - 14 - k * 8);
        sg.globalAlpha = Math.min(1, tg.hearts);
        R(sg, hx, hy, 1, 1, C.roseD); R(sg, hx + 2, hy, 1, 1, C.roseD); R(sg, hx, hy + 1, 3, 1, C.roseD); R(sg, hx + 1, hy + 2, 1, 1, C.roseD);
        sg.globalAlpha = 1;
      }
    }, undefined, [tp.x - 8, tp.y - 24, 17, 25]),
  });
  const q = TOWN.squirrel;
  if (q.state !== 'gone') {
    const sp = squirrelPos();
    list.push({ key: sp.y, kind: 'animal', label: 'Squirrel', anchor: [sp.x, sp.y], box: [Math.round(sp.x) - 5, Math.round(sp.y) - 8, 10, 9], draw: () => tinted(g, weather, 1, (sg) => drawSquirrel(sg, sp.x, sp.y, q.to[0] >= q.from[0] ? 1 : -1, q.state === 'stand', t), undefined, [sp.x - 6, sp.y - 9, 13, 10]) });
  }
  list.sort((a, b) => a.key - b.key);
  for (const d of list) d.draw();
  LAST_LIST = list;

  /* light and weather on top */
  if (night || rain) {
    for (const l of LAMPS) { g.globalAlpha = night ? 0.25 : 0.16; E(g, l.x, l.y - 11, 5, 4, C.gold); g.globalAlpha = 1; }
    g.globalAlpha = 0.25; E(g, 160, 3, 4, 3, C.gold); g.globalAlpha = 1;
    // string lights from the tent to the lamps around Cannon Green
    for (const [ex, ey, tx, ty] of [[TENT.poleL, TENT.top + 6, 124, 83], [TENT.poleR, TENT.top + 6, 196, 83], [TENT.poleL, TENT.top + 6, 130, 107]] as const) {
      for (let i = 0; i <= 9; i++) {
        const u = i / 9;
        R(g, ex + (tx - ex) * u, ey + (ty - ey) * u + Math.sin(u * Math.PI) * 3, 1, 1, (Math.floor(t * 2) + i) % 4 ? C.gold : ORANGE);
      }
    }
    if (night) for (let i = 0; i < 14; i++) {
      const x = (hash(i * 7) * TW + Math.sin(t * 0.5 + i) * 10) % TW, y = 20 + hash(i * 13) * 125 + Math.cos(t * 0.7 + i) * 6;
      if (Math.sin(t * 2 + i) > 0.1 && isLand(x, y)) R(g, x, y, 1, 1, '#f4ffc4');
    }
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
      const x = hash(i * 3 + cyc) * TW, y = 150 + hash(i * 5 + cyc) * 44;
      g.globalAlpha = 1 - p; wetRun(g, x - p * 3, y, p * 6 + 1, C.white); g.globalAlpha = 1;
    }
    for (const [px, py] of PUDDLES) { const p = (t * 1.5 + px * 0.13) % 1; g.globalAlpha = 1 - p; wetRun(g, px - p * 2, py, p * 4 + 1, C.white, inPuddle); g.globalAlpha = 1; }
  }
}
function drawLampWithSway(g: G, l: Lamp, sway: boolean) {
  drawLamp(g, l);
  if (l.banner && sway) R(g, l.banner > 0 ? l.x + 3 : l.x - 3, l.y - 2, 1, 1, ORANGE_D);
}

/** Crop rectangle around a place, used by page headers. */
export function cropFor(id: string, w = 160, h = 60): Rect {
  const p = PLACES.find((x) => x.id === id) ?? PLACES[0];
  const x = Math.max(0, Math.min(TW - w, Math.round(p.focus[0] - w / 2)));
  const y = Math.max(0, Math.min(TH - h, Math.round(p.focus[1] - h / 2)));
  return [x, y, w, h];
}

/* ───────────── Validation ───────────── */

/** Every metre of every route is checked, not just the waypoints. */
export function validateMovement(): Issue[] {
  ready();
  const out: Issue[] = [];
  const sample = (a: Pt, b: Pt, halfW: number, where: string, needPath: boolean) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2));
    let off = 0, hit = 0;
    for (let i = 0; i <= n; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / n, y = a[1] + ((b[1] - a[1]) * i) / n;
      if (x < 0 || x >= TW) continue;
      if (needPath && !walkable(x, y)) off++;
      if (feetBlocked(x, y, halfW)) hit++;
    }
    if (off) out.push({ kind: 'route-off-path', where, detail: `${off} samples leave the drawn path` });
    if (hit) out.push({ kind: 'route-through-obstacle', where, detail: `${hit} samples put the feet inside a footprint or obstacle` });
  };
  for (const [a, b] of EDGES) sample([NODES[a].x, NODES[a].y], [NODES[b].x, NODES[b].y], PED.halfW, `path ${a} → ${b}`, true);
  for (let i = 1; i < OVAL.length; i++) sample(OVAL[i - 1], OVAL[i], 4, `tiger loop ${i}`, true);
  for (const [a, b] of SQUIRREL_ROUTES) sample(a, b, 2, `squirrel ${a.join(',')} → ${b.join(',')}`, false);
  TOWN.students.forEach((st, i) => { const p = studentPos(st); if (feetBlocked(p.x, p.y, PED.halfW) || !walkable(p.x, p.y)) out.push({ kind: 'bad-spawn', where: `student ${i}`, detail: `starts at ${p.x.toFixed(1)},${p.y.toFixed(1)}` }); });
  return out;
}
export function validateTown() { return [...validateArchitecture(), ...validateMovement()]; }

// Test builds only (VITE_EXPOSE=1): lets automated checks reach into the map.
if (import.meta.env.VITE_EXPOSE) (window as unknown as Record<string, unknown>).__town = {
  TOWN, NODES, tigerPos, studentPos, validateTown, hitTest, lastDrawables, WINDOWS, BUILDINGS,
  snap(weather: Weather, t = 3) { const c = document.createElement('canvas'); c.width = TW; c.height = TH; renderTown(c.getContext('2d')!, t, weather); return c.toDataURL(); },
  snapStatic() { return compositeLayer().toDataURL(); },
  bench(weather: Weather, n = 300) { const c = document.createElement('canvas'); c.width = TW; c.height = TH; const g = c.getContext('2d')!; const t0 = performance.now(); for (let i = 0; i < n; i++) { updateTown(1 / 30); renderTown(g, i / 30, weather); } return (performance.now() - t0) / n; },
  step(dt: number, n: number) { for (let i = 0; i < n; i++) updateTown(dt); },
  /** Runs the simulation and checks every walker's feet on every frame. */
  soak(seconds: number, dt = 1 / 30) {
    const bad: string[] = []; const visits: Record<string, number> = {}; let frames = 0;
    for (let t = 0; t < seconds; t += dt) {
      updateTown(dt); frames++;
      TOWN.students.forEach((st, i) => {
        visits[st.at] = (visits[st.at] ?? 0) + 0;
        if (st.alpha <= 0) return;
        const p = studentPos(st);
        if (p.x < 0 || p.x >= TW) return;
        if (!walkable(p.x, p.y) || feetBlocked(p.x, p.y, PED.halfW)) bad.push(`t=${t.toFixed(1)} student ${i} at ${p.x.toFixed(1)},${p.y.toFixed(1)} (${st.at}→${st.to})`);
      });
      for (const st of TOWN.students) if (st.s === 0) visits[st.at] = (visits[st.at] ?? 0) + 1;
      const tp = tigerPos(); if (feetBlocked(tp.x, tp.y, 4)) bad.push(`t=${t.toFixed(1)} tiger at ${tp.x.toFixed(1)},${tp.y.toFixed(1)}`);
    }
    return { frames, bad: bad.slice(0, 20), badCount: bad.length, nodesVisited: Object.keys(visits).length, portals: Object.keys(visits).filter((k) => NODES[k].portal) };
  },
};
