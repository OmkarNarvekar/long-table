// Every noise that isn't music: a pen, a page, a drawer, a coin, a telephone, a shot three streets off, a cell door. Each is a short recipe made
// of noise through a filter, a wave or two, and now and then a recording of something struck (a drum rim, a triangle, a sheet of glass, a length
// of chain). Many of them are different things in different years: a telephone has a bell in it until it has a chip in it. To add one, add a row
// to CUES. `cue` plays one, as near or as far off as it is told to.
import { hit, hiss as H, note, wave as W } from './band';
import { bus, context, ensure, hitOf, type Bus } from './engine';

type Rnd = () => number;
/** One noise: where it is sent, when, what year it is, and chance. */
type Make = (to: AudioNode, t: number, y: number, r: Rnd, b: Bus) => void;
const E = (peak: number, up: number, down: number, hold?: number) => ({ peak, up, down, hold });
const struck = (name: string, to: AudioNode, t: number, vel: number, tune = 0, cut?: number): boolean => {
  const ac = context(), s = hitOf(name); if (!ac || !s) return false;
  const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = s.buf; src.playbackRate.value = 2 ** (tune / 12); g.gain.value = vel; if (cut) g.gain.setTargetAtTime(0, t + cut, 0.05);
  src.connect(g).connect(to); src.start(t, s.lead); return true;
};
/** A bell of any size: a note, and the notes a bell has over it. */
const bell = (to: AudioNode, t: number, f: number, peak: number, ring: number) => { for (const [m, v, d] of [[1, 1, 1], [2, 0.55, 0.7], [2.4, 0.4, 0.55], [3, 0.3, 0.4], [4.2, 0.15, 0.25], [0.5, 0.5, 1.2]]) W(to, 'sine', f * m, t, E(peak * v, 0.004, ring * d)); };
const key = (to: AudioNode, t: number, y: number, r: Rnd) => { if (y < 1985) { H(to, 'bandpass', 1800 + r() * 900, t, E(0.26, 0.001, 0.03), { q: 2 }); W(to, 'square', 95, t, E(0.1, 0.001, 0.035), { end: 60, low: 500 }); struck('click', to, t, 0.2, r() * 4 - 2); } else { H(to, 'highpass', 1500 + r() * 800, t, E(0.16, 0.001, 0.02)); W(to, 'sine', 240, t, E(0.06, 0.001, 0.03), { end: 150 }); } };

