import { C } from './palette';
import { E, R, cached, flipX, hash, make, outlined, type G } from './px';

const K = C.ink;

/* ───────────────────────── The adventurer (map + fishing) ───────────────────────── */

export type Dir = 'down' | 'up' | 'left' | 'right';

interface PersonLook {
  hair: string;
  tunic: string;
  scarf: string;
  helmet?: boolean;
}
const HERO: PersonLook = { hair: C.woodD, tunic: C.blue, scarf: C.lav };

function drawPerson(g: G, dir: Dir, f: number, look: PersonLook) {
  const side = dir === 'left' || dir === 'right';
  const step = f % 2;
  // legs + boots
  const l1 = step ? 0 : 1, l2 = step ? 1 : 0;
  R(g, 4, 12 + 0, 2, 3 - l1, C.lavDeep);
  R(g, 7, 12 + 0, 2, 3 - l2, C.lavDeep);
  R(g, 4, 15 - l1, 2, 1, C.woodD);
  R(g, 7, 15 - l2, 2, 1, C.woodD);
  // body
  R(g, 3, 8, 7, 5, look.tunic);
  R(g, 3, 12, 7, 1, C.woodD);
  R(g, 2, 9 + step, 1, 3, look.tunic);
  R(g, 10, 9 + (1 - step), 1, 3, look.tunic);
  R(g, 2, 12 + step, 1, 1, C.skin);
  R(g, 10, 12 + (1 - step), 1, 1, C.skin);
  R(g, 4, 8, 5, 1, look.scarf);
  if (dir !== 'up') R(g, 5, 9, 1, 2, look.scarf);
  // head
  R(g, 3, 2, 7, 6, C.skin);
  if (look.helmet) {
    R(g, 2, 1, 9, 4, C.grey);
    R(g, 2, 4, 9, 1, C.greyD);
    R(g, 5, 0, 3, 1, C.rose);
    R(g, 6, -1, 2, 1, C.rose);
  } else {
    R(g, 3, 1, 7, 2, look.hair);
    R(g, 2, 2, 1, 4, look.hair);
    R(g, 10, 2, 1, 4, look.hair);
  }
  if (dir === 'up') {
    R(g, 3, 2, 7, 5, look.helmet ? C.grey : look.hair);
  } else if (side) {
    R(g, 3, 2, 3, 5, look.helmet ? C.grey : look.hair);
    R(g, 8, 4, 1, 2, K);
    R(g, 8, 6, 1, 1, C.rose);
  } else {
    R(g, 4, 4, 1, 2, K);
    R(g, 8, 4, 1, 2, K);
    R(g, 3, 6, 1, 1, C.rose);
    R(g, 9, 6, 1, 1, C.rose);
  }
}

export function person(dir: Dir, f: number, look: PersonLook = HERO, key = 'hero'): HTMLCanvasElement {
  return cached(`person:${key}:${dir}:${f}`, () => {
    if (dir === 'left') return flipX(person('right', f, look, key));
    return outlined(14, 19, K, (g) => {
      g.translate(1, 2);
      drawPerson(g, dir, f, look);
    });
  });
}

export const knight = (f: number, flip = false) => {
  const s = person('right', f, { hair: C.grey, tunic: C.roseD, scarf: C.gold, helmet: true }, 'knight');
  return cached(`knight:${f}:${flip}`, () => {
    const withSword = make(18, 19, (g) => {
      g.drawImage(s, 0, 0);
      R(g, 13, 7 + f, 4, 1, C.white);
      R(g, 12, 6 + f, 1, 3, C.woodD);
    });
    return flip ? flipX(withSword) : withSword;
  });
};

/* ───────────────────────── The mascot: a Caspian seal pup ───────────────────────── */

export type SealFrame = 'idle' | 'squish' | 'blink' | 'happy';

