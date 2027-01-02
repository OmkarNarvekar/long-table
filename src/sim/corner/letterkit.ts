// What the corner's letters are made with (letters.ts): the card that they are, the people and things that their callers name, the words
// that are worked out each time one is read, and the one answer that they nearly all share.
import { fmtMonth } from '../calendar';
import { Part, type Cast, type Ref } from '../director';
import type { Answer, CardDef } from '../cards/card';
import { SceneCard } from '../cards/scene';
import { addWords } from '../cards/say';
import type { Stage } from '../cards/stage';
import { PersonPart, sayPerson } from '../directors/parts';
import { evOpt as opt } from '../events';
import type { DecisionOption, Person } from '../types';
import { isAlive, P, type Ctx } from '../world';
import { $, cornerOf, era, odds, oldMan, pct } from './kit';
import { HDEF, holdOf, holdText, keeperOf, monthly, offerOf, riskOf, sizeCost, yearly } from './holdings';
import { angleOdds, angleOf, angleText } from './money';
import { dinnerOdds, rideOdds, wouldFollow } from './name';
import { venueOf } from './raids';
import { TYPES } from './types2';
import type { TypeKey } from './types';

/** "Go to the Corner": the page opens on it (Decision.tsx). */
export const go = (hint = 'It opens on your table.'): DecisionOption => opt('corner', 'Go to the Corner', hint);
/** The same, as an answer on a card. */
export const goThere = (hint: Answer['hint'], rest: Partial<Answer> = {}): Answer => ({ say: go().label, hint, ends: '', ...rest });

// ---------------------------------------------------------------- the cast

/** Whoever the caller says it is, and nobody else. A letter that is waiting is dropped if he dies, unless it is one that can be about the dead.
 *  Once it is on the desk it can still be answered: what became of him is for the answer to say. */
export class Named extends PersonPart {
  constructor(private readonly dead = false, want: { sex?: 'm' | 'f'; optional?: boolean } = {}) { super({ age: [0, 120], anywhere: true, you: true, ...want }); }
  fits(): [Ref, number][] { return []; }
  holds(c: Ctx, who: Ref) { const p = c.w.people[Number(who)]; return Number(who) < 0 || (!!p && (this.dead || isAlive(p))); }
  there(c: Ctx, who: Ref | undefined) { return who !== undefined && who !== '' && !!c.w.people[Number(who)]; }
}
/** Something that the caller says, and the letter keeps. */
export class Told extends Part {
  readonly of: string = 'note';
  readonly sole = false;
  fits(): [Ref, number][] { return []; }
  holds() { return true; }
}
/** The place that it is about. Two letters can be about the same one. */
export class Spot extends Told {
  readonly of = 'place';
  there(c: Ctx, who: Ref | undefined) { return !!venueOf(c.w, Number(who)); }
  say(c: Ctx, who: Ref) { return venueOf(c.w, Number(who))!.name; }
}
/** A kind of man (types2.ts): {t} is what it is called. */
export class Kind extends Told {
  say(c: Ctx, who: Ref, form = '') {
    const t = TYPES[who as TypeKey];
    const forms: Record<string, () => string> = { '': () => t.name, opens: () => t.opens, shuts: () => t.shuts, heir: () => t.heir, becomes: () => t.becomes[c.w.player.charId % t.becomes.length] };
    return forms[form]();
  }
}
/** An angle of the player's (money.ts), for as long as there is one. */
export class Angled extends Told {
  there(c: Ctx, who: Ref | undefined) { return !!angleOf(c.w, Number(who)); }
  say(c: Ctx, who: Ref, form = '') {
    const { w } = c, { a, d } = angleOf(w, Number(who))!;
    const forms: Record<string, () => string> = { '': () => d.name, tell: () => angleText(w, a, d.tell), copy: () => angleText(w, a, d.copy), until: () => fmtMonth(a.until), made: () => $(a.made ?? 0), do: () => d.do, odds: () => pct(angleOdds(w, d)), cost: () => $(era(w, d.cost)), pay: () => $(era(w, d.pay)) };
    return forms[form]();
  }
}