export const CUES: Record<string, Make> = {
  // ---- the desk, and the hands on it
  tap: (to, t, _y, r) => { if (!struck('click', to, t, 0.16, r() * 3 - 6)) H(to, 'highpass', 2200, t, E(0.14, 0.002, 0.025)); W(to, 'sine', 170, t, E(0.07, 0.002, 0.04), { end: 90 }); },
  tab: (to, t) => H(to, 'bandpass', 3000, t, E(0.11, 0.015, 0.09), { end: 1200 }),
  page: (to, t) => { H(to, 'bandpass', 2600, t, E(0.2, 0.04, 0.22), { end: 700 }); H(to, 'lowpass', 600, t + 0.2, E(0.13, 0.004, 0.08)); },
  open: (to, t) => { H(to, 'lowpass', 500, t, E(0.24, 0.08, 0.18), { end: 900, brown: true }); H(to, 'highpass', 2000, t + 0.22, E(0.08, 0.002, 0.02)); },
  close: (to, t) => { H(to, 'lowpass', 900, t, E(0.2, 0.02, 0.14), { end: 400, brown: true }); W(to, 'sine', 120, t + 0.1, E(0.2, 0.002, 0.08), { end: 60 }); },
  toggle: (to, t) => { for (const q of [0, 0.045]) H(to, 'highpass', 3000, t + q, E(0.12, 0.001, 0.012)); },
  // a watch wound on, or stopped
  wind: (to, t) => { for (let i = 0; i < 4; i++) H(to, 'highpass', 4500, t + i * 0.05, E(0.07, 0.001, 0.012)); },
  stop: (to, t) => { H(to, 'highpass', 3600, t, E(0.1, 0.001, 0.015)); W(to, 'sine', 700, t, E(0.03, 0.001, 0.03)); },
  type: (to, t, y, r) => key(to, t, y, r),
  ding: (to, t, y) => { if (y < 1985 && !struck('ting', to, t, 0.3, 5, 0.5)) W(to, 'sine', 2100, t, E(0.1, 0.002, 0.5)); },
  save: (to, t) => { W(to, 'sine', 110, t, E(0.4, 0.002, 0.18), { end: 50 }); H(to, 'lowpass', 700, t, E(0.3, 0.002, 0.1)); H(to, 'bandpass', 2500, t, E(0.07, 0.05, 0.2)); },
  // a sheet of paper slid across the desk, and set down
  letter: (to, t) => { H(to, 'bandpass', 3400, t, E(0.28, 0.03, 0.2), { end: 900 }); H(to, 'lowpass', 700, t + 0.22, E(0.22, 0.008, 0.07)); },
  knock: (to, t) => { for (const q of [0, 0.16]) { W(to, 'sine', 170, t + q, E(0.3, 0.002, 0.07), { end: 90 }); H(to, 'lowpass', 900, t + q, E(0.14, 0.002, 0.04)); } },
  // a pen: four strokes and a full stop
  sign: (to, t, _y, r) => { for (const q of [0, 0.1, 0.2, 0.29]) H(to, 'bandpass', 3600 + r() * 1400, t + q, E(0.09, 0.012, 0.06), { q: 3, end: 2600 }); H(to, 'highpass', 3000, t + 0.42, E(0.1, 0.001, 0.012)); },
  stamp: (to, t) => { W(to, 'sine', 140, t, E(0.55, 0.002, 0.12), { end: 55 }); H(to, 'lowpass', 1200, t, E(0.35, 0.001, 0.05)); struck('kick', to, t, 0.4); },
  // money coming in: a till and its bell, and then a machine that beeps; coins either way
  coins: (to, t, y, r) => {
    if (y < 1975) { for (let i = 0; i < 3; i++) H(to, 'bandpass', 1500, t + i * 0.035, E(0.14, 0.001, 0.02), { q: 3 }); if (!struck('ting', to, t + 0.13, 0.3, 7, 0.7)) W(to, 'sine', 2300, t + 0.13, E(0.1, 0.002, 0.6)); W(to, 'sine', 130, t + 0.2, E(0.25, 0.002, 0.08), { end: 70 }); }
    else for (const q of [0, 0.09]) W(to, 'square', 1250, t + q, E(0.09, 0.002, 0.05), { low: 3000 });
    for (let i = 0; i < 5; i++) W(to, 'sine', 2600 + r() * 1800, t + 0.28 + i * 0.05 + r() * 0.03, E(0.07, 0.001, 0.1));
  },
  // and going out: notes counted off a roll
  notes: (to, t, _y, r) => { for (let i = 0; i < 6; i++) H(to, 'bandpass', 2300 + r() * 600, t + i * 0.055, E(0.12, 0.004, 0.03), { q: 1.2 }); },
  match: (to, t) => { H(to, 'highpass', 2800, t, E(0.22, 0.05, 0.2)); H(to, 'bandpass', 900, t + 0.14, E(0.1, 0.08, 0.6)); },
  pour: (to, t, _y, r) => { for (let i = 0; i < 6; i++) H(to, 'bandpass', 1500 + i * 220 + r() * 100, t + i * 0.085, E(0.09, 0.02, 0.07), { q: 7 }); if (!struck('ting', to, t + 0.62, 0.1, 14, 0.25)) W(to, 'sine', 3300, t + 0.62, E(0.04, 0.001, 0.2)); },
  cards: (to, t) => { for (let i = 0; i < 14; i++) H(to, 'highpass', 2500, t + i * 0.024, E(0.07, 0.001, 0.012)); H(to, 'bandpass', 2000, t + 0.4, E(0.1, 0.05, 0.15)); },
  dice: (to, t, _y, r) => { for (let i = 0; i < 7; i++) { const q = t + i * 0.06 + r() * 0.04; W(to, 'square', 1800 + r() * 900, q, E(0.05, 0.001, 0.015), { low: 4000 }); struck('click', to, q, 0.12, r() * 8); } },
  // a telephone: a bell with a hammer in it, then a warble, then a tune
  phone: (to, t, y) => {
    if (y < 1985) for (const ring of [0, 0.9]) for (let i = 0; i < 14; i++) W(to, 'sine', i % 2 ? 1330 : 1080, t + ring + i * 0.04, E(0.09, 0.003, 0.06));
    else if (y < 2000) for (const ring of [0, 0.8]) for (let i = 0; i < 12; i++) W(to, 'square', i % 2 ? 2300 : 1900, t + ring + i * 0.033, E(0.07, 0.002, 0.03), { low: 5000 });
    else [76, 79, 84, 79, 88].forEach((m, i) => W(to, 'sine', 440 * 2 ** ((m - 69) / 12), t + i * 0.13, E(0.05, 0.004, 0.12)));
  },
  flash: (to, t) => { H(to, 'highpass', 3000, t, E(0.35, 0.001, 0.05)); H(to, 'bandpass', 1200, t + 0.03, E(0.12, 0.02, 0.4)); },
  // ---- the street
  hooves: (to, t) => { for (let n = 0; n < 3; n++) for (const [q, f] of [[0, 1150], [0.17, 850], [0.42, 1050], [0.58, 800]]) H(to, 'bandpass', f, t + n * 0.84 + q, E(0.2, 0.002, 0.045), { q: 6 }); },
  tram: (to, t) => { for (const q of [0, 0.32]) { W(to, 'sine', 1900, t + q, E(0.09, 0.002, 0.5)); W(to, 'sine', 2860, t + q, E(0.04, 0.002, 0.3)); } H(to, 'lowpass', 220, t, E(0.22, 0.8, 1.6), { brown: true }); },
  horn: (to, t, y) => {
    if (y < 1938) { const o = W(to, 'sawtooth', 300, t, E(0.1, 0.03, 0.12, 0.55), { low: 1300 }); o?.frequency.linearRampToValueAtTime(470, t + 0.2); o?.frequency.linearRampToValueAtTime(350, t + 0.7); }
    else for (const f of y < 1975 ? [350, 440] : [420, 530]) W(to, 'sawtooth', f, t, E(0.06, 0.02, 0.08, y < 1975 ? 0.45 : 0.3), { low: 1600 });
  },
  // a motor car going by: one that could be counted, cylinder by cylinder, until about 1935
  car: (to, t, y) => { H(to, 'lowpass', 350, t, E(0.24, 1.3, 1.9), { end: 240, brown: true }); H(to, 'bandpass', 900, t + 0.6, E(0.05, 0.8, 1.2), { end: 500, q: 0.6 }); if (y < 1935) for (let i = 0; i < 30; i++) W(to, 'sine', 72, t + i * 0.085, E(0.12 * Math.sin(Math.PI * i / 30), 0.004, 0.04)); },
  // the police: a gong on a car, a siren wound by hand, a wail, a yelp
  siren: (to, t, y) => {
    if (y < 1940) { for (let i = 0; i < 10; i++) W(to, 'sine', 1180, t + i * 0.11, E(0.07, 0.002, 0.16)); return; }
    const len = y < 1972 ? 4.5 : 3.6, o = W(to, y < 1972 ? 'sawtooth' : 'triangle', 320, t, E(0.06, 0.5, 0.8, len - 1.3), { low: y < 1972 ? 1500 : 2600 }); if (!o) return;
    if (y < 1972) { o.frequency.exponentialRampToValueAtTime(880, t + 1.8); o.frequency.exponentialRampToValueAtTime(330, t + len); }
    else { const n = y < 2000 ? 3 : 9, d = len / n; for (let i = 0; i < n; i++) { o.frequency.setValueAtTime(640, t + i * d); o.frequency.exponentialRampToValueAtTime(1350, t + i * d + d * 0.6); o.frequency.exponentialRampToValueAtTime(640, t + (i + 1) * d); } }
  },
  // a train, a long way down the line: steam, then a diesel
  whistle: (to, t, y) => { for (const [q, len] of [[0, 1.3], [1.7, 0.5]]) for (const f of y < 1955 ? [523, 622, 784] : [311, 370, 466]) W(to, y < 1955 ? 'triangle' : 'sawtooth', f, t + q, E(0.035, 0.15, 0.5, len), { low: y < 1955 ? 2600 : 1300 }); if (y < 1955) H(to, 'bandpass', 2200, t, E(0.02, 0.2, 1.6)); },
  foghorn: (to, t) => { for (const f of [87, 88.4]) W(to, 'sawtooth', f, t, E(0.14, 0.18, 1.7, 0.6), { low: 380 }); },
  gulls: (to, t, _y, r) => { for (let i = 0; i < 3; i++) { const q = t + i * 0.42 + r() * 0.1, o = W(to, 'sine', 1150, q, E(0.04, 0.03, 0.2)); o?.frequency.linearRampToValueAtTime(1750 + r() * 200, q + 0.08); o?.frequency.linearRampToValueAtTime(1000, q + 0.24); } },
  brake: (to, t) => H(to, 'highpass', 3000, t, E(0.07, 0.01, 0.5)),
  alarm: (to, t) => { for (const q of [0, 0.14]) W(to, 'square', 2400, t + q, E(0.025, 0.003, 0.07), { end: 3000, low: 6000 }); },
  plane: (to, t) => H(to, 'lowpass', 320, t, E(0.22, 3, 5), { end: 180, brown: true }),
  thunder: (to, t) => { H(to, 'lowpass', 180, t, E(0.6, 0.05, 2.8), { brown: true }); H(to, 'lowpass', 90, t + 0.6, E(0.5, 0.2, 3.5), { brown: true }); struck('boom', to, t, 0.25, -5); },
  // ---- blood
  shot: (to, t) => { W(to, 'sine', 120, t, E(0.5, 0.002, 0.2), { end: 42 }); H(to, 'lowpass', 1400, t, E(0.45, 0.002, 0.11), { end: 300 }); struck('crack', to, t, 0.35, -9); H(to, 'lowpass', 500, t + 0.2, E(0.1, 0.01, 0.5)); },
  burst: (to, t, y) => { const n = y < 1946 ? 7 : 3, gap = y < 1946 ? 0.085 : 0.21; for (let i = 0; i < n; i++) { W(to, 'sine', 140, t + i * gap, E(0.3, 0.002, 0.06), { end: 50 }); H(to, 'lowpass', 1800, t + i * gap, E(0.3, 0.001, 0.05)); struck('crack', to, t + i * gap, 0.16, -7); } H(to, 'lowpass', 500, t + n * gap, E(0.1, 0.02, 0.7)); },
  blast: (to, t, _y, r) => { struck('boom', to, t, 0.9); H(to, 'lowpass', 300, t, E(0.7, 0.01, 1.6), { end: 60, brown: true }); CUES.glass(to, t + 0.25, 0, r, undefined as unknown as Bus); for (let i = 0; i < 12; i++) H(to, 'bandpass', 800 + r() * 2500, t + 0.4 + r() * 1.2, E(0.08 * r(), 0.002, 0.03), { q: 2 }); },
  glass: (to, t, _y, r) => { if (!struck(r() < 0.5 ? 'glass' : 'glass2', to, t, 0.5)) { H(to, 'highpass', 4200, t, E(0.4, 0.001, 0.14)); for (let i = 0; i < 7; i++) W(to, 'sine', 2300 + ((i * 731) % 2600), t + 0.04 + i * 0.05, E(0.06, 0.001, 0.16)); } },
  // ---- the law
  gavel: (to, t) => { for (const q of [0, 0.24]) { W(to, 'sine', 310, t + q, E(0.45, 0.001, 0.08), { end: 150 }); H(to, 'bandpass', 1300, t + q, E(0.4, 0.001, 0.05)); } },
  clang: (to, t) => { if (!struck('clang', to, t, 0.7, -7)) bell(to, t, 180, 0.2, 0.8); W(to, 'sine', 95, t, E(0.4, 0.002, 0.5), { end: 60 }); struck('clank', to, t + 0.18, 0.4, -3); },
  chain: (to, t) => { if (!struck('chain', to, t, 0.5)) for (let i = 0; i < 8; i++) H(to, 'bandpass', 3000, t + i * 0.07, E(0.1, 0.002, 0.03), { q: 4 }); },
  drip: (to, t, _y, r) => { const f = 1300 + r() * 500; W(to, 'sine', f, t, E(0.07, 0.002, 0.05), { end: f * 1.8 }); },
  steps: (to, t, _y, r) => { const n = 4 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { W(to, 'sine', 115, t + i * 0.52, E(0.12, 0.002, 0.05), { end: 70 }); H(to, 'bandpass', 900, t + i * 0.52, E(0.06, 0.002, 0.03)); } },
  buzzer: (to, t) => { W(to, 'square', 120, t, E(0.05, 0.01, 0.05, 0.7), { low: 900 }); W(to, 'sawtooth', 241, t, E(0.03, 0.01, 0.05, 0.7), { low: 1200 }); },
  pea: (to, t) => { for (const f of [2800, 2842]) W(to, 'sine', f, t, E(0.04, 0.01, 0.06, 0.5)); },
  // ---- what is rung, and what is played, when something happens to the house
  toll: (to, t) => bell(to, t, 196, 0.2, 3.4),
  // a wedding: six bells rung down, twice
  bells: (to, t) => { const f = [1046.5, 987.8, 880, 784, 698.5, 659.3]; for (let n = 0; n < 2; n++) f.forEach((x, i) => bell(to, t + n * 1.9 + i * 0.29, x / 2, 0.045, 1.6)); },
  // a birth: a musical box
  cradle: (_to, t, _y, _r, b) => { [0, 4, 7, 12, 7, 4, 0].forEach((s, i) => note('glock', 84 + s, t + i * 0.27, 0.5, { vel: 0.45, to: b, pan: 0.1 })); },
  // a step up: the trumpet goes up a fourth and stays there
  rise: (_to, t, _y, _r, b) => { for (const m of [38, 50]) note('piano', m, t, 2.5, { vel: 0.75, to: b }); note('trumpet', 69, t + 0.05, 0.32, { vel: 0.7, to: b }); note('trumpet', 74, t + 0.4, 1.6, { vel: 0.8, to: b }); for (const m of [50, 54, 57]) note('cellos', m, t + 0.4, 2, { vel: 0.6, to: b }); hit('timp', t + 0.4, { vel: 0.35, to: b }); },
  // a step down, or a door shut on somebody
  fall: (_to, t, _y, _r, b) => { for (const m of [38, 39]) note('cellos', m, t, 2, { vel: 0.7, to: b }); for (const m of [26, 38]) note('piano', m, t, 2.5, { vel: 0.6, to: b }); hit('timp', t, { vel: 0.3, tune: -5, to: b }); },
  // war: a drum a long way off, coming nearer
  drums: (_to, t, _y, _r, b) => { hit('roll', t, { vel: 0.5, to: b }); for (const m of [36, 43]) note('cellos', m, t + 0.3, 2.6, { vel: 0.7, to: b }); hit('swell', t + 0.4, { vel: 0.25, to: b }); },
  // the dial of a wireless turned, for when the years turn
  dial: (to, t, _y, r) => { const o = W(to, 'sine', 900, t, E(0.03, 0.2, 0.6, 0.9)); o?.frequency.exponentialRampToValueAtTime(2800, t + 0.7); o?.frequency.exponentialRampToValueAtTime(500, t + 1.7); H(to, 'bandpass', 2500, t, E(0.07, 0.3, 1.4), { q: 0.5 }); for (let i = 0; i < 3; i++) H(to, 'bandpass', 600 + r() * 1500, t + 0.3 + i * 0.4, E(0.08, 0.03, 0.12), { q: 5 }); },
  // the clock in the hall, on the quarter
  chime: (to, t) => { [659.3, 523.3, 587.3, 392].forEach((f, i) => bell(to, t + i * 0.62, f, 0.03, 1.8)); },
  // ---- a room with people in it, or with nobody
  clink: (to, t, _y, r) => { if (!struck('ting', to, t, 0.07 + r() * 0.05, 9 + r() * 8, 0.2)) W(to, 'sine', 3100 + r() * 900, t, E(0.03, 0.001, 0.2)); },
  scrape: (to, t) => H(to, 'bandpass', 300, t, E(0.2, 0.05, 0.3), { q: 3, end: 220, brown: true }),
  balls: (to, t, _y, r) => { const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const q = t + i * (0.09 + r() * 0.2); W(to, 'sine', 2100 + r() * 300, q, E(0.1, 0.001, 0.012)); H(to, 'highpass', 3000, q, E(0.05, 0.001, 0.01)); } },
  creak: (to, t) => { const o = W(to, 'sawtooth', 180, t, E(0.025, 0.1, 0.5), { low: 700, q: 6 }); o?.frequency.linearRampToValueAtTime(235, t + 0.25); o?.frequency.linearRampToValueAtTime(160, t + 0.6); },
  tick: (to, t) => { H(to, 'highpass', 3200, t, E(0.03, 0.001, 0.012)); W(to, 'sine', 900, t, E(0.018, 0.001, 0.02)); },
  tock: (to, t) => { H(to, 'highpass', 2600, t, E(0.03, 0.001, 0.014)); W(to, 'sine', 700, t, E(0.02, 0.001, 0.025)); },
  crackle: (to, t, _y, r) => { const n = 5 + Math.floor(r() * 8); for (let i = 0; i < n; i++) H(to, 'bandpass', 1500 + r() * 3500, t + r() * 1.5, E(0.03 + r() * 0.09, 0.001, 0.008 + r() * 0.02), { q: 2 }); },
  cricket: (to, t) => { for (let c = 0; c < 3; c++) for (let i = 0; i < 4; i++) W(to, 'sine', 4300, t + c * 0.45 + i * 0.03, E(0.012, 0.004, 0.018)); },
  patter: (to, t, _y, r) => { for (let i = 0; i < 10; i++) H(to, 'highpass', 2500, t + r(), E(0.02, 0.001, 0.01)); },
  door: (to, t) => { H(to, 'highpass', 2500, t, E(0.1, 0.001, 0.015)); W(to, 'sine', 150, t + 0.12, E(0.4, 0.002, 0.14), { end: 60 }); H(to, 'lowpass', 900, t + 0.12, E(0.25, 0.001, 0.06)); },
  // somebody at a typewriter, and the bell at the end of the line; or, later, somebody at a keyboard
  typing: (to, t, y, r) => { const n = 6 + Math.floor(r() * 9); let q = t; for (let i = 0; i < n; i++) { key(to, q, y, r); q += 0.08 + r() * 0.1; } if (y < 1985 && r() < 0.4) { CUES.ding(to, q, y, r, undefined as unknown as Bus); H(to, 'bandpass', 1200, q + 0.2, E(0.07, 0.15, 0.1), { end: 2400 }); } },
};

