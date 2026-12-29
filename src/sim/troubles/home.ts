// What goes wrong in a family: a boy picked up, a man inside, a fever, a funeral, a place at a school, a wedding with no money
// behind it, a letter from the draft board, a son-in-law with a temper. Each is found in the life of somebody the city already
// has, is made true when it starts (the boy is in the lockup, the wife is in bed), and leaves something behind if nobody helps.
import { dayOf, YEAR, yearOf } from '../calendar';
import type { Person } from '../types';
import { age, closeKin, ensureIndex, has, he, him, his, isAlive, isInside, isJailed, loseTrait, P, remember, skill, type Ctx } from '../world';
import { draft } from '../eras';
import { addHeat } from '../law';
import { die, wedding } from '../life';
import { inmates, prisonShort } from '../prison';
import { addHeat as hoodHeat } from '../street';
import { He, His } from '../text';
import { booked, CITY, civilian, CLERGY, free, friendIn, houseMoney, inLife, isYou, kinWord, money, oddsOf, onWhen, ourHouse, overHisHead, pick, placeOf, POLICE, price, sinceWhen, theirs, Theirs, titled, Yours, yours, type KindDef, type Z } from './kit';
import { isA } from '../data/rackets';

const adultKin = (c: Ctx, p: Person, ok: (k: Person) => boolean) => closeKin(c.w, p).filter((k) => isAlive(k) && k.id !== p.id && ok(k));
const jailMonths = (d: number) => `${['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'][Math.min(11, Math.max(1, Math.round(d / 30.4)))]} months`;

// ---------------------------------------------------------------- a boy in the lockup

/** What he did, and to whom: the other party is somebody from the same streets. */
const DEEDS: { over: (z: Z) => string; tale: (z: Z) => string }[] = [
  { over: (z) => `over a car that belongs to ${z.other!.first} ${z.other!.last}`,
    tale: (z) => `They stopped ${z.about.first} at two in the morning in a car that belongs to ${z.other!.first} ${z.other!.last}. ${He(z.about)} says ${he(z.about)} was only minding it.` },
  { over: (z) => `for a brick through ${z.other!.first} ${z.other!.last}'s front window`,
    tale: (z) => `Three of them went past ${z.other!.first} ${z.other!.last}'s place and somebody put a brick through the front window. The other two ran. ${z.about.first} went back for his hat.` },
  { over: (z) => `for hitting ${z.other!.first} ${z.other!.last} outside the Rialto`,
    tale: (z) => `There was a fight outside the Rialto. ${z.about.first} says ${z.other!.first} ${z.other!.last} started it. ${z.other!.last} is ${age(z.w, z.other!)} and lost two teeth.` },
  { over: (z) => `with eleven cartons of ${z.other!.first} ${z.other!.last}'s cigarettes under his coat`,
    tale: (z) => `A patrolman stopped ${z.about.first} because he was walking like a man in a barrel. He had eleven cartons of cigarettes under his coat, and all of them were ${z.other!.first} ${z.other!.last}'s.` },
];
const deed = (z: Z) => pick(DEEDS, z.t.v);
const freed = (z: Z) => { z.about.prisonUntil = undefined; };
const sentence = (c: Ctx, z: Z, lo: number, hi: number) => { const d = c.rng.int(lo, hi); z.about.prisonUntil = c.w.day + d; return d; };

