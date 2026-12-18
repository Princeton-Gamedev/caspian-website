import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LITE, crispScale, useGame, useTicker } from '../game/GameContext';
import { PLACES, TH, TW, hitTest, poke, renderTown, updateTown, type Place } from '../pixel/town';
import type { Sfx } from '../game/sound';

const ZOOM = 2.6;
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

/**
 * The illustrated map. Places are real links layered over the art; the
 * rest of the scene (windows, cat, frog, seal, water) responds to clicks.
 */
export function TownMap() {
  const { settings, sfx } = useGame();
  const nav = useNavigate();
  const loc = useLocation();
  const from = (loc.state as { from?: string } | null)?.from;
  const scroller = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [scale, setScale] = useState(0);
  const [visible, setVisible] = useState(true);
  // Zoom state: `on` = scaled into a place; `animate` = use a CSS transition.
  const [zoom, setZoom] = useState<{ id: string; on: boolean; animate: boolean }>(
    from && !settings.reducedMotion ? { id: from, on: true, animate: false } : { id: '', on: false, animate: false },
  );
  const [pannable, setPannable] = useState(false);

  // Size the map at a whole number of device pixels per art pixel so it stays crisp.
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    // Measure the space the map is allowed to take (its frame shrinks to fit the map).
    const host = el.parentElement!.parentElement!;
    const measure = () => {
      const cw = host.clientWidth - 28;
      const dpr = window.devicePixelRatio || 1;
      const fit = Math.floor((cw * dpr) / TW) / dpr;
      let s = Math.max(crispScale(1.5), fit);
      if (cw < 700) {
        // Small screens: keep the map tall enough to read, and let it pan sideways.
        const targetH = Math.min(window.innerHeight * 0.6, 440);
        s = Math.max(fit, crispScale(targetH / TH));
      }
      setScale(s);
      setPannable(TW * s > cw + 2);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    return () => ro.disconnect();
  }, []);

  // Start panned to the interesting part (or to where the visitor came from).
  useEffect(() => {
    const el = scroller.current;
    if (!el || !scale || !pannable) return;
    const target = PLACES.find((p) => p.id === from);
    const fx = target ? target.focus[0] : TW * 0.45;
    el.scrollLeft = Math.max(0, fx * scale - el.clientWidth / 2);
  }, [scale, pannable, from]);

  // Arriving from a page: start zoomed in on that place, then pull back.
  useEffect(() => {
    if (!zoom.on || zoom.animate || !scale) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setZoom((z) => ({ ...z, on: false, animate: true }))));
    const done = setTimeout(() => setZoom({ id: '', on: false, animate: false }), 1000);
    return () => { cancelAnimationFrame(id); clearTimeout(done); };
  }, [zoom.on, zoom.animate, scale]);

  // Pause drawing when the map is scrolled out of view.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.02 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const draw = useCallback((t: number, dt: number) => {
    const g = cv.current?.getContext('2d');
    if (!g) return;
    if (!settings.reducedMotion) updateTown(dt);
    renderTown(g, settings.reducedMotion ? 0 : t, settings.weather, LITE);
  }, [settings.reducedMotion, settings.weather]);

  useTicker(draw, visible && !settings.reducedMotion);
  useEffect(() => { draw(0, 0); }, [draw, scale]);

  const go = (p: Place) => {
    sfx('open');
    if (settings.reducedMotion) { nav(p.path, { state: { from: p.id } }); return; }
    setZoom({ id: p.id, on: true, animate: true });
    setTimeout(() => nav(p.path, { state: { from: p.id } }), 600);
  };

  const toArt = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * TW, ((e.clientY - r.top) / r.height) * TH] as const;
  };

  const zp = PLACES.find((p) => p.id === zoom.id);
  const style = {
    width: scale ? TW * scale : '100%',
    height: scale ? TH * scale : undefined,
    transformOrigin: zp ? `${pct(zp.focus[0], TW)} ${pct(zp.focus[1], TH)}` : '50% 50%',
    transform: zoom.on ? `scale(${ZOOM})` : 'none',
    transition: !zoom.animate ? 'none' : zoom.on ? 'transform 0.6s cubic-bezier(.55,0,.8,.3), opacity 0.6s' : 'transform 0.9s cubic-bezier(.2,.7,.2,1)',
  };

  return (
    <div className={`townmap ${pannable ? '' : 'is-fit'}`}>
      <div ref={scroller} className={`townmap__scroller ${pannable ? 'is-pannable' : ''}`} tabIndex={pannable ? 0 : -1} aria-label={pannable ? 'Map. Swipe or scroll sideways to look around.' : undefined}>
        <div ref={inner} className={`townmap__inner ${zoom.on ? 'is-zooming' : ''}`} style={style}>
          <canvas
            ref={cv}
            width={TW}
            height={TH}
            className="townmap__canvas"
            role="img"
            aria-label="An illustrated seaside town on the Caspian coast: a clubhouse, a lighthouse, a bandstand, a post office, a pier with an arcade, and a jetty with a sailboat."
            onClick={(e) => {
              const [x, y] = toArt(e);
              const s = poke(hitTest(x, y), x, y, settings.weather);
              if (s) sfx(s as Sfx);
              if (settings.reducedMotion) requestAnimationFrame(() => draw(0, 0));
            }}
            onMouseMove={(e) => {
              const [x, y] = toArt(e);
              const h = hitTest(x, y);
              e.currentTarget.style.cursor = h && h.kind !== 'water' ? 'pointer' : '';
            }}
          />
          {PLACES.map((p) => {
            const [x, y, w, h] = p.rect;
            return (
              <a
                key={p.id}
                href={`#${p.path}`}
                className="place"
                style={{ left: pct(x, TW), top: pct(y, TH), width: pct(w, TW), height: pct(h, TH) }}
                onClick={(e) => { e.preventDefault(); go(p); }}
              >
                <span className="place__label" style={{ left: pct(p.label[0] - x, w), top: pct(p.label[1] - y, h) }}>{p.name}</span>
              </a>
            );
          })}
        </div>
      </div>
      {pannable && <p className="townmap__hint" aria-hidden="true">Swipe to look around</p>}
    </div>
  );
}
