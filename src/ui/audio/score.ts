// The music. Nothing here is a recording of a tune: a composer writes each one as it is played, in the manner of its year, and no two are
// alike. What it has to go on is short. A house has a key and a motif of its own, seven or eight notes, got from the seed of the world, and
// every tune begins from that motif, so that by 1990 the player has heard his family's tune on a clarinet, a muted trumpet, an electric piano and
// a synthesiser without being told. A manner (`MANNERS`) says how a kind of tune goes: its pace, its chords, what the bass does, who plays the
// tune. A year has three or four manners to choose from (`YEARS`). A mood can take the music over: blood in the house, a death, a wedding, a cell.
// To add a manner, add a row to MANNERS and put its name against the years it belongs to.
import { drum, hit, note } from './band';
import { bus, context, needle, offlineNow, type Bus } from './engine';

// ---------------------------------------------------------------- chance, and the notes there are

type Rng = () => number;
const rngOf = (seed: number): Rng => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const pick = <T,>(r: Rng, l: readonly T[]): T => l[Math.floor(r() * l.length)];

const SCALES = { minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], blues: [0, 3, 5, 6, 7, 10] };
interface Chord { root: number; tones: number[]; dom: boolean; lift: number }
const ROMAN: Record<string, number> = { i: 0, ii: 2, iii: 3, iv: 5, v: 7, vi: 8, vii: 10 };
/** "i", "iv7", "V7", "ii0", "VIM7", "bII": a chord by its place in a minor key. "+" in front moves the whole scale up a step with it. */
function chord(s: string): Chord {
  const m = /^(\+?)(b?)([ivIV]+)(M7|7|6|0)?$/.exec(s);
  if (!m) throw new Error(`no such chord: ${s}`);
  const lift = m[1] ? 1 : 0, major = m[3] === m[3].toUpperCase(), root = (ROMAN[m[3].toLowerCase()] - (m[2] ? 1 : 0) + lift + 12) % 12, x = m[4];
  const tones = x === '0' ? [0, 3, 6, 10] : major ? (x === 'M7' ? [0, 4, 7, 11] : x === '7' ? [0, 4, 7, 10] : x === '6' ? [0, 4, 7, 9] : [0, 4, 7]) : x === '7' ? [0, 3, 7, 10] : x === '6' ? [0, 3, 7, 9] : [0, 3, 7];
  return { root, tones, dom: major && x === '7', lift };
}
/** Eight bars, or twelve: "i iv V7 i | VI ii0,V7 i i". A comma puts two chords in a bar. */
const bars = (s: string): Chord[][] => s.replace(/\|/g, ' ').trim().split(/\s+/).map((b) => b.split(',').map(chord));
const at = (bar: Chord[], beat: number, meter: number) => bar[Math.min(bar.length - 1, Math.floor(beat / meter * bar.length))];

/** Every note between two notes that belongs: to the chord only, or to the chord and the scale round it. */
function ladder(key: number, c: Chord, scale: number[], lo: number, hi: number, chordOnly: boolean): number[] {
  const pcs = new Set(c.tones.map((t) => (c.root + t) % 12));
  if (!chordOnly) for (const s of scale) pcs.add(c.dom && c.root === 7 && s === 10 ? 11 : (s + c.lift) % 12); // under the chord that leads home, the seventh note is raised to lead there too
  const out: number[] = [];
  for (let m = lo; m <= hi; m++) if (pcs.has(((m - key) % 12 + 12) % 12)) out.push(m);
  return out;
}
const near = (l: number[], m: number) => l.reduce((b, x) => (Math.abs(x - m) < Math.abs(b - m) ? x : b), l[0]);
const step = (l: number[], m: number, by: number) => { const i = l.indexOf(near(l, m)); return l[Math.max(0, Math.min(l.length - 1, i + by))]; };

// ---------------------------------------------------------------- what is played

/** One thing played: who, which note, where in the bar (beats) and for how long. `who` can be "hit:ride" or "drum:brush". */
interface Ev { who: string; m: number; at: number; len: number; v: number }
interface Ctx { r: Rng; key: number; meter: number; bar: number; now: Chord[]; next: Chord[]; scale: number[]; last: Record<string, number>; end: boolean; fig: number[] }
type Part = (c: Ctx) => Ev[];
const e = (who: string, m: number, at_: number, len: number, v: number): Ev => ({ who, m, at: at_, len, v });
const low = (c: Ctx, ch: Chord, from = 28, to = 47) => near(ladder(c.key, { ...ch, tones: [0] }, [], from, to + 6, true), c.last.bass ?? 38);
/** The chord, in the middle of the piano, each note as near as it can be to where it was. */
const voicing = (c: Ctx, ch: Chord, lo = 53) => ch.tones.filter((t) => ch.tones.length < 4 || t !== 0).map((t) => lo + ((c.key + ch.root + t - lo) % 12 + 12) % 12);

