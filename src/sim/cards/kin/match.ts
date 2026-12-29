// The letters of a marriage: a match offered, answered or run away from, and the wedding.
import { gatherHooks } from '../../gather/hooks';
import { breakOff, elderOf, hold, agree, will } from '../../matches';
import { ReasonPart, SumPart, dollars } from '../../directors/parts';
import type { MatchTerms, Person } from '../../types';
import { isAlive, loyalty, P, remember, skill } from '../../world';
import { era, pocket } from '../../unions';
import { first, He, his, nm } from '../../text';
import { Slight, Bond, Wound } from '../results';
import { addWords } from '../say';
import type { Stage, When } from '../stage';
import { given, Named, Short } from './kit';

const FAMILY = 'THE FAMILY';
const GONE = 'By the time you answered there was nothing left to answer.';
const free = (s: Stage, id: number) => { const p = s.w.people[id]; return isAlive(p) && !isAlive(P(s.w, p.spouse)); };
const mine: When = (s) => s.n('kid') === s.you.id;
const notMine: When = (s) => s.n('kid') !== s.you.id;
const peace: When = 'peace:1';
const elderNow = (s: Stage) => elderOf(s.w, s.p('other')!);
const house = (s: Stage) => s.w.houses[s.p('other')!.houseId]?.name ?? 'other';
const match = (s: Stage) => s.w.matches?.find((m) => m.id === s.n('match'));
const terms = (s: Stage): MatchTerms => ({ cash: s.n('cash'), place: s.n('place') >= 0 ? s.n('place') : undefined, pact: !!s.n('pact') || undefined, even: !!s.n('even') || undefined, bury: !!s.n('bury') || undefined });
/** What the young one makes of it, as it stood when the letter was written. */
const mood = (ok: (n: number) => boolean) => (c: { w: Stage['w'] }, x: Record<string, number | string>) => { const k = c.w.people[Number(x.kid)], o = c.w.people[Number(x.other)]; return !!k && !!o && ok(will(c.w, k, o).n); };
const half = (s: Stage) => Math.round((s.n('cash') + s.n('was')) / 20) * 10;
/** What the other side would come down to, if asked to do better. */
const better = (s: Stage) => {
  const cash = s.n('cash'), e = elderNow(s);
  return Math.round(Math.max(cash - Math.max(era(s.w, 150), Math.round(Math.abs(cash) * 0.5)), -Math.max(0, e.wealth) * 0.4) / 10) * 10;
};
const said = (does: (s: Stage) => string) => (s: Stage) => { s.x.said = does(s); };
const due = (s: Stage) => match(s)?.terms?.cash ?? 0;

addWords({
  knHouse: house,
  knCash: (s) => dollars(Math.abs(s.n('cash'))),
  knWas: (s) => dollars(s.n('was')),
  knHalf: (s) => dollars(Math.abs(half(s))),
  knDue: (s) => dollars(Math.abs(due(s))),
  knElder: (s) => nm(elderNow(s)),
  knElderHe: (s) => He(elderNow(s)),
  knToHim: (s) => { const e = s.p('elder')!, o = s.p('other')!; return e.id === o.id ? `${first(e)} ${his(e)} own self` : first(o); },
  knSide: (s) => String(s.x.side ?? house(s)),
  knSaid: (s) => String(s.x.said ?? ''),
  knFound: (s) => String(s.x.found ?? ''),
});

const lost = { when: (s: Stage) => !free(s, s.n('kid')) || !free(s, s.n('other')), ends: GONE };

// ---------------------------------------------------------------- making a match

