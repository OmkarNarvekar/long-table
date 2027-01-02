// The players. Most of them are recordings of real instruments (an upright piano, a plucked double bass, a trumpet with a mute in it, a clarinet,
// a tuba, a violin, strings, a church organ, a harp, drums), and each knows how it is played: how fast a note comes in, whether it can be held,
// where it sits between the loudspeakers. The ones that came later (an electric piano, a synthesiser, a drum machine) are made here out of
// plain waves, which is what they were. To add a player, add a row to PLAYERS or a function to SYNTHS.
import { ensure, hitOf, notesOf, width, type Bus, type Desk } from './engine';

export const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

interface Player { from: string; gain: number; attack: number; release: number; pan: number; room: number; hall?: number; /** Softer notes are darker. */ dark?: number; held?: boolean }
const PLAYERS: Record<string, Player> = {
  piano: { from: 'piano', gain: 0.5, attack: 0.002, release: 0.28, pan: -0.25, room: 0.16, dark: 1 },
  bass: { from: 'bass', gain: 0.27, attack: 0.002, release: 0.12, pan: 0.1, room: 0.06 },
  trumpet: { from: 'trumpet', gain: 0.42, attack: 0.035, release: 0.16, pan: 0.2, room: 0.3, held: true },
  clarinet: { from: 'clarinet', gain: 0.4, attack: 0.04, release: 0.14, pan: 0.3, room: 0.26, held: true },
  tuba: { from: 'tuba', gain: 0.6, attack: 0.004, release: 0.1, pan: 0.15, room: 0.12 },
  violin: { from: 'violin', gain: 0.34, attack: 0.07, release: 0.22, pan: -0.15, room: 0.2, hall: 0.12, held: true },
  cellos: { from: 'cellos', gain: 0.3, attack: 0.25, release: 0.5, pan: 0.35, room: 0.1, hall: 0.2, held: true },
  violins: { from: 'violins', gain: 0.24, attack: 0.3, release: 0.55, pan: -0.35, room: 0.1, hall: 0.2, held: true },
  organ: { from: 'organ', gain: 0.3, attack: 0.09, release: 0.35, pan: 0, room: 0, hall: 0.5, held: true },
  harp: { from: 'harp', gain: 0.5, attack: 0.002, release: 0.5, pan: -0.4, room: 0.22 },
  glock: { from: 'glock', gain: 0.22, attack: 0.001, release: 0.6, pan: 0.4, room: 0.3 },
  // the same glockenspiel two octaves down, which is near enough a vibraphone with the motor off
  vibes: { from: 'glock', gain: 0.5, attack: 0.002, release: 0.5, pan: 0.35, room: 0.3 },
};

export interface Play { /** 0 to 1. */ vel?: number; /** Where it goes instead of the band's line. */ to?: Bus; pan?: number; room?: number }
let k: Desk | undefined;
const desk = () => (k = ensure());

function place(ac: BaseAudioContext, node: AudioNode, to: Bus | undefined, pan: number, room: number, hall = 0) {
  const b = to ?? k!.main;
  let last = node;
  if (pan && width() && 'createStereoPanner' in ac) { const p = ac.createStereoPanner(); p.pan.value = pan * width(); node.connect(p); last = p; }
  last.connect(b.dry);
  if (room) { const s = ac.createGain(); s.gain.value = room; last.connect(s).connect(b.room); }
  if (hall) { const s = ac.createGain(); s.gain.value = hall; last.connect(s).connect(b.hall); }
}

/** One note from one player, at a time and for a length, both in seconds. */
export function note(who: string, midi: number, t: number, dur: number, o: Play = {}): void {
  if (!desk()) return;
  const synth = SYNTHS[who];
  if (synth) { synth(k!, midi, t, dur, o); return; }
  const p = PLAYERS[who], list = p && notesOf(p.from);
  if (!p || !list?.length) return;
  const ac = k!.ac, shift = who === 'vibes' ? 24 : 0, vel = o.vel ?? 0.7;
  let s = list[0];
  for (const x of list) if (Math.abs(x.n - shift - midi) < Math.abs(s.n - shift - midi)) s = x;
  const src = ac.createBufferSource(), g = ac.createGain(), rate = 2 ** ((midi - (s.n - shift)) / 12) * (1 + (Math.random() - 0.5) * 0.004);
  src.buffer = s.buf; src.playbackRate.value = rate;
  const peak = p.gain * (0.25 + 0.75 * vel * vel), end = t + Math.max(0.05, dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + p.attack);
  if (p.held) { // a held note leans in a little after it starts, as anybody does who is playing a tune
    g.gain.setTargetAtTime(peak * 0.82, t + p.attack + 0.1, 0.5);
    if (s.a !== undefined && s.b !== undefined) { src.loop = true; src.loopStart = s.lead + s.a; src.loopEnd = s.lead + s.b; }
  }
  g.gain.setTargetAtTime(0, end, p.release / 3);
  let last: AudioNode = src;
  if (p.dark) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900 + 9000 * vel * vel; src.connect(f); last = f; }
  last.connect(g);
  place(ac, g, o.to, o.pan ?? p.pan, o.room ?? p.room, p.hall);
  src.start(t, s.lead); src.stop(end + p.release * 2 + 0.1);
}

