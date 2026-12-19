/**
 * Walkways: every path on the map is defined once here. The same definition
 * paints the path, marks it as walkable, and anchors the network of nodes
 * that pedestrians follow. Nothing walks anywhere that isn't drawn as path.
 */
import { R, type G } from './px';
import { GREEN, PATH, PATH_D, TH, TOW, TW, towY, type Pt } from './campusBase';

/* ───────────── Walkable mask ───────────── */

export const WALK = new Uint8Array(TW * TH);
export function markWalk(x: number, y: number, w = 1, h = 1) {
  for (let yy = Math.round(y); yy < Math.round(y + h); yy++)
    for (let xx = Math.round(x); xx < Math.round(x + w); xx++) if (xx >= 0 && yy >= 0 && xx < TW && yy < TH) WALK[yy * TW + xx] = 1;
}
export const walkable = (x: number, y: number) => {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || x >= TW) return true; // walking off the edge of the map
  return y >= 0 && y < TH && WALK[y * TW + x] === 1;
};

/** A flagstone path: drawn and marked walkable (including its worn edge). */
function pathRect(g: G, x: number, y: number, w: number, h: number) {
  R(g, x - 1, y - 1, w + 2, h + 2, PATH_D); R(g, x, y, w, h, PATH);
  for (let yy = y + 1; yy < y + h; yy += 2) for (let xx = x + ((yy - y) % 4 ? 0 : 2); xx < x + w; xx += 4) R(g, xx, yy, 1, 1, PATH_D);
  markWalk(x - 1, y - 1, w + 2, h + 2);
}

export const WALKWAYS: { name: string; r: [number, number, number, number] }[] = [
  { name: 'Gate approach', r: [156, 17, 8, 12] },
  { name: 'North walk (behind Nassau Hall)', r: [90, 27, 140, 4] },
  { name: 'Chapel walk', r: [224, 27, 4, 52] },
  { name: 'Main walk', r: [0, 77, TW, 5] },
  { name: 'Kiosk path', r: [30, 82, 4, 10] },
  { name: 'Chapel forecourt', r: [236, 74, 22, 4] },
  { name: 'Cannon Green, north', r: [158, 82, 5, 11] },
  { name: 'Cannon Green, south', r: [158, 117, 5, 6] },
  { name: 'Walk behind the boathouse', r: [114, 121, 92, 4] },
  { name: 'Lake path, west', r: [114, 121, 4, 25] },
  { name: 'Lake path, east', r: [202, 121, 4, 26] },
  { name: 'E-Quad walk', r: [237, 82, 5, 50] },
  { name: 'E-Quad front', r: [237, 129, 54, 4] },
];
/** The towpath runs along the lake, but not under the boathouse. */
export const TOWPATHS: [number, number][] = [[0, 117], [202, TW - 1]];

export function paintWalkways(g: G) {
  for (const w of WALKWAYS) pathRect(g, ...w.r);
  // Cannon Green's oval
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * Math.PI * 2, x = Math.round(GREEN.cx + Math.cos(a) * GREEN.rx), y = Math.round(GREEN.cy + Math.sin(a) * GREEN.ry);
    R(g, x - 2, y, 5, 1, PATH_D); R(g, x, y - 1, 1, 3, PATH_D); markWalk(x - 2, y, 5, 1); markWalk(x, y - 1, 1, 3);
  }
  for (let i = 0; i <= 90; i++) {
    const a = (i / 90) * Math.PI * 2, x = Math.round(GREEN.cx + Math.cos(a) * GREEN.rx), y = Math.round(GREEN.cy + Math.sin(a) * GREEN.ry);
    R(g, x - 1, y, 3, 1, PATH); markWalk(x - 1, y, 3, 1);
  }
  // the towpath: a continuous band following the shore
  for (const [x0, x1] of TOWPATHS) for (let x = x0; x <= x1; x++) { const y = towY(x); R(g, x, y - 1, 1, 3, TOW); markWalk(x, y - 1, 1, 3); }
}

/* ───────────── The path network ───────────── */

