// Faces. What a person looks like comes from the blood and from the life.
//
// The blood: every face is a row of genes (the set of the jaw, the bridge of the nose, the hood of the eyelids, how
// early the hair goes grey or goes at all). A child takes each one from the father or the mother, with a little drift,
// so a son can have his father's nose and his mother's eyes, and a grandson his grandfather's jaw. People with no
// parents in the book draw theirs fresh; heritage colours only the hair and the skin, never the features.
//
// The life: age, greying and receding, lines, a scar, a nose broken in a beating, prison, sickness, drink. And the
// clothes are those of the decade and the station: a homburg in 1930, a wide collar in 1975, a track jacket in 1995.
//
// Nothing here is saved: the genes are worked out from the family tree each time, the same way every time.
import { yearOf } from './calendar';
import type { Heritage, Person, World } from './types';
import { age, getRel, has, hatredOf, isInside, P } from './world';

import { GENES, GI, type GeneKey } from './facegenes';
export { GENES, GI, type GeneKey };

/** How a person is dressed: by station first, then by the decade (the renderer works out the decade). */
export type Dress = 'boss' | 'suit' | 'sport' | 'street' | 'work' | 'uniform' | 'priest' | 'agent' | 'detective' | 'press' | 'clerk' | 'robe' | 'prison'
  | 'child' | 'lady' | 'plain' | 'office';

/** The look on a face: what a person feels about the player where the player would know it, or how the face sits at rest. */
export type Mood = 'calm' | 'easy' | 'warm' | 'respect' | 'wary' | 'uneasy' | 'afraid' | 'contempt' | 'hard' | 'sly' | 'haughty' | 'angry' | 'hate' | 'grief';
/** Where the picture came from. None: he sat for it. */
export type Frame = 'mugshot' | 'wedding' | 'press' | 'funeral';

/** Everything the portrait needs, and nothing it does not. Small: it travels with every reference to a person. */
export interface FaceView {
  g: number[];      // the genes, 0 to 99
  year: number;     // the year the portrait shows (the year of death, for the dead)
  style: number;    // the year this person's taste stopped moving with the times
  dress: Dress;
  wear: number;     // years the life has added to the face
  mood?: Mood;      // the look on the face
  toYou?: boolean;  // the look is meant for the player, and not only how the face sits
  frame?: Frame;    // where the picture came from
  on?: string[];    // what he has on him that somebody bought, by the key of each thing: it's drawn in every portrait
  taste?: string[]; // what a person like him would have on, when nobody has said: only drawn where the portraits are in colour
  marks: string[];  // scar, nose, glasses, stubble, gaunt, heavy, inside, mourning, pearls, pocket, cross, hiding, fresh (a recent beating)
}

