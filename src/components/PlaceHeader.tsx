import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LITE, useGame, useTicker } from '../game/GameContext';
import { PLACES, TH, TW, cropFor, hitTest, poke, renderTown, updateTown } from '../pixel/town';
import { make } from '../pixel/px';
import type { Sfx } from '../game/sound';

/**
 * Page header: a close-up of the place on the map, so arriving on a page
 * feels like the map zoomed in. Still interactive (the cat lives here too).
 */
export function PlaceHeader({ id, title, intro }: { id: string; title: string; intro?: string }) {
  const { settings, sfx } = useGame();
  const cv = useRef<HTMLCanvasElement>(null);
  const world = useRef(make(TW, TH, () => {}));
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 640px)').matches);
  useEffect(() => {
    const m = window.matchMedia('(max-width: 640px)');
    const on = () => setNarrow(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  const [cx, cy, cw, ch] = cropFor(id, narrow ? 112 : 176, narrow ? 64 : 62);

  const draw = useCallback((t: number, dt: number) => {
    const g = cv.current?.getContext('2d');
    if (!g) return;
    if (!settings.reducedMotion) updateTown(dt);
    const wg = world.current.getContext('2d')!;
    renderTown(wg, settings.reducedMotion ? 0 : t, settings.weather, LITE);
    g.imageSmoothingEnabled = false;
    g.clearRect(0, 0, cw, ch);
    g.drawImage(world.current, cx, cy, cw, ch, 0, 0, cw, ch);
  }, [settings.reducedMotion, settings.weather, cx, cy, cw, ch]);

  useTicker(draw, !settings.reducedMotion);
  useEffect(() => { draw(0, 0); }, [draw]);

  return (
    <header className="place-header">
      <div className="place-header__art" style={{ aspectRatio: `${cw} / ${ch}` }}>
        <canvas
          ref={cv}
          width={cw}
          height={ch}
          aria-hidden="true"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const x = cx + ((e.clientX - r.left) / r.width) * cw, y = cy + ((e.clientY - r.top) / r.height) * ch;
            const s = poke(hitTest(x, y), x, y, settings.weather);
            if (s) sfx(s as Sfx);
            if (settings.reducedMotion) requestAnimationFrame(() => draw(0, 0));
          }}
        />
        <Link to="/" state={{ from: id }} className="back-to-map">
          <span aria-hidden="true">←</span> Back to the map
        </Link>
      </div>
      <div className="place-header__title">
        <p className="place-header__where">{PLACES.find((p) => p.id === id)?.landmark}</p>
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
      </div>
    </header>
  );
}