const BASS: Record<string, (who: string) => Part> = {
  // one and three: the root, then the fifth
  two: (who) => (c) => { const ch = c.now[0], r = low(c, ch), f = near(ladder(c.key, { ...ch, tones: [ch.tones[2]] }, [], 28, 50, true), r - 2); c.last.bass = r; return c.meter === 3 ? [e(who, c.bar % 2 ? f : r, 0, 0.9, 0.8)] : [e(who, r, 0, 0.9, 0.8), e(who, c.now.length > 1 ? low(c, c.now[1]) : f, 2, 0.9, 0.7), ...(c.r() < 0.25 ? [e(who, r, 3.5, 0.4, 0.5)] : [])]; },
  // four to the bar, going somewhere: chord notes on the beat, and a step into the next chord
  walk: (who) => (c) => {
    const out: Ev[] = []; let p = c.last.bass ?? 40;
    for (let b = 0; b < c.meter; b++) {
      const ch = at(c.now, b, c.meter), tones = ladder(c.key, ch, [], 28, 52, true), all = ladder(c.key, ch, c.scale, 28, 52, false), target = near(ladder(c.key, { ...c.next[0], tones: [0] }, [], 28, 52, true), p);
      if (b === 0 || (c.now.length > 1 && b === c.meter / 2)) p = near(ladder(c.key, { ...ch, tones: [0] }, [], 28, 52, true), p);
      else if (b === c.meter - 1) p = target + (p > target ? 1 : p < target ? -1 : pick(c.r, [-1, 1, 2]));
      else p = c.r() < 0.55 ? step(tones, p, p > 46 ? -1 : p < 32 ? 1 : pick(c.r, [-1, 1])) : step(all, p, p > 46 ? -1 : p < 32 ? 1 : pick(c.r, [-1, 1]));
      out.push(e(who, p, b, 0.95, b % 2 ? 0.72 : 0.82));
      if (c.r() < 0.07 && b < c.meter - 1) out.push(e(who, p, b + 0.5, 0.3, 0.45));
    }
    c.last.bass = p; return out;
  },
  // a figure that comes round and round, whatever the chord
  ostinato: (who) => (c) => { const r = low(c, c.now[0], 33, 45); c.last.bass = r; return c.fig.map((s, i) => (s < 0 ? undefined : e(who, r + s, i / 2, 0.45, i ? 0.7 : 0.85))).filter((x): x is Ev => !!x); },
  // sixteen to the bar with most of them left out
  funk: (who) => (c) => { const r = low(c, c.now[0], 33, 45), b7 = r + 10; c.last.bass = r; return [e(who, r, 0, 0.4, 0.9), e(who, r, 0.75, 0.2, 0.6), e(who, r + 12, 1.5, 0.2, 0.7), e(who, b7, 2.25, 0.2, 0.55), e(who, r, 2.5, 0.45, 0.85), ...(c.r() < 0.6 ? [e(who, r + 7, 3.5, 0.2, 0.6), e(who, r + pick(c.r, [10, 11, -1]), 3.75, 0.2, 0.55)] : [e(who, r + 3, 3.25, 0.2, 0.5)])]; },
  // eight to the bar, all the root: a machine doing it
  pump: (who) => (c) => { const out: Ev[] = []; for (let i = 0; i < c.meter * 2; i++) { const r = low(c, at(c.now, i / 2, c.meter), 33, 45); c.last.bass = r; out.push(e(who, i % 8 === 7 && c.r() < 0.4 ? r + 12 : r, i / 2, 0.42, i % 2 ? 0.55 : 0.8)); } return out; },
  // long, and low enough to feel
  deep: (who) => (c) => { const r = low(c, c.now[0], 28, 40); c.last.bass = r; return [e(who, r, 0, 1.6, 0.85), e(who, r, 2.5, 1.1, 0.7), ...(c.r() < 0.3 ? [e(who, r + 12, 3.75, 0.2, 0.5)] : [])]; },
  none: () => () => [],
};

const COMP: Record<string, (who: string) => Part> = {
  // the left hand walks and the right answers it: low note, chord, low note, chord
  stride: (who) => (c) => { const out: Ev[] = []; for (let b = 0; b < 4; b++) { const ch = at(c.now, b, 4); if (b % 2 === 0) { const r = low(c, ch, 36, 47) + (b === 2 && c.now.length === 1 ? 7 : 0); out.push(e(who, r > 50 ? r - 12 : r, b, 0.8, 0.62), e(who, (r > 50 ? r - 12 : r) - 12, b, 0.8, 0.45)); } else for (const m of voicing(c, ch, 55)) out.push(e(who, m, b, 0.32, 0.5)); } return out; },
  // a chord here and there, off the beat as often as on it
  stabs: (who) => (c) => { const where = pick(c.r, [[0, 1.5], [1.5, 3.5], [2.5], [0, 2.5], [1.5], [3.5], [0.5, 2], []] as number[][]); return where.flatMap((b) => voicing(c, at(c.now, b, c.meter)).map((m) => e(who, m, b, b % 1 ? 0.3 : 0.6, 0.42 + c.r() * 0.12))); },
  // two and three
  waltz: (who) => (c) => [1, 2].flatMap((b) => voicing(c, c.now[0], who === 'harp' ? 57 : 55).map((m) => e(who, m, b, 0.45, b === 1 ? 0.46 : 0.4))),
  // the chord spread out, one note after another, and left to ring
  spread: (who) => (c) => { const v = [low(c, c.now[0], 40, 50), ...voicing(c, c.now[0]), ...voicing(c, c.now[0]).map((m) => m + 12)].slice(0, 6), out = v.map((m, i) => e(who, m, i * 0.5, c.meter - i * 0.5, 0.42 - i * 0.02)); return c.now.length > 1 ? [...out.slice(0, 3), ...voicing(c, c.now[1]).map((m, i) => e(who, m, c.meter / 2 + i * 0.5, 1.5, 0.4))] : out; },
  // held for the bar, and pushed once
  held: (who) => (c) => c.now.flatMap((ch, i) => voicing(c, ch, 55).flatMap((m) => [e(who, m, i * c.meter / c.now.length, c.meter / c.now.length * 0.9, 0.5), ...(c.now.length === 1 && c.bar % 2 && who === 'rhodes' ? [e(who, m, 2.5, 0.4, 0.38)] : [])])),
  // short and on the off beats, like a guitar scratching
  chops: (who) => (c) => [1, 2.5, 3].filter(() => c.r() < 0.8).flatMap((b) => voicing(c, c.now[0], 58).map((m) => e(who, m, b, 0.18, 0.42))),
  // up and down the chord, a machine doing it
  arp: (who) => (c) => { const v = voicing(c, c.now[0], 60), l = [...v, v[0] + 12, ...v.slice(1).reverse()]; return Array.from({ length: c.meter * 2 }, (_, i) => e(who, l[i % l.length], i / 2, 0.4, i % 2 ? 0.3 : 0.42)); },
  // a chord at the top of the bar and one before the third beat, as if it were lifted off an old record
  dust: (who) => (c) => [0, 2.5].flatMap((b, i) => (i && c.r() < 0.3 ? [] : voicing(c, c.now[0], 52).map((m) => e(who, m, b, 1.2, 0.3)))),
  none: () => () => [],
};