const offerCast = {
  kid: new Named(), other: new Named(), elder: new Named(), cash: given(), peace: given(true),
  money: new ReasonPart({ theirs: (_c, x) => Number(x.cash) < 0, ours: (_c, x) => Number(x.cash) > 0, none: (_c, x) => !Number(x.cash) }, true),
  mood: new ReasonPart({ keen: mood((n) => n >= 10), fine: mood((n) => n >= 0 && n < 10), yours: mood((n) => n >= -8 && n < 0), against: mood((n) => n < -8) }, true),
};
const PEACE = `The two sides had got as far as the coffee when somebody mentioned that {other.full} isn't married, and`;
const SENT = `{elder.full} sent a cousin, and the cousin talked about the weather for half an hour before he got to {knToHim}. {other.He} is {other.age}.`;
const LIKE = `The {knHouse}s would like it known that they've noticed.`;
const MONEY = `[money:theirs? They'd put {knCash} with it.][money:ours? They think {knCash} from you would show respect.][money:none? Nobody has said a word about money, so somebody will.]`;
const ASKED = `You asked {kid} what {kid.he} thought. [mood:keen? {kid.He} said {kid.he} supposed it would be all right, and went to look in the mirror.][mood:fine? {kid.He} said {kid.he} didn't mind.][mood:yours? {kid.He} said it was up to you, in a voice like a door closing.][mood:against? {kid.He} said {kid.he} would sooner marry the cousin.]`;

const offer = new Short('match_offer', {
  stamp: FAMILY, art: 'church', waits: 45, cast: offerCast, auto: 'yes',
  title: [[peace, 'A wedding to end it'], [['!peace:1', mine], 'A match for you'], [['!peace:1', notMine], 'A match for {kid}']],
  words: [
    [[peace, mine], `${PEACE} neither are you. Everybody looked into their cups. ${MONEY}`],
    [[peace, notMine], `${PEACE} neither is {kid}. Everybody looked into their cups. ${MONEY}\n\n${ASKED}`],
    [['!peace:1', mine], `${SENT} You are {kid.age}. ${LIKE} ${MONEY}`],
    [['!peace:1', notMine], `${SENT} {kid} is {kid.age}. ${LIKE} ${MONEY}\n\n${ASKED}`],
  ],
  answers: {
    yes: {
      say: [[(s) => s.n('cash') > 0, '“Tell them yes” ({knCash}, on the day)'], [(s) => s.n('cash') <= 0, '“Tell them yes”']],
      hint: 'The two houses are family from the wedding on. Their trouble will know your address.',
      goes: [lost, { does: [said((s) => agree(s.c, s.p('kid')!, s.p('other')!, { cash: s.n('cash'), bury: !!s.n('peace') || undefined }))], ends: '{knSaid}' }],
    },
    more: {
      if: '!peace:1',
      say: [[(s) => s.n('cash') < 0, '“They can do better than that”'], [(s) => s.n('cash') >= 0, '“And what do they bring?”']], hint: 'They might. Or they might be insulted.',
      goes: [
        lost,
        {
          odds: (s) => 1 - (0.3 + skill(s.you, 'presence') * 0.025 + skill(s.you, 'acumen') * 0.015),
          does: [new Slight((s) => [elderNow(s)], 'turned_match_down', 5)],
          ends: `The cousin went away and didn't come back. You hear {knElder} has been saying that {elder.his} grandmother was right about your family.`,
        },
        { when: (s) => better(s) >= s.n('cash'), does: [said((s) => agree(s.c, s.p('kid')!, s.p('other')!, { cash: s.n('cash') }))], ends: `They turned out their pockets, and there was nothing more in them. {knSaid}` },
        { does: [(s) => { const cash = better(s); s.x.found = dollars(s.n('cash') - cash); s.x.said = agree(s.c, s.p('kid')!, s.p('other')!, { cash }); }], ends: `They grumbled, and found another {knFound}. {knSaid}` },
      ],
    },
    no: {
      say: `“It can't be done”`,
      hint: [[peace, 'The peace stands without it, for as long as it stands.'], ['!peace:1', 'They will take it as it is meant.']],
      goes: [lost, { does: [(s) => new Slight((t) => [elderNow(t)], 'turned_match_down', s.n('peace') ? 4 : 7).run(s)], ends: `You said you were honoured. {knElder} knows what honoured means. {knElderHe} says it to people too.` }],
    },
  },
}, { yes: (s) => Math.max(0, s.n('cash')) });

