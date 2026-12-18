import { useEffect, useRef } from 'react';
import { LITE, crispScale, useGame, useTicker, type Weather } from '../game/GameContext';
import { C } from '../pixel/palette';
import { E, R, hash, make } from '../pixel/px';
import { cloudSprite } from '../pixel/characters';


const BANDS: Record<Weather, string[]> = {
  day: ['#9fc3de', '#aecde3', '#bdd6e7', '#cbdeea', '#d9e6ec', '#e6eee9'],
  rain: ['#878ca6', '#9196ae', '#9ca1b6', '#a7abbf', '#b2b6c7', '#bdc0ce'],
  night: ['#1f2142', '#25284d', '#2c3058', '#333964', '#3b4370', '#454e7d'],
};
const HILLS: Record<Weather, [string, string, string]> = {
  day: ['#b9b3d8', '#9cc7a0', '#86b98a'],
  rain: ['#9a99b4', '#8ea896', '#7d9a85'],
  night: ['#3d3e6b', '#2f4d55', '#28434a'],
};

function buildBackdrop(w: number, h: number, weather: Weather): HTMLCanvasElement {
  return make(w, h, (g) => {
    const bands = BANDS[weather];
    const bh = Math.ceil((h * 0.8) / bands.length);
    bands.forEach((col, i) => {
      R(g, 0, i * bh, w, bh + 1, col);
      if (i > 0) for (let x = (i % 2); x < w; x += 2) R(g, x, i * bh - 1, 1, 1, col); // dither seam
    });
    R(g, 0, bh * bands.length, w, h, bands[bands.length - 1]);
    const [far, mid, near] = HILLS[weather];
    for (let x = 0; x < w; x++) {
      const y1 = h * 0.62 + Math.sin(x / 37) * 9 + Math.sin(x / 13) * 3;
      R(g, x, y1, 1, h, far);
    }
    // a distant village on the far ridge
    for (let i = 0; i < 7; i++) {
      const x = Math.round(w * (0.12 + i * 0.12) + hash(i) * 12);
      const y = Math.round(h * 0.62 + Math.sin(x / 37) * 9 + Math.sin(x / 13) * 3) - 4;
      R(g, x, y, 5, 5, far === '#3d3e6b' ? '#2d2d55' : '#a39cc6');
      R(g, x - 1, y - 1, 7, 1, weather === 'night' ? '#26264a' : '#8f86b6');
      R(g, x + 1, y - 2, 3, 1, weather === 'night' ? '#26264a' : '#8f86b6');
    }
    for (let x = 0; x < w; x++) {
      const y2 = h * 0.72 + Math.sin(x / 53 + 2) * 8 + Math.sin(x / 19) * 3;
      R(g, x, y2, 1, h, mid);
      const y3 = h * 0.82 + Math.sin(x / 71 + 5) * 6 + Math.sin(x / 23 + 1) * 2;
      R(g, x, y3, 1, h, near);
    }
    // little trees on the mid hill
    for (let i = 0; i < w / 18; i++) {
      const x = Math.round(hash(i * 3.3) * w);
      const y = Math.round(h * 0.72 + Math.sin(x / 53 + 2) * 8 + Math.sin(x / 19) * 3);
      E(g, x, y - 2, 3, 3, near);
      R(g, x, y, 1, 2, near);
    }
  });
}