/** The ones that came out too quiet when they were measured, and by how much to bring them up. */
const UP: Record<string, number> = { hooves: 3.5, gulls: 2.5, scrape: 3, creak: 2.5, tick: 1.6, tock: 1.6, cricket: 2.5, patter: 2.5, crackle: 2.2, alarm: 2, sign: 2, notes: 2.2, pour: 2.2, cards: 1.8, clink: 1.6, drip: 1.8, dial: 2.2, chime: 2.2, siren: 1.6, brake: 1.5, dice: 1.5, tab: 1.5, toggle: 1.4, wind: 1.6, stop: 1.5 };
/** Where a noise is: how far off, and to which side. Far things are duller, and more of the room comes back with them. */
interface Where { at?: number; year?: number; vol?: number; pan?: number; far?: number; to?: Bus; hall?: number }
let line: Bus | undefined, lineOf: BaseAudioContext | undefined;
let n = 0;
const chance: Rnd = () => { n = (Math.imul(n ^ 0x9e3779b9, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
let yearNow = 1920;
export const fxYear = (y: number) => { yearNow = y; };
/** Plays one. Nothing happens if there is no such noise, or no sound. */
export function cue(name: string, w: Where = {}): void {
  const k = ensure(), make = CUES[name];
  if (!k || !make) return;
  if (lineOf !== k.ac) { line = bus('fx'); lineOf = k.ac; }
  const b = w.to ?? line; if (!b) return;
  const ac = k.ac, far = w.far ?? 0, g = ac.createGain(), lp = ac.createBiquadFilter();
  g.gain.value = (w.vol ?? 1) * (UP[name] ?? 1) * (1 - far * 0.75); lp.type = 'lowpass'; lp.frequency.value = 18000 * (1 - far) ** 2 + 700;
  let last: AudioNode = lp; g.connect(lp);
  if (w.pan && 'createStereoPanner' in ac) { const p = ac.createStereoPanner(); p.pan.value = w.pan; lp.connect(p); last = p; }
  last.connect(b.dry);
  const room = ac.createGain(); room.gain.value = 0.08 + far * 0.5; last.connect(room).connect(b.room);
  if (w.hall) { const hall = ac.createGain(); hall.gain.value = w.hall; last.connect(hall).connect(b.hall); }
  // whatever the recipe plays on an instrument goes by the same way
  const own: Bus = { dry: g, room: g, hall: g, to: () => undefined, shut: () => undefined };
  try { make(g, w.at ?? ac.currentTime + 0.01, w.year ?? yearNow, chance, own); } catch { /* a browser without the nodes: no sound, no harm */ }
}
