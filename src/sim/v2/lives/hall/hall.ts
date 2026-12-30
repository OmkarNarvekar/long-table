// The organiser. Eight people stand for four hundred, and each of them has a different kitchen to go home to. There's a tin, with so much in it.
// There's a gate, and somebody behind the gate who can only stand so much, and he won't say how much, and it has to be guessed from his hat.
import { nm } from '../../../text';
import { age } from '../../../world';
import { somebody } from '../../../somebody';
import { acts, boss, era, free, isAlive, lim, me, mine, offers, orgs, orgOf, P, pay, skill, yearOf, $, type Ctx, type World, type Z } from '../../kit';
import { side } from '../../honest/state';
import type { Offer } from '../../../directors/caller';
import { anyOf, Life, pickBy, say } from '../kit';
import { OWNERS, TERMS, WORKS } from './data/works';
import { alone, nowView, openStrike, press } from './strike';
import type { HallV2, LeadV2, WorksV2 } from './types';

export const heads = (x: WorksV2) => x.leads.reduce((a, l) => a + l.n, 0);
export const dues = (w: World, b: HallV2) => b.works.filter((x) => x.signed !== undefined && !x.shut).reduce((a, x) => a + heads(x), 0) * era(w, 100) * 0.0007;
/** What a week of soup costs for everybody who's out. */
export const soup = (w: World, x: WorksV2) => heads(x) * era(w, 100) * 0.0024;
export const weeksOf = (n: number) => { const k = Math.floor(n); return k < 1 ? 'less than a week' : k === 1 ? 'one week' : `${k} weeks`; };
class Hall extends Life<'hall'> {
  readonly key = 'hall'; readonly label = 'The Hall'; readonly path = 'hall'; readonly role = 'unionman';
  readonly day = 'You\'ve got a room over a barber\'s, a stove and a tin. It\'s all on the page called The Hall.';
  readonly rungs = [
    { at: 0, label: 'A room over a barber\'s', line: 'There are forty chairs, and none of them match. You put them out yourself.' }, { at: 22, label: 'The one who got them a fifth', line: 'Somebody has started putting the chairs out for you.' },
    { at: 46, label: 'The one the owners send for', line: 'They ask you to sit down now. They\'ve found out how you take your coffee.' }, { at: 70, label: 'Half of the city, if you asked', line: 'You could stop the trams with a telephone call. You\'ve never said so. You\'ve never had to.' },
  ] as const;
  readonly starts = { age: 26, wealth: 60, skills: { presence: 11, nerve: 11, cunning: 8 } };
  fresh(w: World): HallV2 { return { since: w.day, who: w.player.charId, name: 7, had: {}, log: [], union: 'The Harrow Workers', tin: era(w, 120), n: 0, works: [], won: 0, lost: 0, blacklisted: [] }; }
  open(c: Ctx, b: HallV2) { const x = works(c, b); if (x) x.sore = 58; works(c, b); }
  busy(b: HallV2) { return !!b.now; } now(z: Z, b: HallV2) { return b.now ? nowView(z.w, b) : null; } press(c: Ctx, b: HallV2, arg: unknown) { return press(c, b, arg); } alone(c: Ctx, b: HallV2) { alone(c, b); }
  income(w: World, b: HallV2) { return era(w, 16 + this.rung(w) * 13) + Math.min(era(w, 30), dues(w, b) * 0.1); }
  people(b: HallV2) { return [b.who, b.friend?.boss, ...b.works.flatMap((x) => [x.owner, ...x.leads.map((l) => l.id)])]; }
  month(c: Ctx, b: HallV2) {
    const { w, rng } = c; pay(w, this.income(w, b), 'the hall'); b.tin += dues(w, b) - era(w, 6);  b.tin = Math.max(0, b.tin); const y = yearOf(w.day);
    for (const x of b.works) { if (x.shut) continue; x.leads = x.leads.filter((l) => isAlive(P(w, l.id))); while (x.leads.length < 5) { const l = lead(c, x, b); if (!l) break; x.leads.push(l); } if (!isAlive(P(w, x.owner))) { const kin = P(w, x.owner)!.children.map((id) => P(w, id)).find((p) => isAlive(p) && p!.sex === 'm' && age(w, p!) > 20) ?? somebody(c, { sex: 'm', age: [30, 66] }, { not: x.leads.map((l) => l.id) }); if (kin) { x.owner = kin.id; x.nature = rng.pick(['proud', 'careful', 'poor']); this.jot(w, `${nm(kin)} has got ${x.name} now.`); } }
      x.sore = lim(x.sore + (x.signed === undefined ? rng.next() * 2.4 : rng.next() * 1.3 - 0.6) + (y >= 1930 && y <= 1938 ? 0.5 : 0)); for (const l of x.leads) { l.nerve = lim(l.nerve + (50 - l.nerve) * 0.04); l.hungry = lim(l.hungry - 4); } }
    if (b.works.filter((x) => !x.shut).length < 2 + this.rung(w) && rng.chance(0.09)) { const x = works(c, b); if (x) this.jot(w, `Somebody from ${x.name} was on the stairs. "${WORKS[x.kind].sore}"`); }
  }
  protected calls(c: Ctx, b: HallV2): Offer[] {
    const { w, rng } = c, out: Offer[] = [], open = b.works.filter((x) => !x.shut), hot = open.filter((x) => x.signed === undefined && x.sore > 45).flatMap((x) => x.leads.map((l) => ({ x, l })));
    if (this.since(w, 'sacked') > 700 && rng.chance(0.09)) out.push(...anyOf(hot, ({ x, l }) => ({ kind: 'v2_l_sacked', with: { who: l.id, n: x.n }, matters: 0.7, taken: () => this.mark(w, 'sacked') })));
    if (!b.friend && b.name > 20 && this.since(w, 'friend') > 2200 && rng.chance(0.055)) { const o = orgs(w, 1, 2).filter((q) => q !== mine(w) && free(w, boss(w, q))).sort((a, q) => Number(orgOf(w, q).hood === me(w).hood) - Number(orgOf(w, a).hood === me(w).hood))[0]; if (o) out.push({ kind: 'v2_l_dues', with: { who: o.boss! }, matters: 0.7, taken: () => this.mark(w, 'friend') }); }
    if (b.friend && this.since(w, 'ghosts') > 900 && rng.chance(0.077)) out.push({ kind: 'v2_l_ghosts', with: { who: b.friend.boss }, matters: 0.8, taken: () => this.mark(w, 'ghosts') });
    if (b.name > 34 && this.since(w, 'cigar') > 2000 && rng.chance(0.055)) out.push(...anyOf(open, (x) => ({ kind: 'v2_l_cigar', with: { who: x.owner, n: x.n }, taken: () => this.mark(w, 'cigar') })));
    return out;
  }
  page(z: Z, b: HallV2) {
    const { w } = z; return {
      inRoom: b.works.flatMap((x) => [x.owner, ...x.leads.map((l) => l.id)]), union: b.union, tin: Math.round(b.tin), dues: Math.round(dues(w, b)), members: b.works.filter((x) => x.signed !== undefined && !x.shut).reduce((a, x) => a + heads(x), 0), wage: Math.round(this.income(w, b)), won: b.won, lost: b.lost, friend: b.friend && { boss: b.friend.boss }, acts: offers(z, 0, 'ha.stamps', 'ha.sing'),
      works: b.works.map((x) => ({ k: x.n, name: x.name, label: WORKS[x.kind].label, owner: { id: x.owner }, nature: x.strikes > 0 ? OWNERS[x.nature].label : undefined, natureTip: x.strikes > 0 ? OWNERS[x.nature].line : undefined, sore: Math.round(x.sore), signed: x.signed && yearOf(x.signed), terms: x.terms.map((t) => TERMS[t].label), shut: x.shut && yearOf(x.shut), n: heads(x), t: WORKS[x.kind].sore, weeks: Math.floor(b.tin / Math.max(1, soup(w, x))), hood: w.hoods[x.hood].name, leads: x.leads.map((l) => ({ id: l.id, n: l.n, nerve: l.nerve > 66 ? 'Would stand there until Christmas' : l.nerve > 45 ? 'Steady' : l.nerve > 28 ? 'Looks at the floor' : 'Would go in tomorrow' })), acts: x.shut ? [] : offers(z, x.n, 'ha.talk', 'ha.look', 'ha.strike') })),
    };
  }
}
export const HALL = new Hall();
export function lead(c: Ctx, x: Pick<WorksV2, 'kind' | 'leads' | 'owner'>, b: HallV2): LeadV2 | undefined { const { rng } = c, not = [b.who, x.owner, ...b.works.flatMap((q) => q.leads.map((l) => l.id)), ...x.leads.map((l) => l.id)], p = somebody(c, { age: [18, 62], roles: WORKS[x.kind].roles }, { not }) ?? somebody(c, { age: [18, 62] }, { not }); if (!p) return; const kids = p.children.map((id) => P(c.w, id)).filter((q) => isAlive(q) && age(c.w, q!) < 16).length; return { id: p.id, n: rng.int(24, 72), nerve: lim(30 + skill(p, 'nerve') * 2.2 + rng.int(-10, 12), 12, 88), hungry: lim(8 + kids * 9 + rng.int(0, 10)), want: rng.pick(['bread', 'proud', 'afraid', 'angry']) }; }
export function works(c: Ctx, b: HallV2): WorksV2 | undefined {
  const { w, rng } = c, y = yearOf(w.day), kind = rng.pick(Object.keys(WORKS).filter((k) => WORKS[k].years[0] <= y && WORKS[k].years[1] >= y && !b.works.some((x) => x.kind === k && !x.shut))), owner = kind && somebody(c, { sex: 'm', age: [34, 72] }, { not: [b.who, ...b.works.flatMap((x) => [x.owner, ...x.leads.map((l) => l.id)])] }); if (!owner) return;
  const x: WorksV2 = { n: ++b.n, kind, name: rng.pick(WORKS[kind].names).replace('{last}', owner.last), owner: owner.id, nature: rng.weighted(Object.keys(OWNERS), (k) => ({ proud: 3, careful: 3, poor: 2.4, backed: 1.4 })[k] ?? 1)!, leads: [], sore: rng.int(24, 52), terms: [], hood: owner.hood, strikes: 0 };
  for (let i = 0; i < 6; i++) { const l = lead(c, x, b); if (l) x.leads.push(l); } if (x.leads.length < 4) return; b.works.push(x); if (b.works.length > 9) b.works.splice(b.works.findIndex((q) => q.shut) >= 0 ? b.works.findIndex((q) => q.shut) : 0, 1); return x;
}
export const at = (b: HallV2, n: number) => b.works.find((x) => x.n === n && !x.shut);
const it = (z: Z) => HALL.of(z.w)!, can = (z: Z) => (!HALL.holds(z.w) ? '' : undefined), here = (z: Z, n: number) => can(z) ?? (at(it(z), n) ? undefined : '');
acts('ha', {
  talk: { label: 'Stand at the gate when they come out', hint: 'With your collar up. Two or three of them will stop.', hours: 2, tip: 'It makes them angrier about whatever it is, and it gives the ones that the others listen to a bit more nerve. If nobody\'s angry, nobody will come out when you ask them to.', can: (z, n) => here(z, n) ?? (z.w.day - (it(z).had[`gate:${n}`] ?? -99) < 24 ? 'You were there this month. The man on the gate knows your hat.' : undefined), run: (z, n) => { const x = at(it(z), n)!, up = 7 + skill(z.me, 'presence') * 0.6; it(z).had[`gate:${n}`] = z.w.day; x.sore = lim(x.sore + up); for (const l of x.leads) l.nerve = lim(l.nerve + 3); HALL.talk(z.w, 0.6); const l = z.rng.pick(x.leads), p = P(z.w, l.id)!; return say(p, `{name} stopped. "${WORKS[x.kind].sore}" {He} said it as if you mightn't know. {He} looked behind {him}, and took one of the papers, and put it inside {his} shoe.`); } },
  look: { label: 'Find out about the owner', hint: 'Buy somebody from the office a drink.', price: (z) => era(z.w, 5), hours: 2, tip: 'What kind of person he is tells you how long he\'d last, and whether he means what he says. It\'s worth more than another month\'s soup.', can: (z, n) => here(z, n) ?? (at(it(z), n)!.strikes ? 'You know what he\'s like.' : undefined), run: (z, n) => { const x = at(it(z), n)!; x.strikes = Math.max(1, x.strikes); return `It took two drinks, and a look round first. "${OWNERS[x.nature].line}"`; } },
  strike: { label: 'Bring them out', hint: (z, n) => { const x = at(it(z), n)!; return `${heads(x)} people, and there's ${weeksOf(it(z).tin / Math.max(1, soup(z.w, x)))} of soup in the tin.`; }, hours: 2, hard: true, tip: 'You choose what you\'re asking for. Then it goes a week at a time, and the clock waits for you. You can stop on any Friday and take whatever\'s been offered.', can: (z, n) => here(z, n) ?? (at(it(z), n)!.sore < 40 ? 'Not enough of them are angry. They\'d come out on Monday, and be back in by Wednesday.' : it(z).tin < soup(z.w, at(it(z), n)!) ? 'There isn\'t a week\'s soup in the tin.' : z.w.day - (it(z).had[`out:${n}`] ?? -999) < 480 ? 'They\'ve only just gone back.' : undefined), subs: (z, n) => Object.entries(TERMS).filter(([k]) => !at(it(z), n)!.terms.includes(k)).map(([key, t]) => ({ key, label: t.label, hint: t.hint })), run: (z, n, a) => { openStrike(z.c, it(z), at(it(z), n)!, a); return ''; } },
  stamps: { label: 'Go round for the dues', hint: 'With a book of stamps and a pencil.', hours: 3, tip: 'It fills the tin. It fills it faster if you\'ve signed more places, and if people think well of you.', can: (z) => can(z) ?? (HALL.since(z.w, 'stamps') < 27 ? 'They\'ve paid you for this month.' : undefined), run: (z) => { const b = it(z), n = era(z.w, 22) * (1 + b.name / 45) + dues(z.w, b) * 0.6; b.tin += n; HALL.mark(z.w, 'stamps'); side(z.w, 'street', 1); return `It came to ${$(n)}, and most of that was in cents. One of them gave you an egg, and you wrote it down as an egg.`; } },
  sing: { label: 'Hold a supper in the hall', hint: 'Everybody brings something. Nobody makes a speech.', price: (z) => era(z.w, 8), hours: 3, tip: 'Somebody who has eaten with the others finds it harder to walk past them. Everybody\'s nerve goes up.', can: (z) => can(z) ?? (HALL.since(z.w, 'sing') < 75 ? 'They haven\'t given you back the plates yet.' : undefined), run: (z) => { const b = it(z); HALL.mark(z.w, 'sing'); for (const x of b.works) for (const l of x.leads) l.nerve = lim(l.nerve + 9); HALL.talk(z.w, 1.5); return pickBy(['There were eleven kinds of potato. An old man sang something in a language that nobody else in the room could speak, and they all knew what it was about.', 'The barber came up to complain about the noise, and stayed until two.'], z.w.day); } },
});
