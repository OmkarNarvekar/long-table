// How the faces are printed, and how much of what people wear is shown: in colour or engraved, mounted or not, hands up or down, and so on.
// One setting for the whole game, kept with the others. Every portrait listens to it, so they all change together; one that's told (`colour`
// on <Portrait>) doesn't ask about the colour. Nothing here changes the story: a hat that's hidden is still worn, and still counts.
import { useSyncExternalStore } from 'react';

/** What can be left out of a portrait. */
export type Part = 'hats' | 'hair' | 'eyes' | 'smokes' | 'jewels' | 'clothes' | 'hands' | 'pets' | 'behind';
export interface Looks {
  style: 'colour' | 'classic';
  /** The border of one in colour: a card mount, a line, or nothing. */
  border: 'mount' | 'line' | 'none';
  ink: 'full' | 'soft';
  hide: Part[];
  /** What is behind somebody in a large one: where he would be found, a bare wall, or the wall at the precinct. */
  ground: 'room' | 'plain' | 'police';
  /** What everybody but the player is drawn in: everything, only what they've bought or been given, or what the engraver gives them. */
  others: 'all' | 'own' | 'plain';
  /** Whether the player is drawn by the same rules, or always with everything on. */
  you: 'same' | 'all';
  faces: 'felt' | 'straight';
  /** What other people have bought: the tab, the part of a file, and the list in the shops. */
  town: 'show' | 'hide';
}
export const FIRST: Looks = { style: 'colour', border: 'mount', ink: 'full', hide: [], ground: 'room', others: 'all', you: 'same', faces: 'felt', town: 'show' };
const CAN: { [K in keyof Looks]?: readonly string[] } = { border: ['mount', 'line', 'none'], ink: ['full', 'soft'], ground: ['room', 'plain', 'police'], others: ['all', 'own', 'plain'], you: ['same', 'all'], faces: ['felt', 'straight'], town: ['show', 'hide'] };
const PARTS: Part[] = ['hats', 'hair', 'eyes', 'smokes', 'jewels', 'clothes', 'hands', 'pets', 'behind'];

/** Ready-made answers to "what shows". */
export type Pose = 'all' | 'down' | 'mugshot';
export const POSES: Record<Pose, Pick<Looks, 'hide' | 'ground'>> = {
  all: { hide: [], ground: 'room' }, down: { hide: ['hands', 'pets'], ground: 'room' }, mugshot: { hide: ['hands', 'pets', 'behind'], ground: 'plain' },
};
const alike = (a: Part[], b: Part[]) => a.length === b.length && a.every((x) => b.includes(x));
/** Which of them it is now, if it's any of them. */
export const poseOf = (l: Looks): Pose | undefined => (Object.keys(POSES) as Pose[]).find((k) => POSES[k].ground === l.ground && alike(POSES[k].hide, l.hide));

// the style is where it has always been, so that nobody's choice is lost
const KEY = 'lt-portraits', MORE = 'lt-looks', heard = new Set<() => void>();
let now: Looks | undefined;
function read(): Looks {
  const out: Looks = { ...FIRST };
  try {
    if (localStorage.getItem(KEY) === 'classic') out.style = 'classic';
    const kept = JSON.parse(localStorage.getItem(MORE) ?? '{}') as Record<string, unknown>;
    for (const [k, can] of Object.entries(CAN)) if (can.includes(kept[k] as string)) Object.assign(out, { [k]: kept[k] });
    if (Array.isArray(kept.hide)) out.hide = PARTS.filter((p) => (kept.hide as unknown[]).includes(p));
  } catch { /* private mode, or somebody has been at it: the usual ones will do */ }
  return out;
}
/** The soft inks are a filter on the page, so that a scene can lay its own light over them. */
const page = (l: Looks) => { if (typeof document !== 'undefined') document.documentElement.dataset.inks = l.ink; };
export function looks(): Looks { if (!now) { now = read(); page(now); } return now; }
export function setLooks(x: Partial<Looks>) {
  now = { ...looks(), ...x }; page(now);
  try { const { style, ...rest } = now; localStorage.setItem(KEY, style); localStorage.setItem(MORE, JSON.stringify(rest)); } catch { /* private mode */ }
  for (const f of heard) f();
}
const listen = (f: () => void) => { heard.add(f); return () => { heard.delete(f); }; };
/** Drawn with no browser there (the gallery), it's a bare engraving unless told. */
const BARE: Looks = { ...FIRST, style: 'classic', border: 'none' };
export const useLooks = (): Looks => useSyncExternalStore(listen, looks, () => BARE);
/** Whether to print in colour: as told, or else by the setting. */
export const useColour = (told?: boolean): boolean => { const l = useLooks(); return told ?? l.style === 'colour'; };