export interface WNode {
  id: string; x: number; y: number;
  /** People arriving here leave the scene for a while (through a gate, a door, off the map edge). */
  portal?: boolean;
  /** People stop here for a moment (seconds). */
  pause?: number;
}
export const NODES: Record<string, WNode> = {};
export const EDGES: [string, string][] = [];
const node = (id: string, x: number, y: number, o: Partial<WNode> = {}) => (NODES[id] = { id, x, y, ...o });
const link = (...ids: string[]) => { for (let i = 1; i < ids.length; i++) EDGES.push([ids[i - 1], ids[i]]); };

// Main walk, which runs off both edges of the map
node('mainW', -8, 79, { portal: true });
node('mainKiosk', 32, 79); node('mainBlair', 49, 79); node('mainMid', 160, 79); node('mainChapel', 226, 79); node('mainEQ', 239, 79);
node('mainE', 328, 79, { portal: true });
link('mainW', 'mainKiosk', 'mainBlair', 'mainMid', 'mainChapel', 'mainEQ', 'mainE');
// Blair Arch: up the steps and through the passage to the courtyard beyond
node('blairTop', 49, 63); node('blairPassage', 49, 54, { portal: true });
link('mainBlair', 'blairTop', 'blairPassage');
// the posting kiosk
node('kiosk', 32, 90, { pause: 4 });
link('mainKiosk', 'kiosk');
// up the Chapel walk, behind Nassau Hall, out through FitzRandolph Gate
node('northChapel', 226, 29); node('northGate', 160, 29); node('gate', 160, 19, { portal: true });
link('mainChapel', 'northChapel', 'northGate', 'gate');
// Cannon Green: the oval, joined north and south
const RING = 32;
for (let i = 0; i < RING; i++) {
  const a = (i / RING) * Math.PI * 2;
  node(`ring${i}`, GREEN.cx + Math.cos(a) * GREEN.rx, GREEN.cy + Math.sin(a) * GREEN.ry);
  if (i) link(`ring${i - 1}`, `ring${i}`);
}
link(`ring${RING - 1}`, 'ring0');
link('mainMid', `ring${(RING * 3) / 4}`); // top of the oval
node('greenS', 160, 122);
link(`ring${RING / 4}`, 'greenS'); // bottom of the oval
// behind the boathouse, and down to the lake path on either side
node('boatW', 116, 122); node('boatE', 204, 122);
link('boatW', 'greenS', 'boatE');
const towW: string[] = [], towE: string[] = [];
for (let x = -8; x <= 116; x += 4) { node(`towW${x}`, x, towY(x), x === -8 ? { portal: true } : {}); towW.push(`towW${x}`); }
for (let x = 204; x <= 328; x += 4) { node(`towE${x}`, x, towY(x), x === 328 ? { portal: true } : {}); towE.push(`towE${x}`); }
link(...towW); link(...towE);
link('boatW', 'towW116'); link('boatE', 'towE204');
// to the Engineering Quad's front door
node('eqTurn', 239, 130); node('eqDoor', 272, 130, { portal: true });
link('mainEQ', 'eqTurn', 'eqDoor');

export const NEIGHBOURS: Record<string, string[]> = {};
for (const id in NODES) NEIGHBOURS[id] = [];
for (const [a, b] of EDGES) { NEIGHBOURS[a].push(b); NEIGHBOURS[b].push(a); }

/** Pedestrian sprite, relative to its feet: body is 5 wide, 11 tall; the umbrella 11 wide. */
export const PED = { halfW: 2, h: 11, umbHalfW: 5, umbH: 16 };
/** Where umbrellas come down: under, and on the top step of, the vaulted Blair passage. */
export const COVERED: [number, number, number, number][] = [[42, 50, 15, 16]];
export const covered = (x: number, y: number) => COVERED.some(([cx, cy, cw, ch]) => x >= cx && x < cx + cw && y >= cy && y < cy + ch);

export const edgeLen = (a: string, b: string) => Math.hypot(NODES[b].x - NODES[a].x, NODES[b].y - NODES[a].y);
export const nodePt = (id: string): Pt => [NODES[id].x, NODES[id].y];