const d = (name: string, at_: number, v: number): Ev => e(name, 0, at_, 0, v);
const DRUMSET: Record<string, Part> = {
  // one and three on the big drum, two and four on the small one, and a press roll now and then
  twobeat: (c) => [d('hit:kick', 0, 0.45), d('hit:ghost', 1, 0.5), d('hit:kick', 2, 0.4), d('hit:ghost', 3, 0.55), ...(c.bar % 4 === 3 ? [d('hit:ghost', 3.5, 0.3), d('hit:ghost', 3.75, 0.35)] : [])],
  // the cymbal: ding, ding-a-ding
  swing: (c) => [d('hit:ride', 0, 0.3), d('hit:ride', 1, 0.36), d('hit:ride', 1.5, 0.2), d('hit:ride', 2, 0.3), d('hit:ride', 3, 0.36), d('hit:ride', 3.5, 0.2), d('drum:hat', 1, 0.5), d('drum:hat', 3, 0.5), d('hit:kick', 0, 0.22), ...(c.r() < 0.3 ? [d('hit:ghost', pick(c.r, [1.5, 2.5, 3.5]), 0.3)] : [])],
  // brushes: round and round, and a tap on two and four
  brush: (c) => Array.from({ length: c.meter }, (_, b) => [d('drum:brush', b, b % 2 ? 0.9 : 0.6), ...(b % 2 || c.meter === 3 && b ? [d('drum:tap', b, 0.45)] : [])]).flat(),
  bossa: (c) => [...(c.bar % 2 ? [1, 2.5] : [0, 1.5, 3]).map((b) => d('hit:rim', b, 0.5)), ...Array.from({ length: 8 }, (_, i) => d('drum:hat', i / 2, i % 2 ? 0.3 : 0.45)), d('hit:kick', 0, 0.4), d('hit:kick', 1.5, 0.3), d('hit:kick', 2, 0.4), d('hit:kick', 3.5, 0.3)],
  funk: (c) => [d('hit:kick', 0, 0.7), d('hit:kick', 1.5, 0.5), d('hit:kick', 2.5, 0.6), d('hit:snare', 1, 0.6), d('hit:snare', 3, 0.65), d('hit:ghost', 1.75, 0.3), d('hit:ghost', 2.25, 0.3), ...Array.from({ length: 8 }, (_, i) => d(i === 7 && c.bar % 2 ? 'drum:open' : 'drum:hat', i / 2, i % 2 ? 0.45 : 0.65)), ...(c.bar % 8 === 7 ? [d('hit:ghost', 3.5, 0.5), d('hit:snare', 3.75, 0.5)] : [])],
  machine: (c) => [d('drum:thud', 0, 0.7), d('drum:thud', 2, 0.7), ...(c.bar % 2 ? [d('drum:thud', 2.75, 0.45)] : []), d('drum:clap', 1, 0.7), d('drum:clap', 3, 0.75), ...Array.from({ length: 8 }, (_, i) => d('drum:hat', i / 2, i % 2 ? 0.6 : 0.4)), ...(c.bar % 8 === 7 ? [d('drum:tom', 3, 0.6), d('drum:tom', 3.5, 0.5)] : [])],
  hop: (c) => [d('hit:kick', 0, 0.8), d('hit:kick', c.bar % 2 ? 2.25 : 2.5, 0.65), ...(c.bar % 4 === 3 ? [d('hit:kick', 3.75, 0.5)] : []), d('hit:snare', 1, 0.6), d('hit:snare', 3, 0.65), d('hit:rim', 1, 0.3), ...Array.from({ length: 8 }, (_, i) => d('drum:hat', i / 2, i % 2 ? 0.55 : 0.35)), ...(c.r() < 0.4 ? [d('hit:ghost', 3.75, 0.3)] : [])],
  none: () => [],
};

// ---------------------------------------------------------------- the tune

/** The tunes a house can have: steps of the scale from the keynote, and how many beats each is held. Eight beats each. */
const MOTIFS: [step: number, beats: number][][] = [
  [[4, 1.5], [5, 0.5], [4, 1], [2, 1], [1, 1.5], [2, 0.5], [0, 2]],
  [[0, 1], [2, 1], [4, 1.5], [3, 0.5], [2, 1], [1, 1], [0, 2]],
  [[4, 2], [7, 1], [6, 1], [5, 1.5], [4, 0.5], [2, 2]],
  [[0, 0.5], [1, 0.5], [2, 2], [1, 0.5], [0, 0.5], [-1, 1], [0, 3]],
  [[2, 1.5], [1, 0.5], [0, 1], [4, 1], [3, 1.5], [2, 0.5], [1, 2]],
  [[4, 1], [4, 0.5], [5, 0.5], [4, 1], [7, 1], [6, 1.5], [4, 0.5], [2, 2]],
  [[7, 1.5], [6, 0.5], [4, 1], [5, 1], [4, 1.5], [2, 0.5], [0, 2]],
  [[0, 1.5], [4, 0.5], [3, 1], [2, 1], [1, 1.5], [-1, 0.5], [0, 2]],
];
const KEYS = [2, 7, 0, 9, 4, 5]; // D, G, C, A, E and F minor: where these instruments sound best
export const houseOf = (seed: number) => ({ key: KEYS[Math.abs(seed) % KEYS.length], motif: Math.abs(seed >> 3) % MOTIFS.length });

/** Rhythms a phrase of two bars can have, in half beats: where each note starts and how long it is. */
const CELLS: Record<string, number[][][]> = {
  quick: [[[0, 2], [2, 1], [3, 3], [8, 1], [9, 1], [10, 4]], [[1, 1], [2, 1], [3, 1], [4, 4], [10, 1], [11, 1], [12, 3]], [[0, 3], [3, 1], [4, 2], [6, 2], [8, 6]], [[2, 1], [3, 1], [4, 1], [5, 1], [6, 2], [9, 1], [10, 1], [11, 1], [12, 4]],
    [[0, 1], [1, 1], [2, 2], [5, 1], [6, 2], [8, 3], [11, 1], [12, 3]], [[0, 6], [8, 2], [10, 5]], [[3, 1], [4, 3], [7, 1], [8, 2], [11, 1], [12, 4]]],
  slow: [[[0, 4], [4, 2], [6, 2], [8, 7]], [[2, 2], [4, 4], [8, 3], [11, 1], [12, 4]], [[0, 6], [6, 2], [8, 4], [12, 3]], [[0, 3], [3, 1], [4, 8]], [[4, 2], [6, 2], [8, 6]]],
  three: [[[0, 4], [4, 2], [6, 6]], [[0, 2], [2, 2], [4, 2], [6, 4], [10, 2]], [[0, 6], [6, 2], [8, 2], [10, 2]], [[2, 2], [4, 2], [6, 6]], [[0, 2], [2, 1], [3, 1], [4, 2], [6, 5]]],
};

