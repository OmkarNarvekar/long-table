// The air of wherever the player is: a house with a clock in it, a street, a back room with people talking, an office, a prison yard. A place is
// a few things that go on all the time (`BEDS`: rain, a room's hush, the murmur of a crowd) and a list of things that happen now and then
// (`PLACES`: a tram, a glass, a typewriter). Both change with the year, and the weather changes with the month. Nothing here is recorded: it is
// made as it is heard, so no two minutes are the same. To add a place, add a row to PLACES and say in index.ts which pages are there.
import { bus, context, ensure, type Bus } from './engine';
import { cue } from './fx';

export interface Scene { place: string; year: number; month: number; seed: number; day: number; /** The clock in the game is going. */ running: boolean }

/** Something that happens now and then: how often (seconds, about), in which years, how far off, and whether it is to one side. */
interface Now { cue: string; every: number; from?: number; to?: number; far?: number; vol?: number; side?: boolean; hall?: number; when?: (s: Scene, wet: Weather) => boolean }
interface Place { beds: Record<string, number | ((s: Scene) => number)>; now: Now[]; /** Rain and wind are heard as from indoors. */ indoors?: boolean }
type Weather = 'dry' | 'rain' | 'wind';

const busy = (s: Scene) => Math.min(1, 0.45 + (s.year - 1920) / 120);
const PLACES: Record<string, Place> = {
  home: { indoors: true, beds: { room: 0.5, street: 0.12 }, now: [
    { cue: 'chime', every: 170, to: 1975, far: 0.3, vol: 0.5 }, { cue: 'creak', every: 70, far: 0.3, side: true }, { cue: 'car', every: 40, from: 1925, far: 0.75 }, { cue: 'hooves', every: 80, to: 1934, far: 0.7 },
    { cue: 'crackle', every: 2.2, vol: 0.7, far: 0.1, when: (s) => s.month >= 10 || s.month <= 1 }, { cue: 'cricket', every: 4, far: 0.5, side: true, when: (s, w) => w === 'dry' && s.month >= 5 && s.month <= 7 }, { cue: 'patter', every: 1.1, far: 0.2, when: (_s, w) => w === 'rain' },
    { cue: 'phone', every: 260, from: 1946, far: 0.7, vol: 0.5 }] },
  study: { indoors: true, beds: { room: 0.45 }, now: [{ cue: 'tab', every: 28, vol: 0.5, far: 0.2 }, { cue: 'sign', every: 45, vol: 0.4, far: 0.2 }, { cue: 'creak', every: 90, far: 0.3 }, { cue: 'patter', every: 1.1, far: 0.2, when: (_s, w) => w === 'rain' }, { cue: 'crackle', every: 2.6, vol: 0.5, far: 0.2, when: (s) => s.month >= 10 || s.month <= 1 }] },
  street: { beds: { street: (s) => 0.5 * busy(s) + 0.2, murmur: 0.1 }, now: [
    { cue: 'hooves', every: 22, to: 1934, far: 0.35, side: true }, { cue: 'tram', every: 38, to: 1952, far: 0.45, side: true }, { cue: 'car', every: 16, from: 1920, to: 1945, far: 0.3, side: true }, { cue: 'car', every: 7, from: 1946, far: 0.35, side: true },
    { cue: 'horn', every: 34, far: 0.5, side: true }, { cue: 'siren', every: 120, far: 0.8, vol: 0.8, side: true }, { cue: 'whistle', every: 150, to: 1985, far: 0.8, hall: 0.3 }, { cue: 'foghorn', every: 170, far: 0.75, hall: 0.3 }, { cue: 'gulls', every: 55, far: 0.5, side: true },
    { cue: 'brake', every: 50, from: 1965, far: 0.5, side: true }, { cue: 'alarm', every: 140, from: 1988, far: 0.6, side: true }, { cue: 'plane', every: 160, from: 1958, far: 0.6 }, { cue: 'steps', every: 18, far: 0.4, side: true }, { cue: 'thunder', every: 70, far: 0.5, when: (s, w) => w === 'rain' && s.month >= 4 && s.month <= 8 }] },
  bar: { indoors: true, beds: { room: 0.3, murmur: 0.55 }, now: [
    { cue: 'clink', every: 5, far: 0.3, side: true }, { cue: 'scrape', every: 32, far: 0.4, side: true }, { cue: 'balls', every: 24, from: 1928, far: 0.45, side: true }, { cue: 'coins', every: 48, far: 0.5, vol: 0.6, side: true }, { cue: 'dice', every: 40, far: 0.4, side: true },
    { cue: 'cards', every: 55, far: 0.4, side: true }, { cue: 'match', every: 60, far: 0.3, side: true }, { cue: 'door', every: 50, far: 0.5, side: true }, { cue: 'pour', every: 38, far: 0.35, side: true }] },
  office: { indoors: true, beds: { room: 0.4, hum: (s) => (s.year >= 1950 ? 0.3 : 0), murmur: 0.08 }, now: [
    { cue: 'typing', every: 7, far: 0.4, side: true }, { cue: 'phone', every: 40, far: 0.55, side: true }, { cue: 'steps', every: 22, far: 0.5, side: true, hall: 0.2 }, { cue: 'open', every: 50, far: 0.4, side: true }, { cue: 'door', every: 60, far: 0.5, side: true, hall: 0.15 }, { cue: 'tab', every: 20, far: 0.3, side: true }] },
  yard: { beds: { room: 0.5, wind: 0.25, hum: (s) => (s.year >= 1950 ? 0.15 : 0) }, now: [
    { cue: 'clang', every: 28, far: 0.55, hall: 0.6, side: true }, { cue: 'chain', every: 45, far: 0.5, hall: 0.4, side: true }, { cue: 'drip', every: 5, far: 0.3, hall: 0.5, side: true }, { cue: 'steps', every: 17, far: 0.5, hall: 0.5, side: true },
    { cue: 'pea', every: 130, far: 0.6, hall: 0.5 }, { cue: 'buzzer', every: 100, from: 1960, far: 0.6, hall: 0.5 }, { cue: 'gulls', every: 90, far: 0.6 }] },
  war: { indoors: true, beds: { room: 0.55, wind: 0.2, street: 0.08 }, now: [{ cue: 'match', every: 70, far: 0.2 }, { cue: 'car', every: 45, from: 1925, far: 0.8 }, { cue: 'creak', every: 50, far: 0.3 }, { cue: 'steps', every: 40, far: 0.6 }] },
  gather: { indoors: true, beds: { room: 0.3, murmur: 0.8 }, now: [{ cue: 'clink', every: 2.5, far: 0.3, side: true }, { cue: 'scrape', every: 20, far: 0.4, side: true }, { cue: 'pour', every: 18, far: 0.35, side: true }, { cue: 'door', every: 70, far: 0.6 }] },
  // the title page: a street at night, in the rain, with nobody on it
  night: { beds: { street: 0.25, rain: 0.5 }, now: [{ cue: 'car', every: 26, far: 0.5, side: true }, { cue: 'foghorn', every: 70, far: 0.75, hall: 0.3 }, { cue: 'thunder', every: 90, far: 0.6 }, { cue: 'steps', every: 40, far: 0.5, side: true }] },
  none: { beds: {}, now: [] },
};

