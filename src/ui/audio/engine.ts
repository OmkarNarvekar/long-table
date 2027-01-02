// The desk that all the sound in the game goes through. Three lines come in (the music, the air of the place, the effects), each with its own
// level, and one goes out, through a limiter, so that nothing is ever louder than it should be however much happens at once. The music goes
// through the machine of its year on the way: a gramophone horn in 1920, a wireless set in 1940, a good record player in 1960, and nothing at
// all by 1990. Nothing here knows what the game is about.
import type { Note } from './bank.gen';

export type Line = 'music' | 'air' | 'fx';
export interface Mix { on: boolean; all: number; music: number; air: number; fx: number; /** The music is heard on the machines of its year. */ period: boolean }
const FIRST: Mix = { on: true, all: 0.8, music: 0.7, air: 0.6, fx: 0.8, period: true };

function stored(): Mix {
  try {
    const on = localStorage.getItem('lt-sound'), m = JSON.parse(localStorage.getItem('lt-mix') ?? '{}') as Partial<Mix>;
    return { ...FIRST, ...m, on: on === null ? FIRST.on : on === 'on' };
  } catch { return { ...FIRST }; }
}
let mix = stored();
const heard = new Set<() => void>();
export const mixNow = () => mix;
export function onMix(f: () => void) { heard.add(f); return () => { heard.delete(f); }; }
export function setMix(m: Partial<Mix>) {
  mix = { ...mix, ...m };
  try { localStorage.setItem('lt-sound', mix.on ? 'on' : 'off'); const { on: _on, ...rest } = mix; localStorage.setItem('lt-mix', JSON.stringify(rest)); } catch { /* private mode */ }
  levels();
  for (const f of heard) f();
}

export interface Sample { buf: AudioBuffer; n: number; lead: number; a?: number; b?: number }
interface Desk {
  ac: AudioContext; out: GainNode; lines: Record<Line, GainNode>; duck: GainNode;
  /** Where the players sit: it goes through the machine of the year. */
  band: GainNode; main: Bus;
  /** Sends to the two rooms, a back room and a church: the band's own (they are on the record with it), and each other line's. */
  bandRoom: GainNode; bandHall: GainNode; sends: Record<'air' | 'fx', { room: GainNode; hall: GainNode }>;
  noise: AudioBuffer; brown: AudioBuffer;
  // the machine of the year
  hp: BiquadFilterNode; lp: BiquadFilterNode; nose: BiquadFilterNode; wow: DelayNode; wowDepth: GainNode; flutter: GainNode; surface: GainNode; hissy: GainNode;
}
/** A way in to the desk that can be faded and shut by itself: one tune, one place, one scene. What is sent to the rooms fades with it. */
export interface Bus { dry: GainNode; room: GainNode; hall: GainNode; /** Fades it to a level. */ to: (level: number, seconds: number, at?: number) => void; shut: (seconds?: number) => void }
export function bus(line: 'band' | Line = 'band', level = 1): Bus | undefined {
  const k = ensure();
  if (!k) return undefined;
  const ac = k.ac, mk = (out: AudioNode) => { const n = ac.createGain(); n.gain.value = level; n.connect(out); return n; };
  const dry = mk(line === 'band' ? k.band : k.lines[line]), room = mk(line === 'band' || line === 'music' ? k.bandRoom : k.sends[line].room), hall = mk(line === 'band' || line === 'music' ? k.bandHall : k.sends[line].hall), all = [dry, room, hall];
  const to = (v: number, s: number, at = ac.currentTime) => { for (const n of all) { n.gain.cancelScheduledValues(at); n.gain.setTargetAtTime(v, at, Math.max(0.01, s / 3)); } };
  return { dry, room, hall, to, shut: (s = 1) => { to(0, s); if (!((ac as BaseAudioContext) instanceof OfflineAudioContext)) window.setTimeout(() => { for (const n of all) n.disconnect(); }, s * 1000 + 600); } };
}
let desk: Desk | undefined;
let year = 1920;

