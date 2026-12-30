// The ways that a month's papers can stop agreeing. Each lays itself into the figures and into the signatures, so that whoever reads them
// carefully can always work out who it was. `says` is what the owner tells him when the box arrives, and never says which of these it is.
import { free, orgs, skill, venuesOf, me, type Ctx, type Person } from '../../kit';
import { ensureIndex } from '../../../world';
import { Scheme, Table, type Laid, type Month, type Told } from '../kit';
import type { ClientV2 } from '../types';

const two = (m: Month) => { const a = m.rng.int(0, m.weeks - 1), b = (a + m.rng.int(1, m.weeks - 1)) % m.weeks; return [a, b].sort((x, y) => x - y); };
/** How much goes. The better he is known to be, the less they dare. */
const share = (m: Month, hard: number) => 1 - (0.19 - hard * 0.022 + m.rng.next() * 0.05);
const SHORT = [
  '"It\'s going out as fast as it comes in, and I can\'t see how."', '"I\'ve never sold so much, and I couldn\'t buy a hat."', '"My mother did this in her head. I\'ve got a book, and I\'m four hundred short."', '"Tell me that it\'s me. I\'d sooner it was me."',
  '"I\'ve added it up every night this week, and I\'ve had a different answer every night."', '"There\'s a hole in it somewhere. I lie there at night, and I can hear it."', '"The bank says one thing, and the book says another, and they\'ve both been very polite."',
  '"I put on my good coat to go to the bank, and I needn\'t have."', '"I\'ve begun to count the spoons at home."', '"Don\'t tell me on the stairs, whatever it is. Tell me when I\'m sitting down."',
];

