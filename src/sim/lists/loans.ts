// The ones who owe: a sum, what it was for, and what they give for the use of it. What they pay every month is in the place's take. What comes
// off the sum itself goes back to whoever lent it. A debt can be cleared, left to grow, or outlive the one who owed it.
import { anew } from '../again';
import { nm } from '../text';
import type { Person } from '../types';
import { age, ensureIndex, isAlive, isInside, isJailed, P, remember, type Ctx } from '../world';
import { listHooks, me, mix, now, People, type Why } from './list';
import type { Payer } from './types';

/** What people borrow for, and about how much, in the money of 1920. */
export const FOR: Record<string, { line: string; sum: number }> = {
  wedding: { line: 'a wedding', sum: 110 }, doctor: { line: 'a doctor', sum: 70 }, rent: { line: 'the rent', sum: 40 }, horses: { line: 'a horse', sum: 60 }, stock: { line: 'stock for a shop', sum: 120 },
  funeral: { line: 'a funeral', sum: 80 }, fare: { line: 'somebody\'s passage', sum: 90 }, coal: { line: 'coal', sum: 30 }, tools: { line: 'a set of tools', sum: 55 }, school: { line: 'a school', sum: 75 },
};
const WHYS = Object.keys(FOR), PLAIN = 65;
const ADD = [
  '{n} counted it, and then counted it again more slowly. You explained about Fridays.',
  'You put it on the table. {n} looked at it for a time without touching it, and asked if there was anything to sign. You said that there wasn\'t. That was worse.',
  '{n} told you what it was for, though you hadn\'t asked, and then told you again.',
];
const DROP = ['You tore the page out and gave it to {n}, who read it, and folded it up very small, and wouldn\'t let go of it.', 'You told {n} that it was finished. There was some crying. Somebody\'s grandmother came in from another room and kissed your hand, and it took a while to get it back.'];

export class Loans extends People {
  readonly kind = 'loans';
  readonly title = 'WHO OWES'; readonly line = 'The ones who owe';
  readonly tip = 'A few people with names, who came to you when nobody else would have them. What they give for the use of the money is about a third of what a place like this takes. The sum itself comes down slowly, and if it was your own money it goes back in your pocket.';
  readonly asks = [
    { label: 'Easy', hint: 'Seven tenths of the usual, and the sum comes down twice as quickly. One day they\'ll be clear of you, and they\'ll say so to people.' },
    { label: 'The usual', hint: 'Six for five, for the use of the money. The sum itself comes down by about 4% a month.' },
    { label: 'Interest on the interest', hint: 'Half as much again, and the sum goes up. They like you less every month, and more of them come up short.' },
  ] as const;
  readonly words = {
    add: 'Lend it', addTip: 'It comes out of your own pocket today. They begin to pay next month.', drop: 'Tear up the page', dropTip: 'They owe you nothing, except that they\'ll never forget it. You don\'t get the sum back.',
    off: 'Give them time', offTip: 'Nothing for two months. It clears what they\'re behind with, and they\'ll think better of you. The sum stays as it is.', none: 'Nobody in this neighbourhood is short this month.',
  };
  private owes(x: Payer) { return x.owed ?? PLAIN; }
  worth(x: Payer) { return (this.owes(x) / PLAIN) * [0.7, 1, 1.5][x.ask]; }
  protected also(x: Payer): Why[] {
    const heavy = (this.owes(x) / PLAIN - 1) * -0.06;
    return [{ t: heavy < 0 ? 'It is a lot of money' : 'It isn\'t much money', n: heavy, tip: 'The more somebody owes, the harder each Friday is.' }, ...(x.why === 'horses' ? [{ t: 'It went on a horse', n: -0.1, tip: 'The next one will too.' }] : [])];
  }
  sum(x: Payer) { return now(this.w, this.owes(x)); }
  about(x: Payer) { return `$${this.sum(x).toLocaleString('en-US')}, for ${FOR[x.why ?? 'rent']?.line ?? 'the rent'}`; }
  price(x: Payer) { return this.sum(x); }
  could(): Payer[] {
    const { w, v } = this, had = this.not(), mine = me(w), out: Payer[] = [];
    for (const id of ensureIndex(w).alive) {
      const p = w.people[id]; if (p.hood !== v.hood || p.outfitId !== null || had.has(id) || p.houseId === mine?.houseId || p.conn || !w.houses[p.houseId]?.civilian || isInside(w, p) || age(w, p) < 21 || age(w, p) > 68) continue;
      const m = mix(w, id), why = WHYS[Math.floor(m / 9) % WHYS.length];
      out.push({ who: id, since: w.day, like: 46, fear: 30, ask: 1, late: 0, can: 1, why, owed: Math.round((FOR[why].sum * (0.75 + (Math.floor(m / 97) % 6) * 0.1)) / 5) * 5 });
    }
    return out.sort((a, b) => mix(w, a.who) - mix(w, b.who)).slice(0, 9);
  }
  protected paid(_c: Ctx, x: Payer) {
    const { w } = this, was = this.owes(x), pl = me(w)!, off = was * [0.08, 0.04, -0.03][x.ask]; x.owed = Math.min(260, was - off);
    if (off > 0 && x.lent && !this.v.book?.auto) { const n = now(w, off); pl.wealth += n; (w.ledger ??= []).push({ day: w.day, line: 'back from people who owed you', amount: n }); }
    if (x.owed < 9) this.clear(x);
  }
  /** The last of it. */
  clear(x: Payer) { const p = this.person(x); this.drop(x, 1.5); if (!p) return; this.note(`${nm(p)} has paid you all of it.`); remember(this.w, p.id, me(this.w)!.id, { kind: 'esteem', act: 'did_business', w: 5 }); }
  protected lost(_c: Ctx, x: Payer) { const p = this.person(x); if (p) this.note(`${nm(p)} has stopped answering the door, and the $${this.sum(x).toLocaleString('en-US')} has gone with the furniture.`); }
  protected died(c: Ctx, x: Payer) {
    const { w } = this, was = P(w, x.who); this.drop(x); if (!was) return; const left = P(w, was.spouse), kept = this.v.book?.on && !this.v.book.auto;
    this.note(`${nm(was)} has died, and owed you $${this.sum(x).toLocaleString('en-US')}.`);
    if (kept && isAlive(left) && left.outfitId === null && !w.player.auto && !isJailed(w, me(w))) listHooks.raise?.(c, 'debt_widowed', { who: left.id, dead: was.id, venue: this.v.id, sum: this.sum(x), owed: Math.round(this.owes(x)), why: x.why ?? 'rent' });
  }
  saidAdd(c: Ctx, _x: Payer, p: Person) { return anew(c, 'loans:add', ADD).split('{n}').join(nm(p)); }
  saidDrop(c: Ctx, _x: Payer, p: Person) { remember(this.w, p.id, me(this.w)!.id, { kind: 'debt', act: 'favour', w: 12 }); return anew(c, 'loans:drop', DROP).split('{n}').join(nm(p)); }
}