interface Manner {
  /** What it is called where the player can see it. */
  name: string; bpm: [number, number]; meter?: 3; swing?: number; scale?: keyof typeof SCALES;
  /** The eight or twelve bars that come round, and the eight in the middle if there are any. */
  round: string[]; middle?: string[];
  bass: [how: string, who: string]; comp: [how: string, who: string]; drums: string; pad?: string;
  /** Who plays the tune, and who answers. */
  leads: string[]; cells: keyof typeof CELLS;
  /** How many times round, as letters: H the tune, S somebody making it up, M the middle. */
  shape: string;
  /** How much of the time the tune leaves a hole. */
  air?: number; high?: number;
  /** Louder or softer than the others by this much (dB), so that they all come out alike. */
  level?: number;
}
const TURNS = ['i iv V7 i | VI ii0 V7 i', 'i VII VI V7 | i iv V7 i', 'i i iv iv | V7 V7 i V7', 'i VI ii0 V7 | i VI ii0,V7 i', 'i7 iv7 VII7 IIIM7 | VIM7 ii0 V7 i6'];
const MIDDLES = ['iv iv i i | II7 II7 V7 V7', 'VI VI III III | iv iv V7 V7', 'III III VII VII | VI VI V7 V7'];
const BLUES = ['i7 iv7 i7 i7 | iv7 iv7 i7 i7 | VI7 V7 i7 V7'];
const MANNERS: Record<string, Manner> = {
  rag: { level: -3.2, name: 'a rag', bpm: [160, 184], swing: 0.5, round: TURNS.slice(0, 4), middle: MIDDLES, bass: ['two', 'tuba'], comp: ['stride', 'piano'], drums: 'twobeat', leads: ['clarinet', 'trumpet'], cells: 'quick', shape: 'HHMHSSMH' },
  blues: { level: -0.7, name: 'a slow blues', bpm: [66, 78], swing: 1, scale: 'blues', round: BLUES, bass: ['two', 'bass'], comp: ['stabs', 'piano'], drums: 'brush', leads: ['trumpet', 'clarinet'], cells: 'slow', shape: 'HSSH', air: 0.3 },
  waltz: { level: -1.8, name: 'a waltz from the old country', bpm: [96, 116], meter: 3, round: ['i i iv i | V7 V7 i i', 'i i V7 V7 | iv iv i i', 'i iv VII III | VI ii0 V7 i'], middle: ['iv iv i i | V7 V7 i i', 'III III VII VII | iv V7 i i'], bass: ['two', 'bass'], comp: ['waltz', 'harp'], drums: 'none', pad: 'cellos', leads: ['violin', 'clarinet'], cells: 'three', shape: 'HHMHSH', high: 2 },
  swing: { level: -1.5, name: 'a swing number', bpm: [126, 150], swing: 1, round: TURNS, middle: MIDDLES, bass: ['walk', 'bass'], comp: ['stabs', 'piano'], drums: 'swing', leads: ['clarinet', 'trumpet', 'piano'], cells: 'quick', shape: 'HHMHSSMH' },
  ballad: { level: 1.2, name: 'a ballad for a small room', bpm: [58, 70], swing: 0.9, round: [TURNS[0], TURNS[3], TURNS[4]], bass: ['two', 'bass'], comp: ['spread', 'piano'], drums: 'brush', leads: ['trumpet', 'piano'], cells: 'slow', shape: 'HSH', air: 0.25 },
  wartime: { name: 'a song for somebody overseas', bpm: [62, 72], swing: 0.8, round: [TURNS[1], TURNS[4]], bass: ['two', 'bass'], comp: ['spread', 'piano'], drums: 'brush', pad: 'violins', leads: ['clarinet', 'trumpet'], cells: 'slow', shape: 'HSH', air: 0.2 },
  cool: { level: -0.5, name: 'something cool', bpm: [112, 132], swing: 1, round: [TURNS[4], TURNS[0], TURNS[3]], middle: MIDDLES, bass: ['walk', 'bass'], comp: ['stabs', 'piano'], drums: 'brush', leads: ['vibes', 'trumpet', 'piano'], cells: 'quick', shape: 'HHMHSSMH', air: 0.15 },
  modal: { level: 2, name: 'two chords and a long night', bpm: [116, 136], swing: 1, scale: 'dorian', round: ['i7 i7 i7 i7 | +i7 +i7 i7 i7', 'i7 i7 iv7 iv7 | i7 i7 VII7 i7'], bass: ['ostinato', 'bass'], comp: ['stabs', 'piano'], drums: 'swing', leads: ['trumpet', 'vibes', 'piano'], cells: 'quick', shape: 'HHSSSH', air: 0.3 },
  bossa: { level: 2.7, name: 'a bossa nova', bpm: [120, 138], scale: 'dorian', round: ['i7 i7 iv7 VII7 | IIIM7 VIM7 ii0,V7 i6', 'i7 VIM7 ii0 V7 | i7 VIM7 ii0,V7 i6'], middle: [MIDDLES[1]], bass: ['two', 'bass'], comp: ['chops', 'piano'], drums: 'bossa', leads: ['vibes', 'trumpet'], cells: 'quick', shape: 'HHMHSH', air: 0.2 },
  funk: { level: 1.5, name: 'a theme for a car chase', bpm: [92, 104], scale: 'dorian', round: ['i7 i7 iv7 i7 | VIM7 V7 i7 i7', 'i7 i7 i7 i7 | iv7 iv7 i7 V7'], bass: ['funk', 'ebass'], comp: ['chops', 'rhodes'], drums: 'funk', pad: 'violins', leads: ['trumpet', 'rhodes', 'violins'], cells: 'quick', shape: 'HHSSH', air: 0.25 },
  soul: { level: -2.5, name: 'a slow one on the electric piano', bpm: [66, 78], scale: 'dorian', round: ['i7 iv7 VII7 IIIM7 | VIM7 ii0 V7 i7', 'i7 VIM7 iv7 V7 | i7 VIM7 iv7,V7 i7'], bass: ['two', 'ebass'], comp: ['held', 'rhodes'], drums: 'brush', pad: 'violins', leads: ['trumpet', 'rhodes'], cells: 'slow', shape: 'HSH', air: 0.3 },
  synth: { name: 'a night drive', bpm: [100, 116], round: ['i VI III VII | i VI III VII', 'i iv VI V | i iv VI V7', 'i i VI VI | iv iv V V7'], bass: ['pump', 'synbass'], comp: ['arp', 'lead'], drums: 'machine', pad: 'pad', leads: ['lead', 'rhodes'], cells: 'slow', shape: 'HHSH', air: 0.3 },
  neon: { level: -2.7, name: 'a slow one on the synthesiser', bpm: [72, 84], round: ['i VI iv V | i VI iv V7', 'i III VII iv | i III VI V7'], bass: ['deep', 'synbass'], comp: ['held', 'rhodes'], drums: 'machine', pad: 'pad', leads: ['lead', 'trumpet'], cells: 'slow', shape: 'HSH', air: 0.35 },
  hop: { level: 1.5, name: 'an old record, cut up', bpm: [80, 92], swing: 0.3, round: ['i i VI V7 | i i VI V7', 'i III iv V7 | i III iv V7', 'i7 iv7 i7 V7 | i7 iv7 VIM7 V7'], bass: ['deep', 'sub'], comp: ['dust', 'piano'], drums: 'hop', pad: 'cellos', leads: ['trumpet', 'piano', 'vibes'], cells: 'slow', shape: 'HSHSH', air: 0.4 },
  dusk: { level: 2.5, name: 'a piano in an empty room', bpm: [60, 70], round: ['i VI III VII | i VI iv V7', TURNS[4]], bass: ['deep', 'sub'], comp: ['spread', 'piano'], drums: 'none', pad: 'pad', leads: ['piano', 'violin'], cells: 'slow', shape: 'HSH', air: 0.4 },
  // the moods
  feast: { level: -0.9, name: 'a waltz for a full table', bpm: [138, 152], meter: 3, round: ['i i V7 V7 | V7 V7 i i', 'i iv V7 i | i iv V7 i'], middle: ['III III VII VII | iv V7 i i'], bass: ['two', 'bass'], comp: ['waltz', 'piano'], drums: 'brush', leads: ['clarinet', 'violin'], cells: 'three', shape: 'HHMHSH', high: 5 },
  cell: { level: 1.6, name: 'somebody playing to himself', bpm: [56, 64], swing: 1, scale: 'blues', round: BLUES, bass: ['none', 'bass'], comp: ['none', 'piano'], drums: 'none', leads: ['clarinet', 'clarinet'], cells: 'slow', shape: 'HSSH', air: 0.55 },
  theme: { level: -1.6, name: 'the tune of the house', bpm: [84, 92], meter: 3, round: ['i i iv i | V7 V7 i i'], middle: ['iv iv i i | V7 V7 i i'], bass: ['two', 'bass'], comp: ['waltz', 'harp'], drums: 'none', pad: 'cellos', leads: ['violin', 'violin'], cells: 'three', shape: 'HMH', high: 5 },
  last: { level: 6, name: 'the tune of the house, once more', bpm: [58, 64], round: [TURNS[1]], bass: ['none', 'bass'], comp: ['spread', 'piano'], drums: 'none', pad: 'violins', leads: ['piano', 'violin'], cells: 'slow', shape: 'HSH', air: 0.1 },
};
/** What is played in each stretch of years. */
const YEARS: [from: number, manners: string[]][] = [
  [1920, ['rag', 'blues', 'waltz', 'rag']], [1933, ['swing', 'ballad', 'blues', 'waltz']], [1941, ['swing', 'wartime', 'ballad']], [1946, ['cool', 'ballad', 'swing', 'waltz']],
  [1957, ['modal', 'bossa', 'ballad', 'cool']], [1969, ['funk', 'soul', 'modal']], [1980, ['synth', 'neon', 'soul']], [1995, ['hop', 'dusk', 'neon']],
];
export type Mood = 'calm' | 'tense' | 'grief' | 'feast' | 'inside' | 'away' | 'title' | 'end' | 'quiet';
const REACH: Record<string, [number, number]> = { clarinet: [58, 84], trumpet: [58, 79], violin: [60, 88], vibes: [58, 82], piano: [62, 86], rhodes: [55, 79], lead: [62, 84], violins: [60, 84] };

