/**
 * Developer-only debug view for the campus map. Never loaded on the public
 * site: TownMap imports it only in dev builds (or builds made with
 * VITE_MAP_DEBUG=1), and only when the URL contains `debug=map`.
 *
 * Shows: building footprints and depth baselines, walkable areas and
 * obstacles, the path network with portals and pauses, each walker's
 * current route, window boxes tagged with their building, and every sprite's
 * anchor point with its draw order.
 */
import { TH, TW } from './campusBase';
import { BUILDINGS, GROUND_PROPS, OBST, WINDOWS, LAMPS, TREES, lampFoot, treeFoot } from './campus';
import { EDGES, NODES, WALK } from './walkways';
import { TOWN, lastDrawables, studentPos, validateTown } from './town';

export const DEBUG_SCALE = 4;
const S = DEBUG_SCALE;
const HUES = ['#ff4d6d', '#ffb703', '#06d6a0', '#118ab2', '#c77dff', '#f15bb5', '#00bbf9', '#fee440', '#9ef01a', '#ff6f00', '#4cc9f0', '#e63946'];

let masks: HTMLCanvasElement | null = null;
function maskLayer() {
  if (masks) return masks;
  masks = document.createElement('canvas');
  masks.width = TW; masks.height = TH;
  const g = masks.getContext('2d')!;
  const img = g.createImageData(TW, TH);
  for (let i = 0; i < TW * TH; i++) {
    const k = i * 4;
    if (OBST[i]) { img.data[k] = 255; img.data[k + 1] = 40; img.data[k + 2] = 60; img.data[k + 3] = 70; }
    else if (WALK[i]) { img.data[k] = 0; img.data[k + 1] = 230; img.data[k + 2] = 120; img.data[k + 3] = 70; }
  }
  g.putImageData(img, 0, 0);
  return masks;
}

export interface DebugOptions { footprints: boolean; walk: boolean; routes: boolean; windows: boolean; anchors: boolean }

export function drawDebug(g: CanvasRenderingContext2D, o: DebugOptions) {
  g.clearRect(0, 0, TW * S, TH * S);
  g.imageSmoothingEnabled = false;
  g.lineWidth = 1;
  g.font = '9px ui-monospace, monospace';
  const label = (txt: string, x: number, y: number, col: string) => {
    const w = g.measureText(txt).width + 4;
    g.fillStyle = 'rgba(0,0,0,0.72)'; g.fillRect(x, y - 9, w, 11);
    g.fillStyle = col; g.fillText(txt, x + 2, y);
  };

  if (o.walk) g.drawImage(maskLayer(), 0, 0, TW * S, TH * S);

  if (o.footprints) {
    BUILDINGS.forEach((b, i) => {
      const col = HUES[i % HUES.length];
      g.strokeStyle = col; g.setLineDash([]);
      for (const [x, y, w, h] of b.footprint) g.strokeRect(x * S + 0.5, y * S + 0.5, w * S - 1, h * S - 1);
      // depth baseline across the layer's extent
      g.setLineDash([6, 4]); g.beginPath(); g.moveTo(b.bbox[0] * S, b.base * S + 0.5); g.lineTo((b.bbox[0] + b.bbox[2]) * S, b.base * S + 0.5); g.stroke(); g.setLineDash([]);
      label(`${b.label} · base ${b.base}${b.order ? '.' + b.order : ''}`, b.bbox[0] * S + 2, b.base * S - 2, col);
      if (o.windows) for (const f of b.faces) { g.strokeStyle = col + '88'; g.strokeRect(f.x * S + 0.5, f.y * S + 0.5, f.w * S - 1, f.h * S - 1); }
    });
    g.strokeStyle = '#ff2d55';
    for (const p of GROUND_PROPS) g.strokeRect(p.r[0] * S + 0.5, p.r[1] * S + 0.5, p.r[2] * S - 1, p.r[3] * S - 1);
    for (const l of LAMPS) { const r = lampFoot(l); g.strokeRect(r[0] * S + 0.5, r[1] * S + 0.5, r[2] * S - 1, r[3] * S - 1); }
    for (const t of TREES) { const r = treeFoot(t); g.strokeRect(r[0] * S + 0.5, r[1] * S + 0.5, r[2] * S - 1, r[3] * S - 1); }
  }

  if (o.windows) {
    for (const w of WINDOWS) {
      const bi = BUILDINGS.findIndex((b) => b.id === w.building);
      g.strokeStyle = w.hiddenPx ? '#ff0000' : HUES[bi % HUES.length];
      g.strokeRect(w.x * S + 0.5, w.y * S + 0.5, w.w * S - 1, w.h * S - 1);
    }
  }

  if (o.routes) {
    g.strokeStyle = 'rgba(0,220,255,0.9)';
    for (const [a, b] of EDGES) { g.beginPath(); g.moveTo(NODES[a].x * S, NODES[a].y * S); g.lineTo(NODES[b].x * S, NODES[b].y * S); g.stroke(); }
    for (const id in NODES) {
      const n = NODES[id];
      g.fillStyle = n.portal ? '#ff3df2' : n.pause ? '#ffd60a' : '#00e5ff';
      g.fillRect(n.x * S - 2, n.y * S - 2, 5, 5);
    }
    TOWN.students.forEach((st, i) => {
      const p = studentPos(st), to = NODES[st.to];
      g.strokeStyle = '#ffffff'; g.setLineDash([3, 3]);
      g.beginPath(); g.moveTo(p.x * S, p.y * S); g.lineTo(to.x * S, to.y * S); g.stroke(); g.setLineDash([]);
      if (st.hidden) label(`S${i} away ${st.wait.toFixed(0)}s`, to.x * S + 4, to.y * S - 4, '#ff3df2');
    });
  }

  if (o.anchors) {
    lastDrawables().forEach((d, order) => {
      if (d.kind === 'building') return;
      const [x, y] = d.anchor;
      g.fillStyle = '#fff'; g.fillRect(x * S - 2, y * S - 1, 5, 3);
      if (d.box) { g.strokeStyle = 'rgba(255,255,255,0.5)'; g.strokeRect(d.box[0] * S + 0.5, d.box[1] * S + 0.5, d.box[2] * S - 1, d.box[3] * S - 1); }
      if (d.kind === 'person' || d.kind === 'animal') label(`#${order} y${y.toFixed(1)}`, x * S + 6, y * S + 4, '#fff');
    });
  }
}

export function debugReport() {
  const issues = validateTown();
  // eslint-disable-next-line no-console
  if (issues.length) console.warn('[map debug] issues', issues); else console.info('[map debug] architecture and routes check out');
  return issues;
}