/** What the weather is. It holds for nine days or so, and a house has the same weather every time it is opened. */
function weather(s: Scene): Weather {
  let h = (Math.imul(s.seed ^ 0x51ed27, 2654435761) ^ Math.imul(Math.floor(s.day / 9) + 7, 40503)) >>> 0; h = (Math.imul(h ^ (h >>> 15), 2246822519) >>> 0) / 4294967296;
  const m = s.month, wet = m <= 1 || m === 11 ? 0.2 : m <= 4 ? 0.32 : m <= 7 ? 0.16 : 0.36;
  return h < wet ? 'rain' : (m <= 1 || m >= 10) && h > 0.72 ? 'wind' : 'dry';
}

interface Bed { gain: GainNode; stop: () => void }
let out: Bus | undefined;
const beds = new Map<string, Bed>(), next = new Map<string, number>();
let scene: Scene = { place: 'none', year: 1920, month: 0, seed: 0, day: 0, running: false };
let placed = '', ticked = 0, timer = 0, seed = 12345;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

/** The things that go on all the time. Each is made the first time that it is wanted, and left running, turned right down, after that. */
const BEDS: Record<string, (ac: AudioContext, to: AudioNode, noise: AudioBuffer, brown: AudioBuffer) => AudioNode[]> = {
  // a room with nobody saying anything
  room: (ac, to, _n, brown) => { const s = loop(ac, brown), f = filter(ac, 'lowpass', 190), g = gain(ac, 0.5); s.connect(f).connect(g).connect(to); return [s]; },
  // a city, heard all at once: it comes and goes
  street: (ac, to, _n, brown) => { const s = loop(ac, brown), f = filter(ac, 'bandpass', 320, 0.5), g = gain(ac, 0.9), l = ac.createOscillator(), lg = gain(ac, 0.3); l.frequency.value = 0.07; l.connect(lg).connect(g.gain); s.connect(f).connect(g).connect(to); l.start(); return [s, l]; },
  rain: (ac, to, noise) => { const s = loop(ac, noise), f = filter(ac, 'highpass', 1100), f2 = filter(ac, 'lowpass', 7000), g = gain(ac, 0.16), low = loop(ac, noise), lf = filter(ac, 'bandpass', 420, 0.6), lg = gain(ac, 0.1); s.connect(f).connect(f2).connect(g).connect(to); low.connect(lf).connect(lg).connect(to); return [s, low]; },
  // the same rain, on the other side of a window
  rainIn: (ac, to, noise) => { const s = loop(ac, noise), f = filter(ac, 'lowpass', 650), g = gain(ac, 0.22); s.connect(f).connect(g).connect(to); return [s]; },
  wind: (ac, to, noise) => { const s = loop(ac, noise), f = filter(ac, 'bandpass', 480, 3.5), g = gain(ac, 0.28), l = ac.createOscillator(), lg = gain(ac, 190), l2 = ac.createOscillator(), l2g = gain(ac, 0.14); l.frequency.value = 0.11; l2.frequency.value = 0.17; l.connect(lg).connect(f.frequency); l2.connect(l2g).connect(g.gain); s.connect(f).connect(g).connect(to); l.start(); l2.start(); return [s, l, l2]; },
  // people talking, none of it to be made out: five voices' worth of noise, each with its own breath
  murmur: (ac, to, noise) => {
    const all: AudioNode[] = [], sum = filter(ac, 'lowpass', 1700); sum.connect(to);
    [[310, 2.3], [460, 3.1], [640, 3.7], [880, 4.3], [1250, 5.1], [540, 1.7]].forEach(([f, rate], i) => {
      const s = loop(ac, noise, i * 0.31), b = filter(ac, 'bandpass', f, 4.5), g = gain(ac, 0.18), l = ac.createOscillator(), lg = gain(ac, 0.16), l2 = ac.createOscillator(), l2g = gain(ac, 40);
      l.frequency.value = rate; l2.frequency.value = rate * 0.37; l.connect(lg).connect(g.gain); l2.connect(l2g).connect(b.frequency); s.connect(b).connect(g).connect(sum); l.start(); l2.start(); all.push(s, l, l2);
    });
    return all;
  },
  // the lights, once there were lights that hummed
  hum: (ac, to) => [60, 120, 180].map((f, i) => { const o = ac.createOscillator(), g = gain(ac, [0.05, 0.025, 0.008][i]); o.frequency.value = f; o.connect(g).connect(to); o.start(); return o; }),
};
const loop = (ac: AudioContext, b: AudioBuffer, at = 0) => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.start(0, at % b.duration); return s; };
const filter = (ac: AudioContext, type: BiquadFilterType, f: number, q = 0.7) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
const gain = (ac: AudioContext, v: number) => { const n = ac.createGain(); n.gain.value = v; return n; };

