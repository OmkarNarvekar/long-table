// What goes wrong with money, on the block and in the life: the rent, the shylock, a job lost, a shop with a brick through its
// window, a man who wants him dead, an election he is losing, an envelope he cannot fill. The landlord, the lender and the man
// with the grudge are all people the city already has.
import type { Person, Venue } from '../types';
import { age, closeKin, feel, hatred, has, he, him, his, isAlive, kinLabel, P, remember, skill } from '../world';
import { reconcile } from '../acts';
import { addHeat } from '../law';
import { addHeat as hoodHeat, moveSentiment } from '../street';
import { rankValue } from '../outfits';
import { SHOP_KINDS } from '../proprietors';
import { He, His } from '../text';
import { booked, CITY, civilian, CLERGY, free, friendIn, houseMoney, inLife, isYou, landlordOf, lenderOn, mister, money, moveOut, oddsOf, onWhen, ourHouse, overHisHead, pick, placeOf, POLICE, price, theirs, Theirs, titled, tradeAt, turfOf, Yours, type KindDef, type Z } from './kit';

const nmOf = (p: Person) => `${p.first} ${p.last}`;
const shut = (z: Z, v: Venue | undefined) => !!v?.closedUntil && v.closedUntil > z.w.day;

// ---------------------------------------------------------------- the rent

const RENTS: ((z: Z) => string)[] = [
  (z) => `They are two months behind on the rent. ${mister(z.other!)}, who owns the building, sent a man to measure the front room while they were eating in it.`,
  (z) => `${mister(z.other!)} has put the rent up nine dollars and painted the stairs, and says the nine dollars is for the stairs. They were painted brown, over the wet.`,
  (z) => `There is a paper on the door from ${mister(z.other!)}. ${He(z.who)} has brought it with ${him(z.who)}, folded small, because ${he(z.who)} did not want the children to read it, and they have read it.`,
];
const rent: KindDef = {
  key: 'rent', days: [14, 28],
  title: () => 'Two months behind on the rent',
  topic: () => 'the rent',
  line: (z) => [`${He(z.who)} is two months behind on the rent, and ${mister(z.other!)} wants the family out ${onWhen(z.w, z.t.due)}.`],
  ask: (z) => [
    `${pick(RENTS, z.t.v)(z)} They have to be out ${onWhen(z.w, z.t.due)}.`,
    `${pick(RENTS, z.t.v + 1)(z)} The furniture goes on the sidewalk ${onWhen(z.w, z.t.due)}. ${z.other!.first} ${z.other!.last} has already let the flat to somebody with a piano.`,
  ],
  find: (c, p) => {
    const { w, rng } = c;
    if (!civilian(w, p) || p.role === 'landlord' || CLERGY.has(p.role) || CITY.has(p.role) || p.houseId === w.player.houseId) return undefined;
    if (houseMoney(w, p) > price(w, 220) || w.venues.some((v) => v.proprietor === p.id)) return undefined;
    const l = landlordOf(w, p.hood);
    return l && l.houseId !== p.houseId && free(w, l) ? { other: l.id, cost: price(w, 110), v: rng.int(0, RENTS.length - 1) } : undefined;
  },
  over: (z) => !free(z.w, z.other) || z.who.hood !== z.other!.hood,
  pays: 'pay',
  ways: [
    {
      key: 'landlord', size: 'small',
      can: (z, h) => h.id === z.other?.id,
      label: () => '"Forget the two months. Pay me when you can."',
      hint: () => 'It is your own money you are forgiving.',
      able: () => 'could forgive the two months, being the landlord',
      what: () => 'forgave him two months of rent',
      good: () => undefined,
      told: (z) => [`${z.who.first} stood there waiting for the other half of the sentence. There was no other half.`],
    },
    {
      key: 'inspector', size: 'large',
      can: (z, h) => CITY.has(h.role) || (inLife(h) && !!friendIn(z.w, h, ['ward', 'council', 'mayor'], z.who.hood)),
      label: () => '"That building has never passed an inspection. Let us give it one."',
      hint: (z, h) => { const f = friendIn(z.w, h, ['ward', 'council', 'mayor'], z.who.hood); return `${f && !f.self ? `${titled(f)} lends you the inspector. ` : ''}${z.other!.last} pays attention to paper.`; },
      able: (z) => `can send the building inspector round to see ${mister(z.other!)}`,
      odds: () => 0.92,
      what: (z) => `sent the building inspector to see his landlord, ${nmOf(z.other!)}`,
      good: (c, z, h) => { remember(c.w, z.other!.id, h.id, { kind: 'slight', act: 'insulted', w: 6 }); },
      bad: () => false,
      told: (z) => [`The inspector found eleven things wrong with the building in the first hour and said he could come back. ${mister(z.other!)} asked what would help. The two months have been forgotten, and the stairs are being done again, properly.`],
      missed: (z) => [`The inspector turned out to be ${mister(z.other!)}'s tenant, on the good floor. He found everything in order.`],
    },
    {
      key: 'lean', size: 'large', stat: 'nerve',
      can: (z, h) => inLife(h),
      label: (z) => `"I will go and see ${mister(z.other!)}."`,
      hint: (z, h) => `Nerve ${skill(h, 'nerve')}. He may find the two months in another ledger. He may know a policeman.`,
      able: (z) => `can go and talk to ${mister(z.other!)}`,
      odds: (z, h) => oddsOf(h, 'nerve', 0.6),
      what: (z) => `had his landlord, ${nmOf(z.other!)}, forget two months of rent`,
      good: (c, z, h) => { remember(c.w, z.other!.id, h.id, { kind: 'dread', act: 'threatened', w: 12 }); h.rep.menace = Math.min(100, h.rep.menace + 1); },
      bad: (c, z, h) => { hoodHeat(c.w, z.who.hood, 4); addHeat(h, 3); remember(c.w, z.other!.id, h.id, { kind: 'slight', act: 'insulted', w: 8 }); return false; },
      told: (z) => [
        `${nmOf(z.other!)} keeps an office over a fish shop. The two months turned up in another ledger, paid, and ${he(z.other!)} thanked you for bringing it to ${his(z.other!)} attention, and gave you a cigar for the road.`,
        `You asked ${nmOf(z.other!)} how many windows there were in the building. That was the whole conversation. ${His(z.other!)} rent collector now takes his hat off on the stairs.`,
      ],
      missed: (z) => [`${nmOf(z.other!)} plays cards with the desk sergeant. You heard about it from the desk sergeant. The family is still out ${onWhen(z.w, z.t.due)}.`],
    },
    {
      key: 'pay', size: 'small', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"Pay ${him(z.other!)}. And tell ${him(z.other!)} who it came from." (${money(z.t.cost)})`,
      hint: () => 'Two months, and a week over.',
      able: () => 'will pay the back rent',
      what: () => 'paid his back rent',
      good: () => undefined,
      told: (z) => [`${z.who.first} counted it out on ${mister(z.other!)}'s desk and told ${him(z.other!)} whose it was. The hot water came back on that night. For five weeks it had been the boiler.`],
    },
  ],
  worse: (c, z) => { const to = moveOut(c.w, z.who); return `${nmOf(z.other!)} put ${nmOf(z.who)} and the family on the sidewalk, with the beds.${to ? ` They have gone to ${to}, with what fitted on one cart.` : ''}`; },
};

