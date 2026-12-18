import { useEffect, useRef, useState } from 'react';
import { useGame } from '../game/GameContext';
import { rollSpecies, type Species } from '../game/fish';
import { person } from '../pixel/characters';
import { C } from '../pixel/palette';
import { E, R, hash, line } from '../pixel/px';
import { Sprite } from './Sprite';

const W = 200, H = 128, WATER = 62;
type Phase = 'ready' | 'charge' | 'flying' | 'wait' | 'bite' | 'reel' | 'result' | 'lost';

const MSG: Record<Phase, string> = {
  ready: 'Press Space, Enter or tap to start casting.',
  charge: 'Press again to cast! Longer casts reach rarer fish.',
  flying: 'Whoosh…',
  wait: 'Wait for a bite… don’t pull too early.',
  bite: 'A BITE! Press now!',
  reel: 'Hold Space or press and hold to lift the green bar. Keep the fish inside it!',
  result: '',
  lost: '',
};

export function FishingGame() {
  const { fishing, setFishing, settings, sfx } = useGame();
  const dlg = useRef<HTMLDialogElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>('ready');
  const [note, setNote] = useState('');
  const [catchInfo, setCatchInfo] = useState<{ s: Species; cm: number } | null>(null);
  const s = useRef({
    phase: 'ready' as Phase, t: 0, power: 0, bx: 0, by: WATER, target: 0, waitFor: 0, holding: false,
    species: null as Species | null, fishY: 60, fishT: 60, zoneY: 50, zoneV: 0, progress: 0.3, nibble: 0, splash: 0,
  });

  const go = (p: Phase, msg = '') => { s.current.phase = p; s.current.t = 0; setPhase(p); setNote(msg); };

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (fishing && !d.open) { d.showModal(); go('ready'); setCatchInfo(null); requestAnimationFrame(() => d.querySelector<HTMLButtonElement>('[data-main]')?.focus()); }
    if (!fishing && d.open) d.close();
  }, [fishing]);

  const press = () => {
    const st = s.current;
    switch (st.phase) {
      case 'ready': go('charge'); sfx('click'); break;
      case 'charge': st.target = 78 + st.power * 104; go('flying'); sfx('click'); break;
      case 'wait': go('ready', 'Too early! You spooked it. Try again.'); sfx('miss'); break;
      case 'bite':
        st.species = rollSpecies(st.power);
        st.fishY = 60; st.fishT = 60; st.zoneY = 46; st.zoneV = 0; st.progress = 0.35;
        go('reel'); sfx('bite'); break;
      case 'result': case 'lost': go('ready'); setCatchInfo(null); break;
    }
  };

  useEffect(() => {
    if (!fishing) return;
    const down = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        const tgt = e.target as HTMLElement;
        if (tgt.tagName === 'BUTTON' && !tgt.dataset.main && s.current.phase !== 'reel') return;
        e.preventDefault();
        if (!s.current.holding) { s.current.holding = true; if (s.current.phase !== 'reel') press(); }
      }
    };
    const up = (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') s.current.holding = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    let raf = 0, last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      step(dt, now / 1000);
      paint(now / 1000);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fishing]);

  const step = (dt: number, t: number) => {
    const st = s.current;
    st.t += dt;
    st.splash = Math.max(0, st.splash - dt);
    if (st.phase === 'charge') st.power = (Math.sin(st.t * 3.2 - Math.PI / 2) + 1) / 2;
    if (st.phase === 'flying') {
      const k = Math.min(1, st.t / 0.6);
      st.bx = 44 + (st.target - 44) * k;
      st.by = 30 + (WATER - 30) * k - Math.sin(k * Math.PI) * 30;
      if (k >= 1) { st.waitFor = 1.4 + Math.random() * 2.8; st.splash = 0.5; sfx('splash'); go('wait'); }
    }
    if (st.phase === 'wait') {
      st.by = WATER + Math.round(Math.sin(t * 3) * 0.6);
      if (Math.random() < dt * 0.6) st.nibble = 0.15;
      st.nibble = Math.max(0, st.nibble - dt);
      if (st.nibble > 0) st.by += 1;
      if (st.t > st.waitFor) { go('bite'); sfx('bite'); }
    }
    if (st.phase === 'bite') {
      st.by = WATER + 3;
      if (st.t > 0.95) go('lost', 'It nibbled the bait and swam away. Too slow!');
    }
    if (st.phase === 'reel' && st.species) {
      const d = st.species.difficulty;
      const zoneH = Math.round(36 - d * 16);
      // fish darts to new targets
      if (Math.abs(st.fishT - st.fishY) < 2 || Math.random() < dt * (0.6 + d * 2)) st.fishT = 8 + Math.random() * 104;
      st.fishY += Math.sign(st.fishT - st.fishY) * Math.min(Math.abs(st.fishT - st.fishY), dt * (25 + d * 90));
      st.zoneV += (st.holding ? -260 : 200) * dt;
      st.zoneV = Math.max(-110, Math.min(110, st.zoneV));
      st.zoneY += st.zoneV * dt;
      if (st.zoneY < 6) { st.zoneY = 6; st.zoneV *= -0.3; }
      if (st.zoneY > 122 - zoneH) { st.zoneY = 122 - zoneH; st.zoneV *= -0.3; }
      const inside = st.fishY + 4 > st.zoneY && st.fishY + 4 < st.zoneY + zoneH;
      st.progress += (inside ? 0.4 - d * 0.12 : -0.2) * dt;
      if (st.progress >= 1) {
        const sp = st.species;
        const cm = Math.round(sp.minCm + Math.random() * (sp.maxCm - sp.minCm));
        setCatchInfo({ s: sp, cm });
        sfx('catch');
        go('result');
      } else if (st.progress <= 0) { sfx('miss'); go('lost', 'The line went slack. It got away!'); }
    }
  };

  const paint = (t: number) => {
    const c = cv.current;
    if (!c) return;
    const g = c.getContext('2d')!;
    const st = s.current;
    const night = settings.weather === 'night', rain = settings.weather === 'rain';
    const tt = settings.reducedMotion ? 0 : t;
    const sky = night ? ['#25284d', '#333964'] : rain ? ['#9196ae', '#a7abbf'] : ['#aecde3', '#cbdeea'];
    R(g, 0, 0, W, 30, sky[0]); R(g, 0, 30, W, WATER - 30, sky[1]);
    // far shore with a tiny lighthouse
    for (let x = 0; x < W; x++) R(g, x, WATER - 8 + Math.round(Math.sin(x / 11) * 2), 1, 8, night ? '#2f4d55' : rain ? '#7d9a85' : '#86b98a');
    R(g, 160, WATER - 22, 4, 14, C.white); R(g, 160, WATER - 18, 4, 2, C.roseD); R(g, 159, WATER - 24, 6, 2, C.ink);
    if (night || rain) { g.globalAlpha = 0.5 + Math.sin(tt * 3) * 0.3; R(g, 152, WATER - 24, 20, 2, C.gold); g.globalAlpha = 1; }
    if (night) for (let i = 0; i < 30; i++) R(g, hash(i) * W, hash(i + 2) * 28, 1, 1, C.white);
    // water
    R(g, 0, WATER, W, H - WATER, night ? '#2c3a68' : rain ? '#7f93b3' : C.blue);
    for (let i = 0; i < 40; i++) {
      const x = (hash(i * 3) * W + tt * (4 + (i % 3) * 3)) % W;
      const y = WATER + 4 + hash(i * 5) * (H - WATER - 6);
      R(g, x, y, 4 + (i % 3) * 2, 1, night ? '#3d4d82' : rain ? '#93a6c3' : '#a9c6e0');
    }
    if (rain) for (let i = 0; i < 50; i++) { const x = (hash(i) * W + tt * 20) % W, y = (hash(i + 1) * H + tt * 120) % H; R(g, x, y, 1, 3, '#e4e9f5'); }
    // dock
    R(g, 0, WATER - 4, 52, 4, C.wood); R(g, 0, WATER - 4, 52, 1, '#c9976b');
    for (let x = 4; x < 52; x += 12) R(g, x, WATER, 3, 16, C.woodD);
    // angler
    const hero = person('right', Math.floor(tt * 1.5) % 2 && st.phase === 'reel' ? 1 : 0);
    g.drawImage(hero, 30, WATER - 4 - hero.height + 1);
    // rod and line
    const bend = st.phase === 'reel' ? 4 + Math.sin(tt * 20) * 1.5 : st.phase === 'bite' ? 3 : 0;
    const tipX = 58, tipY = 22 + bend;
    line(g, 41, WATER - 12, tipX, tipY, C.woodD);
    if (st.phase !== 'ready' && st.phase !== 'charge') {
      const bx = st.phase === 'reel' || st.phase === 'result' || st.phase === 'lost' ? st.target : st.bx;
      const by = st.phase === 'reel' ? WATER + 2 : st.by;
      g.globalAlpha = 0.8;
      for (let k = 0; k <= 20; k++) {
        const u = k / 20;
        R(g, tipX + (bx - tipX) * u, tipY + (by - tipY) * u + Math.sin(u * Math.PI) * 6, 1, 1, C.white);
      }
      g.globalAlpha = 1;
      if (st.phase !== 'result' && st.phase !== 'lost') {
        R(g, bx - 1, by - 3, 3, 3, C.white); R(g, bx - 1, by, 3, 2, C.roseD);
      }
      if (st.phase === 'bite') {
        R(g, bx - 1, by - 16, 3, 8, C.gold); R(g, bx - 1, by - 6, 3, 2, C.gold);
        E(g, bx, by + 2, 5 + Math.round(st.t * 6), 1, '#d3e2f0');
      }
      if (st.splash > 0) for (let i = 0; i < 6; i++) R(g, bx - 6 + i * 2.4, by - 2 - Math.sin(i) * 4 * (st.splash / 0.5), 1, 2, C.white);
    }
    // power meter
    if (st.phase === 'charge') {
      R(g, 8, 8, 64, 8, C.ink); R(g, 9, 9, 62, 6, C.cream2);
      R(g, 9, 9, Math.round(62 * st.power), 6, st.power > 0.75 ? C.roseD : st.power > 0.4 ? C.gold : C.green);
      g.fillStyle = C.ink; g.font = '8px "Pixelify Sans", monospace'; g.fillText('POWER', 76, 15);
    }
    // reel meter
    if (st.phase === 'reel' && st.species) {
      const d = st.species.difficulty, zoneH = Math.round(36 - d * 16);
      R(g, 176, 4, 18, 120, C.ink); R(g, 178, 6, 14, 116, night ? '#1c2648' : '#36507a');
      R(g, 179, st.zoneY, 12, zoneH, C.green); R(g, 179, st.zoneY, 12, 1, '#d9f2c6');
      R(g, 181, st.fishY, 8, 5, C.gold); R(g, 179, st.fishY + 1, 2, 3, C.goldD); R(g, 187, st.fishY + 1, 1, 1, C.ink);
      R(g, 168, 4, 6, 120, C.ink); R(g, 169, 5, 4, 118, C.cream2);
      const ph = Math.round(118 * st.progress);
      R(g, 169, 5 + 118 - ph, 4, ph, st.progress > 0.7 ? C.green : st.progress > 0.3 ? C.gold : C.roseD);
    }
  };

  const hold = (on: boolean) => { s.current.holding = on; };

  return (
    <dialog ref={dlg} className="fishing" aria-labelledby="fish-title" onClose={() => setFishing(false)}>
      <div className="fishing__cab">
        <div className="fishing__marquee">
          <h2 id="fish-title">Caspian Catch</h2>
          <button className="xbtn" onClick={() => setFishing(false)} aria-label="Close fishing game">×</button>
        </div>
        <div className="fishing__screen">
          <canvas
            ref={cv}
            width={W}
            height={H}
            className="fishing__canvas"
            onPointerDown={(e) => { e.preventDefault(); hold(true); if (s.current.phase !== 'reel') press(); }}
            onPointerUp={() => hold(false)}
            onPointerLeave={() => hold(false)}
            role="img"
            aria-label="A dock on the Caspian Sea with a fishing line in the water"
          />
          {phase === 'result' && catchInfo && (
            <div className="fishing__card">
              <p className="fishing__got">{catchInfo.s.release ? 'Whoa!' : 'You caught a'}</p>
              <Sprite src={catchInfo.s.sprite()} scale={4} />
              <h3>{catchInfo.s.name}</h3>
              <p className="fishing__cm">{catchInfo.cm} cm{catchInfo.s.release ? ' · released' : ''}</p>
              <p>{catchInfo.s.text}</p>
              <button className="pbtn" onClick={press} autoFocus>Cast again</button>
            </div>
          )}
          {phase === 'lost' && (
            <div className="fishing__card">
              <h3>Aw, shucks.</h3>
              <p>{note}</p>
              <button className="pbtn" onClick={press} autoFocus>Try again</button>
            </div>
          )}
        </div>
        <p className="fishing__msg" aria-live="assertive">{note && phase === 'ready' ? note : MSG[phase]}</p>
        <div className="fishing__controls">
          <button
            className="pbtn pbtn--big"
            data-main="1"
            onPointerDown={(e) => { e.preventDefault(); hold(true); if (s.current.phase !== 'reel') press(); }}
            onPointerUp={() => hold(false)}
            onPointerLeave={() => hold(false)}
            onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); }}
          >
            {phase === 'reel' ? 'Hold to reel' : phase === 'charge' ? 'Cast!' : phase === 'bite' ? 'Hook it!' : phase === 'wait' ? 'Waiting…' : 'Start'}
          </button>
          <span className="fishing__tip">Space bar works too.</span>
        </div>
      </div>
    </dialog>
  );
}