interface Tune { manner: Manner; key: number; spb: number; meter: number; plan: { kind: string; bars: Chord[][] }[]; total: number; head: Ev[][]; middle: Ev[][]; r: Rng; last: Record<string, number>; fig: number[]; motif: number; solo: Ev[] }

/** The house's motif laid over two bars (or four, in three time), starting from a note of the chord that is there. */
function state(t: Tune, over: Chord, from: number, who: string, stretch = 1, exact = false): Ev[] {
  const [lo, hi] = REACH[who], scale = ladder(t.key, { root: 0, tones: [0, 3, 7], dom: false, lift: 0 }, SCALES.minor, lo - 12, hi + 12, false), out: Ev[] = [];
  const m = MOTIFS[t.motif], home = near(ladder(t.key, over, [], lo + 3, hi - 4, true), from);
  // the first time it is said as it is; after that it starts from wherever the chords have got to
  let base = scale.indexOf(near(scale, home)) - m[0][0];
  if (exact) { let best = 99; scale.forEach((x, j) => { const to = scale[j + m[0][0]]; if ((x - t.key) % 12 === 0 && to !== undefined && Math.abs(to - from) < best) { best = Math.abs(to - from); base = j; } }); }
  let beat = 0;
  for (const [s, b] of m) { const len = (t.meter === 3 ? ({ 0.5: 1, 1: 1, 1.5: 2, 2: 3, 3: 3 } as Record<number, number>)[b] ?? b : b) * stretch; out.push(e(who, scale[Math.max(0, Math.min(scale.length - 1, base + s))], beat, len * 0.92, 0.7)); beat += len; }
  return out;
}
/** A phrase made up on the spot: a rhythm out of the drawer, chord notes where it lands hard, steps of the scale between. */
function phrase(t: Tune, two: Chord[][], who: string, from: number, closing: boolean, up = 0): Ev[] {
  const r = t.r, [lo, hi] = REACH[who], cell = pick(r, CELLS[t.manner.cells]), out: Ev[] = [], per = t.meter * 2;
  let p = from + up, dir = r() < 0.5 ? 1 : -1;
  cell.forEach(([pos, len], i) => {
    const bar = two[Math.min(1, Math.floor(pos / per))], ch = at(bar, (pos % per) / 2, t.meter), tones = ladder(t.key, ch, [], lo, hi, true), all = ladder(t.key, ch, SCALES[t.manner.scale ?? 'minor'], lo, hi, false);
    const hard = pos % (t.meter === 3 ? 6 : 4) === 0 || len >= 3 || i === 0, lastOne = i === cell.length - 1;
    if (hard || lastOne) p = near(tones, p + (i ? dir * 2 : 0)); else p = step(all, p, dir * (r() < 0.2 ? 2 : 1));
    if (lastOne && closing) p = near(ladder(t.key, { ...ch, tones: [0] }, [], lo, hi, true), p);
    if (p >= hi - 2) dir = -1; else if (p <= lo + 2) dir = 1; else if (r() < 0.3) dir = -dir;
    out.push(e(who, p, pos / 2, Math.max(0.3, len / 2 * (len > 2 ? 0.95 : 0.8)), (hard ? 0.72 : 0.58) + r() * 0.1));
  });
  return out;
}
/** Anything held on a beat that fights the chord under it is moved to the nearest note that doesn't. */
function settle(t: Tune, evs: Ev[], two: Chord[][]): Ev[] {
  const per = t.meter;
  return evs.map((x) => { if (x.len < 1.3) return x; const ch = at(two[Math.min(two.length - 1, Math.floor(x.at / per))], x.at % per, per), [lo, hi] = REACH[x.who] ?? [48, 90], ninth = !ch.dom && SCALES[t.manner?.scale ?? 'minor'].includes((ch.root + 2 - ch.lift + 12) % 12), ok = ladder(t.key, { ...ch, tones: ninth ? [...ch.tones, 14] : ch.tones }, [], lo - 12, hi + 12, true); return ok.includes(x.m) ? x : { ...x, m: near(ok, x.m) }; });
}
const split = (evs: Ev[], meter: number, n: number): Ev[][] => Array.from({ length: n }, (_, b) => evs.filter((x) => Math.floor(x.at / meter + 1e-6) === b).map((x) => ({ ...x, at: x.at - b * meter })));

