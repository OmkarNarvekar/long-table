// What the game says to the sound, and all that it needs to say. The screens tell it three things: what is on the screen (`attend`), that
// something has happened (`play`, or a noise that came with the news), and whether anybody wants to hear any of it (`setSoundEnabled`). From
// that it works out the year, the place, the weather and the mood, and the music, the air and the effects follow. Every button, tab and page
// makes its own small noise without being asked: `install` listens for them all at the top of the page.
import type { Summary } from '../../sim/viewtypes';
import { airRun, airTo } from './air';
import { duck, ensure, load, machine, mixNow, onMix, setMix, whenIn } from './engine';
import { cue, fxYear } from './fx';
import { direct, hold, mourn, only, onPlaying, playing, run, skip, TUNES, type Mood } from './score';

export { mixNow, onMix, setMix } from './engine';
export { onPlaying, playing, skip } from './score';
export { directed, TUNES } from './score';

export const soundEnabled = () => mixNow().on;

let awake = false, going = false;
/** Starts everything, once there has been a click to start it with (a browser allows no sound before one). */
function wake() {
  if (!mixNow().on || going) return;
  if (!ensure()) return;
  going = true; awake = true; sig = '';
  airRun(true); again();
  void load(); whenIn(() => { if (going) run(true); });
}
function sleep() { going = false; run(false); airRun(false); }
export function setSoundEnabled(on: boolean) { setMix({ on }); if (on) { wake(); play('sign', { force: true }); } else sleep(); }

// ---------------------------------------------------------------- noises

/** The names the screens have always used, and what each is now. */
const OLD: Record<string, string> = { choose: 'sign', bell: 'siren' };
/** How long before the same noise may be heard again, in seconds. Anything not here: a tenth of a second. */
const GAP: Record<string, number> = { toll: 6, shot: 2.5, burst: 4, blast: 5, siren: 8, bells: 12, cradle: 10, rise: 8, fall: 8, drums: 15, dial: 10, knock: 2.5, letter: 0.6, gavel: 3, clang: 4, phone: 6, coins: 1.5, notes: 1.5, tick: 0.3, type: 0.03, sign: 0.05, tap: 0.04 };
/** The ones the music makes room for. */
const LOUD: Record<string, [depth: number, seconds: number]> = { toll: [0.5, 3], rise: [0.25, 3], fall: [0.3, 2.5], drums: [0.25, 3.5], bells: [0.45, 4], cradle: [0.5, 2.5], blast: [0.5, 2], dial: [0.3, 2] };
const lastAt = new Map<string, number>();
let pendingTap = 0;

export interface PlayOpts { ignoreGap?: boolean; force?: boolean; far?: number; vol?: number; pan?: number; hall?: number }
/** Makes a noise, if there is sound. The same one is not made twice in quick succession, whatever the clock is doing. */
export function play(name: string, o: PlayOpts = {}) {
  if (!mixNow().on) return;
  if (!awake) { if (o.force) wake(); else return; }
  const what = OLD[name] ?? name, now = performance.now() / 1000;
  window.clearTimeout(pendingTap); pendingTap = 0; // whatever was pressed has a noise of its own
  if (!o.ignoreGap && now - (lastAt.get(what) ?? -99) < (GAP[what] ?? 0.1)) return;
  lastAt.set(what, now);
  if (LOUD[what]) duck(...LOUD[what]);
  cue(what, o);
}
/** Bell strokes for the end of a book: one for a house that ends, three for a century. */
export function tolls(n: number) { for (let i = 0; i < n; i++) window.setTimeout(() => play('toll', { ignoreGap: true, hall: 0.4 }), i * 2600); }

// ---------------------------------------------------------------- what is on the screen

export interface Scene { started: boolean; s?: Summary; screen: string; /** What has come in over the page, if anything. */ card?: 'talk' | 'room' | 'hour' | 'score' | 'letter' | 'end' }
/** The kind of place each page is. Anything not here is the house. */
const PLACE: Record<string, string> = {
  house: 'home', family: 'home', own: 'home', dossier: 'study', threads: 'study', board: 'study', ledger: 'study', chronicle: 'study', chairs: 'study', firm: 'study',
  city: 'street', town: 'street', outfits: 'street', day: 'street', rackets: 'bar', work: 'bar', backroom: 'bar', shop: 'bar',
  books: 'office', practice: 'office', living: 'office', seats: 'office', law: 'office', yard: 'yard', war: 'war', mywars: 'war',
};
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** What a noise in the news does besides being heard: how much dread it leaves in the house, and how far off it is. */
const NEWS: Record<string, { far?: number; hall?: number; dread?: number; then?: () => void }> = {
  shot: { far: 0.55, dread: 0.4 }, burst: { far: 0.5, dread: 0.5 }, blast: { far: 0.45, dread: 0.7 }, siren: { far: 0.45, dread: 0.3 }, drums: { dread: 0.8 }, fall: { dread: 0.25 },
  toll: { hall: 0.4, then: () => mourn() }, bells: { far: 0.3, hall: 0.4, then: () => { feast = 2; } }, cradle: {}, rise: {}, gavel: { far: 0.3, hall: 0.3 }, clang: { far: 0.3, hall: 0.5 },
};
let scene: Scene = { started: false, screen: 'house' };
let sig = '';
let dread = 0, dreadDay = -1, feast = 0, era = '', lastNoise = -1, lastCard: Scene['card'], lastWealth: number | undefined, pressedAt = -9, lastYear = 0;

