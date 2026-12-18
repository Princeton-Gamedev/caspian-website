import { LETTERS } from './palette';

export type G = CanvasRenderingContext2D;

export function canvas(w: number, h: number): [HTMLCanvasElement, G] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

/** Filled pixel rectangle (coordinates are rounded so nothing anti-aliases). */
export function R(g: G, x: number, y: number, w: number, h: number, col: string) {
  g.fillStyle = col;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** Filled pixel ellipse, row by row. */
export function E(g: G, cx: number, cy: number, rx: number, ry: number, col: string) {
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.5))));
    R(g, cx - w, cy + y, w * 2 + 1, 1, col);
  }
}

/** Pixel line (Bresenham) with a square brush. */
export function line(g: G, x0: number, y0: number, x1: number, y1: number, col: string, size = 1) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    R(g, x0 - (size >> 1), y0 - (size >> 1), size, size, col);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

export function make(w: number, h: number, fn: (g: G) => void): HTMLCanvasElement {
  const [c, g] = canvas(w, h);
  fn(g);
  return c;
}

/** Draws with `fn`, then wraps every opaque pixel in a 1px outline. */
export function outlined(w: number, h: number, col: string, fn: (g: G) => void): HTMLCanvasElement {
  const art = make(w, h, fn);
  const mask = make(w, h, (g) => {
    g.drawImage(art, 0, 0);
    g.globalCompositeOperation = 'source-in';
    R(g, 0, 0, w, h, col);
  });
  return make(w, h, (g) => {
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(mask, x, y);
    g.drawImage(art, 0, 0);
  });
}

/** Sprite from rows of palette letters ('.' = transparent). `swap` recolours letters. */
export function fromRows(rows: string[], swap: Record<string, string> = {}): HTMLCanvasElement {
  const w = Math.max(...rows.map((r) => r.length));
  return make(w, rows.length, (g) => {
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        R(g, x, y, 1, 1, swap[ch] ?? LETTERS[ch] ?? ch);
      }
    });
  });
}

export function flipX(src: HTMLCanvasElement): HTMLCanvasElement {
  return make(src.width, src.height, (g) => {
    g.translate(src.width, 0);
    g.scale(-1, 1);
    g.drawImage(src, 0, 0);
  });
}

/** Lay frames side by side into one sheet (for CSS steps() animation). */
export function sheet(frames: HTMLCanvasElement[]): HTMLCanvasElement {
  const w = Math.max(...frames.map((f) => f.width));
  const h = Math.max(...frames.map((f) => f.height));
  return make(w * frames.length, h, (g) => frames.forEach((f, i) => g.drawImage(f, i * w + (w - f.width) / 2, h - f.height)));
}

/** Upscale with hard pixels (used for cursors and image URLs). */
export function scaled(src: HTMLCanvasElement, s: number): HTMLCanvasElement {
  return make(src.width * s, src.height * s, (g) => {
    g.imageSmoothingEnabled = false;
    g.drawImage(src, 0, 0, src.width * s, src.height * s);
  });
}

const urlCache = new WeakMap<HTMLCanvasElement, string>();
export function url(c: HTMLCanvasElement): string {
  let u = urlCache.get(c);
  if (!u) {
    u = c.toDataURL();
    urlCache.set(c, u);
  }
  return u;
}

/** Memoise expensive sprite builders by key. */
const memo = new Map<string, unknown>();
export function cached<T>(key: string, build: () => T): T {
  if (!memo.has(key)) memo.set(key, build());
  return memo.get(key) as T;
}

/** Deterministic hash → [0,1). */
export function hash(n: number): number {
  const s = Math.sin(n * 91.7 + 13.1) * 43758.5453;
  return s - Math.floor(s);
}