function compose(name: string, seed: number, nth: number, moodKey?: number): Tune {
  const manner = MANNERS[name], house = houseOf(seed), r = rngOf((seed ^ 0x9e3779b9) + nth * 7919 + name.length * 131), meter = manner.meter ?? 4;
  const key = 48 + ((moodKey ?? house.key + pick(r, [0, 0, 0, 5, 7, -2])) + 12) % 12, bpm = manner.bpm[0] + r() * (manner.bpm[1] - manner.bpm[0]);
  const round = bars(pick(r, manner.round)), mid = manner.middle ? bars(pick(r, manner.middle)) : round;
  const t: Tune = { manner, key, spb: 60 / bpm, meter, plan: [], total: 0, head: [], middle: [], r, last: {}, fig: [], motif: house.motif, solo: [] };
  t.fig = pick(r, [[0, -1, 7, -1, 10, -1, 12, 10], [0, -1, -1, 7, 10, -1, 7, -1], [0, 0, -1, 10, -1, 7, 10, -1]]);
  // the tune: the motif, the motif again where the chords have gone, something else, and the way home
  const who = manner.leads[0], [lo, hi] = REACH[who], mid_ = Math.round((lo + hi) / 2) + (manner.high ?? 0), span = meter === 3 ? 4 : 2, stretch = 1;
  const write = (prog: Chord[][], own: boolean): Ev[][] => {
    const out: Ev[] = []; let from = mid_;
    for (let b = 0; b < prog.length; b += span) {
      const two = prog.slice(b, b + span), n = b / span, lastOne = b + span >= prog.length;
      let ph: Ev[];
      if (own && lastOne && n > 0) { const s = state(t, two[0][0], from, who, stretch), cut = s.filter((x) => x.at < meter * span / 2), home = near(ladder(key, { ...prog[prog.length - 1][0], tones: [0] }, [], lo, hi, true), cut[cut.length - 1]?.m ?? from); ph = [...cut, e(who, step(ladder(key, two[span - 1][0], SCALES.minor, lo, hi, false), home, 1), meter * span / 2, meter * span / 4 * 0.9, 0.62), e(who, home, meter * span * 0.75, meter * span / 4 * 0.95, 0.7)]; }
      else if (own && n <= 1) ph = state(t, two[0][0], from, who, stretch, n === 0);
      else if (meter === 3) ph = [...phrase(t, two.slice(0, 2), who, from, false, n === 2 ? 4 : 0), ...phrase(t, two.slice(2, 4), who, from, lastOne).map((x) => ({ ...x, at: x.at + 6 }))];
      else ph = phrase(t, two, who, from, lastOne, n === 2 ? 4 : 0);
      ph = settle(t, ph, two);
      from = ph[ph.length - 1]?.m ?? from;
      out.push(...ph.map((x) => ({ ...x, at: x.at + b * meter })));
    }
    return split(out, meter, prog.length);
  };
  t.head = write(round, true); t.middle = write(mid, false);
  t.plan = [{ kind: 'in', bars: round.slice(-2) }, ...manner.shape.split('').map((k) => ({ kind: k, bars: k === 'M' ? mid : round })), { kind: 'out', bars: [[chord(manner.scale || name === 'cool' ? 'i6' : 'i')], [chord(manner.scale || name === 'cool' ? 'i6' : 'i')]] }];
  t.total = t.plan.reduce((n, s) => n + s.bars.length, 0);
  return t;
}