/** A second or two of noise, the same every time so that a sound is the same sound. `brown` is the low kind: a room, a street a long way off. */
function noiseOf(ac: BaseAudioContext, seconds: number, brown: boolean): AudioBuffer {
  const b = ac.createBuffer(1, Math.round(ac.sampleRate * seconds), ac.sampleRate), d = b.getChannelData(0);
  let seed = brown ? 0x1f123bb5 : 0x2545f491, last = 0;
  for (let i = 0; i < d.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const w = (seed / 0xffffffff) * 2 - 1;
    if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
  }
  if (brown) { const x = Math.round(ac.sampleRate * 0.25); for (let i = 0; i < x; i++) { const w = i / x; d[d.length - x + i] = d[d.length - x + i] * (1 - w) + d[i] * w; } } // so it goes round without a bump
  return b;
}
/** What a room gives back: noise that dies away, darker as it goes. */
function echoOf(ac: BaseAudioContext, seconds: number, dark: number): AudioBuffer {
  const n = Math.round(ac.sampleRate * seconds), b = ac.createBuffer(2, n, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let seed = 0x9e3779b9 + ch * 7919, low = 0;
    for (let i = 0; i < n; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const t = i / n, k = 1 - Math.min(0.97, dark * (0.35 + t));
      low += k * ((seed / 0xffffffff) * 2 - 1 - low);
      d[i] = low * (1 - t) ** 2.4 * (i < 400 ? i / 400 : 1);
    }
  }
  return b;
}

export function context(): AudioContext | undefined { return desk?.ac; }
export const offlineNow = () => !!desk && (desk.ac as BaseAudioContext) instanceof OfflineAudioContext;
/** Sets the desk up the first time that it is wanted, which has to be after a click: a browser will not let a page make a noise before. */
export function ensure(): Desk | undefined {
  if (desk) { if (desk.ac.state === 'suspended' && !document.hidden && !offlineNow()) void desk.ac.resume(); return desk; }
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return undefined;
    build(new Ctor());
    document.addEventListener('visibilitychange', () => { if (!desk || offlineNow()) return; if (document.hidden) void desk.ac.suspend(); else if (mix.on) void desk.ac.resume(); });
    return desk;
  } catch { return undefined; }
}
function build(ac: AudioContext) {
  {
    const g = (v = 1) => { const n = ac.createGain(); n.gain.value = v; return n; };
    const f = (type: BiquadFilterType, hz: number, q = 0.7) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = hz; n.Q.value = q; return n; };
    const out = g(), limit = ac.createDynamicsCompressor();
    limit.threshold.value = -10; limit.knee.value = 8; limit.ratio.value = 12; limit.attack.value = 0.003; limit.release.value = 0.25;
    out.connect(limit).connect(ac.destination);
    const lines = { music: g(), air: g(), fx: g() }, duck = g(), band = g();
    for (const l of Object.values(lines)) l.connect(out);
    // the two rooms, which everything can be sent to
    const small = echoOf(ac, 1.3, 0.8), big = echoOf(ac, 3.6, 0.55);
    const rooms = (back: AudioNode) => { const room = g(), hall = g(), a = ac.createConvolver(), b = ac.createConvolver(), ret = g(0.9); a.buffer = small; b.buffer = big; room.connect(a).connect(ret); hall.connect(b).connect(ret); ret.connect(back); return { room, hall }; };
    const bandRooms = rooms(band), shared = rooms(out), send = () => { const room = g(), hall = g(); room.connect(shared.room); hall.connect(shared.hall); return { room, hall }; };
    const sends = { air: send(), fx: send() };
    // the machine: band -> wow -> hp -> nose -> lp -> duck -> the music line, with the surface of the record beside it
    const wow = ac.createDelay(0.1), hp = f('highpass', 30), nose = f('peaking', 1300, 0.9), lp = f('lowpass', 18000), wowDepth = g(0), flutter = g(0);
    wow.delayTime.value = 0.02;
    const slow = ac.createOscillator(), fast = ac.createOscillator();
    slow.frequency.value = 0.55; fast.frequency.value = 6.3; slow.connect(wowDepth).connect(wow.delayTime); fast.connect(flutter).connect(wow.delayTime); slow.start(); fast.start();
    band.connect(wow).connect(hp).connect(nose).connect(lp).connect(duck).connect(lines.music);
    const noise = noiseOf(ac, 2, false), brown = noiseOf(ac, 4, true);
    // the needle: a hiss, and a tick every so often (made once, four seconds of it, and played round)
    const surface = g(0), hissy = g(0), hiss = ac.createBufferSource(), ticks = ac.createBufferSource(), tb = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), td = tb.getChannelData(0);
    let seed = 0x51ed270b; const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 0xffffffff;
    for (let i = 0; i < 170; i++) { const at = Math.floor(rnd() * (td.length - 400)), v = rnd() ** 3, len = 6 + Math.floor(rnd() * 50); for (let j = 0; j < len; j++) td[at + j] += (rnd() * 2 - 1) * v * (1 - j / len); }
    for (let k = 0; k < 4; k++) { const at = Math.floor((k + 0.13) * ac.sampleRate * 0.77); for (let j = 0; j < 90; j++) td[at + j] += (rnd() * 2 - 1) * 0.5 * (1 - j / 90); } // the scratch that comes round with the record
    hiss.buffer = noise; hiss.loop = true; ticks.buffer = tb; ticks.loop = true;
    hiss.connect(f('bandpass', 5200, 0.4)).connect(hissy).connect(duck); ticks.connect(f('highpass', 900)).connect(surface).connect(duck);
    hiss.start(); ticks.start();
    desk = { ac, out, lines, duck, band, main: undefined as unknown as Bus, bandRoom: bandRooms.room, bandHall: bandRooms.hall, sends, noise, brown, hp, lp, nose, wow, wowDepth, flutter, surface, hissy };
    desk.main = bus('band')!;
    levels(); machine(year, 0);
  }
}

