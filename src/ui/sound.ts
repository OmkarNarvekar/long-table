// A very little sound, off by default. Everything is made in the browser out of noise and a few sine waves: a sheet of
// paper sliding across a desk, a pen tick, a church bell a long way off, a thump a long way further. No files, nothing
// looped, and nothing at all while the page is still.

export type SoundName = 'letter' | 'choose' | 'toll' | 'shot' | 'knock' | 'tick' | 'bell';

type Make = (ac: BaseAudioContext, out: AudioNode, t: number, noise: AudioBuffer) => number;

/** One second of noise, shared by everything that needs a hiss. */
function noiseBuffer(ac: BaseAudioContext): AudioBuffer {
  const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = b.getChannelData(0);
  let seed = 0x2545f491; // the same hiss every time, so a sound is the same sound
  for (let i = 0; i < d.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; d[i] = (seed / 0xffffffff) * 2 - 1; }
  return b;
}

/** A burst of noise through one filter, with a quick attack and a long, soft fall. Returns when it is over. */
function hiss(ac: BaseAudioContext, out: AudioNode, noise: AudioBuffer, t: number, o: { type: BiquadFilterType; from: number; to?: number; q?: number; peak: number; attack?: number; fall: number; offset?: number }): number {
  const src = ac.createBufferSource();
  src.buffer = noise;
  const f = ac.createBiquadFilter();
  f.type = o.type; f.Q.value = o.q ?? 0.7;
  f.frequency.setValueAtTime(o.from, t);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.fall);
  const g = ac.createGain();
  const a = o.attack ?? 0.008;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + o.fall);
  src.connect(f).connect(g).connect(out);
  src.start(t, o.offset ?? 0, a + o.fall + 0.05);
  return t + a + o.fall;
}

/** A sine that starts at one pitch and settles at another, with its own fall. */
function tone(ac: BaseAudioContext, out: AudioNode, t: number, o: { from: number; to?: number; peak: number; fall: number; attack?: number }): number {
  const osc = ac.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(o.from, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + o.fall);
  const g = ac.createGain();
  const a = o.attack ?? 0.004;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + o.fall);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + a + o.fall + 0.05);
  return t + a + o.fall;
}

export const SOUNDS: Record<SoundName, Make> = {
  // a sheet of paper slid across a desk, and set down
  letter: (ac, out, t, noise) => {
    hiss(ac, out, noise, t, { type: 'bandpass', from: 3400, to: 900, q: 0.8, peak: 0.28, attack: 0.03, fall: 0.2 });
    return hiss(ac, out, noise, t + 0.22, { type: 'lowpass', from: 700, peak: 0.22, fall: 0.07, offset: 0.4 });
  },
  // a pen tick, or a ledger page
  choose: (ac, out, t, noise) => hiss(ac, out, noise, t, { type: 'highpass', from: 2200, q: 0.5, peak: 0.2, attack: 0.002, fall: 0.025, offset: 0.2 }),
  // two knuckles on a door, on the other side of a room
  knock: (ac, out, t, noise) => { for (const q of [0, 0.16]) { tone(ac, out, t + q, { from: 170, to: 90, peak: 0.26, fall: 0.07, attack: 0.002 }); hiss(ac, out, noise, t + q, { type: 'lowpass', from: 900, peak: 0.12, attack: 0.002, fall: 0.04, offset: 0.3 }); } return t + 0.3; },
  // a watch, held close
  tick: (ac, out, t, noise) => hiss(ac, out, noise, t, { type: 'highpass', from: 4200, q: 0.6, peak: 0.07, attack: 0.001, fall: 0.012, offset: 0.6 }),
  // a police bell, three streets off
  bell: (ac, out, t) => { let end = t; for (let i = 0; i < 6; i++) end = tone(ac, out, t + i * 0.11, { from: 1180, peak: 0.07, fall: 0.16, attack: 0.002 }); return end; },
  // one stroke of a bell from the church at the end of the street, a long way off
  toll: (ac, out, t) => {
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 1700;
    lp.connect(out);
    const f = 196;
    let end = t;
    for (const [ratio, peak, fall] of [[1, 0.24, 3.4], [2.02, 0.13, 2.4], [2.76, 0.09, 1.7], [5.4, 0.03, 0.9]] as const) end = Math.max(end, tone(ac, lp, t, { from: f * ratio, peak, fall, attack: 0.006 }));
    return end;
  },
  // a shot a long way off, off the brick, and its echo
  shot: (ac, out, t, noise) => {
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 900;
    lp.connect(out);
    tone(ac, lp, t, { from: 120, to: 42, peak: 0.34, fall: 0.2, attack: 0.002 });
    hiss(ac, lp, noise, t, { type: 'lowpass', from: 1400, to: 300, peak: 0.3, attack: 0.002, fall: 0.11 });
    return hiss(ac, lp, noise, t + 0.2, { type: 'lowpass', from: 500, peak: 0.08, attack: 0.01, fall: 0.35, offset: 0.5 });
  },
};

/** Renders a sound without playing it: for checking that it is not silent, not too loud and not endless. */
export async function render(name: SoundName): Promise<{ seconds: number; peak: number; rms: number }> {
  const sr = 22050;
  const ac = new OfflineAudioContext(1, sr * 6, sr);
  const g = ac.createGain();
  g.connect(ac.destination);
  const end = SOUNDS[name](ac, g, 0, noiseBuffer(ac));
  const buf = await ac.startRendering();
  const d = buf.getChannelData(0);
  let peak = 0, sum = 0, last = 0;
  for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; sum += d[i] * d[i]; if (a > 0.002) last = i; }
  return { seconds: Math.max(end, last / sr), peak, rms: Math.sqrt(sum / d.length) };
}

// ---------------------------------------------------------------- the switch

let ac: AudioContext | undefined;
let master: GainNode | undefined;
let noise: AudioBuffer | undefined;
let enabled = (() => { try { return localStorage.getItem('lt-sound') === 'on'; } catch { return false; } })();
const lastAt = new Map<SoundName, number>();

export const soundEnabled = () => enabled;

export function setSoundEnabled(on: boolean) {
  enabled = on;
  try { localStorage.setItem('lt-sound', on ? 'on' : 'off'); } catch { /* private mode */ }
  if (on) play('choose', { ping: true });
}

function ensure(): boolean {
  try {
    if (!ac) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return false;
      ac = new Ctor();
      master = ac.createGain();
      master.gain.value = 0.55;
      master.connect(ac.destination);
      noise = noiseBuffer(ac);
    }
    if (ac.state === 'suspended') void ac.resume();
    return true;
  } catch { return false; }
}

/** Plays a sound if sound is on. The same sound is never played twice within a few seconds, whatever the clock is doing. */
export function play(name: SoundName, o: { ignoreGap?: boolean; ping?: boolean } = {}) {
  if (!enabled && !o.ping) return;
  if (!ensure() || !ac || !master || !noise) return;
  const now = ac.currentTime;
  const gap = name === 'choose' ? 0.05 : name === 'toll' ? 6 : 2.5;
  if (!o.ignoreGap && now - (lastAt.get(name) ?? -99) < gap) return;
  lastAt.set(name, now);
  try { SOUNDS[name](ac, master, now + 0.01, noise); } catch { /* a browser without the nodes: no sound, no harm */ }
}

/** Bell strokes for the end of a book: one for a house that ends, three for a century. */
export function tolls(n: number) {
  if (!enabled) return;
  for (let i = 0; i < n; i++) window.setTimeout(() => play('toll', { ignoreGap: true }), i * 2600);
}