function again() {
  const { s, started, card } = scene;
  if (!going) return;
  if (!started || !s) { if (sig !== 'title') { sig = 'title'; lastYear = 0; machine(1928, 1); fxYear(1928); direct({ year: 1928, seed: 0, mood: 'title' }); airTo({ place: 'night', year: 1928, month: 10, seed: 1, day: 0, running: false }); } return; }
  const year = Number(/\b(19|20)\d\d\b/.exec(s.dateLong)?.[0] ?? 1920), month = Math.max(0, MONTHS.findIndex((m) => s.dateLong.includes(m)));
  const mood: Mood = card === 'end' || s.gameOver ? 'end' : card === 'hour' ? 'inside' : s.away ? 'away' : card === 'score' || dread >= 0.75 ? 'tense' : feast > 0 ? 'feast' : 'calm';
  if (year !== lastYear) { lastYear = year; if (!trying) machine(year, 3); fxYear(year); }
  const place = card === 'hour' ? 'yard' : card === 'room' ? 'gather' : card === 'talk' ? 'bar' : card === 'end' ? 'study' : PLACE[scene.screen] ?? 'home';
  const now = [mood, year, month, place, Math.floor(s.day / 9), s.paused, s.seed].join();
  if (now === sig) return;
  sig = now;
  direct({ year, seed: s.seed, mood });
  airTo({ place, year, month, seed: s.seed, day: s.day, running: !s.paused });

}

/** Called whenever the screen or the state of the world has changed. */
export function attend(x: Scene) {
  scene = x;
  const s = x.s;
  if (x.started && s) {
    // the dread in the house wears off with the days
    if (dreadDay >= 0 && s.day > dreadDay) dread *= 0.985 ** Math.min(400, s.day - dreadDay);
    dreadDay = s.day;
    // what the house hears: a shot a long way off, the bell for its own dead, the bells for its weddings (never at the first look)
    const noise = s.paper?.sound;
    if (noise && lastNoise !== -1 && noise.id > lastNoise) { const n = NEWS[noise.play] ?? {}; play(noise.play, { far: n.far, hall: n.hall }); dread = Math.min(1.6, dread + (n.dread ?? 0)); n.then?.(); }
    lastNoise = noise?.id ?? Math.max(lastNoise, 0);
    // the years turn: the dial of the wireless is moved on
    if (s.era && s.era.key !== era) { if (era && going) { play('dial'); skip(); } era = s.era.key; }
    // money that moved because of something the player just pressed
    const wealth = s.player?.wealth;
    if (wealth !== undefined && lastWealth !== undefined && performance.now() / 1000 - pressedAt < 1.5) { const by = wealth - lastWealth; if (Math.abs(by) >= Math.max(20, Math.abs(lastWealth) * 0.01)) play(by > 0 ? 'coins' : 'notes'); }
    lastWealth = wealth;
    if (x.card !== lastCard) { if (x.card === 'talk') play('scrape', { vol: 2 }); if (x.card === 'room') play('door'); if (x.card === 'hour') play('clang', { hall: 0.5 }); lastCard = x.card; }
  } else { lastNoise = -1; lastWealth = undefined; dread = 0; feast = 0; era = ''; lastCard = undefined; dreadDay = -1; }
  again();
}
// a wedding is danced to once, and no more
onPlaying(() => { if (!playing() && feast > 0) { feast--; again(); } });

// ---------------------------------------------------------------- every button, without being asked

let installed = false;
/** Listens at the top of the page for anything pressed, opened or typed, and gives each its noise. */
export function install() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  const first = () => { wake(); };
  for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, first, { capture: true, passive: true });
  document.addEventListener('click', (e) => {
    pressedAt = performance.now() / 1000;
    if (!mixNow().on) return;
    const el = (e.target as Element | null)?.closest?.('button, [role="tab"], [role="button"], a[href], summary, input[type="checkbox"], input[type="radio"], select');
    if (!el || (el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') return;
    const name = el.closest('.rail') ? 'page' : el.matches('[role="tab"]') || el.closest('.seg, [role="tablist"]') ? 'tab' : el.matches('input, select') ? 'toggle' : el.closest('.speed') ? (el.matches('.stop') ? 'stop' : 'wind') : el.matches('.btn.primary') ? 'sign' : el.matches('summary') ? 'tab' : 'tap';
    // if whatever it does makes a noise of its own in the same moment, that one is heard and not this
    window.clearTimeout(pendingTap);
    pendingTap = window.setTimeout(() => { pendingTap = 0; play(name); }, 0);
  }, true);
  document.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement | null;
    if (!mixNow().on || !t || !(t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && /^(text|search|number|)$/.test((t as HTMLInputElement).type)))) return;
    if (e.key === 'Enter') play('ding'); else if (e.key.length === 1 || e.key === 'Backspace') play('type');
  }, true);
  // a sheet pulled out over the page, and pushed back
  new MutationObserver((l) => {
    if (!mixNow().on || !awake) return;
    for (const m of l) {
      for (const n of m.addedNodes) if ((n as Element).classList?.contains('sh-veil')) play((n as Element).querySelector('.came') ? 'letter' : 'open');
      for (const n of m.removedNodes) if ((n as Element).classList?.contains('sh-veil')) play('close');
    }
  }).observe(document.body, { childList: true, subtree: true });
}

/** Puts one kind of tune on, on the machine of its own year, whatever year it is in the game; or, with nothing, goes back to the game's. */
let trying: string | undefined;
export const tryingNow = () => trying;
export function audition(key?: string) {
  trying = key; only(key); wake();
  const t = TUNES.find((x) => x.key === key);
  machine(t ? t.year + 3 : lastYear || 1928, 1);
  skip();
}

/** A scene with music of its own takes the room, and gives it back. */
export const hush = (on: boolean) => hold(on);
