/** Tiny synthesized sound effects (no audio files). Silent until the visitor enables sound. */
let ctx: AudioContext | null = null;
let rainNode: { src: AudioBufferSourceNode; gain: GainNode } | null = null;

function ac(): AudioContext | null {
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'square', vol = 0.05) {
  const a = ac();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, a.currentTime + start);
  g.gain.setValueAtTime(vol, a.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + start + dur);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + start);
  o.stop(a.currentTime + start + dur + 0.02);
}

function noiseBuffer(a: AudioContext, secs: number) {
  const b = a.createBuffer(1, a.sampleRate * secs, a.sampleRate);
  const d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04;
    d[i] = last * 3.2;
  }
  return b;
}

export type Sfx = 'click' | 'coin' | 'boop' | 'splash' | 'bite' | 'catch' | 'miss' | 'open' | 'ribbit' | 'drip' | 'purr' | 'light';

export function play(name: Sfx) {
  switch (name) {
    case 'click': tone(660, 0, 0.05, 'square', 0.03); break;
    case 'open': tone(440, 0, 0.06); tone(660, 0.06, 0.08); break;
    case 'coin': tone(988, 0, 0.08); tone(1319, 0.08, 0.25); break;
    case 'boop': tone(520, 0, 0.06, 'triangle', 0.08); tone(780, 0.05, 0.1, 'triangle', 0.06); break;
    case 'ribbit': tone(180, 0, 0.07, 'sawtooth', 0.04); tone(150, 0.09, 0.09, 'sawtooth', 0.04); break;
    case 'drip': tone(1200, 0, 0.04, 'sine', 0.06); tone(700, 0.03, 0.12, 'sine', 0.05); break;
    case 'purr': for (let i = 0; i < 6; i++) tone(70 + (i % 2) * 8, i * 0.09, 0.08, 'triangle', 0.05); break;
    case 'light': tone(980, 0, 0.03, 'square', 0.02); break;
    case 'bite': tone(880, 0, 0.05); tone(880, 0.08, 0.05); break;
    case 'catch': [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.07, 0.15, 'triangle', 0.07)); break;
    case 'miss': tone(300, 0, 0.12, 'square', 0.04); tone(200, 0.12, 0.2, 'square', 0.04); break;
    case 'splash': {
      const a = ac();
      if (!a) return;
      const s = a.createBufferSource();
      s.buffer = noiseBuffer(a, 0.4);
      const g = a.createGain();
      g.gain.setValueAtTime(0.25, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.4);
      s.connect(g).connect(a.destination);
      s.start();
      break;
    }
  }
}

/** Soft brown-noise rain bed. */
export function rainAmbience(on: boolean) {
  const a = on ? ac() : ctx;
  if (!a) return;
  if (on && !rainNode) {
    const src = a.createBufferSource();
    src.buffer = noiseBuffer(a, 3);
    src.loop = true;
    const filter = a.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const gain = a.createGain();
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(0.12, a.currentTime + 1.5);
    src.connect(filter).connect(gain).connect(a.destination);
    src.start();
    rainNode = { src, gain };
  } else if (!on && rainNode) {
    const n = rainNode;
    rainNode = null;
    n.gain.gain.linearRampToValueAtTime(0, a.currentTime + 0.6);
    setTimeout(() => n.src.stop(), 700);
  }
}