function levels() {
  if (!desk) return;
  const t = desk.ac.currentTime, to = (n: GainNode, v: number) => n.gain.setTargetAtTime(v, t, 0.08);
  to(desk.out, mix.on ? mix.all : 0); to(desk.lines.music, mix.music * 0.9); to(desk.lines.air, mix.air * 0.8); to(desk.lines.fx, mix.fx);
  for (const l of ['air', 'fx'] as const) { to(desk.sends[l].room, mix[l]); to(desk.sends[l].hall, mix[l]); }
  machine(year, 0.3);
}

/** How old the machine is that the music is heard on, by the year. */
const AGES: [year: number, low: number, high: number, nose: number, wow: number, tick: number, hiss: number][] = [
  [1920, 260, 3000, 6, 1.6, 0.3, 0.022], [1933, 170, 4300, 4, 0.9, 0.12, 0.03], [1946, 80, 7000, 2, 0.45, 0.09, 0.012],
  [1957, 50, 10500, 1, 0.25, 0.05, 0.007], [1969, 35, 13500, 0, 0.12, 0.012, 0.005], [1980, 28, 17000, 0, 0, 0, 0.0015], [1995, 25, 19000, 0, 0, 0, 0],
];
export function machine(y: number, over = 2) {
  year = y;
  if (!desk) return;
  let i = AGES.length - 1; while (i > 0 && AGES[i][0] > y) i--;
  const a = AGES[i], b = AGES[Math.min(AGES.length - 1, i + 1)], w = b === a ? 0 : Math.min(1, (y - a[0]) / (b[0] - a[0])), at = (k: number) => a[k] + (b[k] - a[k]) * w;
  const p = mix.period, t = desk.ac.currentTime, to = (q: AudioParam, v: number) => q.setTargetAtTime(v, t, Math.max(0.01, over / 3));
  to(desk.hp.frequency, p ? at(1) : 25); to(desk.lp.frequency, p ? at(2) : 19000); to(desk.nose.gain, p ? at(3) : 0);
  to(desk.wowDepth.gain, p ? at(4) * 0.0011 : 0); to(desk.flutter.gain, p ? at(4) * 0.00006 : 0);
  to(desk.surface.gain, p ? at(5) * air : 0); to(desk.hissy.gain, p ? at(6) * air : 0);
}
/** The needle is only heard while a record is on. */
let air = 0;
export function needle(down: boolean) { air = down ? 1 : 0; machine(year, 1.5); }
/** How far the music is spread from left to right: not at all until there were two loudspeakers to spread it between. */
export const width = () => (!mix.period ? 1 : year < 1957 ? 0 : year < 1969 ? 0.5 : 1);