// ---------------------------------------------------------------- the shylock

const debtOf = (z: Z) => z.who.secrets.find((s) => s.kind === 'debt' && s.about === z.other?.id);
const clearDebt = (z: Z) => { z.who.secrets = z.who.secrets.filter((s) => !(s.kind === 'debt' && s.about === z.other?.id)); };
const LOANS: ((z: Z) => string)[] = [
  (z) => { const b = Math.round(z.t.cost / 2 / 5) * 5; return `${He(z.who)} borrowed ${money(b)} from ${nmOf(z.other!)}, has paid back ${money(b + 60)}, and owes ${money(z.t.cost)}. ${He(z.who)} has gone over it with a pencil and it comes out the same each time.`; },
  (z) => `${nmOf(z.other!)}'s man comes on Fridays. Last Friday he broke the front window and then asked for the ${money(z.t.cost)} again, with the glass still in his hair.`,
  (z) => (has(z.who, 'gambler') ? `There was a horse, and then there was another horse to pay for the first one. ${He(z.who)} owes ${nmOf(z.other!)} ${money(z.t.cost)}, and it grows on Sundays too.` : `${He(z.who)} signed a paper for somebody at work, and somebody at work has gone to Cleveland. ${nmOf(z.other!)} would like his ${money(z.t.cost)} from the one who is still here.`),
];
const shylock: KindDef = {
  key: 'shylock', days: [16, 30],
  title: (z) => `Owes ${nmOf(z.other!)} ${money(z.t.cost)}`,
  topic: () => 'a shylock',
  line: (z) => [`${He(z.who)} owes ${nmOf(z.other!)} ${money(z.t.cost)}, and it goes up every Friday.`],
  ask: (z) => [pick(LOANS, z.t.v)(z), `${pick(LOANS, z.t.v)(z)} ${isAlive(P(z.w, z.who.spouse)) ? `${His(z.who)} ${z.who.sex === 'm' ? 'wife' : 'husband'} does not know.` : `${He(z.who)} has told nobody else.`}`],
  find: (c, p) => {
    const { w, rng } = c;
    if (CLERGY.has(p.role) || p.houseId === w.player.houseId || p.rank === 'boss' || p.role === 'landlord') return undefined;
    const s = p.secrets.find((x) => x.kind === 'debt' && x.about !== undefined && free(w, P(w, x.about)) && x.about !== w.player.charId);
    if (s && w.day - s.day > 200) return undefined;
    const l = s ? P(w, s.about) : lenderOn(w, p.hood, p.id + Math.floor(w.day / 90), p);
    if (!l || l.id === p.id || l.houseId === p.houseId) return undefined;
    if (!s && !has(p, 'gambler') && !has(p, 'spendthrift') && houseMoney(w, p) > price(w, 260)) return undefined;
    return { other: l.id, cost: price(w, inLife(p) || CITY.has(p.role) || POLICE.has(p.role) ? rng.int(8, 18) * 50 : rng.int(4, 9) * 50), v: rng.int(0, LOANS.length - 1) };
  },
  start: (c, z) => { if (!debtOf(z)) z.who.secrets.push({ id: c.w.nextId++, kind: 'debt', about: z.other!.id, day: c.w.day, severity: 2, knownBy: [z.other!.id] }); },
  over: (z) => !isAlive(z.other) || !debtOf(z),
  pays: 'pay',
  ways: [
    {
      key: 'lender', size: 'large',
      can: (z, h) => h.id === z.other?.id,
      label: () => '"Give me the paper back. We are square."',
      hint: () => 'It is your own money, and you have had most of it already.',
      able: () => 'could tear the paper up tomorrow',
      what: () => 'tore up his marker',
      good: (c, z) => clearDebt(z),
      told: (z) => [`You tore it across and then across again and gave ${z.who.first} the pieces. ${He(z.who)} checked that it was the right paper.`],
    },
    {
      key: 'word', size: 'large',
      can: (z, h) => inLife(h) && z.other !== undefined && h.id !== z.other.id && h.outfitId === z.other.outfitId && rankValue(h.rank) > rankValue(z.other.rank) && h.rank !== 'associate',
      label: (z) => `"${nmOf(z.other!)} works for me, when you come down to it."`,
      hint: (z) => `He lets it go because you say so. ${z.other!.first} will remember what it cost him.`,
      able: (z) => `can tell ${nmOf(z.other!)} to let it go`,
      odds: () => 0.95,
      what: (z) => `had ${nmOf(z.other!)} let him off the money`,
      good: (c, z, h) => { clearDebt(z); remember(c.w, z.other!.id, h.id, { kind: 'slight', act: 'overruled', w: 5 }); },
      bad: () => false,
      told: (z) => [`${nmOf(z.other!)} said of course, of course, and you could see him doing the sum while he said it. The Friday man goes to other doors now.`],
      missed: (z) => [`${nmOf(z.other!)} says he has already passed the paper on to somebody over his head and yours. It may even be true.`],
    },
    {
      key: 'blood', size: 'large', stat: 'presence',
      can: (z, h) => z.other !== undefined && h.id !== z.other.id && closeKin(z.w, h).some((k) => k.id === z.other!.id) && !(inLife(h) && h.rank !== 'associate' && h.outfitId === z.other.outfitId && rankValue(h.rank) > rankValue(z.other.rank)),
      label: (z, h) => `"He is my ${kinLabel(z.w, h, z.other!) ?? 'family'}. Let me talk to him."`,
      hint: (z, h) => `Presence ${skill(h, 'presence')}. ${z.other!.first} does not talk about money with the family. He may make an exception, once.`,
      able: (z) => `can talk to ${nmOf(z.other!)}, who is family`,
      odds: (z, h) => oddsOf(h, 'presence', 0.42) + feel(z.w, z.other!.id, h.id).affection / 250,
      what: (z) => `had ${nmOf(z.other!)} let him off the money`,
      good: (_c, z) => clearDebt(z),
      bad: () => false,
      told: (z) => [`${nmOf(z.other!)} went on eating while you talked. Then he took a paper out of his jacket, put it under the wet bottle, and let the ink run. He says that was your birthday present.`],
      missed: (z) => [`${nmOf(z.other!)} asked you whose bread you thought you were eating. He asked it nicely, and passed you the bread.`],
    },
    {
      key: 'nerve', size: 'large', stat: 'nerve',
      can: (z, h) => inLife(h) && z.other !== undefined && h.outfitId !== z.other.outfitId && !closeKin(z.w, h).some((k) => k.id === z.other!.id),
      label: (z) => `"I will go and see ${nmOf(z.other!)}."`,
      hint: (z, h) => `Nerve ${skill(h, 'nerve')}. He is ${z.w.outfits[z.other!.outfitId ?? -1]?.name ?? 'somebody else'}'s man, and they may not care for the visit.`,
      able: (z) => `will go and see ${nmOf(z.other!)} about it`,
      odds: (z, h) => oddsOf(h, 'nerve', 0.5) + (h.standing - z.other!.standing) / 250,
      what: (z) => `called ${nmOf(z.other!)} off him`,
      good: (c, z, h) => { clearDebt(z); h.rep.menace = Math.min(100, h.rep.menace + 1); remember(c.w, z.other!.id, h.id, { kind: 'slight', act: 'insulted', w: 8 }); },
      bad: (c, z, h) => { z.t.cost = Math.round((z.t.cost * 1.25) / 5) * 5; remember(c.w, z.other!.id, h.id, { kind: 'slight', act: 'insulted', w: 12 }); const o = z.w.outfits[z.other!.outfitId ?? -1]; if (o && h.outfitId !== null) (o.grudges ??= {})[h.outfitId] = (o.grudges[h.outfitId] ?? 0) + 2; return false; },
      told: (z) => [`You found ${nmOf(z.other!)} in a diner and sat down across from him without being asked and ordered the pie. You talked about the pie. Nobody has come on a Friday since.`],
      missed: (z) => [`${nmOf(z.other!)} heard you out, finished his eggs, and went to tell his capo about you. The man came on Thursday instead of Friday, and the figure is ${money(z.t.cost)} now.`],
    },
    {
      key: 'pay', size: 'large', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"I will buy the paper from him. Then you owe me, and I am patient." (${money(z.t.cost)})`,
      hint: () => 'All of it, in one go, so it cannot grow back.',
      able: (z) => `will pay ${nmOf(z.other!)} off`,
      what: (z) => `paid off ${nmOf(z.other!)} for him`,
      good: (c, z) => { clearDebt(z); if (isAlive(z.other)) z.other.wealth += Math.round(z.t.cost * 0.8); },
      told: (z) => [`${nmOf(z.other!)} counted it twice, licked his thumb, and tore the page out for you. He asked whether you were in the market yourself.`],
    },
  ],
  worse: (c, z) => {
    z.who.health = Math.max(12, z.who.health - c.rng.int(12, 24));
    const s = debtOf(z); if (s) s.severity = 3;
    remember(c.w, z.who.id, z.other!.id, { kind: 'dread', act: 'threatened', w: 20 });
    return `Somebody shut ${nmOf(z.who)}'s hand in the door of a van. ${He(z.who)} told the hospital it was the wind. ${nmOf(z.other!)} still has the paper.`;
  },
};

// ---------------------------------------------------------------- out of work

const LAID: Record<string, (z: Z) => string> = {
  dockworker: (z) => `The hiring boss at the piers has looked straight past ${him(z.about)} every morning for five weeks`,
  clerk: (z) => `The insurance office let ${him(z.about)} go on a Friday, with the week's pay in an envelope that had somebody else's name crossed out on it`,
  seamstress: (z) => `The shop on Garnet Street bought a machine that does what ${he(z.about)} does, and it does not stop for lunch`,
  baker: (z) => `The ovens where ${he(z.about)} worked went over to a man who has four sons`,
  teacher: (z) => `The school board has cut the lower grades from four rooms to three, and ${his(z.about)} room was the fourth`,
  shopkeeper: (z) => `The store where ${he(z.about)} stood behind the counter for years has paper over the windows`,
};
const laid = (z: Z): string => (LAID[z.t.was ?? ''] ?? LAID.clerk)(z);
const TAKEN = new Set(Object.keys(LAID));
const work: KindDef = {
  key: 'work', days: [40, 75],
  title: (z) => (z.self ? 'Out of work' : `${z.about.first} is out of work`),
  topic: (z) => (z.self ? 'work' : `work for ${theirs(z)}`),
  line: (z) => [`${z.self ? He(z.who) : Theirs(z)} is out of work. ${laid(z)}.`],
  ask: (z) => [
    `${z.self ? '' : `It is ${theirs(z)}. `}${laid(z)}. ${He(z.about)} has been getting up at five anyway and going out with ${his(z.about)} lunch, so the neighbours will not know. They know.`,
    `${z.self ? He(z.who) : Theirs(z)} has no work. ${laid(z)}. ${He(z.about)} is ${age(z.w, z.about)} and strong, and ${he(z.who)} would like somebody to say so to somebody.`,
  ],
  home: (z) => [`${Yours(z)} has no work. ${laid(z)}. ${He(z.about)} still goes out at five every morning with ${his(z.about)} lunch in a bag, and somebody from the block saw ${him(z.about)} eating it in the ferry terminal.`,
    `The flat has never been so well mended. ${Yours(z)} has been out of work for five weeks, and has done all the hinges, and is starting on the clock. ${laid(z)}.`],
  find: (c, p) => {
    const { w, rng } = c;
    const mine = p.houseId === w.player.houseId;
    const near = [p, ...closeKin(w, p).filter((k) => isAlive(k) && (k.houseId === p.houseId) && k.hood === p.hood && age(w, k) >= 17)]
      .filter((k) => k.id !== w.player.charId && (k.sex === 'm' || !isAlive(w.people[k.spouse ?? -1])) && TAKEN.has(k.role) && k.outfitId === null && free(w, k) && !k.career && !k.legit && age(w, k) <= 58 && !w.venues.some((v) => v.proprietor === k.id) && !(w.seats ?? []).some((s) => s.holder === k.id));
    if (!near.length || (!mine && houseMoney(w, p) > price(w, 500))) return undefined;
    const k = rng.pick(near);
    return { about: k.id === p.id ? undefined : k.id, cost: price(w, 90), was: k.role };
  },
  start: (c, z) => { z.about.role = 'idle'; },
  over: (z) => !isAlive(z.about) || z.about.role !== 'idle',
  ways: [
    {
      key: 'card', size: 'large',
      can: (z, h) => z.about.sex === 'm' && age(z.w, z.about) <= 50 && (h.role === 'unionman' || (inLife(h) && !!friendIn(z.w, h, ['union']))),
      label: () => '"There is a union card. It has a dead man\'s name on it, but that can be fixed."',
      hint: (z, h) => { const f = friendIn(z.w, h, ['union']); return `${f && !f.self ? `${titled(f)} signs it. ` : ''}Work every morning, and dues.`; },
      able: (z) => `can get ${z.self ? him(z.who) : z.about.first} a union card`,
      what: (z) => `got ${booked(z)} a union card`,
      good: (c, z) => hire(z, 'dockworker', 60),
      told: (z) => [`${z.about.first} was called out at six on Monday, by name, and did not answer at first, because it was still the other fellow's name. ${ourHouse(z) ? `${He(z.about)} came home with splinters and showed them to everybody.` : `${z.who.first} sent a cake to the club, and a boy to say that it was not for the whole club.`}`],
    },
    {
      key: 'cityjob', size: 'large',
      can: (z, h) => CITY.has(h.role) || (inLife(h) && !!friendIn(z.w, h, ['ward', 'council', 'mayor'], z.about.hood)),
      label: () => '"The city needs somebody to look at water meters. The city always does."',
      hint: (z, h) => { const f = friendIn(z.w, h, ['ward', 'council', 'mayor'], z.about.hood); return `${f && !f.self ? `${titled(f)} has a list. ` : ''}A desk, a pension, and nobody checks the meters.`; },
      able: (z) => `can get ${z.self ? him(z.who) : z.about.first} a job with the city`,
      what: (z) => `got ${booked(z)} a job with the city`,
      good: (c, z) => hire(z, 'clerk', 70),
      told: (z) => [`${z.about.first} has a badge, a cap and a district to walk. ${He(z.about)} wears the cap to church.`],
    },
    {
      key: 'place', size: 'small',
      can: (z, h) => (placeOf(z.w, h, z.about.hood) ? true : inLife(h) && h.rank === 'associate' ? 'you run no place of your own yet' : false),
      label: (z, h) => `"${placeOf(z.w, h, z.about.hood)?.name ?? 'The place'}, on Monday, at seven. In a clean shirt."`,
      hint: () => 'One more on the payroll. They watch the door for nothing, out of gratitude.',
      able: (z, h) => `can give ${z.self ? him(z.who) : z.about.first} a start at ${placeOf(z.w, h, z.about.hood)?.name ?? 'the place'}`,
      what: (z, h) => `gave ${booked(z)} work at ${placeOf(z.w, h, z.about.hood)?.name ?? 'the place'}`,
      good: (c, z, h) => { const v = placeOf(c.w, h, z.about.hood); hire(z, v ? tradeAt(v) : 'clerk', 50); if (v) v.guardUntil = Math.max(v.guardUntil ?? 0, c.w.day + 60); },
      told: (z, h) => [`${z.about.first} was outside ${placeOf(z.w, h, z.about.hood)?.name ?? 'the place'} at half past six on Monday in a shirt with the creases still in it. By Wednesday ${he(z.about)} was telling the others how it ought to be done.`],
    },
    {
      key: 'tide', size: 'small', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"Take this, until something turns up." (${money(z.t.cost)})`,
      hint: () => 'It buys groceries. Most men find a job if they can eat while they look.',
      able: () => 'will lend something to live on until there is work',
      odds: () => 0.72,
      what: () => 'kept the table going when there was no work',
      tried: () => 'kept the table going when there was no work',
      good: (c, z) => { hire(z, z.t.was ?? 'clerk', z.t.cost); },
      bad: () => true,
      told: (z) => [`It lasted until ${z.about.first} got taken on again. The first thing out of the first pay was a box of pastry${ourHouse(z) ? ' for the whole table. There was none left by the time it got to you.' : ' with your name on the string.'}`],
      missed: (z) => [`It lasted seven weeks, with a lot of beans. ${z.about.first} still has no work. ${ourHouse(z) ? `${He(z.about)} has started mending things that were not broken.` : `${z.who.first} owes you, and tells you so whenever you meet.`}`],
    },
  ],
  worse: (c, z) => {
    const a = z.about, o = turfOf(c.w, a.hood);
    if (o && a.sex === 'm' && age(c.w, a) <= 30 && c.rng.chance(0.4)) { a.role = 'runner'; return `${nmOf(a)} has found something. ${He(a)} carries an envelope from one candy store to another for ${o.name}, twice a day, and does not say what is in it.`; }
    a.role = a.sex === 'm' ? 'dockworker' : 'seamstress';
    return `${nmOf(a)} took what there was, at half of what ${he(a)} used to make.`;
  },
};
function hire(z: Z, role: string, pay: number) { z.about.role = role; z.about.wealth = Math.max(0, z.about.wealth) + pay; }

// ---------------------------------------------------------------- the shop

const place = (z: Z) => z.venue!.name;
const SHOP: Record<number, { line: (z: Z) => string; ask: (z: Z) => string }> = {
  0: { line: (z) => `Somebody has put a brick through the window of ${place(z)} three Saturdays running.`, ask: (z) => `Boys from another street have been putting a brick through the window of ${place(z)} every Saturday. They come back on Monday to buy gum. The glazier has begun to wave.` },
  1: { line: (z) => `The inspector has written ${place(z)} up for the drains, the ceiling and a cat.`, ask: (z) => `The inspector came to ${place(z)} and wrote up the drains, the ceiling and the cat. ${He(z.who)} says there is no cat. The inspector says he saw a cat, and that ${money(z.t.cost)} would help him forget its face, and that otherwise there will be a padlock.` },
  2: { line: (z) => `There is a police padlock on ${place(z)}.`, ask: (z) => `There is a police padlock on ${place(z)} for something that was going on in the back. The front is what the family lives on. The milk is still in there.` },
  4: { line: (z) => `A man with a handkerchief over his face has robbed ${place(z)} twice this month.`, ask: (z) => `A man with a handkerchief over his face has been into ${place(z)} twice this month with a pistol. The second time he said good evening. ${He(z.who)} thinks ${he(z.who)} knows the shoes.` },
  5: { line: (z) => `The delivery truck has stopped coming to ${place(z)}, because somebody across the street pays it not to.`, ask: (z) => `The delivery truck goes past ${place(z)} now and does not stop. A man across the street pays the driver to keep going. The driver waves. ${He(z.who)} has one shelf of tins left, and has spread them out.` },
  3: { line: (z) => `The envelope on ${place(z)} has gone up twice, and the takings have not.`, ask: (z) => `${turfName(z)} has put the envelope on ${place(z)} up twice since the holidays. ${He(z.who)} pays it. ${He(z.who)} has stopped paying the coal man so that ${he(z.who)} can pay it.` },
};
const turfName = (z: Z) => { const o = z.w.outfits[z.venue?.owner ?? -1]; return o ? o.name.replace(/^the /, 'The ') : 'Somebody'; };
/** What can go wrong with any shop: a brick, an inspector, a robber, a truck that does not stop. The other two need a reason. */
export const ANY_SHOP = [1, 0, 5, 4];
const reopen = (z: Z) => { const v = z.venue!; v.closedUntil = undefined; v.boostUntil = Math.max(v.boostUntil ?? 0, z.w.day + 60); };
const shop: KindDef = {
  key: 'shop', days: [16, 30],
  title: (z) => [`Bricks through the window of ${place(z)}`, `The inspector and ${place(z)}`, `A padlock on ${place(z)}`, `The envelope on ${place(z)}`, `Two robberies at ${place(z)}`, `No deliveries at ${place(z)}`][z.t.v] ?? place(z),
  topic: place,
  line: (z) => [(SHOP[z.t.v] ?? SHOP[0]).line(z)],
  ask: (z) => [(SHOP[z.t.v] ?? SHOP[0]).ask(z)],
  find: (c, p) => {
    const { w, rng } = c;
    const v = w.venues.find((x) => x.proprietor === p.id && SHOP_KINDS.has(x.kind));
    if (!v) return undefined;
    if (v.closedUntil && v.closedUntil > w.day + 20) return { venue: v.id, cost: price(w, 200), v: 2 };
    if (v.pace === 'squeeze' && v.owner !== undefined) return { venue: v.id, cost: price(w, 120), v: 3 };
    return { venue: v.id, cost: price(w, 120), v: rng.pick(ANY_SHOP) };
  },
  over: (z) => !z.venue || z.venue.proprietor !== z.who.id || (z.t.v === 2 && !shut(z, z.venue)) || (z.t.v === 3 && z.venue.pace !== 'squeeze'),
  ways: [
    {
      key: 'ease', size: 'large',
      can: (z, h) => z.t.v === 3 && inLife(h) && h.outfitId === z.venue?.owner && ['boss', 'underboss', 'capo'].includes(h.rank),
      label: () => '"Tell the boy who comes on Fridays that I said it is what it was."',
      hint: () => 'The place pays less, and lasts longer.',
      able: (z) => `can bring the envelope on ${place(z)} back down`,
      what: (z) => `brought the envelope on ${place(z)} back down`,
      good: (c, z) => { z.venue!.pace = undefined; if (z.venue!.owner !== undefined) moveSentiment(c.w, z.venue!.hood, z.venue!.owner, 3, 0); },
      told: (z) => [`The boy came on Friday and gave half of it back across the counter, and said there had been a mistake in the arithmetic. ${z.who.first} looked at it as though it might be marked.`],
    },
    {
      key: 'padlock', size: 'large',
      can: (z, h) => (z.t.v !== 2 ? false : POLICE.has(h.role) || !!friendIn(z.w, h, ['captain', 'commissioner', 'vice'], z.venue?.hood) ? true : overHisHead(z.w, h, ['captain'], z.venue?.hood) ? 'the captain takes calls from your capo, not from you' : false),
      label: () => '"A padlock is only a padlock. Somebody has the key."',
      hint: (z, h) => { const f = friendIn(z.w, h, ['captain', 'commissioner', 'vice'], z.venue?.hood); return `${f && !f.self ? `${titled(f)} has it. ` : ''}Open again by the end of the week.`; },
      able: (z) => `can have the padlock off ${place(z)} by the end of the week`,
      odds: () => 0.93,
      what: (z) => `had the padlock taken off ${place(z)}`,
      good: (c, z) => reopen(z),
      bad: () => false,
      told: (z) => [`A patrolman came with the key on Thursday and said he had the wrong address the first time. ${place(z)} was open by noon, with the milk poured down the drain and the door propped wide for the smell.`],
      missed: (z) => [`The padlock is the Commissioner's idea, and nobody at the precinct wants to be the one who touches it.`],
    },
    {
      key: 'doorway', size: 'small',
      can: (z, h) => (z.t.v === 0 || z.t.v === 4) && inLife(h),
      label: () => '"One of ours will stand in the door for a week. He likes apples."',
      hint: (z) => (z.t.v === 0 ? 'It costs you nothing. Boys can count.' : 'It costs you nothing. He will not have to show anybody anything.'),
      able: (z) => `can have somebody stand in the doorway of ${place(z)}`,
      what: (z) => `put a man in the doorway of ${place(z)}`,
      good: (c, z, h) => { z.venue!.guardUntil = c.w.day + 30; if (h.outfitId !== null) moveSentiment(c.w, z.venue!.hood, h.outfitId, 1.5, 0.5); },
      told: (z) => [z.t.v === 4
        ? `He sat by the stove in ${place(z)} for a week with his coat open. On the Thursday a man came in with a handkerchief over his face, looked round, blew his nose with it, and bought matches.`
        : `He leaned on the doorframe of ${place(z)} for a week and ate an apple every morning, slowly, with a knife. The boys have found another street. ${z.who.first} has told him there are always apples.`],
    },
    {
      key: 'truck', size: 'small', stat: 'nerve',
      can: (z, h) => z.t.v === 5 && (h.role === 'unionman' || inLife(h)),
      label: (z, h) => (h.role === 'unionman' ? '"The drivers are ours. It will stop."' : '"It will stop. I will be standing in the road."'),
      hint: (_z, h) => (h.role === 'unionman' ? 'A word at the hall.' : `Nerve ${skill(h, 'nerve')}. The driver is a big man, and he has been paid.`),
      able: (z) => `can get the truck to stop at ${place(z)} again`,
      odds: (_z, h) => (h.role === 'unionman' ? 0.95 : oddsOf(h, 'nerve', 0.76, 0.025)),
      what: (z) => `got the delivery truck to stop at ${place(z)} again`,
      good: (c, z, h) => { z.venue!.boostUntil = Math.max(z.venue!.boostUntil ?? 0, c.w.day + 45); if (h.outfitId !== null) moveSentiment(c.w, z.venue!.hood, h.outfitId, 1, 0.5); },
      bad: () => false,
      told: (z) => [`You stood in the road with your hands in your pockets until the truck stopped. The driver said he had been meaning to. ${place(z)} had three deliveries on the Thursday, and nowhere to put them.`],
      missed: (z) => [`You stood in the road. The driver went round you, and waved. ${z.who.first} was watching from the window, and moved a tin.`],
    },
    {
      key: 'word', size: 'large',
      can: (z, h) => (z.t.v !== 1 && z.t.v !== 2 ? false : CITY.has(h.role) || (inLife(h) && !!friendIn(z.w, h, ['ward', 'council', 'mayor'], z.venue?.hood))),
      label: () => '"I know the man the inspector is afraid of."',
      hint: (z, h) => { const f = friendIn(z.w, h, ['ward', 'council', 'mayor'], z.venue?.hood); return f && !f.self ? `${titled(f)}. It never happened.` : 'It never happened.'; },
      able: (z) => `can get City Hall to leave ${place(z)} alone`,
      odds: () => 0.92,
      what: (z) => `had City Hall leave ${place(z)} alone`,
      good: (c, z) => reopen(z),
      bad: () => false,
      told: (z) => [`The inspector came back on his own time, with his hat off, and bought something. ${z.t.v === 1 ? 'He has decided there was never a cat.' : 'The paper on the door has gone.'}`],
      missed: () => ['It is an election year for somebody, and somebody wants to be seen being strict.'],
    },
    {
      key: 'fine', size: 'small', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => (z.t.v === 1 ? `"Pay the man. Here." (${money(z.t.cost)})` : z.t.v === 4 ? `"Get a dog. A big one." (${money(z.t.cost)})` : z.t.v === 5 ? `"Pay the driver more than the other fellow does." (${money(z.t.cost)})` : z.t.v === 2 ? `"Pay the fine and get your door open." (${money(z.t.cost)})` : z.t.v === 0 ? `"Put a shutter on it. Here." (${money(z.t.cost)})` : `"Pay the coal man. Here." (${money(z.t.cost)})`),
      hint: (z) => (z.t.v === 3 ? 'It gets them through the season. The envelope stays where it is.' : z.t.v === 4 ? 'And a bell for the door, so that the dog knows.' : 'Money fixes this one.'),
      able: (z) => (z.t.v === 1 ? 'will pay the inspector' : z.t.v === 4 ? 'will pay for a dog' : z.t.v === 5 ? 'will pay the driver to stop' : z.t.v === 2 ? 'will pay the fine' : z.t.v === 0 ? 'will pay for a steel shutter' : 'will lend something until the takings pick up'),
      what: (z) => (z.t.v === 1 ? `paid the inspector to forget about ${place(z)}` : z.t.v === 4 ? `paid for the dog at ${place(z)}` : z.t.v === 5 ? `paid the driver to stop at ${place(z)} again` : z.t.v === 2 ? `paid the fine to open ${place(z)} again` : z.t.v === 0 ? `paid for the shutter on ${place(z)}` : `kept ${place(z)} open when the money ran short`),
      good: (c, z) => { if (z.t.v === 1 || z.t.v === 2) reopen(z); z.who.wealth += z.t.v === 3 ? z.t.cost : 0; },
      told: (z) => [z.t.v === 1 ? `The inspector counted it with his back to the window, tore up the page and bought a stick of gum on the way out. He asked the price of the gum.` : z.t.v === 4 ? `The dog is called Bishop and weighs more than ${z.who.first} does. Nobody has been in with a handkerchief. For the first week nobody came in at all.` : z.t.v === 5 ? `The truck stops at ${place(z)} now, and goes past the man across the street. ${z.who.first} waves.` : z.t.v === 2 ? `${place(z)} opened again on the Monday. There was a line, because everybody wanted to see what had been in the back.` : z.t.v === 0 ? `It is a good steel shutter and it makes a noise like the end of the world. The whole block now knows what time ${place(z)} closes.` : `The coal man has been paid. ${z.who.first} has stopped looking at the door on Fridays before it opens.`],
    },
  ],
  worse: (c, z) => {
    const v = z.venue!;
    if (z.t.v === 0) { z.who.wealth = Math.max(0, z.who.wealth - price(c.w, 60)); return `${place(z)} has boards over the window now. There is a sign on the boards that says it is open.`; }
    if (z.t.v === 4) { z.who.wealth = Math.max(0, z.who.wealth - price(c.w, 80)); return `The man with the handkerchief came back to ${place(z)} a third time. He took the till as well, with the drawer, and said good night.`; }
    if (z.t.v === 5) { z.who.wealth = Math.max(0, z.who.wealth - price(c.w, 60)); return `${place(z)} has tins in the window, and behind them more of the same tins.`; }
    if (z.t.v === 3) { if (v.owner !== undefined) moveSentiment(c.w, v.hood, v.owner, -3, 0.5); return `${z.who.first} ${z.who.last} paid the envelope on ${place(z)} out of the burial club money.`; }
    v.closedUntil = Math.max(v.closedUntil ?? 0, c.w.day + c.rng.int(45, 80));
    return `${place(z)} is shut, by order, and the order is glued to the glass. ${z.who.first} ${z.who.last} has gone to work in somebody else's.`;
  },
};

// ---------------------------------------------------------------- a man who wants him dead

/** Whoever has it in for him badly enough for him to have noticed. */
function hunterOf(z: { w: Z['w'] }, p: Person): Person | undefined {
  const { w } = z;
  let best: Person | undefined, bh = 46;
  for (const id of w.idx?.relsBy.get(p.id) ?? []) {
    const q = w.people[id];
    if (!free(w, q) || q.tier !== 'full' || q.houseId === p.houseId || id === w.player.charId || !(inLife(q) || q.vendetta)) continue;
    const h = hatred(w, id, p.id) + (q.vendetta?.target === p.id ? 20 : 0);
    if (h > bh) { bh = h; best = q; }
  }
  return best;
}
const hunted: KindDef = {
  key: 'hunted', days: [30, 55],
  title: (z) => `${nmOf(z.other!)} wants ${him(z.who)} dead`,
  topic: (z) => nmOf(z.other!),
  line: (z) => [`${nmOf(z.other!)} wants ${him(z.who)} dead, and ${he(z.who)} knows it.`],
  ask: (z) => [
    `${nmOf(z.other!)} wants ${him(z.who)} dead. ${He(z.who)} has changed ${his(z.who)} barber, ${his(z.who)} route and the side of the bed ${he(z.who)} sleeps on. ${He(z.who)} said all this looking at the window.`,
    `There was a car outside ${his(z.who)} building on Tuesday and the same car on Wednesday. It belongs to ${nmOf(z.other!)}. ${He(z.who)} did not come here by the front door.`,
  ],
  find: (c, p) => {
    if (p.tier !== 'full' || p.id === c.w.player.charId || p.rank === 'boss') return undefined;
    const h = hunterOf(c, p);
    return h ? { other: h.id, cost: 0 } : undefined;
  },
  over: (z) => !free(z.w, z.other) || hatred(z.w, z.other!.id, z.who.id) < 25,
  ways: [
    {
      key: 'order', size: 'life',
      can: (z, h) => inLife(h) && h.outfitId === z.other?.outfitId && h.id !== z.other?.id && rankValue(h.rank) > rankValue(z.other!.rank) && ['boss', 'underboss', 'capo'].includes(h.rank),
      label: (z) => `"${z.other!.first} does what I tell him. I am telling him."`,
      hint: (z) => `He obeys, and he hates it. ${z.other!.first} will not forget who stopped him.`,
      able: (z) => `can order ${nmOf(z.other!)} to leave it alone`,
      odds: (z) => (has(z.other!, 'vindictive') ? 0.7 : 0.88),
      what: (z) => `called ${nmOf(z.other!)} off him`,
      good: (c, z, h) => { callOff(z); ease(z, 0.55); remember(c.w, z.other!.id, h.id, { kind: 'slight', act: 'overruled', w: 9 }); },
      bad: () => false,
      told: (z) => [`${nmOf(z.other!)} said yes, and then sat there with his hands on his knees. He will keep to it while you are watching. ${z.who.first} is sleeping on ${his(z.who)} own side of the bed.`],
      missed: (z) => [`${nmOf(z.other!)} said yes too quickly, and put his hat on before you had finished.`],
    },
    {
      key: 'sitdown', size: 'large', stat: 'presence',
      can: (z, h) => (h.standing >= z.other!.standing - 4 && h.standing >= 20 && h.id !== z.other!.id ? true : inLife(h) ? `${nmOf(z.other!)} would not come to a table of yours` : false),
      label: (z) => `"I will put you and ${z.other!.first} at one table, and I will sit between you."`,
      hint: (z, h) => `Presence ${skill(h, 'presence')}. If it holds they both remember who made it. If it does not, they remember that too.`,
      able: (z) => `can sit the two of them down together`,
      odds: (z, h) => oddsOf(h, 'presence', 0.44) + (h.standing - z.other!.standing) / 160 - (has(z.other!, 'vindictive') ? 0.2 : 0),
      what: (z) => `made his peace with ${nmOf(z.other!)} for him`,
      good: (c, z, h) => { callOff(z); reconcile(c, z.who, z.other!, `at ${nmOf(h)}'s table`); },
      bad: (c, z, h) => { remember(c.w, z.other!.id, h.id, { kind: 'slight', act: 'meddled', w: 5 }); return false; },
      told: (z) => [`They came by different doors and shook hands over a dish of olives, and neither of them let go first. ${z.who.first} left before the coffee. ${z.other!.first} stayed and ate everybody's cannoli.`],
      missed: (z) => [`It lasted until the coffee. ${nmOf(z.other!)} turned his cup over on the cloth and walked out through the kitchen.`],
    },
    {
      key: 'hide', size: 'large',
      can: (z, h) => inLife(h) || CLERGY.has(h.role),
      label: () => '"There is a room over a laundry in another neighbourhood. Nobody knows about it but the laundry."',
      hint: () => 'Two months out of sight. It cools men down, or it gives them time to plan.',
      able: (z) => `can put ${him(z.who)} out of sight for two months`,
      what: (z) => `hid him for two months when ${nmOf(z.other!)} was looking for him`,
      good: (c, z) => { z.who.hiding = Math.max(z.who.hiding ?? 0, c.w.day + 60); ease(z, 0.8); },
      told: (z) => [`${z.who.first} moved in at night with one suitcase and a radio. ${He(z.who)} has learned to iron. Two men asked for ${him(z.who)} at ${his(z.who)} old address and were told Florida.`],
    },
  ],
  worse: (_c, z) => `${nmOf(z.who)} has stopped going out after dark. Nobody was found who could talk to ${nmOf(z.other!)}.`,
};
function callOff(z: Z) { for (const s of z.w.schemes) if (!s.done && s.owner === z.other!.id && s.target === z.who.id && (s.kind === 'murder' || s.kind === 'beating')) s.done = true; }
/** Time and an order take some of the heat out of it. */
function ease(z: Z, f: number) {
  const r = z.w.rels[`${z.other!.id}>${z.who.id}`];
  if (!r) return;
  for (const m of r.mems) if (m.kind === 'wound' || m.kind === 'humiliation' || m.kind === 'slight' || m.kind === 'betrayal') m.w *= f;
}

// ---------------------------------------------------------------- a man running for something

const raceOf = (z: { w: Z['w'] }, p: Person) => (z.w.elections ?? []).find((e) => e.winner === -1 && e.day > z.w.day + 4 && e.candidates.some((x) => x.id === p.id));
const office = (z: Z) => (raceOf(z, z.who)?.office ?? 'office').replace(/^The /, 'the ');
const votes = (c: { w: Z['w'] }, z: Z, h: Person, n: number) => { const e = raceOf(c, z.who); const cd = e?.candidates.find((x) => x.id === z.who.id); if (!cd) return; cd.share = Math.min(0.95, cd.share + n); if (h.outfitId !== null && !cd.backers.includes(h.outfitId)) cd.backers.push(h.outfitId); };
const campaign: KindDef = {
  key: 'campaign', days: [20, 60],
  title: (z) => `Running for ${office(z)}`,
  topic: () => 'an election',
  line: (z) => [`${He(z.who)} is running for ${office(z)}, and the other posters are bigger.`],
  ask: (z) => [
    `${He(z.who)} is running for ${office(z)}. The other side has a sound truck. ${He(z.who)} has a megaphone, and a cold.`,
    `The votes are counted ${onWhen(z.w, raceOf(z, z.who)?.day ?? z.t.due)} and ${he(z.who)} is short of money, short of streets, and four hundred short in the count that ${he(z.who)} trusts. ${He(z.who)} shook your hand twice in one minute.`,
  ],
  find: (c, p) => { const e = raceOf(c, p); return e && e.day - c.w.day < 100 ? { cost: price(c.w, 400), days: Math.max(6, e.day - c.w.day - 4) } : undefined; },
  over: (z) => !raceOf(z, z.who),
  ways: [
    {
      key: 'streets', size: 'large',
      can: (z, h) => { const o = inLife(h) && h.rank !== 'associate' && h.outfitId !== null ? z.w.outfits[h.outfitId] : undefined; const s = (z.w.seats ?? []).find((x) => x.id === raceOf(z, z.who)?.seat); return !!o && o.turf.some((t) => !s?.hoods.length || s.hoods.includes(t)); },
      label: () => '"I will bring out the avenue for you. All of it, including the ones who have moved."',
      hint: () => 'Your people knock on doors for a week. It moves more votes than money does.',
      able: () => 'can bring out the vote on the avenue',
      what: () => 'brought out the vote for him',
      good: (c, z, h) => votes(c, z, h, 0.07),
      told: (z) => [`Block captains, folding chairs, and cars for the old women. A man who died in March is down to vote twice. ${z.who.first} ${z.who.last} did not ask to see the list.`],
    },
    {
      key: 'press', size: 'large',
      can: (z, h) => ['editor', 'reporter'].includes(h.role) || (inLife(h) && !!friendIn(z.w, h, ['editor', 'columnist'])),
      label: () => '"There is a paper that will find you interesting on the last weekend."',
      hint: (z, h) => { const f = friendIn(z.w, h, ['editor', 'columnist']); return `${f && !f.self ? `${titled(f)} sets the page. ` : ''}With a photograph, and the other man on page nineteen.`; },
      able: () => 'can get a front page out of the paper',
      what: () => 'gave him the front page the week before the vote',
      good: (c, z, h) => votes(c, z, h, 0.06),
      told: (z) => [`${z.who.first} ${z.who.last}, with rolled sleeves, on page one, holding somebody's baby. The other candidate was on page nineteen, next to the tide tables.`],
    },
    {
      key: 'posters', size: 'small', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"Get bigger posters." (${money(z.t.cost)})`,
      hint: () => 'Two weeks of paper and paste. If he wins he will know who paid the printer.',
      able: () => 'will pay the printer',
      what: () => 'paid the printer for his campaign',
      good: (c, z, h) => votes(c, z, h, 0.035),
      told: (z) => [`They are very big posters. ${z.who.first} ${z.who.last} looks down from the side of the gasworks with a jaw ${he(z.who)} does not have.`],
    },
  ],
  worse: (_c, z) => `${nmOf(z.who)} went into the last week with one sound truck, and it broke down outside the other man's headquarters.`,
};

// ---------------------------------------------------------------- short for Friday

const chief = (z: { w: Z['w'] }, p: Person): Person | undefined => { const o = p.outfitId !== null ? z.w.outfits[p.outfitId] : undefined; const b = P(z.w, p.capo) ?? P(z.w, o?.boss); return b && b.id !== p.id && free(z.w, b) ? b : undefined; };
const short: KindDef = {
  key: 'short', days: [5, 9],
  title: () => 'Short for Friday\'s envelope',
  topic: () => 'Friday\'s envelope',
  line: (z) => [`${He(z.who)} is ${money(z.t.cost)} short for the envelope ${he(z.who)} owes ${z.other!.id === z.w.player.charId ? 'you' : nmOf(z.other!)} ${onWhen(z.w, z.t.due)}.`],
  ask: (z) => z.other!.id === z.w.player.charId ? [
    `It is about Friday. ${has(z.who, 'gambler') ? `${He(z.who)} had it on Tuesday, and on Wednesday there was a horse.` : `${His(z.who)} car threw a rod in the tunnel, and the man who towed it wanted cash.`} ${He(z.who)} is ${money(z.t.cost)} short on your envelope, and ${he(z.who)} would sooner say it now than watch you count it.`,
    `${He(z.who)} is ${money(z.t.cost)} short, and it is your envelope ${he(z.who)} is short on. ${He(z.who)} has brought what there is. ${He(z.who)} has put the ones on the outside to make it look better, and told you that too.`,
  ] : [
    has(z.who, 'gambler') ? `${He(z.who)} had it on Tuesday. On Wednesday there was a horse. ${He(z.who)} is ${money(z.t.cost)} short for ${nmOf(z.other!)}'s envelope, and it is due ${onWhen(z.w, z.t.due)}.` : `${His(z.who)} car threw a rod in the tunnel, and the man who towed it wanted cash. ${He(z.who)} is ${money(z.t.cost)} short for ${nmOf(z.other!)}'s envelope, and it is due ${onWhen(z.w, z.t.due)}.`,
    `${He(z.who)} is ${money(z.t.cost)} short. ${nmOf(z.other!)} counts it ${onWhen(z.w, z.t.due)}, in front of people, with a wet thumb.`,
  ],
  find: (c, p) => {
    if (!inLife(p) || !['soldier', 'associate'].includes(p.rank) || p.wealth > price(c.w, 60) || p.id === c.w.player.charId) return undefined;
    const b = chief(c, p);
    return b ? { other: b.id, cost: price(c.w, c.rng.int(3, 6) * 50) } : undefined;
  },
  over: (z) => !free(z.w, z.other) || !inLife(z.who),
  ways: [
    {
      key: 'slide', size: 'small',
      can: (z, h) => h.id === z.other?.id,
      label: () => '"Bring me half. Bring me the rest when you have it."',
      hint: () => 'The others will hear that you let him.',
      able: () => 'can let the envelope wait a month',
      what: () => 'let his envelope wait a month',
      good: () => undefined,
      told: (z) => [`${z.who.first} thanked you, and then stood there, and you had to tell ${him(z.who)} ${he(z.who)} could go.`],
    },
    {
      key: 'lend', size: 'small', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"Here. He never needs to know." (${money(z.t.cost)})`,
      hint: () => 'It goes into the envelope and out of your pocket.',
      able: () => 'will make up the difference',
      what: () => 'made up his envelope when it came up short',
      good: (c, z) => { z.who.wealth = Math.max(z.who.wealth, 0) + z.t.cost; },
      told: (z) => [`The envelope went in full. ${nmOf(z.other!)} counted it with a wet thumb and said nothing, which from him is applause. ${z.who.first} let out a breath you could have dried washing in.`],
    },
  ],
  worse: (c, z) => { remember(c.w, z.other!.id, z.who.id, { kind: 'slight', act: 'refused_demands', w: 5 }); z.who.standing = Math.max(0, z.who.standing - 2); return `${nmOf(z.who)}'s envelope was light, and ${nmOf(z.other!)} counted it out loud.`; },
};

export const BLOCK_KINDS: KindDef[] = [rent, shylock, work, shop, hunted, campaign, short];