function hash(n: number): number {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
const tri = (a: number, b: number) => (a + b) / 2;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// colouring only: mean and spread for skin, hair darkness and curl
const PRIOR: Record<Heritage, { skin: [number, number]; hairTone: [number, number]; curl: [number, number] }> = {
  anglo: { skin: [0.1, 0.08], hairTone: [0.45, 0.3], curl: [0.25, 0.2] },
  irish: { skin: [0.08, 0.07], hairTone: [0.45, 0.3], curl: [0.3, 0.2] },
  russian: { skin: [0.14, 0.09], hairTone: [0.55, 0.28], curl: [0.3, 0.22] },
  jewish: { skin: [0.2, 0.1], hairTone: [0.72, 0.2], curl: [0.5, 0.25] },
  italian: { skin: [0.3, 0.12], hairTone: [0.84, 0.12], curl: [0.45, 0.25] },
  chinese: { skin: [0.3, 0.1], hairTone: [0.95, 0.04], curl: [0.06, 0.05] },
  puertorican: { skin: [0.45, 0.18], hairTone: [0.86, 0.1], curl: [0.55, 0.25] },
  black: { skin: [0.76, 0.14], hairTone: [0.95, 0.04], curl: [0.88, 0.08] },
  colombian: { skin: [0.4, 0.16], hairTone: [0.85, 0.1], curl: [0.4, 0.25] },
  dominican: { skin: [0.55, 0.2], hairTone: [0.88, 0.09], curl: [0.62, 0.25] },
  albanian: { skin: [0.22, 0.1], hairTone: [0.82, 0.14], curl: [0.4, 0.22] },
};

interface Line { g: number[]; src: number[] } // src: the parent each gene came from, or -1 for one's own draw
const lines = new WeakMap<World, Map<number, Line>>();

function founder(p: Person, i: number): number {
  const u = tri(hash(p.id * 97 + i * 13 + 1), hash(p.id * 89 + i * 29 + 7));
  const k = GENES[i];
  if (k === 'skin' || k === 'hairTone' || k === 'curl') {
    const [m, s] = PRIOR[p.heritage]?.[k] ?? [0.5, 0.25];
    return clamp01(m + (u - 0.5) * 2 * s);
  }
  return u;
}

/** The genes, from the family tree. */
export function lineOf(w: World, p: Person, depth = 0): Line {
  let memo = lines.get(w);
  if (!memo) { memo = new Map(); lines.set(w, memo); }
  const hit = memo.get(p.id);
  if (hit) return hit;
  const f = depth < 14 ? P(w, p.father) : undefined;
  const m = depth < 14 ? P(w, p.mother) : undefined;
  const fl = f ? lineOf(w, f, depth + 1) : undefined;
  const ml = m ? lineOf(w, m, depth + 1) : undefined;
  const g: number[] = [], src: number[] = [];
  for (let i = 0; i < GENES.length; i++) {
    const r = hash(p.id * 53 + i * 101 + 3);
    let from: Line | undefined, who = -1;
    if (fl && ml) { if (r < 0.5) { from = fl; who = f!.id; } else { from = ml; who = m!.id; } }
    else if (fl && r < 0.7) { from = fl; who = f!.id; }
    else if (ml && r < 0.7) { from = ml; who = m!.id; }
    if (from) { g.push(clamp01(from.g[i] + (hash(p.id * 61 + i * 17 + 5) - 0.5) * 0.14)); src.push(who); }
    else { g.push(founder(p, i)); src.push(-1); }
  }
  const out = { g, src };
  memo.set(p.id, out);
  return out;
}

const SUIT_ROLES = new Set(['prosecutor', 'lawyer', 'politician', 'official', 'editor', 'wardheeler', 'fixer', 'warden', 'bishop', 'undertaker']);

/** How this person looks today (or looked, the day they died). */
export function faceOf(w: World, p: Person): FaceView {
  const day = p.died ?? w.day;
  const year = yearOf(day);
  const a = age(w, p);
  const L = lineOf(w, p);
  const sd = p.id * 7919 + p.born;
  const marks: string[] = [];
  const inside = isInside(w, p) && !p.inside?.pretrial && p.died === undefined;
  // the life on the face
  let wear = 0;
  if (has(p, 'didtime')) wear += 4;
  if (has(p, 'institutionalised')) wear += 4;
  if (has(p, 'hardened')) wear += 3;
  if (has(p, 'veteran')) wear += 2;
  if (has(p, 'drinker')) wear += 3;
  if (has(p, 'addict')) wear += 6;
  if (has(p, 'sickly')) wear += 2;
  if (p.health < 40) wear += 4;
  if (has(p, 'handsome')) wear -= 2;
  if (has(p, 'scarred')) marks.push('scar');
  if (p.marks?.includes('nose')) marks.push('nose');
  if (p.marks?.includes('ear')) marks.push('ear');
  if (p.health < 35 || has(p, 'addict') || (has(p, 'sickly') && hash(sd + 3) < 0.5)) marks.push('gaunt');
  else if (a >= 42 && (has(p, 'robust') && hash(sd + 4) < 0.5 || (has(p, 'greedy') || has(p, 'spendthrift')) && p.wealth > 20000 && hash(sd + 5) < 0.6)) marks.push('heavy');
  if (has(p, 'didtime')) marks.push('didtime');
  if (inside) marks.push('inside', 'stubble');
  if (p.hiding !== undefined && p.hiding > w.day) marks.push('stubble', 'hiding');
  // reading glasses come with the years, sooner for the bookish; once on, they stay on
  const bookish = has(p, 'collegeman') || ['clerk', 'teacher', 'student', 'lawyer', 'judge', 'editor', 'prosecutor', 'reporter', 'bookmaker'].includes(p.role);
  const gAge = 20 + hash(sd + 6) * 70 - (bookish ? 22 : 0) - (has(p, 'sharp') ? 6 : 0);
  if (a >= gAge && a >= 14) marks.push('glasses');
  if (has(p, 'proud') && hash(sd + 7) < 0.6) marks.push('pocket');
  if (has(p, 'devout') && hash(sd + 8) < 0.45) marks.push('cross');
  const sp = P(w, p.spouse);
  if (p.sex === 'f' && sp && sp.died !== undefined && day - sp.died < 400) marks.push('mourning');
  if (p.sex === 'f' && a >= 25 && (p.wealth > 15000 || (sp && sp.outfitId !== null && ['boss', 'underboss', 'consigliere', 'capo'].includes(sp.rank)))) marks.push('pearls');
  // what he wears
  let dress: Dress;
  if (a < 14) dress = 'child';
  else if (inside) dress = 'prison';
  else if (p.role === 'priest' || p.role === 'bishop') dress = 'priest';
  else if (p.sex === 'f') dress = marks.includes('pearls') || p.wealth > 30000 ? 'lady' : ['clerk', 'teacher', 'reporter', 'editor', 'lawyer', 'prosecutor', 'judge', 'politician', 'official', 'agent', 'detective'].includes(p.role) ? 'office' : 'plain';
  else if (p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'consigliere') dress = 'boss';
  else if (p.rank === 'capo') dress = 'suit';
  else if (p.rank === 'soldier') dress = 'sport';
  else if (p.rank === 'associate') dress = 'street';
  else if (p.role === 'patrolman' || p.role === 'captain' || p.role === 'guard') dress = 'uniform';
  else if (p.role === 'detective') dress = 'detective';
  else if (p.role === 'agent') dress = 'agent';
  else if (p.role === 'reporter') dress = 'press';
  else if (p.role === 'judge') dress = 'robe';
  else if (SUIT_ROLES.has(p.role)) dress = 'suit';
  else if (p.role === 'clerk' || p.role === 'teacher' || p.role === 'student' || p.role === 'retired') dress = 'clerk';
  else if (['dockworker', 'laborer', 'factory', 'teamster', 'mechanic', 'carpenter', 'bricklayer', 'unionman', 'baker', 'shopkeeper', 'runner', 'enforcer', 'earner'].includes(p.role)) dress = 'work';
  else dress = p.wealth > 20000 ? 'suit' : 'work';
  // taste stops moving somewhere in the thirties
  const style = Math.round(year - Math.max(0, Math.min(28, (a - 32) * 0.55)));
  return { g: L.g.map((v) => Math.round(v * 99)), year, style, dress, wear, marks };
}

/** A beating can leave a mark: a nose that sets crooked, an ear that thickens. Decided without the dice, so the rest
 *  of the city's luck is not disturbed by it. */
export function markBeating(w: World, p: Person) {
  const r = hash(p.id * 31 + w.day * 7 + 11);
  if (r < 0.2 && !p.marks?.includes('nose')) (p.marks ??= []).push('nose');
  else if (r > 0.95 && !p.marks?.includes('ear')) (p.marks ??= []).push('ear');
}

const FEATURES: { key: string; genes: GeneKey[]; noun: string }[] = [
  { key: 'nose', genes: ['noseLen', 'noseW', 'bridge'], noun: 'nose' },
  { key: 'eyes', genes: ['eyeSize', 'eyeSet', 'lid'], noun: 'eyes' },
  { key: 'jaw', genes: ['jaw', 'chin'], noun: 'jaw' },
  { key: 'mouth', genes: ['mouthW', 'lips'], noun: 'mouth' },
  { key: 'brow', genes: ['brow', 'cheek'], noun: 'brow' },
  { key: 'ears', genes: ['ears'], noun: 'ears' },
  { key: 'hair', genes: ['curl', 'hairTone'], noun: 'hair' },
];

/** "He has his father's nose and his grandmother Assunta's eyes." Only where the book knows the parents. */
export function likeness(w: World, p: Person): string | undefined {
  const L = lineOf(w, p);
  if (L.src.every((s) => s < 0)) return undefined;
  const rel = (who: Person): string => {
    if (who.id === p.father) return 'father\'s';
    if (who.id === p.mother) return 'mother\'s';
    const gp = who.sex === 'm' ? 'grandfather' : 'grandmother';
    return `${gp} ${who.first}'s`;
  };
  // where a feature came from: the parent most of its genes came through, and further back if they came through
  // that parent unchanged from one of theirs
  const origin = (genes: GeneKey[]): Person | undefined => {
    const tally = new Map<number, number>();
    for (const k of genes) { const s = L.src[GI[k]]; if (s >= 0) tally.set(s, (tally.get(s) ?? 0) + 1); }
    const best = [...tally.entries()].sort((a, b) => b[1] - a[1])[0];
    if (!best || best[1] * 2 < genes.length) return undefined;
    const parent = P(w, best[0]);
    if (!parent) return undefined;
    const PL = lineOf(w, parent);
    const up = new Map<number, number>();
    for (const k of genes) { const s = PL.src[GI[k]]; if (s >= 0 && L.src[GI[k]] === parent.id) up.set(s, (up.get(s) ?? 0) + 1); }
    const g = [...up.entries()].sort((a, b) => b[1] - a[1])[0];
    if (g && g[1] === genes.length && hash(p.id + parent.id) < 0.5) return P(w, g[0]) ?? parent;
    return parent;
  };
  // the features that stand out most are the ones people mention
  const ranked = FEATURES.map((f) => ({ f, s: f.genes.reduce((n, k) => n + Math.abs(L.g[GI[k]] - 0.5), 0) / f.genes.length + hash(p.id * 7 + f.key.length) * 0.08 }))
    .sort((a, b) => b.s - a.s);
  const said: string[] = [];
  const used = new Set<number>();
  for (const { f } of ranked) {
    const o = origin(f.genes);
    if (!o) continue;
    if (used.has(o.id) && said.length === 1 && ranked.length > 2) continue;
    said.push(`${rel(o)} ${f.noun}`);
    used.add(o.id);
    if (said.length === 2) break;
  }
  if (!said.length) return undefined;
  const He = p.sex === 'm' ? 'He' : 'She';
  const has_ = p.died !== undefined ? 'had' : 'has';
  return `${He} ${has_} ${p.sex === 'm' ? 'his' : 'her'} ${said.join(` and ${p.sex === 'm' ? 'his' : 'her'} `)}.`;
}

/** The look on a face, as the player sees it. Feelings show only where the player knows them (level 2 of what is known
 *  about a person, the same as on the page about him); short of that, only the temper that everybody can see. */
export function moodOf(w: World, p: Person, lvl: number, traits: string[]): { mood: Mood; toYou: boolean } {
  const rest = (): Mood => {
    const t = (...ks: string[]) => ks.some((k) => traits.includes(k));
    if (t('cruel', 'hotblooded', 'vindictive')) return 'hard';
    if (t('paranoid', 'shy', 'coward')) return 'uneasy';
    if (t('twofaced', 'smooth')) return 'sly';
    if (t('proud')) return 'haughty';
    if (t('generous', 'merciful', 'forgiving', 'trusting', 'content')) return 'easy';
    return 'calm';
  };
  const you = w.player.charId;
  if (p.died !== undefined || p.id === you || lvl < 2) return { mood: rest(), toYou: false };
  const r = getRel(w, p.id, you);
  if (r) {
    const h = hatredOf(r), f = r.f;
    const m: Mood | undefined = p.vendetta?.target === you || h >= 60 ? 'hate'
      : f.fear >= 30 && f.fear > h ? 'afraid'
      : h >= 22 ? 'angry'
      : f.affection >= 30 ? 'warm'
      : f.respect <= -12 ? 'contempt'
      : f.affection <= -10 || f.trust <= -12 || f.fear >= 15 ? 'wary'
      : f.respect >= 30 ? 'respect'
      : f.affection >= 12 ? 'easy' : undefined;
    if (m) return { mood: m, toYou: true };
  }
  const sp = P(w, p.spouse);
  if (sp?.died !== undefined && w.day - sp.died < 400) return { mood: 'grief', toYou: false };
  return { mood: rest(), toYou: false };
}

const PUBLIC_ROLES = new Set(['politician', 'judge', 'prosecutor', 'bishop', 'captain', 'editor', 'official']);
/** Where the player's picture of him came from: the card from his funeral, the police, the wedding, the newspaper. */
export function frameOf(w: World, p: Person, lvl: number): Frame | undefined {
  if (p.died !== undefined) return 'funeral';
  if (p.id === w.player.charId) return undefined;
  if (lvl < 2 && ((isInside(w, p) && p.away === undefined) || has(p, 'didtime'))) return 'mugshot';
  if (p.wedOn !== undefined && w.day - p.wedOn < 365) return 'wedding';
  if (lvl < 2 && (PUBLIC_ROLES.has(p.role) || p.rank === 'boss')) return 'press';
  return undefined;
}
