// The day that it's played in court. It's his own voice, and it says exactly what he said. His lawyer has shown him the pages the night
// before, so he knows which lines they'll play. Whatever was said plainly, there isn't much to be done about. Whatever was said sideways has
// to have been about something, and he'll have to go on saying the same thing about it all day.
import { jail } from '../../prison';
import { lim, me, P, skill, type Ctx } from '../kit';
import { businessOf } from './meeting';
import { IDIOMS } from './data/idioms';
import { fill, loud, tapeNow, tapeOf } from './kit';
import type { HearingV2, SaidV2 } from './types';

export const idiomOf = (k: string) => IDIOMS.find((i) => i.key === k);
export const TWELVE = 12, FREE = 7, HUNG = 5;
export function openHearing(c: Ctx, grade: number): boolean {
  const t = tapeNow(c.w), lines = t.reel; if (!loud(lines).length) return false;
  t.hearing = { grade, lines, i: 0, ready: false, accounts: {}, jokes: 0, believe: 4 + (grade > 1 ? 1 : 0), went: [] }; return true;
}
export const begin = (c: Ctx) => { const h = tapeOf(c.w)?.hearing; if (h) h.ready = true; };
export interface AnswerV2 { key: string; label: string; hint: string; }
/** What he could say about the line that has just been played. */
export function answers(c: Ctx, h: HearingV2): AnswerV2[] {
  const s = h.lines[h.i]; if (!s || s.how === 'hand') return [{ key: 'next', label: 'Say nothing', hint: 'There\'s nothing on it to ask you about.' }];
  const id = idiomOf(s.how), had = h.accounts[s.how], odd = businessOf(s.k).def.odd, all: AnswerV2[] = [];
  if (id) for (const [k, a] of Object.entries(id.def.accounts)) { const why = a.because[odd]; all.push({ key: k, label: a.say, hint: had && had !== k ? 'It isn\'t what you said it was an hour ago.' : why ?? 'It doesn\'t explain that, and you\'d have to hope that nobody noticed.' }); }
  all.push({ key: 'joke', label: '"I was joking."', hint: h.jokes ? 'You\'ve been joking once already.' : 'It works once, if you\'ve got the face for it.' });
  all.push({ key: 'silent', label: 'Say nothing', hint: 'You don\'t have to. They\'re not supposed to mind.' });
  return all;
}
const CROWD = { good: ['Somebody in the back row nodded before they could stop themselves.', 'The foreman wrote it down, and put a line under it.', 'A woman in the front has a brother just like that. You could see it.'], bad: ['Nobody in the box is looking at you now.', 'Somebody in the back row closed a notebook.', 'The foreman took off his glasses, and wiped them for a long time.'] };
export function answer(c: Ctx, k: string): void {
  const h = tapeOf(c.w)?.hearing, s = h?.lines[h.i]; if (!h || !s || !h.ready || h.end || !answers(c, h).some((a) => a.key === k)) return;
  const def = businessOf(s.k).def, id = idiomOf(s.how), n = h.went.length; let by: number, t: string;
  if (s.how === 'hand') { by = 1; t = 'They played eleven seconds of nobody saying anything. Somebody in the gallery coughed, and so did somebody on the reel.'; }
  else if (k === 'joke') { const ok = !h.jokes && c.rng.chance(lim(0.3 + (skill(me(c.w), 'presence') - 8) * 0.06, 0.1, 0.85)); h.jokes++; by = ok ? 1 : -1 - (def.grave > 2 ? 1 : 0); t = ok ? 'One of them laughed. It was the big one, on the end, and then two others had to look at the floor.' : 'It didn\'t sound like a joke. They played it again, to be sure.'; }
  else if (k === 'silent' || !id) { by = s.how === 'plain' ? -def.grave : -1; t = s.how === 'plain' ? 'You said nothing. The reel had already said it.' : 'You said nothing. They could hear the reel going round.'; }
  else {
    const had = h.accounts[s.how], why = id.account(k).because[def.odd]; h.accounts[s.how] ??= k;
    if (had && had !== k) { by = -3; t = `"An hour ago," said the prosecutor, "it was something else." The stenographer read it back. It was.`; }
    else if (!why) { by = -1; t = `"That doesn't answer my question," said the prosecutor. It didn't.`; }
    else { by = 2; t = `${why} ${CROWD.good[n % 3]}`; }
  }
  if (by < 0 && k !== 'silent' && k !== 'joke') t += ` ${CROWD.bad[n % 3]}`;
  h.believe = lim(h.believe + by, 0, TWELVE); h.went.push({ t, n: by }); h.i++;
  if (h.i >= h.lines.length) verdict(c, h);
}
const YEARS = [2, 4];
function verdict(c: Ctx, h: HearingV2): void {
  h.end = h.believe >= FREE ? 'won' : h.believe >= HUNG ? 'hung' : 'lost';
  if (h.end === 'lost') { const bad = h.lines.reduce((n, s, i) => n + ((h.went[i]?.n ?? 0) < 0 ? businessOf(s.k).def.grave : 0), 0); h.years = Math.min(11, YEARS[0] + Math.round(bad * 0.8)); }
}
/** They all stand up, and somebody goes home. */
export function rise(c: Ctx): string { const t = tapeNow(c.w), h = t.hearing; if (!h?.end) return ''; const { end, years } = h; t.hearing = undefined; t.reel = []; t.last = end; if (end === 'lost') jail(c, me(c.w), years ?? 3, 'what he said on a Thursday'); return end; }
/** What the prosecutor asks about a line. */
export const question = (c: Ctx, s: SaidV2) => { const d = businessOf(s.k).def; return s.how === 'plain' ? 'Is that your voice?' : s.how === 'hand' ? 'What are you all doing there?' : fill(c, d.side[s.how].asked, s); };
/** A man with a decent lawyer who has read the pages: one account for each way of talking, and the one that explains the most. */
export function plead(c: Ctx): void {
  const h = tapeOf(c.w)?.hearing; if (!h) return; h.ready = true;
  while (!h.end) { const s = h.lines[h.i], id = idiomOf(s.how); let k = 'next'; if (id) { const lines = h.lines.filter((x) => x.how === s.how), fits = (a: string) => lines.filter((x) => id.account(a).because[businessOf(x.k).def.odd]).length; k = h.accounts[s.how] ?? Object.keys(id.def.accounts).sort((a, b) => fits(b) - fits(a))[0]; if (!id.account(k).because[businessOf(s.k).def.odd] && !h.jokes) k = 'joke'; } else if (s.how === 'plain') k = h.jokes ? 'silent' : 'joke'; answer(c, k); }
}
