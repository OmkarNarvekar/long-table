// The words that any card can use, besides the names of its parts, and the facts about the player that it can ask for. Whoever is named in
// one of these words is alive and in the city.
import { dateOf } from '../calendar';
import { addFacts, Fact } from '../director';
import { drink, fromLine, feast, feastDay, feastMonths, game, gran, mainStreet, matriarch, papa, rite, studio, sunday } from '../stories/flavor';
import { borough, civilians, hoodName, inLife, outfitOf, parish, lads, year } from '../stories/kit';
import { an } from '../text';
import type { Person, World } from '../types';
import { age, isAlive, isInside, P, type Ctx } from '../world';
import { keeper } from './family/kin';
import { addWords } from './say';

/** A woman of the family who is old enough to be listened to: his mother or a grandmother, or his wife's mother. */
function old(w: World, p: Person): Person | undefined {
  const theirs = P(w, P(w, p.spouse)?.mother);
  return [matriarch(w, p), theirs].find((q) => isAlive(q) && !isInside(w, q));
}
/** The same old woman downstairs, every time. */
function neighbour(w: World, p: Person): Person | undefined { return civilians(w, p, (q) => q.sex === 'f' && age(w, q) >= 50, 400).sort((a, b) => a.id - b.id)[0]; }
const downstairs = (w: World, p: Person) => { const q = neighbour(w, p); return q ? `old Mrs. ${q.last}` : 'the old woman downstairs'; };

const h = (s: { you: Person }) => s.you.heritage;
addWords({
  /** The grandmother, by whatever the family calls her. A family without one has the old woman downstairs. */
  gran: (s) => (old(s.w, s.you) ? gran(h(s)) : downstairs(s.w, s.you)),
  /** Whoever keeps the house, by name. */
  keeper: (s) => { const q = keeper(s.w, s.you); return !q ? downstairs(s.w, s.you) : q.first; },
  papa: (s) => papa(s.you), feast: (s) => feast(h(s)), feastday: (s) => feastDay(h(s)), drink: (s, form) => `${form ? `${an(drink(h(s)))} ` : ''}${drink(h(s))}`, game: (s) => game(h(s)), sunday: (s) => sunday(h(s)),
  year: (s) => String(year(s.w)),
  /** The main street of his neighbourhood, and who would do it for him ({lads.two} for only some of them). */
  street: (s) => mainStreet(s.w, s.you), lads: (s, form) => { const l = lads(s.c, form && form[0].toUpperCase() + form.slice(1)); return l.charAt(0).toLowerCase() + l.slice(1); },
  outfit: (s) => outfitOf(s.w, s.you)?.name ?? 'nobody',
  parish: (s) => parish(s.w, s.you), hood: (s) => hoodName(s.w, s.you), borough: (s) => borough(s.w, s.you), studio: (s) => studio(s.w, s.you),
  house: (s) => s.w.houses[s.you.houseId]?.name ?? s.you.last, oldhome: (s) => fromLine(h(s), 0),
  rite: (s, form) => { const r = rite(h(s)); return !r ? 'day' : form === 'place' ? r.place : form === 'party' ? r.party : form === 'dress' ? (s.p('kid')?.sex === 'f' ? r.hers ?? r.dress : r.dress) : r.name; },
});
addFacts(
  new Fact('in the life', ({ p }) => inLife(p)),
  new Fact('an old woman in the family', ({ w, p }) => !!old(w, p)),
  new Fact('a man', ({ p }) => p.sex === 'm'),
  new Fact('somebody at home', ({ w, p }) => isAlive(P(w, p.spouse))),
  new Fact('somebody to keep the house', ({ w, p }) => !!keeper(w, p)),
  new Fact('a mother living', ({ w, p }) => isAlive(P(w, p.mother))),
  new Fact('a child who understands', ({ w, p }) => p.children.some((id) => isAlive(w.people[id]) && age(w, w.people[id]) >= 6 && age(w, w.people[id]) < 18)),
  new Fact('three at home', ({ w, p }) => [p.spouse, ...p.children].filter((id) => isAlive(P(w, id))).length >= 3),
  new Fact('a father buried', ({ w, p }) => P(w, p.father)?.died !== undefined),
  new Fact('over twenty-five', ({ w, p }) => age(w, p) >= 25),
  new Fact('English from home', ({ p }) => ['black', 'anglo', 'irish'].includes(p.heritage)),
  new Fact('the feast this month', ({ w, p }) => feastMonths(p.heritage).includes(dateOf(w.day).m)),
  new Fact('from down home', ({ p }) => p.heritage === 'black' || p.heritage === 'anglo'),
  new Fact('a child', ({ w, p }) => p.children.some((id) => isAlive(w.people[id]))),
  new Fact('one child', ({ w, p }) => p.children.filter((id) => isAlive(w.people[id]) && age(w, w.people[id]) < 18).length === 1),
  new Fact('catholic', ({ p }) => ['italian', 'irish', 'puertorican', 'dominican', 'colombian', 'albanian'].includes(p.heritage)),
);
