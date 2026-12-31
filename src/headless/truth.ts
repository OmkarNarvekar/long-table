// Is it about people who are there, are they men or women, and has the player got what it says he has? Reads a piece of writing against
// the city it was written in. `watch` puts it on everything the game writes (ears.ts) and on everything a check lints (slips.ts).
import type { Person, World } from '../sim/types';
import { ensureIndex } from '../sim/world';
import { also } from './slips';
import { ears } from '../sim/ears';
import { wants } from '../sim/fits';
import { HOODS } from '../sim/data/places';
import { FIRST } from '../sim/data/names';
import type { Heritage } from '../sim/types';

export const MASC = /\b(?:he|him|his|himself)\b/i, FEM = /\b(?:she|her|hers|herself)\b/i;
export const MEN = /\b(?:man|men|boys?|sons?|fathers?|brothers?|husbands?|uncles?|nephews?|grandfathers?|priests?|cops?|patrolm[ae]n|sergeants?|detectives?|captains?|judges?|doctors?|lawyers?|drivers?|bartenders?|barbers?|guards?|guys?|fellows?|landlords?|sailors?|kids?|cousins?|bosse?s?|capos?|grocers?|butchers?|bakers?|waiters?|clerks?|agents?|mayors?|alderm[ae]n|reporters?|friends?|somebody|someone|nobody|everybody|anybody|person|who|God|Lord|saint|dog|horse|lad|gentleman|customer|owner|foreman|inspector|partner|baby|child|Mr|Father|St|thief|witness|partner|enemy|soldier|associate|stranger|neighbour|undertaker|bookkeeper|accountant|tailor|jeweller|superintendent)\b/i;
export const WOMEN = /\b(?:wom[ae]n|girls?|daughters?|mothers?|sisters?|wi(?:fe|ves)|aunts?|nieces?|grandmothers?|nuns?|widows?|ladys?|ladies|bride|seamstress|waitress|nurse|teacher|secretary|dancer|singer|hostess|maid|nonna|landlady|Mrs|Miss|ship|boat|car|she's|cousin|kid|baby|child|somebody|someone|friend|cat|saint|Virgin|city)\b/i;

export interface Finding { what: 'gender' | 'needs' | 'nobody'; why: string; text: string }
let nameIx: { w?: World; gen: number; n: number; m: Map<string, Person[]> } = { gen: -1, n: 0, m: new Map() };
/** Everybody, by surname. */
function byLast(w: World) {
  const n = w.nextId;
  if (nameIx.w !== w || n - nameIx.n > 400) { const m = new Map<string, Person[]>(); for (const p of Object.values(w.people)) { const l = m.get(p.last); if (l) l.push(p); else m.set(p.last, [p]); } nameIx = { w, gen: 0, n, m }; }
  return nameIx.m;
}
const FIRSTS = new Set((Object.keys(FIRST) as Heritage[]).flatMap((h) => [...FIRST[h].m, ...FIRST[h].f]));
const NAME = /([A-Z][\p{L}'’]+)(?: ["“][^"”]{2,30}["”])? ((?:(?:De|Di|Da|La|Lo|Van|O|Mc|Del|Della|Von|dos|de|El|Al) ?)?[A-Z][\p{L}'’]+(?: [A-Z][\p{L}'’]+)?)/gu;

const PLACE = /\b(?:River|Street|Avenue|Row|Road|Place|Lane|Square|Park|Club|Hall|House|Hotel|Hill|Island|Point|Bridge|Bank|Bar|Grill|Court|Terrace|Yard|Yards|Market|Church|School|Library|Theatre|Day|Eve|Mass)\b/;
let placeIx: { w?: World; n: number; s: string } = { n: 0, s: '' };
/** The names of places, which are often somebody's name. */
function placed(w: World): string { if (placeIx.w !== w || placeIx.n !== w.venues.length) placeIx = { w, n: w.venues.length, s: [...w.venues.map((v) => v.name), ...w.hoods.map((h) => h.name), ...Object.values(w.outfits).map((o) => o.name), ...Object.values(HOODS).flatMap((h) => h.streets)].join('|') }; return placeIx.s; }

export function namedIn(w: World, text: string, ids: number[] = []): { ps: Person[]; ghosts: string[] } {
  const ps = new Set<Person>(), ghosts: string[] = [], ix = byLast(w);
  for (const m0 of text.matchAll(NAME)) {
    const m = [m0[0].replace(/['’]s?$/, ''), m0[1], m0[2].replace(/['’]s?$/, '')];
    const cands = [m[2], m[2].split(' ')[0]].flatMap((l) => ix.get(l) ?? []), hit = cands.find((p) => p.first === m[1] && ids.includes(p.id)) ?? cands.find((p) => p.first === m[1] && p.died === undefined) ?? cands.find((p) => p.first === m[1]);
    if (hit) ps.add(hit); else if (Object.values(w.people).some((p) => m[0].startsWith(`${p.first} ${p.last}`) || p.first === m[0])) nameIx.w = undefined; else if (FIRSTS.has(m[1]) && !/^(St|Santa|San|On|Sunday)$/.test(m[1]) && !PLACE.test(m[2]) && !placed(w).includes(m[0])) ghosts.push(m[0]);
  }
  for (const id of ids) { const p = w.people[id]; if (p && new RegExp(`\\b${p.first}\\b`).test(text)) ps.add(p); }
  return { ps: [...ps], ghosts };
}

/** `two`: it is told by one person about another, so a he or a she may be either of them. */
export function audit(w: World, text: string, ids: number[] = [], two = false): Finding[] {
  const out: Finding[] = [];
  if (!text || text.length < 8) return out;
  ensureIndex(w);
  for (const k of wants(w, text)) out.push({ what: 'needs', why: k, text });
  const { ps, ghosts } = namedIn(w, text, ids), pl = w.people[w.player.charId];
  for (const g of ghosts) out.push({ what: 'nobody', why: 'a name with nobody behind it', text: `${g} :: ${text}` });
  const cast = ps.filter((p) => p !== pl);
  if (!cast.length) return out;
  const ss = text.split(/(?<=[.!?”"])\s+/);
  let last: Person | undefined;
  for (const s of ss) {
    // "Elena's grandson Pietro has come home without his shoes" is about Pietro
    const said = s.replace(/\p{Lu}[\p{L}'’]*['’]s (?=(?:[a-z]+ )?\p{Lu})/gu, '');
    const here = cast.filter((p) => new RegExp(`(?<![\\p{L}])${p.first}(?![\\p{L}])`, 'u').test(said));
    const only = here.length === 1 ? here[0] : !here.length && last && /^["“]?(?:He|His|Him|She|Her)\b/.test(s) ? last : undefined;
    if (here.length === 1) last = here[0]; else if (here.length > 1) last = undefined;
    if (!only || (two && ids.some((id) => id !== only.id && id !== pl.id && w.people[id]?.sex !== only.sex))) continue;
    const after = here.length ? s.slice(s.indexOf(only.first)) : s;
    if (only.sex === 'f' ? MASC.test(after) && !MEN.test(s.replace(only.first, '')) : FEM.test(after) && !WOMEN.test(s.replace(only.first, ''))) out.push({ what: 'gender', why: `${only.first} is a ${only.sex === 'f' ? 'woman' : 'man'}`, text: s });
  }
  return out;
}
/** The same sentence about other people counts once. */
export const shape = (w: World, s: string) => { let t = s; for (const p of namedIn(w, s).ps) t = t.split(p.last).join('~').split(p.first).join('~'); return t.replace(/\b[A-Z][a-z]+\b/g, '#').replace(/[\d,]+/g, '0').slice(0, 90); };

/** Half of the men in the life who have nobody at home become women, so that a scene which never asks is caught out. */
export function mix(w: World, rnd: () => number, done: Set<number>) {
  for (const id of ensureIndex(w).alive) {
    const p = w.people[id];
    if (p.outfitId === null || done.has(id)) continue; done.add(id);
    if (p.sex !== 'm' || p.id === w.player.charId || p.spouse !== undefined || p.children.length || p.houseId === w.player.houseId || rnd() < 0.5) continue;
    p.sex = 'f'; const l = FIRST[p.heritage].f; p.first = l[Math.floor(rnd() * l.length)];
  }
}

export interface Seen extends Finding { where: string; rank: string; n: number }
/** Listens to everything from here on. The same sentence about other people is kept once. */
// (a favour that went into the paper is about two people: "Rosa went to Tyrone about a burglary. Tyrone bought her a new overcoat")
export function watch(opts: { mixed?: boolean } = {}): Map<string, Seen> {
  const seen = new Map<string, Seen>(), done = new WeakMap<World, Set<number>>(); let seed = 7, now: World | undefined, day = -1;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const read = (w: World, where: string, text: string, ids: number[] = []) => {
    now = w;
    for (const f of audit(w, text, ids, where.startsWith('table') || where === 'chron:favour')) { const k = `${f.what}|${f.why.replace(/^\S+ is/, '')}|${shape(w, f.text)}`, h = seen.get(k); if (h) h.n++; else seen.set(k, { ...f, where, rank: w.people[w.player.charId]?.rank ?? '', n: 1 }); }
    // only now that these words are read, because they were written with the old names
    if (opts.mixed && w.day - day > 15 || w.day < day) { day = w.day; if (opts.mixed) { if (!done.has(w)) done.set(w, new Set()); mix(w, rnd, done.get(w)!); } }
  };
  const ids = (w: World, x: Record<string, unknown>) => Object.values(x).filter((v): v is number => typeof v === 'number' && !!w.people[v]);
  ears.letter = (w, d) => { const i = ids(w, d.ctx); read(w, d.kind, `${d.title}. ${d.text}`, i); for (const o of d.options) read(w, `${d.kind}/${o.key}`, `${o.label}. ${o.hint ?? ''}`, i); };
  ears.answer = (w, d, said) => read(w, `${d.kind}=`, said, ids(w, d.ctx));
  ears.line = (w, e) => { if (e.people.includes(w.player.charId) || e.id % 5 === 0) read(w, `chron:${e.kind}`, e.text, e.people); };
  also.read = (where, s) => { if (now && !where.startsWith('memory')) read(now, where, s); };
  return seen;
}