/** Somebody who works there takes it, at the step that he looks after. */
class Hand extends Scheme {
  readonly key: string = 'hand'; readonly says = SHORT; readonly whose = 'staff' as const;
  weight() { return 5; }
  protected week(_m: Month, _w: number, _who: number, _at: number, _first: boolean): Laid['away'] { return undefined; }
  lay(m: Month, hard: number): Laid | undefined {
    const xs = m.client.staff.filter((x) => m.chain.line.includes(x.job) && x.job > 0 && !m.client.caught.includes(`${x.job}`)), x = xs.length ? m.rng.pick(xs) : undefined; if (!x) return undefined;
    const bad = two(m), others = m.client.staff.filter((y) => y.id !== x.id);
    for (let w = 0; w < m.weeks; w++) if (!bad.includes(w)) m.sign(x.job, w, m.rng.chance(0.3) ? x.id : m.rng.pick(others).id);
    let away: Laid['away']; bad.forEach((w, i) => { m.lose(x.job, w, share(m, hard)); m.sign(x.job, w, x.id); away = this.week(m, w, x.id, x.job, i === 0) ?? away; });
    return { at: x.job, bad, culprit: x.id, away };
  }
  was(s: Told) { return `{n} was taking it, and it began with the ${s.row.toLowerCase()}.`; }
}
/** The same, but he signs somebody else's name one week, and that somebody was away. */
class Borrowed extends Hand {
  readonly key = 'borrowed'; readonly after = 3;
  weight() { return 3; }
  protected week(m: Month, w: number, who: number, at: number, first: boolean) {
    if (!first) return undefined; const x = m.rng.pick(m.client.staff.filter((y) => y.id !== who)); m.sign(at, w, x.id);
    // whoever was away signed nothing else that week
    for (let r = 1; r < m.chain.size; r++) if (r !== at && m.by[r][w] === x.id) m.sign(r, w, m.rng.pick(m.client.staff.filter((y) => y.id !== x.id && y.id !== who)).id);
    return { id: x.id, w };
  }
  was() { return '{n} was taking it, and signed somebody else\'s name in one of the weeks.'; }
}
/** Hours for somebody who doesn't exist. */
class Ghost extends Scheme {
  readonly key = 'ghost'; readonly says = ['"The wages go up, and I can\'t find anybody new to say good morning to."', '"I pay for more hours than there are. I\'ve counted."', '"It takes me longer to make up the pay than it takes them to earn it."', '"I bought everybody a coffee on Saturday, and there was one over."', ...SHORT.slice(0, 1), SHORT[4], SHORT[6]]; readonly whose = 'staff' as const; readonly after = 1;
  weight() { return 2.4; }
  lay(m: Month, hard: number): Laid | undefined {
    if (m.client.caught.includes('ghost')) return undefined;
    const at = m.chain.row('paid'), x = m.rng.pick(m.client.staff), bad = two(m), others = m.client.staff.filter((y) => y.id !== x.id);
    for (let w = 0; w < m.weeks; w++) { m.sign(at, w, bad.includes(w) ? x.id : m.rng.pick(others).id); if (bad.includes(w)) { m.put('paid', w, m.at('card', w) * (1.3 - hard * 0.03)); m.settle(w); } }
    return { at, bad, culprit: x.id };
  }
  was() { return '{n} was paying somebody who has never been born.'; }
}
/** Whoever sends the goods charges for more than he sends. */
class Shorted extends Scheme {
  readonly key = 'shorted'; readonly says = ['"I pay the man on the nail. I\'m always the first that he comes to."', '"I\'ve dealt with the same people since I opened. They always ask after my knee."', ...SHORT.slice(1, 4), SHORT[5]]; readonly whose = 'sender' as const; readonly after = 2;
  weight(_c: Ctx, k: ClientV2) { return k.chain === 'church' || k.chain === 'union' ? 0 : 2.2; }
  lay(m: Month, hard: number): Laid | undefined {
    if (m.client.caught.includes('sender')) return undefined;
    const k = share(m, hard), bad = [...Array(m.weeks).keys()], ids = m.rng.shuffle(m.client.staff.map((x) => x.id)); for (const w of bad) { m.lose(1, w, k + m.rng.next() * 0.02); m.sign(1, w, ids[w % ids.length]); }
    return { at: 1, bad, culprit: m.client.sender };
  }
  was() { return 'It never came through the door. {n} was charging for more than {he} sent, every week, whoever was standing in the yard.'; }
}
/** He takes it himself, before it gets to the bank, and wants to know if it shows. */
class Owner extends Scheme {
  readonly key = 'owner'; readonly says = ['"Have a look at it. I only want to know if anything shows."', '"There\'s nothing wrong with it. Just tell me that there\'s nothing wrong with it."', '"If a stranger were to look at it, what would he think? You\'re a stranger."', '"Take your time. If you don\'t find anything, that\'s all right too."', SHORT[2], SHORT[9]]; readonly whose = 'owner' as const; readonly after = 4;
  weight(_c: Ctx, k: ClientV2) { return k.chain === 'church' ? 0.6 : 2; }
  lay(m: Month, hard: number): Laid | undefined {
    if (m.client.caught.includes('owner')) return undefined;
    const at = m.chain.row('bank'), bad = two(m); for (const w of bad) { m.lose(at, w, share(m, hard)); m.sign(at, w, m.owner); }
    return { at, bad, culprit: m.owner };
  }
  was() { return '{own} was taking it {own.self}, and wanted to know if a stranger could tell.'; }
}
/** The same sum, every week: somebody comes for it. */
class Collected extends Scheme {
  readonly key = 'collected'; readonly says = ['"There\'s a man. No, you tell me what you see."', '"It\'s the same every week. That\'s all I\'ll say. It\'s the same every week."', '"I don\'t want to talk about Fridays."', '"I\'d sooner that you saw it than that I said it."', '"If you do find a name in there, you needn\'t read it out. I know his name."']; readonly whose = 'owner' as const; readonly after = 3;
  private who({ w }: Ctx, hood: number) { return [...ensureIndex(w).alive].map((id) => w.people[id]).filter((q) => q.outfitId !== null && q.hood === hood && q.id !== w.player.charId && q.houseId !== w.player.houseId && free(w, q) && ['soldier', 'associate', 'capo'].includes(q.rank)); }
  weight(c: Ctx, k: ClientV2) { return this.who(c, k.hood).length ? 1.8 : 0; }
  lay(m: Month): Laid | undefined {
    const xs = this.who(m.c, m.client.hood); if (!xs.length) return undefined; const at = m.chain.row('bank'), n = Math.round(m.at('till', 0) * 0.13 / 5) * 5, bad = [...Array(m.weeks).keys()];
    for (const w of bad) { m.put('bank', w, m.at('till', w) - m.at('wage', w) - n); m.sign(at, w, m.owner); }
    return { at, bad, culprit: m.owner, outside: m.rng.pick(xs).id };
  }
  was() { return 'It was the same sum every week, and {o} came for it. {own} had been too ashamed to say so.'; }
}
/** More money than there is bread. Somebody is putting it in. */
class Washing extends Scheme {
  readonly key = 'washing'; readonly says = ['"We\'ve had a good year. People keep asking me how."', '"It\'s all there. There\'s nothing missing. I\'d only like somebody to have looked at it."', '"I\'m not complaining. I\'d like you to write down that I wasn\'t complaining."', '"Is there such a thing as too good a month? I\'m only asking."', '"They tell me that we\'re doing very well."']; readonly whose = 'owner' as const; readonly after = 4;
  private whose_({ w }: Ctx): Person | undefined { const you = me(w); return orgs(w, 1, 2).filter((o) => o.id !== you.outfitId && venuesOf(w, o).length > 0).map((o) => w.people[o.boss ?? -1]).filter((b) => b && b.id !== you.id && free(w, b)).sort((a, b) => skill(b, 'cunning') - skill(a, 'cunning'))[0]; }
  weight(c: Ctx, k: ClientV2) { return k.chain !== 'church' && this.whose_(c) ? 1.8 : 0; }
  lay(m: Month): Laid | undefined {
    const b = this.whose_(m.c); if (!b) return undefined; const at = m.chain.row('till'), bad = two(m);
    for (const w of bad) { m.put('till', w, m.at('till', w) * (1.24 + m.rng.next() * 0.14)); m.settle(w); m.sign(at, w, m.owner); }
    return { at, bad, culprit: m.owner, outside: b.id };
  }
  was() { return 'Nothing was missing. There was more in the till than anybody had bought, and it was {o}\'s.'; }
}
/** Nobody has done anything. It was a bad month, and there\'s a note for all of it. */
class Nothing extends Scheme {
  readonly key = 'nothing'; readonly says = SHORT; readonly whose = 'nobody' as const; readonly after = 2;
  weight() { return 1.3; }
  lay(): Laid { return { at: -1, bad: [] }; }
  was() { return 'Nobody had touched it. It was only a bad month.'; }
}
export const SCHEMES = new Table<Scheme>([new Hand(), new Borrowed(), new Ghost(), new Shorted(), new Owner(), new Collected(), new Washing(), new Nothing()]);