/** Turns the music down for a moment, for something that has to be heard over it. */
export function duck(depth = 0.4, seconds = 1.6) {
  if (!desk) return;
  const t = desk.ac.currentTime, g = desk.duck.gain;
  g.cancelScheduledValues(t); g.setTargetAtTime(depth, t, 0.05); g.setTargetAtTime(1, t + seconds, 0.5);
}

// ---------------------------------------------------------------- the recordings

const samples = new Map<string, Sample[]>(), hits = new Map<string, Sample>();
let loading: Promise<void> | undefined;
export const bandIn = () => samples.size > 0 && !!loadedAll;
let loadedAll = false;
const ready = new Set<() => void>();
export function whenIn(f: () => void) { if (loadedAll) f(); else ready.add(f); }

function decode(ac: AudioContext, d: string): Promise<AudioBuffer> {
  const bin = atob(d), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Promise((ok, no) => { const p = ac.decodeAudioData(bytes.buffer, ok, no) as Promise<AudioBuffer> | undefined; p?.catch?.(() => undefined); });
}
/** How much nothing a decoder has put in front of the sound: they don't agree, and a band has to come in together. */
function leadOf(b: AudioBuffer): number {
  const d = b.getChannelData(0); let i = 0;
  while (i < d.length && Math.abs(d[i]) < 0.004) i++;
  return Math.max(0, i - 24) / b.sampleRate;
}
/** Unpacks the recorded instruments, a few at a time so that the page doesn't stop for it. Whatever asked first is played when they are in. */
export function load(): Promise<void> {
  const k = ensure();
  if (!k) return Promise.resolve();
  return loading ??= (async () => {
    const { BANK, HITS } = await import('./bank.gen');
    const one = async (n: Note): Promise<Sample> => { const buf = await decode(k.ac, n.d); return { buf, n: n.n, lead: leadOf(buf), a: n.a, b: n.b }; };
    for (const [name, notes] of Object.entries(BANK)) samples.set(name, await Promise.all(notes.map(one)));
    await Promise.all(Object.entries(HITS).map(async ([name, d]) => { const buf = await decode(k.ac, d); hits.set(name, { buf, n: 60, lead: leadOf(buf) }); }));
    loadedAll = true;
    for (const f of ready) f();
    ready.clear();
  })().catch(() => { /* a browser that can't read them plays the game without a band */ });
}
export const notesOf = (name: string) => samples.get(name);
export const hitOf = (name: string) => hits.get(name);

/** Renders everything a function schedules, without playing it: for checking levels, and for making a recording to listen to. */
export async function offline(seconds: number, fill: () => void | Promise<void>, rate = 44100): Promise<AudioBuffer> {
  const was = desk, ac = new OfflineAudioContext(2, Math.round(seconds * rate), rate);
  const clear = () => { loading = undefined; loadedAll = false; samples.clear(); hits.clear(); };
  try { clear(); build(ac as unknown as AudioContext); await load(); await fill(); return await ac.startRendering(); }
  finally { desk = was; clear(); }
}
export type { Desk };