/** Something that somebody has offered him to put money in (holdings.ts), for as long as it is there. */
export class Offered extends Told {
  there(c: Ctx, who: Ref | undefined) { return !!offerOf(c.w, Number(who)); }
  say(c: Ctx, who: Ref, form = '') {
    const { w } = c, { o, d } = offerOf(w, Number(who))!, usual = sizeCost(w, d, 1);
    const forms: Record<string, () => string> = {
      '': () => d.name, tell: () => holdText(w, o, P(w, o.who)!, d.tell), until: () => fmtMonth(o.until), do: () => d.do, cost: () => $(usual), risk: () => riskOf(d).word.toLowerCase(),
      pays: () => (yearly(w, d) > 0 ? `About ${$((usual * yearly(w, d)) / 12)} a month, clean, and nobody above you takes a share.` : 'It pays nothing while you wait. It is worth what somebody will give for it.'),
    };
    return forms[form]();
  }
}
/** Money that he has put away (holdings.ts), and what has become of it. */
export class Kept extends Told {
  there(c: Ctx, who: Ref | undefined) { return !!holdOf(c.w, Number(who)); }
  say(c: Ctx, who: Ref, form = '') {
    const { w } = c, { h, d } = holdOf(w, Number(who))!;
    const forms: Record<string, () => string> = {
      '': () => d.name, tell: () => h.last?.t ?? holdText(w, h, keeperOf(w, h), d.took), put: () => $(h.put), worth: () => $(h.worth), made: () => $(h.made), pays: () => (h.gone || h.dry ? 'It is paying nothing now.' : `It pays about ${$(monthly(w, d, h))} a month.`),
    };
    return forms[form]();
  }
}

// ---------------------------------------------------------------- the words

const heard = new WeakMap<Stage, Record<string, string>>();
/** What the mechanic found out as it did what was answered: `keep(s, 'sum', ...)` is read back as {cn_sum}. */
export const keep = (s: Stage, key: 'sum', text: string) => { heard.set(s, { ...heard.get(s), [key]: text }); };
/** An answer that the mechanic carries out, and says what came of it. */
export const then = (run: (s: Stage) => string): Pick<Answer, 'tells'> => ({ tells: run });

export const names = (c: Ctx, l: { who: number }[]) => { const s = l.map((x) => P(c.w, x.who)).filter((p): p is Person => !!p).map((p) => sayPerson(c, p, 'full')); return s.length < 2 ? s.join('') : `${s.slice(0, -1).join(', ')} and ${s[s.length - 1]}`; };
const money = (n: number) => (s: Stage) => $(era(s.w, n));
addWords({
  cn_sum: (s) => heard.get(s)?.sum ?? '',
  cn_80: money(80), cn_200: money(200), cn_220: money(220), cn_260: money(260),
  cn_cunning28: (s) => pct(odds(s.w, 'cunning', 0.28)),
  cn_cunning25: (s) => pct(odds(s.w, 'cunning', 0.25)),
  cn_nerve30: (s) => pct(odds(s.w, 'nerve', 0.3)),
  cn_run: (s) => pct(rideOdds(s.w, 'run')),
  cn_talk: (s) => pct(rideOdds(s.w, 'talk')),
  cn_wash: (s) => pct(dinnerOdds(s.w)),
  cn_follow: (s) => String(wouldFollow(s.w).length),
  cn_heard: (s) => { const k = cornerOf(s.w); return k.partners.length ? `${names(s.c, k.partners.map((p) => ({ who: p.id })))} ${k.partners.length > 1 ? 'have' : 'has'} heard about it too.` : ''; },
  cn_otherway: (s) => { const old = oldMan(s.w); return old ? `${sayPerson(s.c, old, 'full')} lives the other way.` : ''; },
  cn_wants: (s) => { const old = oldMan(s.w); return old ? sayPerson(s.c, old, 'full') : 'He'; },
});

// ---------------------------------------------------------------- the card

export class CornerCard extends SceneCard {
  /** These have never been headed with the month. */
  constructor(id: string, def: CardDef) { super(id, { dated: false, ...def }); }
  /** -1 is nobody. */
  ready(c: Ctx, given: Cast): Cast { return super.ready(c, Object.fromEntries(Object.entries(given).filter(([k, v]) => !(k in this.parts && v === -1)))); }
}
