// What the street's cards share: a few words, a few parts, and an answer that is shown but closed, with why.
import { believed } from '../../feared';
import { denHooks } from '../../approaches';
import { addFacts, Fact, type Cast, type Part, type Ref } from '../../director';
import { dollars, ReasonPart, SumPart } from '../../directors/parts';
import { game } from '../../stories/flavor';
import { price, year } from '../../stories/kit';
import { skill, has, isAlive, type Ctx } from '../../world';
import type { DecisionOption, Person } from '../../types';
import type { CardDef } from '../card';
import { SceneCard } from '../scene';
import { addWords } from '../say';
import type { Stage } from '../stage';

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const layoffOdds = (p: Person) => clamp(0.3 + skill(p, 'cunning') * 0.03 + skill(p, 'acumen') * 0.015, 0.2, 0.9);
export const talkOdds = (p: Person) => clamp(0.3 + skill(p, 'presence') * 0.035 + (has(p, 'generous') ? 0.1 : 0) - (has(p, 'cruel') ? 0.12 : 0), 0.15, 0.92);
export { believed, game };

/** The first secret of his that the man could be told about, in a sentence. */
const secretOf = (s: Stage) => { const q = s.you.secrets.find((k) => k.kind !== 'informant'); return q ? denHooks.secret?.(s.w, s.you, q.kind, q.about) : undefined; };
addFacts(new Fact('a secret that could be found out', ({ w, p }) => { const q = p.secrets.find((k) => k.kind !== 'informant'); return !!q && !!denHooks.secret?.(w, p, q.kind, q.about); }));

/** {stx10.cost} is ten times the sum, and so on. */
const times = (n: number) => (s: Stage, part: string) => dollars(s.n(part) * n);
addWords({
  stx10: times(10), stx3: times(3), stx35: times(0.35), stx30: times(0.3),
  stsecret: (s) => secretOf(s) ?? '',
  stfuel: (s) => (year(s.w) < 1950 ? 'coal' : 'oil'),
  /** The paper that he sees. */
  stpaper: (s) => ['Herald', 'Courier'][s.you.id % 2],
  /** The people who came in on Tuesday. */
  stcutters: (s) => s.w.outfits[s.n('them')].name,
  /** The shop's name, with a capital where it starts a sentence. */
  stshop: (s) => s.w.venues.find((v) => v.id === s.n('venue'))!.name,
  /** The tailor, or the boy in the yellow shirt: a man either way, and nobody in the cast. */
  sthe: () => 'He', sthelow: () => 'he', sthim: () => 'him',
  stgame: (s) => game(s.you.heritage),
  stnerve: (s) => String(skill(s.you, 'nerve')),
  stcunning: (s) => String(skill(s.you, 'cunning')),
  stpresence: (s) => String(skill(s.you, 'presence')),
  stlayoff: (s) => String(Math.round(layoffOdds(s.you) * 100)),
  sttalk: (s) => String(Math.round(talkOdds(s.you) * 100)),
});

/** Something that is so of whoever has a part, asked as [name? ...]. */
export const trait = (of: string, is: (q: Person, c: Ctx) => boolean) => new ReasonPart({ yes: (c, x) => { const q = x[of] === undefined ? undefined : c.w.people[Number(x[of])]; return !!q && is(q, c); } }, true);
export const wed = (of: string) => trait(of, (q, c) => isAlive(c.w.people[q.spouse ?? -1]));
export const mum = (of: string) => trait(of, (q, c) => isAlive(c.w.people[q.mother ?? -1]));

/** What the widow is owed: it follows the money you can actually put your hand on, so it is always a hard choice and never an impossible one. */
export class Owed extends SumPart {
  constructor() { super(({ w }) => price(w, 60)); }
  fits({ w }: Ctx): [Ref, number][] {
    const means = Math.max(0, w.people[w.player.charId].wealth), out: [Ref, number][] = [];
    for (let at = 30; at <= 60; at += 3) for (let k = 0; k <= 16; k++) {
      const raw = clamp(means * (0.55 + k * 0.05), price(w, 60), price(w, at * 100)), step = raw >= 2000 ? 100 : raw >= 500 ? 50 : 10;
      out.push([Math.max(step, Math.round(raw / step) * step), 1]);
    }
    return out;
  }
}

/** A card with answers that are shown and closed, each with what is missing. */
export class Shutting extends SceneCard {
  constructor(id: string, def: CardDef & { cast?: Record<string, Part> }, private readonly shut: Record<string, (s: Stage) => string | undefined>) { super(id, def); }
  options(c: Ctx, x: Cast): DecisionOption[] {
    const s = this.stage(c, x);
    return super.options(c, x).map((o) => { const why = this.shut[o.key]?.(s); return why === undefined ? o : { ...o, req: why, off: true }; });
  }
}
