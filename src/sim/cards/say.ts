// How the words of a card are written. The names, he or she, and the sums come from the cast:
//   {kid}            the first name of whoever has the part (his or hers: {kid.his}; the other forms are in directors/parts.ts)
//   {you.father}     the same, of the player
//   {cost}, {cost/5} a sum, or a fifth of it
//   {feast}          a word that somebody has taught it (addWords). With a capital, {Feast}, it starts a sentence
//   [wife? {wife} cried.|Nobody cried.]   the first when it is so, the second when it isn't (either may be empty). What can be asked: `When`
import type { Part } from '../director';
import { sayPerson } from '../directors/parts';
import type { Stage, When } from './stage';

/** One line, or several with what each needs. Of the ones that are true, one is told. */
export type Line = string | readonly [When, string];
export type Say = string | readonly Line[];

const WORDS: Record<string, (s: Stage, form: string) => string> = {};
/** Teaches the cards a word: how a family from there says grandmother, what the parish is called. */
export function addWords(words: typeof WORDS) { Object.assign(WORDS, words); }

const GAP = /\{(\w+)(?:\.(\w+))?(?:\/(\d+))?\}/g, EITHER = /\[([^\][?]+)\?([^\][|]*)(?:\|([^\][]*))?\]/g;
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1), up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const linesOf = (say: Say): readonly Line[] => (typeof say === 'string' ? [say] : say);
/** The ones that are true. */
/** How a list of lines goes in a story, where it's read once: the first that has a condition and is so, and if none is, any of those without
 *  one. (On a letter that comes again and again, one is drawn from all that are true.) */
export const toldLines = (s: Stage, say: Say): string[] => { const all = linesOf(say), one = all.find((l) => typeof l !== 'string' && s.holds(l[0])); return one ? [one[1]] : all.filter((l): l is string => typeof l === 'string'); };
export const openLines = (s: Stage, say: Say): string[] => linesOf(say).filter((l) => typeof l === 'string' || s.holds(l[0])).map((l) => (typeof l === 'string' ? l : l[1]));

/** Does a sentence begin here, after what has been said so far? (Not at the "he" of: "Did they?" he said.) */
const begins = (so: string, rest: string) => !(/[?!]["”] +$/.test(so) && /^ (said|says|asked|asks|wanted|shouted)\b/.test(rest)) && (!so.trim() || /[.!?]["”]? +$|\n$/.test(so) || /(^|[.!?]["”]? +|\n)["“]$/.test(so));
export function speak(s: Stage, line: string): string {
  let so = '', from = 0;   // what has been said, and how far into the line that is
  let all = '', at = 0;
  for (const m of line.matchAll(EITHER)) {
    all += line.slice(at, m.index); at = m.index + m[0].length;
    const said = s.holds(m[1].trim()) ? m[2] : m[3] ?? '', t = said.trim(); if (!t) continue;
    // the space inside a bracket only counts where one sentence has ended and the next begins (which may be in the bracket before it)
    all += (/^\s/.test(said) && /[.!?,;:]["”]?$/.test(all) ? ' ' : '') + t + (/\s$/.test(said) && /^[\w{"“[]/.test(line.slice(at)) ? ' ' : '');
  }
  all += line.slice(at);
  for (const m of all.matchAll(GAP)) { so += all.slice(from, m.index); from = m.index + m[0].length; so += gap(s, line, m[1], m[2] ?? '', m[3], begins(so, all.slice(from))); }
  return (so + all.slice(from)).replace(/  +/g, ' ').replace(/ ([.,;])/g, '$1').trim();
}
function gap(s: Stage, line: string, key: string, form: string, share: string | undefined, start: boolean): string {
  if (key === 'you') return sayPerson(s.c, s.you, form || 'full');
  const part = s.parts[key];
  if (part) { const v = s.x[key]; if (v === undefined || v === '') throw new Error(`nobody has the part of "${key}" in: ${line.slice(0, 80)}`); const said = part.say(s.c, share ? Number(v) / Number(share) : v, form, s.x); return start ? up(said) : said; }
  // a word that begins a sentence has a capital, whatever it turns out to be
  if (WORDS[key]) { const word = WORDS[key](s, form); return start ? up(word) : word; }
  if (WORDS[low(key)]) return up(WORDS[low(key)](s, form));
  throw new Error(`"${key}" is neither a part nor a word, in: ${line.slice(0, 80)}`);
}

/** The pieces of a line, each with what has to be so for it to be said. */
export function pieces(line: string): { text: string; under: string[] }[] {
  const out: { text: string; under: string[] }[] = [];
  const rest = line.replace(EITHER, (_m, when: string, yes: string, no = '') => { out.push({ text: yes, under: [when.trim()] }, { text: no, under: [`!${when.trim()}`] }); return ''; });
  return [{ text: rest, under: [] }, ...out];
}
/** What a line asks for, read without a city: the checks use it. */
export function asksFor(line: string, parts: Record<string, Part>): { unknown: string[]; whens: string[]; uses: { key: string; form: string; under: string[] }[] } {
  const unknown: string[] = [], whens: string[] = [], uses: { key: string; form: string; under: string[] }[] = [];
  const gaps = (t: string, under: string[]) => { for (const [, key, form = ''] of t.matchAll(GAP)) { if (key !== 'you' && !(key in parts) && !WORDS[key] && !WORDS[low(key)]) unknown.push(key); else if (key in parts) uses.push({ key, form, under }); } };
  const rest = line.replace(EITHER, (_m, when: string, yes: string, no = '') => { whens.push(when.trim()); gaps(yes, [when.trim()]); gaps(no, [`!${when.trim()}`]); return ''; });
  gaps(rest, []);
  if (/[[\]{}|]/.test(rest.replace(GAP, ''))) unknown.push('a bracket that was not closed');
  return { unknown, whens, uses };
}