export function seal(frame: SealFrame, golden = false, hat = false): HTMLCanvasElement {
  return cached(`seal:${frame}:${golden}:${hat}`, () =>
    outlined(24, 22, K, (g) => {
      const body = golden ? C.gold : '#b9bfcd';
      const dark = golden ? C.goldD : '#8b90a3';
      const belly = golden ? '#fbe6a6' : C.cream;
      const sq = frame === 'squish' ? 1 : 0;
      const by = 15 + sq;
      E(g, 12, by, 9 + sq, 5 - sq, body);
      E(g, 12, by + 2, 6 + sq, 2, belly);
      // spots
      R(g, 17, by - 3, 1, 1, dark);
      R(g, 19, by - 1, 1, 1, dark);
      R(g, 6, by - 2, 1, 1, dark);
      // flippers
      R(g, 3, by + 2, 3, 2, dark);
      R(g, 18, by + 2, 3, 2, dark);
      // head
      const hy = 9 + sq;
      E(g, 12, hy, 6, 5, body);
      E(g, 12, hy + 2, 3, 2, belly);
      if (frame === 'blink') {
        R(g, 8, hy, 3, 1, K);
        R(g, 14, hy, 3, 1, K);
      } else if (frame === 'happy') {
        R(g, 8, hy, 1, 1, K); R(g, 9, hy - 1, 1, 1, K); R(g, 10, hy, 1, 1, K);
        R(g, 14, hy, 1, 1, K); R(g, 15, hy - 1, 1, 1, K); R(g, 16, hy, 1, 1, K);
      } else {
        R(g, 8, hy - 1, 3, 3, K);
        R(g, 14, hy - 1, 3, 3, K);
        R(g, 8, hy - 1, 1, 1, C.pure);
        R(g, 14, hy - 1, 1, 1, C.pure);
      }
      R(g, 11, hy + 1, 3, 1, K);
      R(g, 12, hy + 2, 1, 1, K);
      R(g, 6, hy + 3, 1, 1, C.rose);
      R(g, 18, hy + 3, 1, 1, C.rose);
      if (hat) {
        for (let i = 0; i < 6; i++) R(g, 12 - Math.floor(i / 2), hy - 10 + i, 1 + Math.floor(i / 2) * 2, 1, i % 2 ? C.lav : C.rose);
        R(g, 12, hy - 11, 1, 1, C.gold);
      }
    }),
  );
}

/* ───────────────────────── Critters ───────────────────────── */

export function frog(f: 0 | 1 | 2): HTMLCanvasElement {
  return cached(`frog:${f}`, () =>
    outlined(14, 12, K, (g) => {
      const y = f === 2 ? -2 : f === 1 ? 1 : 0;
      E(g, 7, 7 + y, 5, 3 - (f === 1 ? 1 : 0), C.green);
      E(g, 7, 8 + y, 3, 1, C.cream2);
      E(g, 4, 4 + y, 2, 2, C.green);
      E(g, 10, 4 + y, 2, 2, C.green);
      R(g, 4, 3 + y, 1, 2, K);
      R(g, 10, 3 + y, 1, 2, K);
      R(g, 6, 7 + y, 3, 1, C.greenDeep);
      R(g, 3, 6 + y, 1, 1, C.rose);
      R(g, 11, 6 + y, 1, 1, C.rose);
      if (f === 2) {
        R(g, 2, 9 + y, 2, 3, C.greenD);
        R(g, 10, 9 + y, 2, 3, C.greenD);
      } else {
        R(g, 2, 9 + y, 3, 1, C.greenD);
        R(g, 9, 9 + y, 3, 1, C.greenD);
      }
    }),
  );
}

export function duck(f: 0 | 1, baby = false): HTMLCanvasElement {
  return cached(`duck:${f}:${baby}`, () =>
    outlined(baby ? 10 : 14, baby ? 9 : 13, K, (g) => {
      if (baby) {
        E(g, 4, 5, 3, 2, C.gold);
        E(g, 6, 3, 2, 2, C.gold);
        R(g, 8, 3, 1, 1, C.goldD);
        R(g, 6, 2, 1, 1, K);
        R(g, 3 + f, 7, 1, 1, C.goldD);
        R(g, 5 - f, 7, 1, 1, C.goldD);
        return;
      }
      E(g, 6, 8, 5, 3, C.white);
      E(g, 5, 8, 3, 2, C.cream2);
      E(g, 9, 4, 2, 3, C.white);
      R(g, 11, 4, 2, 1, C.gold);
      R(g, 10, 3, 1, 1, K);
      R(g, 1, 6, 2, 1, C.white);
      R(g, 4 + f, 11, 1, 1, C.goldD);
      R(g, 7 - f, 11, 1, 1, C.goldD);
    }),
  );
}