const pinched: KindDef = {
  key: 'pinched', days: [14, 26],
  title: (z) => `${z.about.first} in the lockup`,
  topic: theirs,
  line: (z) => [`${Theirs(z)} has been in the Halloran lockup ${sinceWhen(z.w, z.t.since)}, ${deed(z).over(z)}.`],
  ask: (z) => [
    `${deed(z).tale(z)} He has been in the Halloran lockup ${sinceWhen(z.w, z.t.since)}. The magistrate sits ${onWhen(z.w, z.t.due)}.`,
    `${Theirs(z)} is in the Halloran lockup. ${deed(z).tale(z)} He is ${age(z.w, z.about)}, and the detective has told ${him(z.who)} to pack him a bag.`,
  ],
  home: (z) => [
    `They have ${yours(z)} at the Halloran lockup. ${deed(z).tale(z)} He is ${age(z.w, z.about)}. The magistrate sits ${onWhen(z.w, z.t.due)}, and he has been known to give nine months for less.`,
    `The telephone rang in the candy store at midnight and the whole block knew before you did. ${deed(z).tale(z)} ${Yours(z)} is in the Halloran lockup, and goes up in front of the magistrate ${onWhen(z.w, z.t.due)}.`,
  ],
  find: (c, p) => {
    const { w, rng } = c;
    const kids = adultKin(c, p, (k) => k.sex === 'm' && age(w, k) >= 15 && age(w, k) <= 24 && age(w, k) + 8 <= age(w, p) && free(w, k) && k.id !== w.player.charId && !k.legit && k.rank !== 'soldier');
    if (!kids.length) return undefined;
    const k = rng.pick(kids);
    const hurt = pickCivilian(c, k.hood, (q) => q.houseId !== p.houseId && age(w, q) >= 28 && age(w, q) <= 66 && q.sex === 'm');
    if (!hurt) return undefined;
    const shop = hurt.role === 'shopkeeper';
    return { about: k.id, other: hurt.id, cost: price(w, 150), v: shop ? 3 : rng.int(0, 2) };
  },
  start: (c, z) => { z.about.prisonUntil = z.t.due + 1; },
  over: (z) => !isJailed(z.w, z.about),
  pays: 'bail',
  ways: [
    {
      key: 'precinct', size: 'large',
      can: (z, h) => (!!friendIn(z.w, h, ['captain', 'detectives', 'commissioner'], z.about.hood) || POLICE.has(h.role) ? true : overHisHead(z.w, h, ['captain'], z.about.hood) ? 'the captain takes calls from your capo, not from you' : false),
      label: () => '"I know a man at the precinct. Go home and put the coffee on."',
      hint: (z, h) => { const f = friendIn(z.w, h, ['captain', 'detectives', 'commissioner'], z.about.hood); return `${f && !f.self ? `${titled(f)} can lose a sheet of paper. ` : ''}Home tonight, and no charge.`; },
      able: (z) => `can have ${z.about.first} home tonight with no charge against him`,
      odds: () => 0.95,
      what: (z) => `had ${booked(z)} out of the lockup with no charge`,
      good: (c, z) => freed(z),
      bad: (c, z) => { sentence(c, z, 60, 120); return true; },
      told: (z) => [
        `${z.about.first} walked out of the precinct at midnight with his shoelaces in his hand. The desk sergeant had found something to read. ${isYou(z) ? 'You were waiting across the street. He asked if you were angry. He asked it from about six feet away.' : `${z.who.first} was waiting across the street in ${his(z.who)} good coat, and did not know whether to kiss him or hit him, and did both.`}`,
        `One telephone call. The sheet of paper with ${z.about.first}'s name on it went under a blotter and has not been seen since. ${ourHouse(z) ? `${z.about.first} slept for fourteen hours, and then ate everything in the icebox standing up.` : `${z.who.first} came round the next morning with a ricotta pie still warm in the dish, and wants the dish back.`}`,
      ],
      missed: (z) => [`There was a new man on the desk, very clean, who wrote everything down. ${z.about.first} got two months, and the sergeant is sorry, and asked you to say so.`],
    },
    {
      key: 'court', size: 'large',
      can: (z, h) => ['judge', 'prosecutor', 'lawyer', 'politician', 'wardheeler'].includes(h.role) || (inLife(h) && !!friendIn(z.w, h, ['judge', 'da', 'clerk'])),
      label: (z, h) => (h.role === 'lawyer' ? '"I will stand up with him myself. Put your purse away."' : '"I will have a word at the courthouse."'),
      hint: (z, h) => { const f = friendIn(z.w, h, ['judge', 'da', 'clerk']); return `${f && !f.self ? `${titled(f)} owes you a hearing. ` : ''}He goes in front of the magistrate and comes out again.`; },
      able: (z, h) => (h.role === 'lawyer' ? `will stand up for ${z.about.first} in court and take nothing for it` : `can get ${z.about.first} in front of a friendly magistrate`),
      odds: (z, h) => (h.role === 'lawyer' ? oddsOf(h, 'acumen', 0.7) : 0.88),
      what: (z, h) => (h.role === 'lawyer' ? `stood up in court for ${booked(z)} and sent no bill` : `had a word at the courthouse about ${booked(z)}`),
      good: (c, z) => freed(z),
      bad: (c, z) => { sentence(c, z, 60, 150); return true; },
      told: (z) => [
        `The magistrate looked at ${z.about.first}, looked at the clerk, and found that the arresting officer had spelled the name wrong. Dismissed. It took four minutes. The man ahead of him got ninety days for spitting.`,
        `Ten dollars and costs, and a talk about the company he keeps. ${z.about.first} said yes sir eleven times. ${isYou(z) ? 'You counted.' : `${z.who.first} counted.`}`,
      ],
      missed: (z) => [`It was the wrong magistrate, an old one with a bad stomach, and he does not have friends before lunch. ${z.about.first} got a few months. It would have been more.`],
    },
    {
      key: 'bail', size: 'small', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"Here is the bail, and the name of a lawyer who washes." (${money(z.t.cost)})`,
      hint: () => 'He gets a fine if the lawyer is awake. He may still do a few months.',
      able: (z) => `will stand bail for ${z.about.first} and pay the lawyer`,
      odds: () => 0.76,
      what: (z) => `stood bail for ${booked(z)} and paid the lawyer`,
      tried: (z) => `paid the lawyer for ${booked(z)}`,
      good: (c, z) => freed(z),
      bad: (c, z) => { sentence(c, z, 60, 110); return true; },
      told: (z) => [
        `The lawyer called the magistrate by his first name and asked after his boat. A twenty-dollar fine. ${z.about.first} came home in the clothes he was taken in, and they were burned in the yard.`,
        `The lawyer had egg on his tie and won anyway. ${ourHouse(z) ? `${z.about.first} has been told what it cost, and has offered to pay it back at a dollar a week.` : `${z.about.first} has started saying good morning to you on the street, very loud, standing up straight.`}`,
      ],
      missed: (z) => [`The lawyer took the money and stood next to ${z.about.first} looking sorry. He got a few months at Halloran, where it might have been nine. ${isYou(z) ? 'You drove home with his coat on the seat beside you.' : `${z.who.first} shook your hand all the same.`}`],
    },
    {
      key: 'victim', size: 'large', stat: 'nerve',
      can: (z, h) => (!free(z.w, z.other) ? false : inLife(h) || has(h, 'cruel')),
      label: (z) => `"${z.other!.first} ${z.other!.last} may find he was mistaken."`,
      hint: (z, h) => `Nerve ${skill(h, 'nerve')}. If he goes to the police about you as well, the boy does more time, not less.`,
      able: (z) => `can talk ${z.other!.first} ${z.other!.last} out of pressing it`,
      odds: (z, h) => oddsOf(h, 'nerve', 0.62) - (z.other && has(z.other, 'honest') ? 0.15 : 0),
      what: (z) => `got ${z.other!.first} ${z.other!.last} to drop the charge against ${booked(z)}`,
      good: (c, z, h) => { freed(z); if (z.other) remember(c.w, z.other.id, h.id, { kind: 'dread', act: 'threatened', w: 14 }); h.rep.menace = Math.min(100, h.rep.menace + 1); },
      bad: (c, z, h) => { sentence(c, z, 120, 210); addHeat(h, 5); hoodHeat(c.w, z.about.hood, 3); return true; },
      told: (z) => [
        `You found ${z.other!.first} ${z.other!.last} on his own front steps in his slippers. He remembered it differently by the end of the cigarette, and remembered it that way again for the detective. ${z.about.first} was home for supper.`,
      ],
      missed: (z) => [`${z.other!.first} ${z.other!.last} listened to you, shut the door, and rang the District Attorney's office. He described your coat. ${z.about.first} got six months, and there is a detective who knows your name.`],
    },
  ],
  worse: (c, z) => { const d = sentence(c, z, 120, 270); return `${z.about.first} ${z.about.last} got ${jailMonths(d)} at Halloran ${deed(z).over(z)}. ${isYou(z) ? 'Visiting is on Sundays, and the ferry is always full.' : `${z.who.first} takes the ferry out on Sundays with a pie in ${his(z.who)} lap.`}`; },
};

/** Somebody ordinary from a neighbourhood. */
export function pickCivilian(c: Ctx, hood: number, ok: (p: Person) => boolean): Person | undefined {
  const out: Person[] = [];
  for (const id of ensureIndex(c.w).alive) { const p = c.w.people[id]; if (p.hood === hood && civilian(c.w, p) && free(c.w, p) && p.houseId !== c.w.player.houseId && ok(p)) out.push(p); }
  return out.length ? c.rng.pick(out) : undefined;
}