/** Something struck. `tune` moves it up or down, in semitones. */
export function hit(name: string, t: number, o: Play & { tune?: number; cut?: number } = {}): void {
  if (!desk()) return;
  const s = hitOf(name);
  if (!s) return;
  const ac = k!.ac, src = ac.createBufferSource(), g = ac.createGain();
  src.buffer = s.buf; src.playbackRate.value = 2 ** ((o.tune ?? 0) / 12);
  g.gain.value = o.vel ?? 0.7;
  if (o.cut) g.gain.setTargetAtTime(0, t + o.cut, 0.04);
  src.connect(g);
  place(ac, g, o.to, o.pan ?? 0, o.room ?? 0.12);
  src.start(t, s.lead);
}

// ---------------------------------------------------------------- made out of plain waves

type Shape = { peak: number; up: number; down: number; hold?: number };
function env(ac: BaseAudioContext, t: number, e: Shape): GainNode {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(e.peak, t + e.up);
  if (e.hold) g.gain.setValueAtTime(e.peak, t + e.up + e.hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + e.up + (e.hold ?? 0) + e.down);
  return g;
}
/** A wave with a shape to its loudness. Returns the wave, for bending. */
export function wave(to: AudioNode, type: OscillatorType, f: number, t: number, e: Shape, o: { low?: number; lowTo?: number; end?: number; q?: number } = {}): OscillatorNode | undefined {
  if (!desk()) return undefined;
  const ac = k!.ac, osc = ac.createOscillator(), g = env(ac, t, e), len = e.up + (e.hold ?? 0) + e.down;
  osc.type = type; osc.frequency.setValueAtTime(f, t);
  if (o.end) osc.frequency.exponentialRampToValueAtTime(o.end, t + len);
  if (o.low) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.Q.value = o.q ?? 0.7; q.frequency.setValueAtTime(o.low, t); if (o.lowTo) q.frequency.exponentialRampToValueAtTime(o.lowTo, t + len); osc.connect(q).connect(g); } else osc.connect(g);
  g.connect(to); osc.start(t); osc.stop(t + len + 0.05);
  return osc;
}
/** A burst of noise through one filter. */
export function hiss(to: AudioNode, type: BiquadFilterType, f: number, t: number, e: Shape, o: { q?: number; end?: number; brown?: boolean } = {}): void {
  if (!desk()) return;
  const ac = k!.ac, src = ac.createBufferSource(), b = ac.createBiquadFilter(), len = e.up + (e.hold ?? 0) + e.down;
  src.buffer = o.brown ? k!.brown : k!.noise; src.loop = true;
  b.type = type; b.Q.value = o.q ?? 0.8; b.frequency.setValueAtTime(f, t);
  if (o.end) b.frequency.exponentialRampToValueAtTime(o.end, t + len);
  src.connect(b).connect(env(ac, t, e)).connect(to);
  src.start(t, Math.random() * 1.5); src.stop(t + len + 0.05);
}

