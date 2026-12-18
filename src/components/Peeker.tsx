import { useEffect, useRef, useState } from 'react';
import { useGame } from '../game/GameContext';
import { seal } from '../pixel/characters';
import { url } from '../pixel/px';

/**
 * Every so often a seal pup peeks over the top edge of a content panel,
 * looks around, and ducks back down. Tap it and it blinks and dives.
 */
export function Peeker() {
  const { settings, sfx } = useGame();
  const [spot, setSpot] = useState<{ left: number; top: number; flip: boolean } | null>(null);
  const [phase, setPhase] = useState<'up' | 'down' | 'blink'>('down');
  const timers = useRef<number[]>([]);

  useEffect(() => {
    if (settings.reducedMotion) return;
    const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
    const schedule = (ms: number) => timers.current.push(window.setTimeout(appear, ms));
    function appear() {
      const vh = window.innerHeight;
      const boxes = [...document.querySelectorAll<HTMLElement>('.peek')].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.top > 110 && r.top < vh - 140 && r.width > 220;
      });
      if (!boxes.length || document.hidden) { schedule(12000); return; }
      const el = boxes[Math.floor(Math.random() * boxes.length)];
      const r = el.getBoundingClientRect();
      const left = r.left + window.scrollX + r.width * (0.62 + Math.random() * 0.28) - 24;
      setSpot({ left, top: r.top + window.scrollY, flip: Math.random() > 0.5 });
      setPhase('up');
      timers.current.push(window.setTimeout(() => setPhase('down'), 5200));
      timers.current.push(window.setTimeout(() => setSpot(null), 5800));
      schedule(45000 + Math.random() * 45000);
    }
    schedule(20000 + Math.random() * 15000);
    return clear;
  }, [settings.reducedMotion]);

  if (!spot || settings.reducedMotion) return null;
  const img = seal(phase === 'blink' ? 'blink' : 'idle');
  return (
    <div className="peeker" style={{ left: spot.left, top: spot.top - 34 }}>
      <button
        className={`peeker__seal is-${phase}`}
        aria-label="A seal pup peeking out"
        style={{ transform: spot.flip ? 'scaleX(-1)' : undefined }}
        onClick={() => {
          sfx('splash');
          setPhase('blink');
          timers.current.push(window.setTimeout(() => setPhase('down'), 350));
          timers.current.push(window.setTimeout(() => setSpot(null), 900));
        }}
      >
        <img src={url(img)} width={48} height={44} alt="" draggable={false} />
      </button>
    </div>
  );
}