export function snail(hide = false): HTMLCanvasElement {
  return cached(`snail:${hide}`, () =>
    outlined(14, 10, K, (g) => {
      if (!hide) {
        R(g, 1, 7, 11, 2, C.cream2);
        R(g, 10, 4, 1, 3, C.cream2);
        R(g, 12, 4, 1, 3, C.cream2);
        R(g, 10, 3, 1, 1, K);
        R(g, 12, 3, 1, 1, K);
      }
      E(g, 6, 5, 4, 3, C.lav);
      R(g, 5, 4, 3, 1, C.lavD);
      R(g, 7, 5, 1, 1, C.lavD);
      R(g, 5, 6, 2, 1, C.lavD);
    }),
  );
}

export function slime(f: 0 | 1): HTMLCanvasElement {
  return cached(`slime:${f}`, () =>
    outlined(12, 10, K, (g) => {
      const sq = f;
      E(g, 6, 6 + sq, 4 + sq, 3 - sq, C.lav);
      R(g, 3, 4 + sq, 2, 1, C.white);
      R(g, 4, 6 + sq, 1, 1, K);
      R(g, 7, 6 + sq, 1, 1, K);
    }),
  );
}

export function ufo(f: number): HTMLCanvasElement {
  return cached(`ufo:${f % 2}`, () =>
    outlined(20, 10, K, (g) => {
      E(g, 10, 4, 4, 3, C.sky);
      R(g, 8, 2, 1, 1, C.white);
      E(g, 10, 6, 8, 2, C.grey);
      R(g, 3, 6, 14, 1, C.greyD);
      for (let i = 0; i < 4; i++) R(g, 4 + i * 4, 6, 1, 1, (i + f) % 2 ? C.gold : C.rose);
    }),
  );
}

/* ───────────────────────── Fish & catches ───────────────────────── */

interface FishLook { len: number; h: number; body: string; belly: string; fin: string; stripe?: string; snout?: boolean }

export function fishSprite(id: string, look: FishLook): HTMLCanvasElement {
  return cached('fish:' + id, () =>
    outlined(look.len + 8, look.h + 6, K, (g) => {
      const cx = Math.round((look.len + 2) / 2) + 1;
      const cy = Math.round(look.h / 2) + 3;
      const rx = Math.round(look.len / 2) - 1;
      const ry = Math.round(look.h / 2);
      // tail
      for (let i = 0; i < 4; i++) R(g, cx + rx + i, cy - i, 1, i * 2 + 1, look.fin);
      E(g, cx, cy, rx, ry, look.body);
      E(g, cx, cy + Math.ceil(ry / 2), rx - 2, Math.max(1, ry >> 1), look.belly);
      if (look.stripe) R(g, cx - rx + 3, cy, rx * 2 - 4, 1, look.stripe);
      R(g, cx - 1, cy - ry - 1, 4, 1, look.fin);
      if (look.snout) R(g, cx - rx - 3, cy, 3, 1, look.body);
      R(g, cx - rx + 2, cy - 1, 1, 1, K);
    }),
  );
}

/* ───────────────────────── Portraits (officers & NPCs) ───────────────────────── */

export interface PortraitOpts {
  blink?: boolean;
  beard?: boolean;
  wizardHat?: boolean;
  cap?: string;
  headphones?: boolean;
  partyHat?: boolean;
  happy?: boolean;
}

const SKINS = ['#f2cba6', '#e2b48c', '#c98f66', '#9a6545', '#f6dcc4', '#b77b55'];
const HAIRS = ['#3b2a2a', '#6e4a35', '#c9922f', '#2b2840', '#b0606e', '#7d6ba6', '#e8e0d0', '#5a7ca8'];
const SHIRTS = [C.blue, C.lav, C.green, C.rose, C.wood, C.blueD, C.lavD, C.greenD];

