// What the newspaper made of it the next morning.
import { nm } from '../../text';
import type { World } from '../../types';
import { SMALL } from './data/words';
import { HABITS } from './data/habits';
import { TURNS } from './data/turns';
import { cap, fill, num, trade } from './kit';
import type { CaseV2, NewsV2 } from './types';

const YEARS = (n: number) => (n < 1 ? 'Six Months' : n === 1 ? 'a Year' : `${cap(num(Math.round(n)))} Years`);
export function report(w: World, s: CaseV2, n: number): NewsV2 {
  const { f } = s, his = f.w === f.da, c = w.people[f.c], t = w.people[f.w], da = w.people[f.da], say = (x: string) => fill(w, f, x), both = s.broke > 1, fair = s.nature === 'fair', years = 'years' in s.matter ? s.matter.years : undefined;
  const about = f.formal ? `The charge was ${f.crime}.` : `It was about ${f.crime}.`;
  const base = { day: w.day + 1, small: SMALL[(f.da + n * 5) % SMALL.length] };
  if (his) return s.won
    ? { ...base, head: HABITS.get(f.habit).headline, sub: `${nm(da)} has cleared ${da.sex === 'f' ? 'her' : 'his'} desk`, who: da.id, mood: 'grief', body: ['The jury was out for eleven minutes, and one of them says that ten of those were for the coffee.', `The case against ${nm(c)} rested on one witness. By lunch it was resting on nothing at all.`] }
    : { ...base, head: `${c.last} Bought a Juror`, sub: `“I always knew,” says ${nm(da)}`, who: da.id, mood: 'haughty', body: ['The jury believed every word.', `${da.last} stopped on the steps to sign autographs.`] };
  const how = s.swift ? `The lawyers did all the talking, and ${nm(c)} read a newspaper.` : fair ? `${nm(t)}, ${trade(t)}, said that a mistake was a mistake.` : both ? `${nm(t)}, ${trade(t)}, told two stories and lost them both.` : s.broke ? `${nm(t)}, ${trade(t)}, was asked to explain one small thing, and couldn't.` : `${nm(t)}, ${trade(t)}, was very nearly believed.`;
  if (s.won) return { ...base, who: s.broke ? t.id : c.id, mood: s.broke ? 'grief' : 'warm', head: fair ? '“I\'d Not Like to Say So Now”' : both && s.turn ? say(TURNS.get(s.turn).headline) : `${c.last} Walks`, sub: s.truth ? `${nm(t)} tells the court why` : s.swift ? 'A quiet morning at the courthouse' : fair ? 'Only witness thinks again' : 'Witness leaves by the side door',
    body: [`${nm(c)} went home last night, and there was a cake. ${about}`, how, say('{da} said that the matter was closed. {da.He} said it twice.')] };
  return { ...base, who: c.id, mood: 'grief', head: years !== undefined ? `${c.last} Gets ${YEARS(years)}` : `${c.last} Guilty`, sub: s.swift ? 'Lawyer “very disappointed”' : `${nm(t)} “very sure”, says the jury`, body: [`${nm(c)} was taken down at ten past four. ${about}`, `${nm(t)} was thanked by the court.`, say('{da} said that it was a good day for honest people.')] };
}
