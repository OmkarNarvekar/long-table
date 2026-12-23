// The last look at a letter before the player reads it. The scenes are written about "your mother", "your wife" and "your sister",
// and a good many players have buried the first, never married the second and were never given the third. Whoever is not there is
// taken out of the sentence and somebody who is there is put in: another woman of the family, or a neighbour, by her own name.
//
// Two things are left alone. What somebody in the scene says aloud, because "your mother" in another man's mouth may be anybody's.
// And the past: a dead mother still knitted the socks. A scene that is about a relative should still cast a real one (see the
// stories); this is for the ones who only pass through the kitchen.
import type { Person, World } from './types';
import { age, ensureIndex, isAlive, kinLabel, P, siblings } from './world';

const WOMEN = ['mother', 'wife', 'sister', 'aunt', 'daughter', 'mother-in-law', 'sister-in-law'];
const MEN = ['husband', 'brother', 'uncle', 'brother-in-law', 'father-in-law'];
/** Who can stand in for whom, the likeliest first. */
const INSTEAD: Record<string, string[]> = {
  mother: ['wife', 'sister', 'aunt', 'daughter'], wife: ['mother', 'sister', 'aunt', 'daughter'], sister: ['mother', 'wife', 'aunt', 'daughter'],
  aunt: ['sister', 'mother', 'wife', 'daughter'], daughter: ['sister', 'wife', 'mother', 'aunt'], 'mother-in-law': ['mother', 'aunt', 'sister', 'wife'], 'sister-in-law': ['sister', 'aunt', 'mother', 'wife'],
  husband: ['brother', 'father', 'uncle'], brother: ['father', 'uncle', 'husband'], uncle: ['brother', 'father', 'husband'], 'brother-in-law': ['brother', 'father', 'uncle'], 'father-in-law': ['father', 'uncle', 'brother'],
};
const WORDS = [...WOMEN, ...MEN, 'cousins', 'cousin', 'children', 'kids'].sort((a, b) => b.length - a.length).join('|');
const YOUR = new RegExp(`\\b([Yy])our (${WORDS})\\b('s)?`, 'g');
/** The past, and things a person leaves behind. */
const GONE_AFTER = /^(?:'s (?:name|maiden|brother|sister|cousin|picture|photograph|side|people|grave|funeral|ring|recipe|old)| (?:knitted|taught|used to|always|never|would|had|once|left you)\b)/;
const GONE_BEFORE = /(?:sw(?:ear|ore) on|remembers?|remembered|like|talked (?:for [a-z ]+ )?about|rumour about)\s+$/;

/** Has the player one of these, alive? */
export function hasKin(w: World, p: Person, word: string): boolean {
  const mate = P(w, p.spouse);
  const near = (q: Person | undefined, sex: 'm' | 'f') => !!q && siblings(w, q).some((s) => isAlive(s) && s.sex === sex);
  switch (word) {
    case 'mother': return isAlive(P(w, p.mother));
    case 'father': return isAlive(P(w, p.father));
    case 'wife': return isAlive(mate) && mate.sex === 'f';
    case 'husband': return isAlive(mate) && mate.sex === 'm';
    case 'sister': return near(p, 'f');
    case 'brother': return near(p, 'm');
    case 'daughter': return p.children.some((id) => { const k = P(w, id); return isAlive(k) && k.sex === 'f' && age(w, k) >= 12; });
    case 'children': case 'kids': return p.children.some((id) => isAlive(P(w, id)));
    case 'mother-in-law': return isAlive(mate) && isAlive(P(w, mate.mother));
    case 'father-in-law': return isAlive(mate) && isAlive(P(w, mate.father));
    case 'brother-in-law': return (isAlive(mate) && near(mate, 'm')) || siblings(w, p).some((s) => isAlive(s) && isAlive(P(w, s.spouse)) && P(w, s.spouse)!.sex === 'm');
    case 'sister-in-law': return (isAlive(mate) && near(mate, 'f')) || siblings(w, p).some((s) => isAlive(s) && isAlive(P(w, s.spouse)) && P(w, s.spouse)!.sex === 'f');
  }
  const label = word === 'cousins' ? 'cousin' : word;
  for (const id of ensureIndex(w).alive) if (kinLabel(w, p, w.people[id]) === label) return true;
  return false;
}
/** Was there ever one? Only the ones the city keeps track of after they have gone. */
const hadKin = (w: World, p: Person, word: string) => (word === 'mother' ? p.mother !== undefined : word === 'wife' ? p.spouse !== undefined && !isAlive(P(w, p.spouse)) : word === 'sister' || word === 'brother' ? siblings(w, p).some((s) => s.sex === (word === 'sister' ? 'f' : 'm')) : false);

/** Somebody real from the same streets, grown, and not of the house. Always the same one for the same player. */
function neighbour(w: World, p: Person, sex: 'm' | 'f', text: string): Person | undefined {
  const pool: Person[] = [];
  for (const id of ensureIndex(w).alive) {
    const q = w.people[id];
    if (q.hood === p.hood && q.sex === sex && q.houseId !== p.houseId && q.outfitId === null && w.houses[q.houseId]?.civilian === true && age(w, q) >= 32 && age(w, q) <= 74 && !text.includes(`${q.first} ${q.last}`)) pool.push(q);
  }
  return pool.length ? pool.sort((a, b) => a.id - b.id)[p.id % pool.length] : undefined;
}

/** The same words, about people the player really has. */
export function realKin(w: World, text: string): string {
  const p = w.people[w.player.charId];
  if (!p || !/\b[Yy]our (?:[a-z])/.test(text)) return text;
  const stand = new Map<string, string>();
  const spoken = text.split('"');   // what is said aloud sits at the odd places
  const there = new Set<string>();
  for (let i = 0; i < spoken.length; i += 2) for (const m of spoken[i].matchAll(YOUR)) if (hasKin(w, p, m[2])) there.add(m[2]);
  /** "your wife", or "Rose Lonergan". */
  const instead = (word: string): string => {
    const old = stand.get(word);
    if (old) return old;
    let got: string | undefined;
    if (word === 'cousin') got = 'a friend';
    else if (word === 'cousins') got = 'the neighbours';
    else if (word === 'children' || word === 'kids') got = "the neighbours' children";
    else {
      const next = INSTEAD[word]?.find((k) => !there.has(k) && ![...stand.values()].includes(`your ${k}`) && hasKin(w, p, k));
      const q = next ? undefined : neighbour(w, p, WOMEN.includes(word) ? 'f' : 'm', text);
      got = next ? `your ${next}` : q ? `${q.first} ${q.last}` : WOMEN.includes(word) ? 'the woman next door' : 'the man next door';
    }
    stand.set(word, got);
    return got;
  };
  const mend = (s: string): string => s
    // a man asks after the family; he would not ask after the dead
    .replace(/\b(ask(?:ed|s|ing)?) (after|about) your (mother|wife|sister)\b(?!')/g, (all, a: string, b: string, word: string) => (hasKin(w, p, word) ? all : `${a} ${b} your family`))
    .replace(/\bhow your (mother|wife) (was|is)\b/g, (all, word: string, be: string) => (hasKin(w, p, word) ? all : `how your family ${be}`))
    .replace(YOUR, (all, y: string, word: string, of: string | undefined, at: number) => {
      if (hasKin(w, p, word)) return all;
      if (hadKin(w, p, word) && (GONE_BEFORE.test(s.slice(0, at)) || GONE_AFTER.test(s.slice(at + all.length - (of ? 2 : 0))))) return all;
      const first = !stand.has(word), who = instead(word);
      const full = first && !of && /^[A-Z]/.test(who) ? `${who} from ${WOMEN.includes(word) ? 'downstairs' : 'upstairs'}` : who;
      const out = `${full}${of ? (full.endsWith('s') ? "'" : "'s") : ''}`;
      return y === 'Y' ? out.charAt(0).toUpperCase() + out.slice(1) : out;
    });
  return spoken.map((s, i) => (i % 2 ? s : mend(s))).join('"');
}