const counter = new Short('match_counter', {
  stamp: FAMILY, art: 'envelope', waits: null, auto: 'walk',
  cast: {
    elder: new Named(), other: new Named(), kid: new Named(), cash: given(), was: given(), place: given(), pact: given(), even: given(), bury: given(),
    had: new ReasonPart({ yes: (_c, x) => Number(x.was) > 0 }, true),
  },
  title: `{elder.full} writes back`,
  words: (['mine', 'theirs'] as const).flatMap((whose) => ([true, false] as const).map((pay) => [
    [whose === 'mine' ? mine : notMine, (s: Stage) => (s.n('cash') >= 0) === pay],
    `It took {elder.full} three pages to get to the number. The first page is about {elder.his} health. The second is about {other}, what a cook, what a head for figures, how there was a dentist asking. The number is at the bottom of the third, very small: ${pay ? `{knCash} from you, on the day, and {other} can marry ${whose === 'mine' ? 'you' : '{kid}'}.` : `they'll give {knCash} with {other.him}, and not a dollar over.`} [had? You had offered {knWas}.]`,
  ] as const)),
  answers: {
    pay: {
      say: '“Tell them it\'s done”', hint: [[(s) => s.n('cash') > 0, 'You need the money on the day, not before.'], [(s) => s.n('cash') <= 0, 'It is less than you wanted, and it is a yes.']],
      goes: [lost, { does: [said((s) => agree(s.c, s.p('kid')!, s.p('other')!, terms(s)))], ends: '{knSaid}' }],
    },
    half: {
      say: [[(s) => half(s) >= 0, `“{knHalf}, and that's my last word”`], [(s) => half(s) < 0, `“{knHalf} from them, and that's my last word”`]],
      hint: 'They might take it. If they do not, it is over for this season.',
      goes: [
        lost,
        { odds: (s) => 0.35 + skill(s.you, 'presence') * 0.03, does: [said((s) => agree(s.c, s.p('kid')!, s.p('other')!, { ...terms(s), cash: half(s) }))], ends: '{knSaid}' },
        { does: [new Slight('you', 'turned_match_down', 5, 'elder')], ends: `{elder.full} said the dentist was still asking.` },
      ],
    },
    walk: { say: 'Let it go', hint: 'Nobody has been insulted yet.', goes: [lost, { ends: `You didn't write back. In a month {elder.full} will tell people it was {elder.his} idea.` }] },
  },
}, { pay: (s) => Math.max(0, s.n('cash')), half });

const stale = { when: (s: Stage) => !match(s) || !isAlive(s.p('kid') as Person), ends: GONE };

const bolt = new Short('match_bolt', {
  stamp: FAMILY, art: 'door', waits: null, auto: 'talk',
  cast: { match: given(), kid: new Named(), other: new Named() },
  title: `{kid} won't do it`,
  words: `{kid} came down at midnight in a coat, with a suitcase that turned out to have nothing in it but shoes. {kid.He}'s not marrying {other.full}. {kid.He}'s been trying to like {other.him} since you told {kid.him}, and {kid.he} can't stand how {other.he} chews. The hall's paid for. The {knHouse}s have ordered the fish.`,
  answers: {
    go: {
      say: `“Then you won't”`, hint: 'The other family will be shamed in front of everybody, and will know who did it.',
      goes: [stale, { does: [(s) => breakOff(s.c, s.n('match'), false), new Bond('kid', 'let_off_match', 18)], ends: `{kid} cried, and ate a whole plate of cold macaroni standing up. In the morning you drove over there yourself. They let you say all of it on the doorstep, with the neighbours out.` }],
    },
    talk: {
      say: 'Sit up with the kid and talk', hint: `Leans on your presence, and on what {kid} thinks of you.`,
      goes: [
        stale,
        { odds: (s) => 0.25 + skill(s.you, 'presence') * 0.03 + Math.max(0, loyalty(s.w, s.n('kid'), s.you.id)) / 250, ends: `You told {kid.him} about your own mother and father, who didn't speak for the first year and couldn't be got to shut up after. By four in the morning {kid} was unpacking the shoes.` },
        { does: [new Wound('kid', 'married_off', 8)], ends: `It didn't take. {kid.He}'ll go through with it because the fish is ordered, and {kid.he} wants you to know that's why.` },
      ],
    },
    force: {
      say: `“You'll be there, and you'll smile”`, hint: 'There will be a wedding. You will hear about it for thirty years.',
      goes: [stale, { does: [new Wound('kid', 'married_off', 22)], ends: `{kid} looked at you for a while. Then {kid.he} carried the suitcase back up, and you counted the stairs with {kid.him}.` }],
    },
  },
});