// ---------------------------------------------------------------- a man inside

const left = (z: Z) => { const d = (z.about.inside?.until ?? z.w.day) - z.w.day; const y = Math.round(d / YEAR); return y >= 2 ? `${['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][Math.min(8, y - 2)]}${y > 10 ? ' and more' : ''} years` : `${Math.max(2, Math.round(d / 30.4))} months`; };
const gaol = (z: Z) => prisonShort(z.about.inside?.prison ?? 'coldwater');
const locked: KindDef = {
  key: 'locked_up', days: [40, 75],
  title: (z) => `${z.about.first} at ${gaol(z)}`,
  topic: theirs,
  line: (z) => [`${Theirs(z)} is at ${gaol(z)} with ${left(z)} still to do.`],
  ask: (z) => [
    `${Theirs(z)} has ${left(z)} to go at ${gaol(z)}. His last letter was two lines long and in somebody else's handwriting.`,
    `${He(z.who)} takes the bus to ${gaol(z)} every second Sunday to see ${theirs(z)}. This Sunday they had moved him to another tier, and nobody at the window would say why. He has ${left(z)} left.`,
  ],
  home: (z) => [`${Yours(z)} has ${left(z)} to go at ${gaol(z)}. The letters used to be about the food. The last one was two lines long, and the handwriting was somebody else's.`],
  find: (c, p) => {
    const { w } = c;
    if (!w.prisons) return undefined;
    const k = adultKin(c, p, (q) => !!q.inside && !q.inside.pretrial && q.inside.until - w.day > 210 && q.id !== w.player.charId)[0];
    return k ? { about: k.id, cost: price(w, 400) } : undefined;
  },
  over: (z) => !z.about.inside,
  ways: [
    {
      key: 'parole', size: 'large',
      can: (z, h) => !!friendIn(z.w, h, ['parole', 'warden', 'governor']) && z.w.day < (z.about.inside?.until ?? 0) - 90,
      label: () => '"There is a man on the parole board who likes a quiet life."',
      hint: (z, h) => { const f = friendIn(z.w, h, ['parole', 'warden', 'governor']); return `${f && !f.self ? `${titled(f)}. ` : ''}A hearing this season instead of next year.`; },
      able: (z) => `can get ${z.about.first} in front of the parole board this season`,
      odds: () => 0.82,
      what: (z) => `got ${booked(z)} an early hearing at the parole board`,
      good: (c, z) => { const i = z.about.inside; if (i) { i.until = Math.min(i.until, c.w.day + c.rng.int(30, 75)); z.about.prisonUntil = i.until; i.parole = Math.min(i.parole ?? i.until, i.until); } },
      bad: () => false,
      told: (z) => [`Three men behind a table, one of them asleep. The other two asked ${z.about.first} whether he had learned anything, and he said carpentry. He will be home before the season is out.`],
      missed: (z) => [`The board sat, and somebody's widow had written to it. ${z.about.first} was sent back up. Your friend says next year, and does not look at you when he says it.`],
    },
    {
      key: 'inside', size: 'small',
      can: (z, h) => { const k = z.about.inside?.prison; if (!k) return false; if (['warden', 'guard'].includes(h.role)) return true; return inLife(h) && (inmates(z.w, k).some((m) => m.outfitId === h.outfitId && m.id !== z.about.id && (m.inside?.juice ?? 0) >= 35) || !!friendIn(z.w, h, ['warden', 'guards'])); },
      label: () => '"Nobody will touch him. I have a friend on that tier."',
      hint: (z, h) => { const m = inmates(z.w, z.about.inside?.prison).find((q) => q.outfitId === h.outfitId && q.id !== z.about.id && (q.inside?.juice ?? 0) >= 35); return `${m ? `${nmOf(m)} runs that corner of the yard. ` : ''}He does his time and comes home with his teeth.`; },
      able: (z) => `can see that ${z.about.first} is looked after at ${gaol(z)}`,
      what: (z) => `had ${booked(z)} looked after at ${gaol(z)}`,
      good: (c, z) => { if (z.about.inside) z.about.inside.juice = Math.min(100, z.about.inside.juice + 18); z.about.health = Math.min(100, z.about.health + 15); },
      told: (z) => [`${z.about.first} has a job in the kitchen now and a mattress with something in it. The next letter was four pages, and three of them were about the soup.`],
    },
    {
      key: 'appeal', size: 'small', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"There is a lawyer who does nothing but appeals. Here." (${money(z.t.cost)})`,
      hint: () => 'It takes months off if the judge reads it.',
      able: (z) => `will pay for ${z.about.first}'s appeal`,
      odds: () => 0.68,
      what: (z) => `paid for ${booked(z)}'s appeal`,
      tried: (z) => `paid for ${booked(z)}'s appeal`,
      good: (c, z) => { const i = z.about.inside; if (i) { const off = Math.min(i.until - c.w.day - 45, c.rng.int(90, 260)); if (off > 0) { i.until -= off; z.about.prisonUntil = i.until; } } },
      bad: () => true,
      told: (z) => [`The lawyer found a juror who was the arresting officer's landlord. Months came off ${z.about.first}'s sentence. ${isYou(z) ? 'The lawyer has asked if he may tell people.' : `${z.who.first} had the letter framed, and it hangs in the hall next to the Sacred Heart.`}`],
      missed: (z) => [`The appeal ran to sixty pages and the judge's answer ran to one. ${z.about.first} serves it out. ${isYou(z) ? 'You have read the one page several times.' : `${z.who.first} says you did what you could, and has said it to other people too.`}`],
    },
  ],
  worse: (c, z) => { z.about.health = Math.max(20, z.about.health - c.rng.int(8, 20)); return `${z.about.first} ${z.about.last} spent a week in the infirmary at ${gaol(z)}. He told ${isYou(z) ? 'you' : z.who.first} he had walked into a door, and there are no doors on that tier.`; },
};
const nmOf = (p: Person) => `${p.first} ${p.last}`;

// ---------------------------------------------------------------- somebody sick

