import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { play, rainAmbience, type Sfx } from './sound';

export type Weather = 'day' | 'night' | 'rain';
export interface Settings {
  weather: Weather;
  sound: boolean;
  reducedMotion: boolean;
}

const KEY = 'caspian-games-settings-v2';
const mq = (q: string) => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches;

function load(): Settings {
  const defaults: Settings = { weather: 'rain', sound: false, reducedMotion: mq('(prefers-reduced-motion: reduce)') };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...defaults, ...JSON.parse(raw) };
  } catch { /* storage unavailable */ }
  return defaults;
}

/** Rough device budget: phones and low-core devices get fewer particles and a lower frame rate. */
export const LITE = typeof navigator !== 'undefined' && (mq('(max-width: 640px)') || (navigator.hardwareConcurrency ?? 8) <= 4);

interface Ctx {
  settings: Settings;
  set: <K extends keyof Settings>(k: K, v: Settings[K]) => void;
  sfx: (s: Sfx) => void;
  fishing: boolean;
  setFishing: (b: boolean) => void;
}

const C = createContext<Ctx | null>(null);
export const useGame = () => useContext(C)!;

export function GameProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load);
  const [fishing, setFishing] = useState(false);
  const soundRef = useRef(settings.sound);
  soundRef.current = settings.sound;

  const set = useCallback(<K extends keyof Settings>(k: K, v: Settings[K]) => setSettings((s) => ({ ...s, [k]: v })), []);
  const sfx = useCallback((s: Sfx) => { if (soundRef.current) play(s); }, []);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* ignore */ }
    const h = document.documentElement;
    h.dataset.weather = settings.weather;
    h.dataset.motion = settings.reducedMotion ? 'reduced' : 'full';
  }, [settings]);

  useEffect(() => { rainAmbience(settings.sound && settings.weather === 'rain'); }, [settings.sound, settings.weather]);

  const value = useMemo(() => ({ settings, set, sfx, fishing, setFishing }), [settings, set, sfx, fishing]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

/**
 * requestAnimationFrame loop capped at `fps` that pauses when the tab is hidden
 * or when `active` is false.
 */
export function useTicker(cb: (t: number, dt: number) => void, active: boolean, fps = LITE ? 20 : 30) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    if (!active) return;
    let raf = 0, last = performance.now(), acc = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      acc += dt;
      if (acc < 1 / fps) return;
      ref.current(now / 1000, acc);
      acc = 0;
    };
    raf = requestAnimationFrame(loop);
    const vis = () => { last = performance.now(); };
    document.addEventListener('visibilitychange', vis);
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis); };
  }, [active, fps]);
}

/** Integer device-pixel scale for crisp pixel art: CSS pixels per art pixel. */
export function crispScale(targetCssPerPx: number) {
  const dpr = window.devicePixelRatio || 1;
  const device = Math.max(1, Math.round(targetCssPerPx * dpr));
  return device / dpr;
}