/** Says where the player is. The beds go over to the new place in a second or two, and the new place makes itself known soon. */
export function airTo(s: Scene, over = 1.6) {
  scene = s;
  const k = ensure(); if (!k) return;
  out ??= bus('air'); if (!out) return;
  const ac = k.ac, p = PLACES[s.place] ?? PLACES.none, wet = weather(s), want: Record<string, number> = {};
  for (const [name, v] of Object.entries(p.beds)) want[name] = typeof v === 'function' ? v(s) : v;
  if (s.place !== 'none' && s.place !== 'night') { if (wet === 'rain') want[p.indoors ? 'rainIn' : 'rain'] = p.indoors ? 0.5 : 0.55; if (wet === 'wind') want.wind = Math.max(want.wind ?? 0, p.indoors ? 0.2 : 0.5); }
  for (const name of new Set([...Object.keys(want), ...beds.keys()])) {
    let b = beds.get(name);
    if (!b && want[name]) { const g = gain(ac, 0); g.connect(out.dry); const nodes = BEDS[name](ac, g, k.noise, k.brown); b = { gain: g, stop: () => { for (const n of nodes) (n as AudioScheduledSourceNode).stop(); g.disconnect(); } }; beds.set(name, b); }
    b?.gain.gain.setTargetAtTime(want[name] ?? 0, ac.currentTime, Math.max(0.01, over / 3));
  }
  if (s.place !== placed) { placed = s.place; next.clear(); const t = ac.currentTime; p.now.forEach((n, i) => next.set(`${i}`, t + (i === 0 ? 0.8 + rnd() * 1.5 : n.every * (0.15 + rnd() * 0.9)))); }
}
/** Lets happen whatever is due before `until`. */
export function airPump(now: number, until: number) {
  const p = PLACES[scene.place] ?? PLACES.none, wet = weather(scene); if (!out) return;
  p.now.forEach((n, i) => {
    let t = next.get(`${i}`) ?? now + n.every * rnd();
    while (t < until) {
      if (scene.year >= (n.from ?? 0) && scene.year < (n.to ?? 9999) && (!n.when || n.when(scene, wet))) cue(n.cue, { at: Math.max(t, now), year: scene.year, far: Math.min(0.95, (n.far ?? 0.3) + (rnd() - 0.5) * 0.2), vol: n.vol ?? 1, pan: n.side ? rnd() * 1.6 - 0.8 : 0, hall: n.hall, to: out });
      t += n.every * (0.45 + rnd() * 1.1);
    }
    next.set(`${i}`, t);
  });
  // the clock on the wall of a house goes only while the days do, and stopped altogether when clocks stopped ticking
  if ((scene.place === 'home' || scene.place === 'study' || scene.place === 'war') && scene.running && scene.year < 1985) { ticked = Math.max(ticked, Math.ceil(now)); while (ticked < until) { cue(ticked % 2 ? 'tock' : 'tick', { at: ticked, far: 0.25, pan: -0.5, to: out }); ticked++; } }
}
export function airRun(on: boolean) {
  window.clearInterval(timer); timer = 0;
  if (!on) { const ac = context(); if (ac) for (const b of beds.values()) b.gain.gain.setTargetAtTime(0, ac.currentTime, 0.3); placed = ''; return; }
  timer = window.setInterval(() => { const ac = context(); if (ac && ac.state === 'running' && !document.hidden) airPump(ac.currentTime, ac.currentTime + 0.5); }, 200);
}
/** For a recording: as it was on the first day. */
export function airFresh() { beds.clear(); next.clear(); out = undefined; placed = ''; ticked = 0; seed = 12345; }
export const PLACE_NAMES = Object.keys(PLACES);