/** A 28×28 bust, deterministic from `seed`. */
export function portrait(seed: number, o: PortraitOpts = {}): HTMLCanvasElement {
  const key = `portrait:${seed}:${JSON.stringify(o)}`;
  return cached(key, () =>
    outlined(28, 30, K, (g) => {
      const r = (i: number) => hash(seed * 7.13 + i);
      const skin = SKINS[Math.floor(r(1) * SKINS.length)];
      const hair = HAIRS[Math.floor(r(2) * HAIRS.length)];
      const shirt = SHIRTS[Math.floor(r(3) * SHIRTS.length)];
      const style = Math.floor(r(4) * 6);
      const glasses = r(5) < 0.3;
      const headphones = o.headphones ?? r(6) < 0.18;
      const cx = 14, hy = 14;
      // shoulders
      E(g, cx, 29, 11, 6, shirt);
      R(g, cx - 2, 22, 4, 3, SKINS[Math.floor(r(1) * SKINS.length)]);
      R(g, cx - 3, 24, 6, 1, C.white);
      // back hair
      if (style === 1) R(g, cx - 8, hy - 2, 16, 12, hair);
      if (style === 4) E(g, cx, hy - 1, 10, 9, hair);
      // head
      E(g, cx, hy, 7, 8, skin);
      R(g, cx - 8, hy, 1, 3, skin);
      R(g, cx + 8, hy, 1, 3, skin);
      // hair styles
      if (style === 0) { E(g, cx, hy - 6, 7, 3, hair); R(g, cx - 7, hy - 5, 2, 5, hair); R(g, cx + 6, hy - 5, 2, 4, hair); }
      if (style === 1) { E(g, cx, hy - 6, 8, 3, hair); R(g, cx - 8, hy - 5, 3, 13, hair); R(g, cx + 6, hy - 5, 3, 13, hair); }
      if (style === 2) { E(g, cx, hy - 6, 7, 3, hair); E(g, cx, hy - 11, 3, 2, hair); }
      if (style === 3) { for (let i = -6; i <= 6; i += 3) R(g, cx + i, hy - 10 + (i % 2 ? 1 : 0), 2, 4, hair); E(g, cx, hy - 6, 7, 2, hair); }
      if (style === 4) { E(g, cx, hy - 7, 8, 3, hair); }
      if (style === 5) { E(g, cx, hy - 6, 8, 4, o.cap ?? C.lavD); R(g, cx - 8, hy - 3, 16, 2, o.cap ?? C.lavD); R(g, cx - 2, hy - 10, 4, 1, C.white); }
      if (o.cap && style !== 5) { E(g, cx, hy - 7, 8, 3, o.cap); R(g, cx - 1, hy - 5, 11, 2, o.cap); }
      // face
      if (o.blink) {
        R(g, cx - 4, hy + 1, 3, 1, K);
        R(g, cx + 2, hy + 1, 3, 1, K);
      } else if (o.happy) {
        R(g, cx - 4, hy + 1, 1, 1, K); R(g, cx - 3, hy, 1, 1, K); R(g, cx - 2, hy + 1, 1, 1, K);
        R(g, cx + 2, hy + 1, 1, 1, K); R(g, cx + 3, hy, 1, 1, K); R(g, cx + 4, hy + 1, 1, 1, K);
      } else {
        R(g, cx - 4, hy, 2, 3, K);
        R(g, cx + 3, hy, 2, 3, K);
        R(g, cx - 4, hy, 1, 1, C.pure);
        R(g, cx + 3, hy, 1, 1, C.pure);
      }
      if (glasses) {
        R(g, cx - 6, hy - 1, 5, 1, K); R(g, cx + 1, hy - 1, 5, 1, K);
        R(g, cx - 6, hy + 3, 5, 1, K); R(g, cx + 1, hy + 3, 5, 1, K);
        R(g, cx - 6, hy - 1, 1, 5, K); R(g, cx + 5, hy - 1, 1, 5, K);
        R(g, cx - 1, hy, 2, 1, K);
      }
      R(g, cx - 6, hy + 4, 2, 1, C.rose);
      R(g, cx + 5, hy + 4, 2, 1, C.rose);
      R(g, cx - 1, hy + 5, 3, 1, C.roseD);
      if (o.beard) { E(g, cx, hy + 7, 6, 4, C.white); R(g, cx - 2, hy + 5, 5, 1, C.white); R(g, cx - 1, hy + 6, 3, 1, C.roseD); }
      if (headphones) { R(g, cx - 9, hy - 1, 3, 6, C.inkSoft); R(g, cx + 7, hy - 1, 3, 6, C.inkSoft); E(g, cx, hy - 9, 8, 1, C.inkSoft); }
      if (o.wizardHat) {
        for (let i = 0; i < 12; i++) R(g, cx - Math.floor(i * 0.8) + 2 - (i > 9 ? 0 : 0), hy - 19 + i, Math.floor(i * 1.6) + 1, 1, C.lavD);
        R(g, cx - 11, hy - 7, 22, 2, C.lavD);
        R(g, cx + 1, hy - 14, 1, 1, C.gold); R(g, cx - 3, hy - 10, 1, 1, C.gold);
      }
      if (o.partyHat) {
        for (let i = 0; i < 9; i++) R(g, cx - Math.floor(i / 2), hy - 17 + i, Math.floor(i / 2) * 2 + 1, 1, i % 3 === 0 ? C.gold : C.rose);
        R(g, cx, hy - 18, 1, 1, C.gold);
      }
    }),
  );
}