// ---------------------------------------------------------------- the day

const over = { when: (s: Stage) => { const m = match(s); return !m || !free(s, m.mine) || !free(s, m.other); }, ends: GONE };
type Size = 'low' | 'mid' | 'high' | 'bare';
/** The day itself, at this size. */
const wed = (k: Size) => (s: Stage) => {
  const { w, c, you: p } = s, m = match(s)!, n = k === 'bare' ? 0 : s.n(k);
  if (k !== 'bare') pocket(w, n, `${first(w.people[m.mine])}'s wedding`);
  s.x.side = house(s);   // before the day moves anybody to another house
  s.x.said = hold(c, m, k === 'high' ? 14 : k === 'mid' ? 8 : k === 'low' ? 0 : -8);
  if (k === 'mid') p.standing = Math.min(100, p.standing + 1);
  if (k === 'high') {
    p.standing = Math.min(100, p.standing + 3);
    const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
    if (o) for (const z of Object.values(w.outfits)) { if (z.dissolved || z === o) continue; if (z.grudges?.[o.id]) z.grudges[o.id] *= 0.85; if (o.grudges?.[z.id]) o.grudges[z.id] *= 0.85; }
  }
  if (k === 'mid' || k === 'high') gatherHooks.own?.(c, 'wedding', k === 'high' ? 16 : 10, m.mine, m.other);
};
const BARE = `It took eleven minutes, and the {knSide} side counted them. {knSaid}`;
const at = (k: 'low' | 'mid' | 'high', ends: string) => [over, { when: (s: Stage) => s.n(k) <= Math.max(0, s.you.wealth), does: [wed(k)], ends }, { does: [wed('bare')], ends: BARE }];

const wedding = new Short('kin_wedding', {
  stamp: FAMILY, art: 'church', waits: null,
  cast: {
    match: given(), kid: new Named(), other: new Named(), low: new SumPart(() => 0), mid: new SumPart(() => 0), high: new SumPart(() => 0),
    due: new ReasonPart({ pay: (c, x) => (c.w.matches?.find((m) => m.id === Number(x.match))?.terms.cash ?? 0) > 0, get: (c, x) => (c.w.matches?.find((m) => m.id === Number(x.match))?.terms.cash ?? 0) < 0 }, true),
  },
  title: [[mine, 'Your wedding'], [notMine, `{kid}'s wedding`]],
  words: ([[mine, 'you marry'], [notMine, '{kid} marries']] as const).map(([when, who]) => [when, `Sunday week, ${who} {other.full}. The aunts have been fighting about the seating since the day it was announced, and there's one table nobody will take, by the kitchen, under the fan. [due:pay? There's {knDue} to go across to the {knHouse}s before the cake.][due:get? There's {knDue} coming to you from the {knHouse}s, and {knElder} has a new wallet for it.] All that's left is how many people get fed. Who comes says a good deal about what kind of marriage it is.`] as const),
  answers: {
    low: { say: 'Family only, at the house ({low})', hint: 'It is legal. People will ask why they were not asked.', goes: at('low', `Your aunt did the food. There was enough left over to feed the ones who weren't asked, and it was sent round to them, which made it worse. {knSaid}`) },
    mid: { say: 'A hall and a band ({mid})', hint: 'The two families start out as they should.', goes: at('mid', `The band knew nine songs and played them all four times. {knSaid}`) },
    high: { say: 'Everybody ({high})', hint: 'Every outfit in the city sends somebody. Men who have not spoken in years have to pass each other the bread.', goes: at('high', `There were four hundred, and a federal man across the street writing down number plates until his pencil went. Two bosses who hadn't spoken since a business with a truck were put either side of a deaf aunt, and by the coffee they were shouting across her about racehorses. {knSaid}`) },
    bare: { say: 'The priest and two witnesses', hint: `It costs nothing, and their family will know it cost nothing.`, goes: [over, { does: [wed('bare')], ends: BARE }] },
  },
  auto: (s) => (s.you.wealth > s.n('mid') * 4 ? 'mid' : 'bare'),
}, { low: (s) => s.n('low'), mid: (s) => s.n('mid'), high: (s) => s.n('high') });

export const MATCH_LETTERS = [offer, counter, bolt, wedding];