/** Everything that is played in one bar of a tune. */
function barOf(t: Tune, n: number): Ev[] {
  let i = n, s = 0; while (i >= t.plan[s].bars.length) { i -= t.plan[s].bars.length; s++; }
  const sec = t.plan[s], m = t.manner, nextSec = i + 1 < sec.bars.length ? sec : t.plan[s + 1], next = nextSec ? (i + 1 < sec.bars.length ? sec.bars[i + 1] : nextSec.bars[0]) : sec.bars[i];
  const c: Ctx = { r: t.r, key: t.key, meter: t.meter, bar: i, now: sec.bars[i], next, scale: SCALES[m.scale ?? 'minor'], last: t.last, end: sec.kind === 'out', fig: t.fig };
  if (sec.kind === 'out') { // everybody lands, and lets it ring
    if (i) return [];
    const ch = sec.bars[0][0], root = low(c, ch), top = near(ladder(t.key, { ...ch, tones: [0] }, [], ...REACH[m.leads[0]], true), t.last.lead ?? 70);
    return [e(m.bass[1], root, 0, t.meter * 1.6, 0.8), ...[...voicing(c, ch), ...(m.scale ? [voicing(c, ch)[0] + 14] : [])].map((x, j) => e(m.comp[1] === 'lead' ? 'rhodes' : m.comp[1], x, j * 0.06, t.meter * 1.8, 0.5)), e(m.leads[0], top, 0, t.meter * 1.5, 0.6), ...(m.pad ? voicing(c, ch, 48).map((x) => e(m.pad!, x, 0, t.meter * 1.6, 0.5)) : []), ...(m.drums === 'none' ? [] : [d(m.drums === 'machine' ? 'drum:thud' : 'hit:ride', 0, 0.5)])];
  }
  const out = [...BASS[m.bass[0]](m.bass[1])(c), ...COMP[m.comp[0]](m.comp[1])(c), ...DRUMSET[m.drums](c)];
  if (m.pad && sec.kind !== 'in') for (const x of voicing(c, c.now[0], m.pad === 'cellos' ? 43 : 55).slice(0, 3)) out.push(e(m.pad, x, 0, t.meter * (c.now.length > 1 ? 0.5 : 1.02), 0.42));
  if (sec.kind === 'H') out.push(...t.head[i]);
  else if (sec.kind === 'M') out.push(...t.middle[i].map((x) => ({ ...x, who: m.leads[1], m: x.m > REACH[m.leads[1]][1] ? x.m - 12 : x.m })));
  else if (sec.kind === 'S') {
    const span = 2, turn = t.plan.slice(0, s).filter((p) => p.kind === 'S').length, who = m.leads[(turn + 1) % m.leads.length];
    if (i % span === 0) { const two = [sec.bars[i], sec.bars[Math.min(sec.bars.length - 1, i + 1)]]; t.solo = t.r() < (m.air ?? 0.12) ? [] : settle(t, phrase(t, two, who, t.last[who] ?? Math.round((REACH[who][0] + REACH[who][1]) / 2), i + span >= sec.bars.length), two); if (t.solo.length) t.last[who] = t.solo[t.solo.length - 1].m; }
    out.push(...split(t.solo, t.meter, 2)[i % span]);
  }
  const lead = out.filter((x) => REACH[x.who] && x.who !== m.pad && x.who !== m.comp[1]); if (lead.length) t.last.lead = lead[lead.length - 1].m;
  return out;
}

// ---------------------------------------------------------------- pieces that are not tunes: dread, and mourning

/** Blood in the house: a low note that doesn't move, a drum a long way down, and the first notes of the tune with nowhere to go. */
function dread(seed: number, year: number): (n: number) => { evs: Ev[]; spb: number; meter: number } | undefined {
  const h = houseOf(seed), key = 36 + h.key, r = rngOf(seed + 17), late = year >= 1980, m = MOTIFS[h.motif], scale = ladder(key, { root: 0, tones: [0], dom: false, lift: 0 }, SCALES.minor, 36, 72, false), base = scale.indexOf(near(scale, 48 + h.key));
  return (n) => {
    const out: Ev[] = [e(late ? 'pad' : 'cellos', key, 0, 8.2, 0.55), e(late ? 'pad' : 'cellos', key + 7, 0, 8.2, 0.4)];
    if (n % 2 === 0) out.push(e('violins', key + 24 + (n % 4 ? 8 : 7), 0, 16, 0.32));
    for (const b of [0, 3, 4.5, 7].filter((_, i) => i === 0 || r() < 0.55)) out.push(late ? d('drum:thud', b, 0.5) : d('hit:timp', b, 0.28 + r() * 0.12));
    if (late) for (let i = 0; i < 16; i++) out.push(e('synbass', key, i / 2, 0.3, i % 4 ? 0.3 : 0.5));
    else out.push(e('bass', key - 12 + 12, 0, 2, 0.8), ...(r() < 0.5 ? [e('bass', key + 1, 6.5, 1, 0.6)] : []));
    if (n % 4 === 1 || n % 4 === 3) { const take = n % 4 === 1 ? 3 : 4; let beat = 1; for (const [s, b] of m.slice(0, take)) { out.push(e('piano', scale[Math.max(0, base + s - 7)], beat, b * 2, 0.5)); beat += b * 1.5; } }
    if (n % 8 === 7) out.push(d('hit:swell', 2, 0.25));
    return { evs: out, spb: 60 / 66, meter: 8 };
  };
}
/** A death in the house: the organ, and one violin with the family's tune at half its pace. Once through, and then nothing for a while. */
function lament(seed: number): (n: number) => { evs: Ev[]; spb: number; meter: number } | undefined {
  const h = houseOf(seed), key = 48 + h.key, prog = bars('i iv i V7 | i iv V7 i'), t = { key, meter: 4, motif: h.motif } as Tune;
  let tune: Ev[][] = [];
  return (n) => {
    if (n > prog.length) return undefined;
    if (n === prog.length) return { evs: [], spb: 1.2, meter: 4 };
    const ch = prog[n][0], c = { key, last: {} } as Ctx, out: Ev[] = [e('organ', low(c, ch, 36, 47), 0, 4.1, 0.6), ...voicing(c, ch, 55).map((x) => e('organ', x, 0, 4.1, 0.5))];
    if (n % 4 === 0) tune = split(settle(t, state(t, ch, 72, 'violin', 2, n === 0), prog.slice(n, n + 4)), 4, 4);
    out.push(...tune[n % 4].map((x) => ({ ...x, v: 0.55 })));
    return { evs: out, spb: 60 / 54, meter: 4 };
  };
}

// ---------------------------------------------------------------- the conductor

interface Queued { t: number; ev: Ev; len: number }
interface Playing { what: string; name: string; bus: Bus; next: (n: number) => { evs: Ev[]; spb: number; meter: number } | undefined; n: number; at: number; queue: Queued[]; swing: number; over: boolean; record: boolean }
let now_: Playing | undefined;
let want: { year: number; seed: number; mood: Mood } = { year: 1920, seed: 0, mood: 'quiet' };
let count = 0, restAt = 0, timer = 0, lastManner = '', grieving = false;
let held = false;
const listeners = new Set<() => void>();
/** What is on, in words: "a rag". */
export const playing = () => (now_ && !now_.over ? now_.name : undefined);
export function onPlaying(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; }
const tell = () => { for (const f of listeners) f(); };