/* ───────────────────────── Scenery ───────────────────────── */

/** Leaf clump with shading, used by trees and bushes. */
export function clump(g: G, x: number, y: number, r: number, tones: string[], seed = 1) {
  E(g, x, y, r, Math.round(r * 0.8), tones[0]);
  E(g, x - 1, y - 1, r - 1, Math.round(r * 0.62), tones[1]);
  E(g, x - Math.round(r / 3), y - Math.round(r / 3), Math.max(1, Math.round(r * 0.45)), Math.max(1, Math.round(r * 0.3)), tones[2]);
  for (let k = 0; k < (r * r) / 4; k++) {
    const a = hash(seed + k) * 6.28, d = Math.sqrt(hash(seed + k * 3.1)) * r;
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.75;
    R(g, px, py, 2, 1, tones[py < y - r / 4 ? 2 : py > y + r / 4 ? 0 : 1]);
  }
}

export const LEAVES = [C.greenDeep, C.greenD, C.green];
export const LEAVES_LAV = ['#5a4b80', '#7d6ba6', '#b6a6d6'];

/** A round tree; `sway` shifts the canopy by a pixel. */
export function tree(variant: number, sway: number): HTMLCanvasElement {
  return cached(`tree:${variant}:${sway}`, () =>
    outlined(26, 30, K, (g) => {
      R(g, 11, 17, 4, 12, C.woodD);
      R(g, 12, 17, 1, 12, C.wood);
      const tones = variant === 2 ? LEAVES_LAV : LEAVES;
      g.translate(sway, 0);
      clump(g, 13, 12, 9, tones, variant * 17 + 3);
      clump(g, 8, 15, 5, tones, variant * 5 + 9);
      clump(g, 18, 15, 5, tones, variant * 11 + 1);
      if (variant === 1) for (let i = 0; i < 5; i++) R(g, 6 + hash(i + 4) * 14, 8 + hash(i + 9) * 10, 2, 2, C.rose);
    }),
  );
}

export function cloudSprite(variant: number, tone: 'day' | 'rain' | 'night'): HTMLCanvasElement {
  return cached(`cloud:${variant}:${tone}`, () => {
    const base = tone === 'rain' ? ['#8d91a8', '#a2a6bb', '#b8bccb'] : tone === 'night' ? ['#3a3f6b', '#474d7c', '#58608f'] : ['#c7c1e0', '#e6e4f1', C.white];
    const w = 60 + variant * 12;
    return make(w, 26, (g) => {
      const n = 4 + variant;
      for (let pass = 0; pass < 3; pass++)
        for (let i = 0; i < n; i++) {
          const x = 10 + (i / (n - 1)) * (w - 20);
          const r = 5 + Math.round(hash(variant * 9 + i) * 6) + (i > 0 && i < n - 1 ? 3 : 0);
          E(g, x - pass, 16 - pass * 2 - Math.round(r / 3), r - pass * 2, Math.round(r * 0.7) - pass, base[pass]);
        }
      g.clearRect(0, 22, w, 4);
    });
  });
}
