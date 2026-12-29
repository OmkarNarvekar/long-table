// Who is this? A letter that names the capo, the boss or somebody's father should say which is which, because the names of
// a hundred men are hard to hold: "Carmine Tedesco (your capo)". Works from the words on the page, so whatever a letter
// or a clipping names gets placed, whoever wrote it.
import type { Decision, Person, World } from './types';
import { age, ensureIndex, isAlive, isAway, isInside, isLawman, kinLabel, kinWord, P } from './world';
import { first, nm, roleLabel } from './text';
import { members } from './outfits';

/** A person a piece of writing names: what the page calls him, and who he is to the player. */
export interface NamedRef { id: number; name: string; tag: string; match: string[] }

const a = (s: string) => `${/^[aeiou]/i.test(s) ? 'an' : 'a'} ${s}`;

/** A few words on who somebody is to the player: enough to place the name. */
export function tagFor(w: World, pl: Person, p: Person): string {
  if (p.id === pl.id) return 'you';
  const late = isAlive(p) ? '' : 'late ';
  const kin = kinLabel(w, pl, p);
  if (kin) return `your ${late}${kin}`;
  const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
  if (o && !o.dissolved) {
    if (p.outfitId === pl.outfitId) {
      switch (p.rank) {
        case 'boss': return `the ${late}boss`;
        case 'underboss': return `the ${late}underboss`;
        case 'consigliere': return `the ${late}consigliere`;
        case 'capo': return p.id === pl.capo ? `your ${late}capo` : `${a(`${late}capo`)} of the family`;
        case 'soldier':
          if (p.id === pl.sponsor) return 'the made man you run with';
          return p.capo !== undefined && p.capo === pl.capo ? `${a(`${late}soldier`)} in your crew` : `${a(`${late}soldier`)} of the family`;
        case 'associate': return p.capo !== undefined && p.capo === pl.capo ? `${a(`${late}associate`)} in your crew` : `${a(`${late}associate`)} of the family`;
      }
    }
    switch (p.rank) {
      case 'boss': return `${late}boss of ${o.name}`;
      case 'underboss': return `${late}underboss of ${o.name}`;
      case 'consigliere': return `${late}consigliere of ${o.name}`;
      case 'capo': return `${a(`${late}capo`)} with ${o.name}`;
      case 'soldier': return `${a(`${late}soldier`)} with ${o.name}`;
      default: return `${a(`${late}associate`)} of ${o.name}`;
    }
  }
  const law = kinWord(w, pl, p); if (law) return `your ${late}${law}`;
  if (p.houseId === pl.houseId) return `${late ? 'late ' : ''}of your house`.trim();
  if (p.role === 'homemaker' && p.sex === 'f') return `a ${late}housewife${w.hoods[p.hood] ? ` in ${w.hoods[p.hood].name}` : ''}`;
  const role = roleLabel(p, w);
  const hood = w.hoods[p.hood]?.name;
  // (nobody is "a retired")
  if (/^(retired|out of work)$/.test(role)) return late ? `late of ${hood ?? 'the city'}` : `${role}${hood ? ` in ${hood}` : ''}`;
  return `${late}${a(role)}${hood ? ` in ${hood}` : ''}`.replace(/^late a/, 'a late').replace(/^late an/, 'a late');
}

/** A line on somebody in a story, for a player who wants to know whether he is worth a favour. `others` are the rest of the people in it, the one who is asking first. */
export function castLine(w: World, pl: Person, p: Person, others: Person[]): string {
  const tag = tagFor(w, pl, p), mine = !!kinWord(w, pl, p), out = p.outfitId !== null && !w.outfits[p.outfitId]?.dissolved;
  const kid = age(w, p) < 13, whose = mine ? undefined : others.filter((o) => o.id !== p.id && o.id !== pl.id).map((o) => [o, kinWord(w, o, p)] as const).find(([, k]) => k);
  const does = kid || (mine && p.role === 'homemaker') ? '' : mine ? `${a(roleLabel(p, w))}${out ? ` with ${w.outfits[p.outfitId!].name}` : ''}` : tag;
  const bits = [String(age(w, p)), mine ? tag : '', whose ? `${first(whose[0])}'s ${whose[1]}` : '', does.replace(/^an? (retired|out of work)\b/, '$1')].filter(Boolean).join(', ');
  if (!isAlive(p)) return `Dead. ${mine ? tag : whose ? `${first(whose[0])}'s ${whose[1]}` : tag}`.replace(/\. ./, (m) => m.toUpperCase()) + '.';
  const now = isInside(w, p) ? 'Inside.' : isAway(w, p) ? `Away${p.away?.where ? `: ${p.away.where}` : ''}.` : !out && !isLawman(w, p) && p.role !== 'priest' && age(w, p) >= 16 && age(w, p) < 50 ? 'Runs with nobody.' : '';
  return `${bits}.${now ? ` ${now}` : ''}`;
}