const ILLS: { what: string; /** What is left of it, when he is over the worst. */ left: string; says: (a: Person) => string }[] = [
  { what: 'a fever that comes up every night at six', left: 'a fever that still looks in at six', says: (a) => `has a fever that comes up every night at six, like a shift starting` },
  { what: 'a cough that has gone down into the chest', left: 'a cough that never went', says: (a) => `has a cough that has gone down into ${his(a)} chest, and sleeps sitting up in the kitchen chair` },
  { what: 'a leg that will not heal', left: 'a stick, for the leg', says: () => `has a leg that will not heal. The barber has looked at it, and so has the barber's mother` },
  { what: 'a pain in the side', left: 'a pain that never went', says: (a) => `has a pain in ${his(a)} side and has been telling everybody it was the clams. It has been nine days` },
  { what: 'a heart that skips', left: 'a heart that still skips', says: (a) => `went grey on the stairs on Sunday and had to be carried up. The clinic listened to ${his(a)} heart for a minute and wrote something down` },
];
const ill = (z: Z) => pick(ILLS, z.t.v);
const lives = (z: Z): boolean => z.about.died === undefined;
const cured = (z: Z, n: number) => { z.about.health = Math.min(100, Math.max(z.about.health + n, 62)); };
const sick: KindDef = {
  key: 'sick', days: [16, 34],
  title: (z) => (z.self ? 'Sick, and still at work' : `${z.about.first} is sick`),
  topic: (z) => (z.self ? `${his(z.who)} health` : theirs(z)),
  line: (z) => [`${z.self ? He(z.who) : Theirs(z)} ${ill(z).says(z.about)}.`],
  ask: (z) => [
    `${z.self ? He(z.who) : Theirs(z)} ${ill(z).says(z.about)}. The clinic on Carver Street has seen ${him(z.about)} twice, for four minutes, and gave ${him(z.about)} the same brown bottle both times.`,
    `${z.self ? He(z.who) : Theirs(z)} ${ill(z).says(z.about)}. There is a doctor on the park side who knows about these things, and he wants to be paid before he takes his gloves off.`,
  ],
  home: (z) => [
    `${Yours(z)} ${ill(z).says(z.about)}. The clinic gave ${him(z.about)} a brown bottle. ${z.about.sex === 'f' ? 'She' : 'He'} says it is nothing, and says it holding on to the sink.`,
    `${Yours(z)} ${ill(z).says(z.about)}. The women from the building have been, one after another, each with a different soup. Nobody has said the word hospital out loud.`,
  ],
  find: (c, p) => {
    const { w, rng } = c;
    const near = [p, ...adultKin(c, p, (k) => k.houseId === p.houseId && k.hood === p.hood)].filter((k) => free(w, k) && k.id !== w.player.charId && !k.cheat?.healthy && !k.cheat?.immortal);
    if (!near.length) return undefined;
    const low = near.find((k) => k.health < 42);
    const k = low ?? rng.weighted(near, (x) => 1 + (age(w, x) > 55 ? 2 : 0) + (age(w, x) < 10 ? 1.5 : 0) + (has(x, 'sickly') ? 3 : 0) - (x.id === p.id ? 0.7 : 0));
    if (!k || (!low && p.houseId !== w.player.houseId && houseMoney(w, p) > price(w, 540) && rng.chance(0.7))) return undefined;   // a house with money has it seen to before anybody hears
    return { about: k.id === p.id ? undefined : k.id, cost: price(w, 180) };
  },
  start: (c, z) => { z.about.health = Math.min(z.about.health, c.rng.int(24, 38)); },
  over: (z) => !isAlive(z.about) || z.about.health >= 60,
  pays: 'doctor',
  ways: [
    {
      key: 'bed', size: 'large',
      can: (z, h) => CLERGY.has(h.role) || (CITY.has(h.role) && h.role !== 'prosecutor') || (inLife(h) && !!friendIn(z.w, h, ['bishop', 'priest', 'council', 'ward', 'mayor'], z.who.hood)),
      label: () => '"There is a bed at St. Vincent\'s. There is always a bed, if the right man asks."',
      hint: (z, h) => { const f = friendIn(z.w, h, ['bishop', 'priest', 'council', 'ward', 'mayor'], z.who.hood); return `${f && !f.self ? `${titled(f)} knows the sister who keeps the list. ` : ''}A ward with windows, and a real doctor.`; },
      able: (z) => `can find ${z.self ? him(z.who) : z.about.first} a bed at St. Vincent's this week`,
      odds: (z) => (age(z.w, z.about) > 68 ? 0.74 : 0.9),
      what: (z) => `found ${z.self ? 'him a bed' : `a bed for ${booked(z)}`} at St. Vincent's`,
      tried: (z) => `found ${z.self ? 'him a bed' : `a bed for ${booked(z)}`} at St. Vincent's`,
      good: (c, z) => cured(z, 45),
      bad: (c, z) => { fail(c, z, 0.3); return true; },
      told: (z) => [`A bed by the window, a doctor with clean cuffs, and a nun who does not let the relatives stay past eight. ${z.about.first} was home in two weeks and complaining about the pudding.`],
      missed: (z) => [`They took ${him(z.about)} in the same night and did what they do. ${lives(z) ? `${z.about.first} came home thinner and does not do the stairs any more.` : `${z.about.first} died on the ward with a priest there and a clean sheet. ${z.self || isYou(z) ? 'The sister had written down the time, and what the weather was.' : `${z.who.first} says it was a decent place for it.`}`}`],
    },
    {
      key: 'doctor', size: 'small', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"Get the doctor from the park side. Not the clinic." (${money(z.t.cost)})`,
      hint: () => 'A house call and whatever he writes down.',
      able: (z) => `will pay the doctor for ${z.self ? him(z.who) : z.about.first}`,
      odds: (z) => (age(z.w, z.about) > 68 ? 0.68 : 0.86),
      what: (z) => `paid the doctor for ${booked(z)}`,
      tried: (z) => `paid the doctor for ${booked(z)}`,
      good: (c, z) => cured(z, 40),
      bad: (c, z) => { fail(c, z, 0.25); return true; },
      told: (z) => [
        `The doctor came in a black car, stayed forty minutes and washed his hands twice. ${z.about.first} was up by the second Sunday. The street is still talking about the car.`,
        `The doctor looked at the brown bottle from the clinic, smelled it, and poured it down the sink. ${z.about.first} is eating again${ourHouse(z) ? ', and sending things back.' : z.self ? `, and has sent you a jar of something in oil.` : `. ${z.who.first} sent you a jar of something in oil.`}`,
      ],
      missed: (z) => [`The doctor came twice and the second time he sat down, which they do not do. ${lives(z) ? `${z.about.first} will live, he says, but not the way ${he(z.about)} did.` : `${z.about.first} died on the Thursday. ${z.self || isYou(z) ? 'The doctor sent back half of the money, which they do not do either.' : `${z.who.first} kissed your hand at the funeral.`}`}`],
    },
  ],
  worse: (c, z) => {
    fail(c, z, 0.34);
    return lives(z) ? `${z.about.first} ${z.about.last} got out of bed in the end, with ${ill(z).left}. ${He(z.about)} gets as far as the corner now.` : `${z.about.first} ${z.about.last} died of ${ill(z).what}. The clinic had written "rest" on the paper.`;
  },
};
/** The sickness wins, or leaves its mark. The player's own people are given better odds than the street. */
function fail(c: Ctx, z: Z, p: number) {
  const a = z.about, mine = a.houseId === c.w.player.houseId;
  const q = p * (mine ? 0.3 : 1) * (age(c.w, a) > 62 ? 1.6 : 0.7);
  if (!a.cheat?.immortal && c.rng.chance(q)) die(c, a, 'illness');
  else a.health = Math.min(a.health, 34);
}

// ---------------------------------------------------------------- somebody to bury

const burial: KindDef = {
  key: 'burial', days: [4, 6],
  title: (z) => `Burying ${z.about.first}`,
  topic: (z) => `${his(z.who)} ${kinWord(z.w, z.who, z.about)}'s funeral`,
  line: (z) => [`${He(z.who)} is burying ${theirs(z)} ${onWhen(z.w, z.t.due)} and has not paid the undertaker.`],
  ask: (z) => [
    `The undertaker on Carver Street wants ${money(z.t.cost)} before he will do anything about ${theirs(z)}. ${z.about.first} is in the front room, with ice.`,
    `The parish will say the Mass for nothing. The hole is forty-five dollars, the box is ninety, and the men who carry it want lunch. ${He(z.who)} is burying ${theirs(z)} ${onWhen(z.w, z.t.due)}.`,
  ],
  find: () => undefined,   // it begins with a death, not with a roll of the dice (see mourn in troubles.ts)
  over: () => false,
  pays: 'pay',
  ways: [
    {
      key: 'pay', size: 'small', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"Two cars, the good casket, and lunch for everybody." (${money(z.t.cost)})`,
      hint: () => 'A family does not forget who paid for that.',
      able: (z) => `will pay for ${z.about.first}'s funeral`,
      what: (z) => `paid for ${booked(z)}'s funeral`,
      good: (c, z, h) => { remember(c.w, z.who.id, h.id, { kind: 'debt', act: 'paid_funeral', w: 16, victim: z.about.id }); },
      told: (z) => [
        `Two cars, the good casket, and veal afterwards for sixty. ${z.who.first} went round the tables the whole time making sure people had eaten, and never sat down.`,
        `It rained and everybody came. ${z.who.first} had you walk with the family. An old woman you had never seen held your sleeve all the way to the gate.`,
      ],
    },
    {
      key: 'parish', size: 'small',
      can: (z, h) => CLERGY.has(h.role),
      label: () => '"The parish has a fund for it. It is a small fund."',
      hint: () => 'A plain box and a full Mass.',
      able: (z) => `can bury ${z.about.first} out of the parish fund`,
      what: (z) => `buried ${booked(z)} out of the parish fund`,
      good: () => undefined,
      told: (z) => [`A plain box, a full Mass, and the good candles, which the sacristan noticed.`],
    },
    {
      key: 'hat', size: 'small', cost: (z) => Math.max(20, Math.round(z.t.cost / 15) * 5),
      can: (z, h) => inLife(h) && h.rank !== 'associate',
      label: (z) => `"I will pass a hat at the club, and I will put in first." (${money(Math.max(20, Math.round(z.t.cost / 15) * 5))})`,
      hint: () => 'Cheaper, and the whole club gets the credit.',
      able: (z) => `can pass a hat at the club for ${z.about.first}'s funeral`,
      what: (z) => `passed a hat at the club for ${booked(z)}'s funeral`,
      good: () => undefined,
      told: (z) => [`Fat envelopes from the ones who like to be seen and thin ones from the ones who can count. It covered the box, the hole and the lunch, and there was eleven dollars over, which ${z.who.first} tried to give back.`],
    },
  ],
  worse: (c, z) => `The city buried ${z.about.first} ${z.about.last} on the island, in a row, with a number. ${z.who.first} has the number written on a card.`,
};

// ---------------------------------------------------------------- a place at a school

const school: KindDef = {
  key: 'school', days: [35, 60],
  title: (z) => `A school for ${z.about.first}`,
  topic: (z) => `a school for ${theirs(z)}`,
  line: (z) => [`${Theirs(z)} has been offered a place ${z.about.sex === 'm' ? 'with the Brothers' : 'with the Sisters across the river'}, and it costs ${money(z.t.cost)} a year.`],
  ask: (z) => [
    `${z.about.sex === 'm' ? 'Brother Dominic' : 'Sister Agnes'} came to the flat, up all four floors, to say that ${z.about.first} is the quickest child to come through that door in years. The place is ${money(z.t.cost)} a year. ${He(z.who)} makes that in three months.`,
    `${Theirs(z)} is ${age(z.w, z.about)} and corrects the grocer. There is a school that would have ${him(z.about)}, with a uniform and Latin, for ${money(z.t.cost)}.`,
  ],
  home: (z) => [`${z.about.sex === 'm' ? 'Brother Dominic' : 'Sister Agnes'} sat in your kitchen for an hour and ate four biscuits. ${Yours(z)} is wasted on the public school, and there is a place at a better one, and it is ${money(z.t.cost)} a year.`],
  find: (c, p) => {
    const { w } = c;
    const k = adultKin(c, p, (q) => age(w, q) >= 11 && age(w, q) <= 15 && (q.father === p.id || q.mother === p.id || q.houseId === w.player.houseId) && q.upbringing === undefined && q.skills.acumen >= 6 && q.id !== w.player.charId)
      .sort((a, b) => b.skills.acumen - a.skills.acumen)[0];
    return k ? { about: k.id, cost: price(w, 140) } : undefined;
  },
  over: (z) => !isAlive(z.about) || age(z.w, z.about) > 15 || z.about.upbringing !== undefined,
  pays: 'fees',
  ways: [
    {
      key: 'place', size: 'small',
      can: (z, h) => CLERGY.has(h.role) || h.role === 'teacher',
      label: () => '"They keep one place back every year. I will write to them tonight."',
      hint: () => 'A free place. They never advertise it.',
      able: (z) => `can write to the school and get ${z.about.first} the free place`,
      what: (z) => `got ${booked(z)} a free place at a good school`,
      good: (c, z) => learned(c, z),
      told: (z) => [`The letter went on Monday and the answer came on Friday. ${z.about.first} starts in September, in a second-hand jacket with somebody else's name inked in the collar.`],
    },
    {
      key: 'fees', size: 'small', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"Send ${him(z.about)}. I will see to the fees." (${money(z.t.cost)})`,
      hint: () => 'A clerk or a lawyer some day, who remembers where the money came from.',
      able: (z) => `will pay ${z.about.first}'s school fees`,
      what: (z) => `paid ${booked(z)}'s school fees`,
      good: (c, z, h) => { learned(c, z); remember(c.w, z.who.id, h.id, { kind: 'debt', act: 'paid_for_school', w: 10 }); },
      told: (z) => [`${z.about.first} starts in September in a jacket two sizes big, to last. ${ourHouse(z) ? `${He(z.about)} has corrected your grammar once already.` : `${z.who.first} said nothing at all. ${He(z.who)} went and found you the good chair.`}`],
    },
  ],
  worse: (c, z) => { z.about.upbringing = 'street'; return `${z.about.first} ${z.about.last} left school and went to work on the ice wagon. The driver says ${he(z.about)} adds up faster than the office.`; },
};
function learned(c: Ctx, z: Z) { z.about.upbringing = 'college'; z.about.skills.acumen = Math.min(18, z.about.skills.acumen + 2); }

// ---------------------------------------------------------------- a wedding with no money behind it

const nuptials: KindDef = {
  key: 'wedding', days: [40, 70],
  title: (z) => `${z.about.first}'s wedding`,
  topic: (z) => `${theirs(z)}'s wedding`,
  line: (z) => [`${Theirs(z)} is marrying ${z.other!.first} ${z.other!.last} ${onWhen(z.w, z.t.due)}, and there is no money for the hall.`],
  ask: (z) => [
    `${Theirs(z)} is marrying ${z.other!.first} ${z.other!.last} ${onWhen(z.w, z.t.due)}. His people have asked, very politely, what the arrangements are. There are a hundred and ten of them.`,
    `${z.about.first} gets married ${onWhen(z.w, z.t.due)}. ${He(z.who)} has the dress and the priest. ${He(z.who)} has not got the hall, the band or the ham, and ${z.other!.first} ${z.other!.last}'s mother has begun to mention it.`,
  ],
  find: (c, p) => {
    const { w, rng } = c;
    const d = adultKin(c, p, (q) => q.sex === 'f' && (q.father === p.id || q.mother === p.id) && age(w, q) >= 18 && age(w, q) <= 28 && !isAlive(P(w, q.spouse)) && q.hood === p.hood)[0];
    if (!d || d.houseId === w.player.houseId) return undefined;
    const grooms: Person[] = [];
    for (const id of ensureIndex(w).alive) {
      const g = w.people[id];
      if (g.sex !== 'm' || g.hood !== d.hood || !civilian(w, g) || g.houseId === d.houseId || g.houseId === w.player.houseId || isAlive(P(w, g.spouse)) || !free(w, g)) continue;
      const a = age(w, g);
      if (a >= 20 && a <= 34 && Math.abs(a - age(w, d)) <= 10 && g.role !== 'priest') grooms.push(g);
    }
    if (!grooms.length) return undefined;
    const same = grooms.filter((g) => g.heritage === d.heritage);
    return { about: d.id, other: rng.pick(same.length ? same : grooms).id, cost: price(w, 240) };
  },
  over: (z) => !free(z.w, z.about) || !free(z.w, z.other) || isAlive(P(z.w, z.about.spouse)) || isAlive(P(z.w, z.other!.spouse)),
  pays: 'pay',
  ways: [
    {
      key: 'hall', size: 'small', cost: (z) => price(z.w, 60),
      can: (z, h) => z.w.venues.some((v) => (v.proprietor === h.id || (v.owner === h.outfitId && h.outfitId !== null && h.rank !== 'associate')) && ['restaurant', 'nightclub', 'social_club', 'union_hall'].includes(v.kind) && !(v.closedUntil && v.closedUntil > z.w.day)),
      label: (z, h) => `"Have it at ${hallOf(z, h)}. The band owes me a night." (${money(price(z.w, 60))})`,
      hint: () => 'A Sunday with the shutters down. It costs you the food.',
      able: (z, h) => `can give them ${hallOf(z, h)} for the day`,
      what: (z, h) => `gave ${booked(z)} a wedding party at ${hallOf(z, h)}`,
      good: () => undefined,
      told: (z, h) => [`${hallOf(z, h)} will be shut to the public, with paper streamers and a ham the size of a child. The band has been told to know nothing but waltzes until nine.`],
    },
    {
      key: 'parish', size: 'small',
      can: (z, h) => CLERGY.has(h.role),
      label: () => '"The parish hall is free that day, and so are the Ladies of the Sodality."',
      hint: () => 'Folding tables, and forty women who can cook.',
      able: () => 'can give them the parish hall and the women who run it',
      what: (z) => `gave ${booked(z)} the parish hall for the wedding`,
      good: () => undefined,
      told: (z) => [`Folding tables, paper cloths, and forty women who have waited all year to show each other what a tray of ziti looks like.`],
    },
    {
      key: 'pay', size: 'small', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"Get the hall. Get the band. Send the bill to me." (${money(z.t.cost)})`,
      hint: () => 'Your envelope will be the one they talk about.',
      able: (z) => `will pay for ${z.about.first}'s wedding`,
      what: (z) => `paid for ${booked(z)}'s wedding`,
      good: () => undefined,
      told: (z) => [`The hall is booked and the band has been paid half. ${z.who.first} has already asked you to sit with the family, and then asked again, in case you had not heard.`],
    },
  ],
  worse: (c, z) => { wed(c, z); return `${z.about.first} ${z.about.last} married ${z.other!.first} ${z.other!.last} on a Tuesday at City Hall, between two other couples. They had lunch at a counter.`; },
};
const hallOf = (z: Z, h: Person) => (z.w.venues.find((v) => (v.proprietor === h.id || (v.owner === h.outfitId && h.outfitId !== null)) && ['restaurant', 'nightclub', 'social_club', 'union_hall'].includes(v.kind) && !(v.closedUntil && v.closedUntil > z.w.day)) ?? placeOf(z.w, h, h.hood))?.name ?? 'the club';
/** They marry, with a party or without one. */
export function wed(c: Ctx, z: Z) {
  const g = z.other, b = z.about;
  if (free(c.w, g) && free(c.w, b) && !isAlive(P(c.w, g.spouse)) && !isAlive(P(c.w, b.spouse))) wedding(c, g, b);
}

// ---------------------------------------------------------------- the draft board

const drafted: KindDef = {
  key: 'draft', days: [22, 40],
  title: (z) => `${z.about.first}'s letter from the draft board`,
  topic: (z) => `${theirs(z)} and the draft board`,
  line: (z) => [`${Theirs(z)} has his letter from the draft board and reports ${onWhen(z.w, z.t.due)}.`],
  ask: (z) => [
    `${Theirs(z)} has his letter. He reports ${onWhen(z.w, z.t.due)}. ${He(z.who)} has it with ${him(z.who)}, in its envelope, and keeps checking it is still there.`,
    `The boys two doors down went in the spring, both of them, and there is one gold star in the window now. ${Theirs(z)} reports ${onWhen(z.w, z.t.due)}. He has been doing push-ups.`,
  ],
  home: (z) => [`${Yours(z)} has his letter from the draft board and reports ${onWhen(z.w, z.t.due)}. He put it on the table next to the bread, and nobody has moved it.`],
  find: (c, p) => {
    const { w } = c;
    const y = yearOf(w.day);
    if (y < 1942 || w.day > dayOf(1945, 2)) return undefined;
    const k = adultKin(c, p, (q) => q.sex === 'm' && (q.father === p.id || q.mother === p.id || q.houseId === w.player.houseId) && age(w, q) >= 18 && age(w, q) <= 28 && free(w, q) && q.id !== w.player.charId && (q.exempt ?? 0) < w.day && !q.career && q.role !== 'priest')[0];
    return k ? { about: k.id, cost: price(w, 300) } : undefined;
  },
  over: (z) => !isAlive(z.about) || isInside(z.w, z.about),
  ways: [
    {
      key: 'board', size: 'large',
      can: (z, h) => CITY.has(h.role) || (inLife(h) && !!friendIn(z.w, h, ['ward', 'council', 'mayor'], z.who.hood)),
      label: () => '"The man who runs that draft board likes a cigar."',
      hint: (z, h) => { const f = friendIn(z.w, h, ['ward', 'council', 'mayor'], z.who.hood); return `${f && !f.self ? `${titled(f)} put him on the board. ` : ''}His folder goes to the bottom of a deep drawer.`; },
      able: (z) => `can have ${z.about.first}'s folder lost at the draft board`,
      odds: () => 0.9,
      what: (z) => `kept ${booked(z)} out of the war`,
      good: (c, z) => { z.about.exempt = dayOf(1946); },
      bad: (c, z) => { draft(c, z.about); return true; },
      told: (z) => [`The folder with ${z.about.first}'s name on it has gone to a warehouse in another state. ${He(z.about)} does not know it yet. ${isYou(z) ? 'You will tell him when he stops doing push-ups.' : `${z.who.first} says ${he(z.who)} will tell him when he stops doing push-ups.`}`],
      missed: (z) => [`${z.about.first} found out. He put his jacket on, walked down to the induction centre and stood in line with everybody else. ${isYou(z) ? 'He shook your hand first. He had never done that before.' : `${z.who.first} does not blame you. ${He(z.who)} does not say much at all.`}`],
    },
    {
      key: 'pier', size: 'large',
      can: (z, h) => h.role === 'unionman' || (inLife(h) && (h.rank !== 'associate') && z.w.venues.some((v) => v.owner === h.outfitId && (v.kind === 'pier' || isA(v.racket, 'waterfront')))),
      label: () => '"A man loading ships for the Navy does not get on one."',
      hint: () => 'A card and a hook. Essential work, stamped by the government.',
      able: (z) => `can get ${z.about.first} a card on the Navy pier, where they do not draft`,
      odds: () => 0.9,
      what: (z) => `got ${booked(z)} a card on the Navy pier and out of the draft`,
      good: (c, z) => { z.about.exempt = dayOf(1946); if (z.about.outfitId === null) z.about.role = 'dockworker'; },
      bad: (c, z) => { draft(c, z.about); return true; },
      told: (z) => [`${z.about.first} has a card, a hook and a stamp that says he is essential. He was sick over the side on the first morning, and the ship was tied up.`],
      missed: (z) => [`${z.about.first} worked the pier for a week, loading crates with other boys' unit numbers on them, and then went down and signed the paper himself.`],
    },
    {
      key: 'doctor', size: 'large', cost: (z) => z.t.cost,
      can: () => true,
      label: (z) => `"I know a doctor who hears murmurs." (${money(z.t.cost)})`,
      hint: () => 'He writes a letter. It has worked before, for sons of richer men.',
      able: (z) => `will pay a doctor to find something wrong with ${z.about.first}`,
      odds: () => 0.74,
      what: (z) => `paid the doctor who kept ${booked(z)} out of the war`,
      tried: (z) => `paid a doctor to keep ${booked(z)} home`,
      good: (c, z) => { z.about.exempt = dayOf(1946); },
      bad: (c, z) => { draft(c, z.about); return true; },
      told: (z) => [`The doctor listened to ${z.about.first}'s chest with his eyes shut and heard ${money(z.t.cost)} worth of murmur. He is staying home. ${isYou(z) ? 'You lit a candle, and then a second one for the boys who are going.' : `${z.who.first} lit a candle, and then a second one for the boys who are going.`}`],
      missed: (z) => [`The Army has its own doctor. He read the letter, laughed, and passed ${z.about.first} fit for anything. The money is gone.`],
    },
  ],
  worse: (c, z) => { draft(c, z.about); return `${z.about.first} ${z.about.last} went to the induction centre with a paper bag of sandwiches. ${isYou(z) ? 'You' : z.who.first} walked him as far as the trolley.`; },
};

// ---------------------------------------------------------------- a husband with a temper

const HARD = ['cruel', 'drinker', 'hotblooded'];
const husband: KindDef = {
  key: 'husband', days: [25, 50],
  title: (z) => `${z.about.first}'s husband`,
  topic: (z) => `${theirs(z)}'s husband`,
  line: (z) => [`${Theirs(z)} came home on Sunday with her arm in a scarf. Her husband, ${z.other!.first} ${z.other!.last}, ${has(z.other!, 'drinker') ? 'drinks' : 'has a temper'}.`],
  ask: (z) => [
    `${Theirs(z)} has been wearing her winter coat indoors. ${z.other!.first} ${z.other!.last} married her in front of two hundred people. ${He(z.who)} has not slept since Sunday, and ${he(z.who)} is ${age(z.w, z.who)} years old, and ${z.other!.last} is ${age(z.w, z.other!)}.`,
    `${Theirs(z)} says she fell. She said it in the spring as well. Her husband is ${z.other!.first} ${z.other!.last}, and the whole building hears it, and turns up the radio.`,
  ],
  home: (z) => [`${Yours(z)} came to Sunday dinner with her arm in a scarf and said the stairs were wet. ${z.other!.first} ${z.other!.last} sat next to her and ate two helpings. ${(() => { const m = P(z.w, z.about.mother); return isAlive(m) ? `${m.id === z.w.people[z.w.player.charId]?.mother ? 'Your mother' : m.first} went into the kitchen and ran the tap until the coffee.` : 'Nobody passed him the bread.'; })()}`],
  find: (c, p) => {
    const { w } = c;
    for (const q of adultKin(c, p, (k) => k.sex === 'f' && (k.father === p.id || k.mother === p.id || (p.id !== k.id && k.birthHouse === p.birthHouse && k.father !== undefined && k.father === p.father)))) {
      const h = P(w, q.spouse);
      if (!free(w, h) || h.id === w.player.charId || h.houseId === p.houseId || q.houseId === p.houseId) continue;
      if (HARD.some((t) => has(h, t)) && h.rank !== 'boss') return { about: q.id, other: h.id, cost: 0 };
    }
    return undefined;
  },
  start: (c, z) => { z.about.health = Math.max(30, z.about.health - 15); },
  over: (z) => !isAlive(z.about) || !free(z.w, z.other) || z.about.spouse !== z.other!.id,
  ways: [
    {
      key: 'cells', size: 'large',
      can: (z, h) => (POLICE.has(h.role) || !!friendIn(z.w, h, ['captain', 'detectives'], z.other!.hood) ? true : overHisHead(z.w, h, ['captain'], z.other!.hood) ? 'the captain takes calls from your capo, not from you' : false),
      label: () => '"There is a cell at the precinct with a drain in the floor. One night usually does it."',
      hint: (z, h) => { const f = friendIn(z.w, h, ['captain', 'detectives'], z.other!.hood); return `${f && !f.self ? `${titled(f)} does not care for men like that. ` : ''}Nothing on paper.`; },
      able: (z) => `can have ${z.other!.first} ${z.other!.last} spend a night in the cells`,
      odds: () => 0.85,
      what: (z) => `had ${booked(z)}'s husband taught his manners in the cells`,
      good: (c, z) => tamed(z, 10),
      bad: () => false,
      told: (z) => [`They picked ${z.other!.first} ${z.other!.last} up for loitering outside his own house. He was home by breakfast and has not raised his voice since, and he will not say what the drain is for.`],
      missed: (z) => [`They kept ${z.other!.first} ${z.other!.last} one night and he came out angrier than he went in. It is not finished.`],
    },
    {
      key: 'hands', size: 'large', stat: 'nerve',
      can: (z, h) => inLife(h) && h.sex === 'm' && age(z.w, h) <= 62,
      label: () => '"He won\'t do it again."',
      hint: (z, h) => `Nerve ${skill(h, 'nerve')}. He will not. A policeman may come and ask you where you were.`,
      able: (z) => `can see to it that ${z.other!.first} ${z.other!.last} does not do it again`,
      odds: (z, h) => oddsOf(h, 'nerve', 0.8),
      what: (z) => `broke the arm of ${booked(z)}'s husband`,
      good: (c, z, h) => { tamed(z, 35); hoodHeat(c.w, z.other!.hood, 3); addHeat(h, 3); h.rep.menace = Math.min(100, h.rep.menace + 2); remember(c.w, z.other!.id, h.id, { kind: 'dread', act: 'threatened', w: 26 }); },
      bad: (c, z, h) => { hoodHeat(c.w, z.other!.hood, 4); addHeat(h, 6); remember(c.w, z.other!.id, h.id, { kind: 'wound', act: 'scuffled', w: 10 }); return false; },
      told: (z) => [`${z.other!.first} ${z.other!.last} was found at the bottom of his own stairs. The arm will be six weeks in plaster. He told the hospital the stairs were wet, and the nurse wrote that down, and looked at ${z.about.first}, and shut the folder.`],
      missed: (z) => [`${z.other!.first} ${z.other!.last} is bigger than he looks and he had a friend with him. You both went home bleeding. It is not finished, and a patrolman has your description.`],
    },
    {
      key: 'word', size: 'small', stat: 'presence',
      can: (z, h) => CLERGY.has(h.role) || age(z.w, h) >= 25,
      label: (z, h) => (CLERGY.has(h.role) ? '"I married them. I will go and sit in that kitchen until he talks to me."' : '"I will have a word with him, where he works, in front of his friends."'),
      hint: (z, h) => `Presence ${skill(h, 'presence')}. Some men are ashamed, and some are only annoyed.`,
      able: (z) => `will go and speak to ${z.other!.first} ${z.other!.last}`,
      odds: (z, h) => oddsOf(h, 'presence', inLife(h) && h.standing >= 25 ? 0.68 : 0.46) - (has(z.other!, 'cruel') ? 0.15 : 0),
      what: (z) => `had a word with ${booked(z)}'s husband`,
      good: (c, z) => tamed(z, 0),
      bad: () => false,
      told: (z) => [`You had it by the time clock, with the shift going past. ${z.other!.first} ${z.other!.last} kept nodding after you had finished. ${z.about.first} was in short sleeves on Sunday.`],
      missed: (z) => [`${z.other!.first} ${z.other!.last} said that what goes on in his kitchen is his business, and said it louder the second time. It is not finished.`],
    },
  ],
  worse: (c, z) => { z.about.health = Math.max(15, z.about.health - 25); remember(c.w, z.who.id, z.other!.id, { kind: 'slight', act: 'insulted', w: 20, victim: z.about.id }); return `${z.about.first} ${z.about.last} has lost the hearing in one ear. She told the clinic it was the stove door.`; },
};
function tamed(z: Z, hurt: number) {
  const h = z.other!;
  for (const t of HARD) if (t !== 'hotblooded') loseTrait(h, t);
  h.health = Math.max(25, h.health - hurt);
  z.about.health = Math.min(100, z.about.health + 20);
}

export const HOME_KINDS: KindDef[] = [pinched, locked, sick, burial, school, nuptials, drafted, husband];
