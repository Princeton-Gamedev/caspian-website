import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LITE, crispScale, useGame, useTicker } from '../game/GameContext';
import { PLACES, TH, TW, hitTest, poke, renderTown, updateTown, type Place } from '../pixel/town';
import type { Sfx } from '../game/sound';

const ZOOM = 2.6;
/** Developer-only map debug view: needs a debug build *and* `debug=map` in the URL. */
const DEBUG = __MAP_DEBUG__ && typeof location !== 'undefined' && /debug=map/.test(location.href);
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
  const dbg = useRef<HTMLCanvasElement>(null);
  const dbgMod = useRef<typeof import('../pixel/townDebug') | null>(null);
  useEffect(() => {
    if (!__MAP_DEBUG__ || !DEBUG) return;
    import('../pixel/townDebug').then((m) => { dbgMod.current = m; m.debugReport(); });
  }, []);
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
    if (__MAP_DEBUG__ && DEBUG && dbgMod.current && dbg.current) {
      const q = new URLSearchParams(location.href.split('?')[1] ?? '');
      const only = q.get('layers');
      const on = (k: string) => !only || only.split(',').includes(k);
      dbgMod.current.drawDebug(dbg.current.getContext('2d')!, { footprints: on('footprints'), walk: on('walk'), routes: on('routes'), windows: on('windows'), anchors: on('anchors') });
    }
  }, [settings.reducedMotion, settings.weather]);

  useTicker(draw, visible && !settings.reducedMotion);
  useEffect(() => { draw(0, 0); }, [draw, scale]);

  const go = (p: Place) => {
    sfx('open');
    if (settings.reducedMotion) { nav(p.path, { state: { from: p.id } }); return; }
    setZoom({ id: p.id, on: true, animate: true });
    setTimeout(() => nav(p.path, { state: { from: p.id } }), 600);
  };

  const toArt = (e: React.MouseEvent) => {
    const r = cv.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * TW, ((e.clientY - r.top) / r.height) * TH] as const;
  };

  /** Creatures and students can be poked even when they wander through a place's link area. */
  const pokeActor = (e: React.MouseEvent) => {
    const [x, y] = toArt(e);
    const h = hitTest(x, y);
    if (!h || !['tiger', 'squirrel', 'student'].includes(h.kind)) return false;
    const s = poke(h, x, y, settings.weather);
    if (s) sfx(s as Sfx);
    return true;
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
            aria-label="An illustrated, rainy Princeton campus seen from the south: Nassau Street and FitzRandolph Gate at the top; Blair Arch and its steps on the west, Nassau Hall in the middle, the University Chapel with Firestone Library behind it on the east; Cannon Green between Whig and Clio Halls, a posting kiosk, the Engineering Quad, and the boathouse on Lake Carnegie."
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
          {__MAP_DEBUG__ && DEBUG && <canvas ref={dbg} className="townmap__debug" width={TW * 4} height={TH * 4} aria-hidden="true" />}
          {PLACES.map((p) => {
            const [x, y, w, h] = p.rect;
            return (
              <a
                key={p.id}
                href={`#${p.path}`}
                aria-label={`${p.name}: ${p.landmark}`}
                className="place"
                style={{ left: pct(x, TW), top: pct(y, TH), width: pct(w, TW), height: pct(h, TH) }}
                onClick={(e) => { e.preventDefault(); if (e.detail > 0 && pokeActor(e)) return; go(p); }}
              >
                <span className="place__label" style={{ left: pct(p.label[0] - x, w), top: pct(p.label[1] - y, h) }}>
                  {p.name}
                  <small aria-hidden="true">{p.landmark}</small>
                </span>
              </a>
            );
          })}
        </div>
      </div>
      {pannable && <p className="townmap__hint" aria-hidden="true">Swipe to look around</p>}
    </div>
  );
}