/** The tags worth showing in the paper, where there are a great many names: family, the hierarchy, the heads of other outfits. */
export const worthATag = (tag: string) => /^your |^the |boss of|consigliere of|^a capo|^an? late (boss|capo)/.test(tag);

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const word = (s: string) => new RegExp(`(?<![\\p{L}])${esc(s)}(?![\\p{L}])`, 'u');

/** Everyone a letter could be about, nearest first. */
function pool(w: World, pl: Person, strong: Set<number>): Person[] {
  const seen = new Set<number>();
  const out: Person[] = [];
  const add = (p: Person | undefined) => { if (p && !seen.has(p.id) && p.id !== pl.id) { seen.add(p.id); out.push(p); } };
  for (const id of strong) add(w.people[id]);
  const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  if (o) for (const m of members(w, o)) add(m);
  const idx = ensureIndex(w);
  for (const id of idx.relsBy.get(pl.id) ?? []) add(w.people[id]);
  for (const x of Object.values(w.outfits)) if (!x.dissolved) add(P(w, x.boss));
  for (const s of w.seats ?? []) add(P(w, s.holder));
  for (const k of [pl.father, pl.mother, pl.spouse, ...pl.children]) add(P(w, k));
  for (const m of Object.values(w.people)) if (m.houseId === pl.houseId) add(m);
  return out;
}

/** Look through some writing for the people it names. `strong` are the ones the letter was raised about. */
export function named(w: World, pl: Person, hay: string, strong: Set<number>, cap = 12): NamedRef[] {
  const out: NamedRef[] = [];
  const takenNames = new Set<string>();
  for (const p of pool(w, pl, strong)) {
    if (out.length >= cap) break;
    const full = nm(p);
    if (takenNames.has(full)) continue;
    const match: string[] = [];
    if (hay.includes(full) && word(full).test(hay)) match.push(full);
    else if (strong.has(p.id) && p.first.length > 2 && word(p.first).test(hay)) match.push(p.first);
    if (!match.length) continue;
    takenNames.add(full);
    out.push({ id: p.id, name: full, tag: tagFor(w, pl, p), match });
  }
  return out;
}

const cache = new WeakMap<Decision, NamedRef[]>();

/** The people a letter names. A letter does not change while it waits, so this is worked out once. */
export function whoIn(w: World, d: Decision): NamedRef[] {
  const hit = cache.get(d);
  if (hit) return hit;
  const pl = w.people[w.player.charId];
  if (!pl) return [];
  const strong = new Set<number>();
  for (const v of Object.values(d.ctx ?? {})) if (typeof v === 'number' && w.people[v]) strong.add(v);
  const hay = [d.title, d.text, ...d.options.map((o) => `${o.label} ${o.hint ?? ''}`)].join('\n');
  const out = named(w, pl, hay, strong);
  cache.set(d, out);
  return out;
}

/** The people a clipping names, among the ones it lists: family and the hierarchy only, so the paper stays quiet. */
export function whoInClip(w: World, text: string, people: number[]): NamedRef[] {
  const pl = w.people[w.player.charId];
  if (!pl) return [];
  const out: NamedRef[] = [];
  for (const id of people.slice(0, 8)) {
    const p = w.people[id];
    if (!p || p.id === pl.id) continue;
    const full = nm(p);
    if (!text.includes(full) || !word(full).test(text)) continue;
    const tag = tagFor(w, pl, p);
    if (worthATag(tag)) out.push({ id: p.id, name: full, tag, match: [full] });
  }
  return out;
}