const SYNTHS: Record<string, (k: Desk, midi: number, t: number, dur: number, o: Play) => void> = {
  // an electric piano: a tine struck, a bell on the front of it, and the two loudspeakers taking it in turns
  rhodes: (k, m, t, dur, o) => {
    const ac = k.ac, v = o.vel ?? 0.7, f = hz(m), g = env(ac, t, { peak: 0.2 * (0.3 + 0.7 * v), up: 0.004, hold: Math.max(0, dur - 0.1), down: 0.9 });
    const car = ac.createOscillator(), mod = ac.createOscillator(), depth = ac.createGain(), bell = ac.createOscillator(), bg = env(ac, t, { peak: 0.05 * v, up: 0.002, down: 0.25 });
    car.frequency.value = f; mod.frequency.value = f; bell.frequency.value = f * 4.01;
    depth.gain.setValueAtTime(f * (0.6 + 1.6 * v), t); depth.gain.exponentialRampToValueAtTime(f * 0.15, t + 0.7);
    mod.connect(depth).connect(car.frequency); car.connect(g); bell.connect(bg).connect(g);
    let last: AudioNode = g;
    if ('createStereoPanner' in ac && width()) { const p = ac.createStereoPanner(), l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 4.6; lg.gain.value = 0.5 * width(); l.connect(lg).connect(p.pan); g.connect(p); l.start(t); l.stop(t + dur + 1.2); last = p; }
    place(ac, last, o.to, 0, 0.2);
    for (const x of [car, mod, bell]) { x.start(t); x.stop(t + dur + 1.1); }
  },
  // strings out of a box: two saws a little apart, opened slowly
  pad: (k, m, t, dur, o) => {
    const ac = k.ac, v = o.vel ?? 0.6, g = ac.createGain(), q = ac.createBiquadFilter(), end = t + dur;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07 * v, t + Math.min(0.9, dur / 2)); g.gain.setTargetAtTime(0, end, 0.5);
    q.type = 'lowpass'; q.Q.value = 1.2; q.frequency.setValueAtTime(500, t); q.frequency.linearRampToValueAtTime(900 + 2200 * v, t + dur * 0.6); q.frequency.setTargetAtTime(400, end, 0.6);
    for (const [d, pan] of [[-7, -0.6], [6, 0.6], [0, 0]] as const) { const osc = ac.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = hz(m); osc.detune.value = d; if ('createStereoPanner' in ac) { const p = ac.createStereoPanner(); p.pan.value = pan * width(); osc.connect(p).connect(q); } else osc.connect(q); osc.start(t); osc.stop(end + 2.5); }
    q.connect(g); place(ac, g, o.to, 0, 0, 0.35);
  },
  // a bass with a plug on the end of it
  ebass: (k, m, t, dur, o) => { const v = o.vel ?? 0.7, to = (o.to ?? k.main).dry; wave(to, 'triangle', hz(m), t, { peak: 0.14 * v, up: 0.004, hold: Math.max(0, dur - 0.08), down: 0.12 }, { low: 700 + 900 * v, lowTo: 260 }); wave(to, 'sine', hz(m), t, { peak: 0.08 * v, up: 0.004, hold: Math.max(0, dur - 0.08), down: 0.14 }); },
  // and one that never had strings
  synbass: (k, m, t, dur, o) => { const v = o.vel ?? 0.7, to = (o.to ?? k.main).dry; wave(to, 'sawtooth', hz(m), t, { peak: 0.14 * v, up: 0.003, hold: Math.max(0, dur - 0.06), down: 0.09 }, { low: 1500, lowTo: 220, q: 4 }); wave(to, 'square', hz(m - 12), t, { peak: 0.05 * v, up: 0.003, hold: Math.max(0, dur - 0.06), down: 0.09 }, { low: 400 }); },
  // under everything, felt more than heard
  sub: (k, m, t, dur, o) => { wave((o.to ?? k.main).dry, 'sine', hz(m), t, { peak: 0.13 * (o.vel ?? 0.7), up: 0.01, hold: Math.max(0, dur - 0.1), down: 0.25 }, { end: hz(m) * 0.97 }); },
  // a synthesiser playing a tune: glass, with an echo
  lead: (k, m, t, dur, o) => {
    const ac = k.ac, v = o.vel ?? 0.7, g = ac.createGain(); g.gain.value = 1;
    for (const [mult, peak] of [[1, 0.13], [2, 0.05], [3.01, 0.018]]) wave(g, 'sine', hz(m) * mult, t, { peak: peak * v, up: 0.008, hold: Math.max(0, dur - 0.1), down: 0.5 });
    place(ac, g, o.to, 0.1, 0, 0.5);
    const d = ac.createDelay(1), fb = ac.createGain(); d.delayTime.value = 0.33; fb.gain.value = 0.3; g.connect(d); d.connect(fb).connect((o.to ?? k.main).dry);
  },
};

/** A drum out of a box or off a brush: the ones that no recording here has. */
export const DRUMS: Record<string, (to: AudioNode, t: number, v: number, hall: AudioNode) => void> = {
  // a wire brush pulled round a drum
  brush: (to, t, v) => hiss(to, 'bandpass', 3600, t, { peak: 0.06 * v, up: 0.09, down: 0.22 }, { q: 0.6 }),
  // and tapped on it
  tap: (to, t, v) => hiss(to, 'bandpass', 2600, t, { peak: 0.14 * v, up: 0.003, down: 0.07 }, { q: 0.7 }),
  hat: (to, t, v) => hiss(to, 'highpass', 7200, t, { peak: 0.09 * v, up: 0.001, down: 0.035 }),
  open: (to, t, v) => hiss(to, 'highpass', 6500, t, { peak: 0.08 * v, up: 0.002, down: 0.28 }),
  // the machine: a thud, a clap in a tiled room
  thud: (to, t, v) => { wave(to, 'sine', 150, t, { peak: 0.8 * v, up: 0.002, down: 0.28 }, { end: 42 }); hiss(to, 'lowpass', 1800, t, { peak: 0.1 * v, up: 0.001, down: 0.02 }); },
  clap: (to, t, v, hall) => { for (const q of [0, 0.011, 0.023]) hiss(to, 'bandpass', 1500, t + q, { peak: 0.22 * v, up: 0.001, down: 0.03 }, { q: 1.2 }); hiss(to, 'bandpass', 1300, t + 0.03, { peak: 0.2 * v, up: 0.002, down: 0.24 }, { q: 0.9 }); hiss(hall, 'bandpass', 1300, t, { peak: 0.1 * v, up: 0.002, down: 0.1 }); },
  tom: (to, t, v) => wave(to, 'sine', 180, t, { peak: 0.5 * v, up: 0.002, down: 0.3 }, { end: 90 }),
};
/** A drum, on the band's line or another. */
export function drum(name: string, t: number, v: number, to?: Bus) { if (!desk()) return; const b = to ?? k!.main; DRUMS[name]?.(b.dry, t, v, b.hall); }