export function Sky() {
  const ref = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const { settings } = useGame();
  const st = useRef({ w: 0, h: 0, s: 3, backdrop: null as HTMLCanvasElement | null, drops: [] as number[][], flies: [] as number[][], star: null as null | number[], birds: null as null | number[] });

  const draw = (t: number, dt: number) => {
    const c = ref.current;
    if (!c) return;
    const s = st.current;
    // Size the buffer from the element itself (not window.inner*), and display it at a
    // whole number of device pixels per art pixel so rain and clouds stay crisp and undistorted.
    const box = wrap.current!;
    const sc = crispScale(3);
    const w = Math.ceil(box.clientWidth / sc), h = Math.ceil(box.clientHeight / sc);
    if (w !== s.w || h !== s.h || sc !== s.s || !s.backdrop || s.backdrop.dataset.weather !== settings.weather) {
      const resized = Math.abs(w - s.w) > 4 || !s.drops.length;
      s.w = w; s.h = h; s.s = sc;
      c.width = w; c.height = h;
      c.style.width = `${w * sc}px`;
      c.style.height = `${h * sc}px`;
      s.backdrop = buildBackdrop(w, h, settings.weather);
      s.backdrop.dataset.weather = settings.weather;
      if (resized) {
        s.drops = Array.from({ length: Math.round((w * h) / (LITE ? 260 : 150)) }, (_, i) => [hash(i) * w, hash(i + 0.5) * h, 0.7 + hash(i + 0.2) * 0.6, i % 6]);
        s.flies = Array.from({ length: LITE ? 10 : 18 }, (_, i) => [hash(i * 2) * w, h * 0.55 + hash(i * 5) * h * 0.4, hash(i * 7) * 6.28]);
      }
    }
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    g.drawImage(s.backdrop, 0, 0);
    const still = settings.reducedMotion;
    const tt = still ? 0 : t;

    // sun / moon
    if (settings.weather === 'day') {
      E(g, w - 34, 26, 11, 11, '#f7e6a6');
      E(g, w - 34, 26, 8, 8, C.gold);
      E(g, w - 36, 24, 4, 4, '#fbe9a9');
    } else if (settings.weather === 'night') {
      for (let i = 0; i < 70; i++) {
        const tw = Math.sin(tt * 2 + i) > 0.6 ? 2 : 1;
        R(g, hash(i * 1.7) * w, hash(i * 2.9) * h * 0.55, tw === 2 && i % 3 === 0 ? 2 : 1, 1, i % 5 === 0 ? C.gold : C.white);
      }
      E(g, w - 40, 30, 9, 9, '#f4ecd0');
      E(g, w - 36, 27, 8, 8, BANDS.night[0]);
      R(g, w - 46, 31, 2, 2, '#ddd3b4');
      // occasional shooting star
      if (!still && !s.star && Math.random() < dt * 0.04) s.star = [hash(t) * w * 0.6, hash(t + 1) * h * 0.25, 0];
      if (s.star) {
        s.star[2] += dt;
        const p = s.star[2] * 60;
        for (let i = 0; i < 8; i++) R(g, s.star[0] + p - i * 2, s.star[1] + (p - i * 2) * 0.4, 1, 1, i ? '#cfd4f2' : C.white);
        if (s.star[2] > 1.2) s.star = null;
      }
    }

    // clouds
    const tone = settings.weather;
    const n = tone === 'rain' ? 7 : 4;
    for (let i = 0; i < n; i++) {
      const cl = cloudSprite(i % 3, tone);
      const speed = 2 + (i % 3);
      const span = w + cl.width * 2;
      const x = ((hash(i * 4.1) * span + tt * speed) % span) - cl.width;
      const y = 6 + hash(i * 8.7) * h * (tone === 'rain' ? 0.35 : 0.3);
      g.globalAlpha = tone === 'rain' ? 0.95 : 0.9;
      g.drawImage(cl, Math.round(x), Math.round(y));
      g.globalAlpha = 1;
    }

    // birds on sunny days
    if (settings.weather === 'day' && !still) {
      if (!s.birds && Math.random() < dt * 0.05) s.birds = [-10, h * (0.15 + Math.random() * 0.25)];
      if (s.birds) {
        s.birds[0] += dt * 18;
        for (let i = 0; i < 3; i++) {
          const bx = s.birds[0] - i * 9, by = s.birds[1] + i * 4;
          const flap = Math.sin(t * 9 + i) > 0;
          R(g, bx - 2, by + (flap ? -1 : 0), 2, 1, C.inkSoft);
          R(g, bx, by, 1, 1, C.inkSoft);
          R(g, bx + 1, by + (flap ? -1 : 0), 2, 1, C.inkSoft);
        }
        if (s.birds[0] > w + 30) s.birds = null;
      }
    }

    // rain
    if (settings.weather === 'rain') {
      for (const d of s.drops) {
        if (!still) {
          d[1] += dt * 150 * d[2];
          d[0] -= dt * 25 * d[2];
          if (d[1] > h) { d[1] = -4; d[0] = Math.random() * (w + 20); }
          if (d[0] < -4) d[0] = w;
        }
        g.globalAlpha = 0.35 + d[2] * 0.3;
        R(g, d[0], d[1], 1, d[2] > 1 ? 4 : 3, '#e4e9f5');
        g.globalAlpha = 1;
      }
    }

    // fireflies at night
    if (settings.weather === 'night') {
      for (const f of s.flies) {
        if (!still) {
          f[2] += dt * 0.7;
          f[0] += Math.cos(f[2]) * dt * 6;
          f[1] += Math.sin(f[2] * 1.3) * dt * 4;
        }
        const on = (Math.sin(tt * 2.2 + f[2] * 3) + 1) / 2;
        if (on > 0.35) {
          g.globalAlpha = on * 0.35;
          R(g, f[0] - 1, f[1] - 1, 3, 3, '#e6f59a');
          g.globalAlpha = 1;
          R(g, f[0], f[1], 1, 1, '#f4ffc4');
        }
      }
    }
  };

  useTicker(draw, !settings.reducedMotion);
  // Redraw on size/weather changes (and once when motion is reduced).
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const id = requestAnimationFrame(() => draw(0, 0));
    const ro = new ResizeObserver(() => draw(0, 0));
    ro.observe(el);
    return () => { cancelAnimationFrame(id); ro.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.weather, settings.reducedMotion]);

  return (
    <div className="sky" ref={wrap} aria-hidden="true">
      <canvas ref={ref} />
    </div>
  );
}