function fire(p: Playing, q: Queued) {
  const x = q.ev, jitter = (Math.random() - 0.5) * 0.012;
  if (x.who.startsWith('hit:')) hit(x.who.slice(4), q.t + jitter, { vel: x.v, to: p.bus, pan: x.who === 'hit:ride' ? 0.3 : -0.1, room: 0.1 });
  else if (x.who.startsWith('drum:')) drum(x.who.slice(5), q.t + jitter, x.v, p.bus);
  else note(x.who, x.m, q.t + jitter + (REACH[x.who] ? 0.012 : 0), q.len, { vel: x.v, to: p.bus });
}
function start(what: string, t0: number): Playing | undefined {
  const b = bus('band', 10 ** ((MANNERS[what]?.level ?? 0) / 20)); if (!b) return undefined;
  let next: Playing['next'], name: string, swing = 0, record = true;
  if (what === 'dread') { next = dread(want.seed, want.year); name = 'nothing you could whistle'; record = false; }
  else if (what === 'lament') { next = lament(want.seed); name = 'the organ, and one violin'; record = false; }
  else {
    const t = compose(what, want.seed, count++, what === 'theme' || what === 'last' ? houseOf(want.seed).key : undefined); swing = t.manner.swing ?? 0; name = t.manner.name; record = what !== 'last' && what !== 'cell' && what !== 'feast';
    next = (n) => (n >= t.total ? undefined : { evs: barOf(t, n), spb: t.spb, meter: t.meter });
  }
  needle(record);
  return { what, name, bus: b, next, n: 0, at: t0, queue: [], swing, over: false, record };
}
const MOODS: Partial<Record<Mood, string>> = { tense: 'dread', feast: 'feast', inside: 'cell', away: 'wartime', title: 'theme', end: 'last' };
/** What ought to be on, for the year and the mood. */
function choose(): string | undefined {
  if (forced) return forced;
  if (want.mood === 'quiet') return undefined;
  if (grieving) return 'lament';
  if (MOODS[want.mood]) return MOODS[want.mood];
  let i = YEARS.length - 1; while (i > 0 && YEARS[i][0] > want.year) i--;
  return pick(rngOf(want.seed + count * 31 + want.year), YEARS[i][1].filter((x) => x !== lastManner));
}
const fits = (what: string) => (forced ? what === forced : want.mood === 'quiet' ? false : grieving ? what === 'lament' : MOODS[want.mood] ? what === MOODS[want.mood] : !['dread', 'lament', 'feast', 'cell', 'theme', 'last'].includes(what));
function flush(p: Playing, until: number) { let i = 0; while (i < p.queue.length && p.queue[i].t < until) fire(p, p.queue[i++]); p.queue.splice(0, i); }

/** Hands over everything that is due before `until`. Called several times a second while the game is open, or once for a recording. */
export function pump(now: number, until: number) {
  if (held) return;
  if (now_ && !now_.over && !fits(now_.what)) stop(now_.what === 'lament' ? 2.5 : 1.4);
  if (now_) flush(now_, until);
  if (now_?.over && !now_.queue.length) { const b = now_.bus; now_ = undefined; if (!offlineNow()) window.setTimeout(() => b.shut(0.2), 15000); }
  if (!now_) {
    if (now < restAt) return;
    const what = choose(); if (!what) return;
    now_ = start(what, Math.max(now + 0.25, restAt)); if (!now_) return;
    if (!['dread', 'lament'].includes(what)) lastManner = what;
    tell();
  }
  const p = now_;
  while (p.at < until + 0.1 && !p.over) {
    const b = p.next(p.n++);
    if (!b) { p.over = true; restAt = p.at + (p.what === 'lament' ? 25 : want.mood === 'title' ? 6 : 14 + Math.random() * 22); needle(false); p.bus.to(0, 3, p.at + 4); if (p.what === 'lament') grieving = false; tell(); break; }
    for (const x of b.evs) { const frac = x.at % 1, sw = Math.abs(frac - 0.5) < 0.01 ? x.at + p.swing * 0.167 : Math.abs(frac - 0.75) < 0.01 || Math.abs(frac - 0.25) < 0.01 ? x.at + p.swing * 0.04 : x.at; p.queue.push({ t: p.at + sw * b.spb, ev: x, len: x.len * b.spb }); }
    p.at += b.meter * b.spb;
  }
  p.queue.sort((a, b) => a.t - b.t);
  flush(p, until);
}
function stop(seconds = 1.4) { if (!now_) return; now_.bus.shut(seconds); now_ = undefined; needle(false); restAt = (context()?.currentTime ?? 0) + seconds + 0.6; tell(); }

/** Says what year it is, whose house, and how things stand. The music comes round to it when the tune that is on no longer suits. */
export function direct(w: Partial<typeof want>) { want = { ...want, ...w }; }
export const directed = () => want;
/** Somebody of the house is dead: the organ, once. */
export function mourn() { grieving = true; }
/** One kind of tune and no other, whatever the year: for trying them, and for checking them. */
let forced: string | undefined;
export function only(name?: string) { forced = name; }
/** Another tune, now: for somebody trying the wireless. */
export function skip() { stop(0.8); restAt = 0; }
/** Somebody else has the room (a scene with music of its own): the band stops, and starts again when it is given back. */
export function hold(on: boolean) { if (on === held) return; held = on; if (on) stop(0.8); else restAt = (context()?.currentTime ?? 0) + 2; }
export function run(on: boolean) {
  window.clearInterval(timer); timer = 0;
  if (!on) { stop(0.6); return; }
  timer = window.setInterval(() => { const ac = context(); if (ac && ac.state === 'running' && !document.hidden) pump(ac.currentTime, ac.currentTime + 0.4); }, 110);
}
/** For a recording: the composer as it was on the first day. */
export function fresh() { now_ = undefined; count = 0; restAt = 0; lastManner = ''; grieving = false; held = false; forced = undefined; }
/** What a tune is, written down: for checking that the notes are the right notes. */
export function written(name: string, seed: number, nth = 0) { const t = compose(name, seed, nth); return { key: t.key, bpm: 60 / t.spb, meter: t.meter, bars: Array.from({ length: t.total }, (_, n) => barOf(t, n)) }; }
export const MANNER_NAMES = Object.keys(MANNERS);
/** The kinds of tune there are, each with the year it was first heard: for somebody who wants to try them. */
export const TUNES = YEARS.flatMap(([year, l]) => l.map((key) => ({ key, year, name: MANNERS[key].name }))).filter((x, i, l) => l.findIndex((y) => y.key === x.key) === i);
