// The bonds that have gone wrong: a man who wasn't there, and a paper that somebody else has bought.
import { addHeat } from '../../law';
import { jail } from '../../prison';
import { PersonPart } from '../../directors/parts';
import { cap, isAlive, known, lim, me, mine, P, skill, free } from '../kit';
import { drop, findOdds, lender, lose, settle } from '../bail/bonds';
import { round5 } from '../bail/kit';
import { SECURITIES } from '../bail/data/securities';
import { wasAsked, whoCould } from '../room';
import { nm } from '../../text';
import { SumPart } from '../../directors/parts';
import type { Cast } from '../../director';
import type { World } from '../../types';
import { EVENT, him, LaterNote, note, NotePart, ReasonPart, Slight, type Stage, them, letters } from './kit';

const courthouse = { stamp: 'THE COURTHOUSE', art: 'court', waits: null } as const;
const find = (w: World, x: Cast) => w.v2?.bail?.bonds.find((b) => b.id === Number(x.b));
const bond = (s: Stage) => find(s.w, s.x)!;
/** Whoever has the paper rings, and he is inside again by supper. */
const inn = (s: Stage) => { const b = bond(s), p = s.p('who')!; drop(s.w, b); if (b.on.key === 'money') SECURITIES.get('money').back(s.c, b); if (free(s.w, p)) jail(s.c, p, 0.4, 'a bond that somebody called in'); };
const lost = (s: Stage) => { s.x.told = lose(s.c, bond(s)); addHeat(s.p('who')!, 25); known(s.w, mine(s.w), 0, -4); };

/** Whoever can be asked to mislay a bond, if there is anybody. */
class Obliging extends PersonPart {
  readonly sole = false;
  constructor() { super({ age: [0, 130], anywhere: true, optional: true }); }
  fits(c: Parameters<PersonPart['fits']>[0]): [number, number][] { const q = whoCould(c, 'bench')[0]; return q ? [[q.who, 1]] : []; }
}
/** Whoever runs the outfit that bought it. */
class Buyer extends PersonPart {
  readonly sole = false;
  constructor() { super({ age: [0, 130], anywhere: true, optional: true }); }
  fits({ w }: Parameters<PersonPart['fits']>[0], so: Cast): [number, number][] { const b = w.outfits[Number(so.o)]?.boss; return b !== undefined && w.people[b] ? [[b, 1]] : []; }
}
const letter = letters(courthouse);

export const BAIL_LETTERS = [
  letter('v2_bond_ran', {
    settled: (s) => (find(s.w, s.x) ? undefined : { said: 'It had been settled by the time that you got there.' }),
    formula: EVENT,
    cast: {
      who: him(),
      lender: new NotePart(({ w }, so) => { const b = find(w, so), l = b && P(w, b.by); return l ? nm(l) : 'The bondsman'; }),
      cost: new SumPart(({ w }, so) => find(w, so)?.sum ?? 0),
      behind: new NotePart(({ w }, so) => find(w, so)?.on.t ?? '', true),
      security: new NotePart(({ w }, so) => { const b = find(w, so); return b ? cap(SECURITIES.get(b.on.key).label) : ''; }, true),
      sure: new ReasonPart({ know: ({ w }) => findOdds(w) > 0.75, idea: ({ w }) => findOdds(w) > 0.5 && findOdds(w) <= 0.75, guess: ({ w }) => findOdds(w) <= 0.5 }),
      told: new LaterNote(),
    },
    title: ['{who} wasn\'t there', 'They called the name three times', 'An empty chair at ten o\'clock'],
    words: ['They called {who.full} at ten, and again at ten past. The clerk looked under the bench, for the exercise.', '{who.full}\'s bed hasn\'t been slept in, and the good suitcase is gone. {who.He} left a note for the milkman.', '{who.full} had a haircut on Monday, and paid everybody back on Tuesday. On Wednesday {who.he} was supposed to be in court.']
      .map((t) => `${t} [behind? {lender} has been round already. It's {cost}, and what's behind it is {behind}. You've got until the end of the week.|]`),
    auto: 'lose',
    answers: {
      find: {
        say: 'Go and get {who.him}',
        hint: [['sure:know', 'You know where {who.he}\'d go. If {who.he}\'s in court by Friday, nobody loses anything.'], ['sure:idea', 'You\'ve got an idea. If {who.he}\'s in court by Friday, nobody loses anything.'], ['sure:guess', 'You\'d be guessing. If {who.he}\'s in court by Friday, nobody loses anything.']],
        goes: [
          {
            odds: (s) => findOdds(s.w),
            does: [(s) => { const b = bond(s), p = s.p('who')!; p.hiding = undefined; b.ran = undefined; settle(s.c, b); if (b.why === 'raid') jail(s.c, p, 0.15, 'being late for court'); }, new Slight('who', 'v2_bail_fetched', 6)],
            ends: ['{who.full} was at {who.his} aunt\'s, by the sea, in a hat. {who.He} had sand in {who.his} shoes when {who.he} stood up in court. The magistrate gave {who.him} two months for the hat.', 'You found {who.him} on a railway platform, buying a sandwich. You let {who.him} finish it. {who.He}\'ll do two months, and everybody has got back what they put up.'],
          },
          { does: [lost], ends: '[told? You tried three cousins and a boat. {told}|]' },
        ],
      },
      pay: {
        say: 'Pay the {cost} yourself', hint: 'You keep what you put up, and {who.he} keeps running.', cost: 'cost', booked: 'the bond on {who.full}', if: (s) => { const b = find(s.w, s.x); return !!b && b.on.key !== 'money'; },
        does: [(s) => { const b = bond(s); drop(s.w, b); const l = lender(s.w, b.by); if (l) l.like = lim(l.like + 4); addHeat(s.p('who')!, 25); s.x.told = b.on.key === 'kin' ? 'Somebody\'s mother still has a kitchen.' : `You've got ${b.on.t} back.`; }],
        ends: 'You counted it out on the bondsman\'s desk. [told? {told}|] {who.full} is somewhere with palm trees, or says so on the postcard.',
      },
      lose: { say: 'Let them take it', hint: [['security', '{security}, and {who.he}\'s gone.'], ['!security', 'It\'s gone.']], does: [lost], ends: '[told? {told}|]' },
    },
  }),

  letter('v2_bond_sold', {
    settled: (s) => (find(s.w, s.x) && isAlive(s.p('who')) ? undefined : { said: 'It doesn\'t matter now.' }),
    formula: EVENT,
    gone: 'It doesn\'t matter now.',
    cast: {
      who: him(), by: him(true), o: them(), head: new Buyer(), friend: new Obliging(),
      cost: new SumPart(({ w }, so) => { const b = find(w, so); return b ? round5(b.sum * 0.6) : 0; }),
      how: new NotePart((c) => whoCould(c, 'bench')[0]?.how ?? '', true),
      told: new LaterNote(),
    },
    title: ['Somebody has bought your paper', 'It\'s changed hands', 'The bond is in another drawer'],
    words: [
      'A clerk who likes you has let you know that the bond on {who.full} isn\'t where it was. {o} have it. They gave [by? {by.full}|your bondsman] half of what it\'s worth, on a Monday, in cash. Whoever has the paper can call it in with one telephone call, and {who.he} would be inside again by supper.\n\nNobody has made the call. They\'d like you to know that nobody has.',
      'There was a card for you from {o}, with a picture of the harbour on it. They hoped that you were well. They hoped that {who.full} was well too, and enjoying the air, because they\'ve bought {who.his} bond from [by? {by.full}|your bondsman].\n\nIt takes one telephone call to send {who.him} back in. There was nothing on the card about a call. There was a number.',
      '[by? {by.full}|Your bondsman] had a debt of [by? {by.his}|his] own, and paid it with what was in the drawer. The bond on {who.full} belongs to [head? {head.full}|somebody] now, of {o}. Whoever stands bail for a man can take it back. It takes one telephone call, and he\'s inside again by supper.\n\n[head? {head.full}|He] hasn\'t made the call. [head? {head.He}|He] has only let you know that [head? {head.he}|he] could.',
    ],
    auto: 'let',
    answers: {
      buy: {
        say: 'Buy it back: {cost}', hint: 'It cost them half of that.', cost: 'cost', booked: 'a bond, from {o}',
        does: [(s) => { s.w.outfits[s.n('o')].cash += s.n('cost'); bond(s).held = undefined; }],
        ends: ['It came round by hand, in an envelope with a flower on it. They\'d ironed it.', 'You burnt it in a saucer. It took three matches, and it left a mark on the saucer.'],
      },
      ask: {
        say: 'Ask {friend.full} to lose it', hint: '[how? {how}|] One more thing that {friend.he} has done for you.', if: 'friend',
        does: [(s) => { const q = whoCould(s.c, 'bench')[0]; s.x.asked = q?.key ?? ''; }],
        goes: [
          { when: (s) => !!s.x.asked, does: [(s) => { s.x.told = wasAsked(s.c, String(s.x.asked), 'bench', `Lost the bond on ${nm(s.p('who')!)}`, 1.2); settle(s.c, bond(s)); }], ends: 'They rang, and nobody could find any bond. [told? {told}|]' },
          { does: [inn, new Slight('who', 'v2_bail_let', 12)], ends: [[(s) => s.p('who')?.sex === 'm', 'They came for {who.him} at the barber\'s. {who.He} went with half of {who.his} face shaved.'], 'They came for {who.him} at supper, and let {who.him} finish the soup. {who.He} asked who had made the call, and nobody would say.', '{who.full} was on a ladder, putting up a shelf. They waited for {who.him} to come down. The shelf is still on the floor.'] },
        ],
      },
      steal: {
        say: 'Go and get it out of their drawer', hint: 'Tonight, while they\'re at supper. If you\'re seen, it\'s worse.',
        goes: [
          { odds: (s) => lim(0.42 + (skill(me(s.w), 'cunning') - 9) * 0.035, 0.15, 0.85), does: [(s) => { bond(s).held = undefined; known(s.w, mine(s.w), 3, 5); }], ends: 'It was in the second drawer, under a gun and a birthday card. You took the birthday card as well, and posted it.' },
          { does: [(s) => { const o = s.w.outfits[s.n('o')], us = mine(s.w)?.id ?? -1; (o.grudges ??= {})[us] = (o.grudges[us] ?? 0) + 10; }, inn], ends: 'There was somebody asleep in the chair, and then there wasn\'t. You got out by the kitchen. They made the call before you were home.' },
        ],
      },
      let: { say: 'Let them ring', hint: '{who} goes back in, and knows that you could have paid.', does: [inn, new Slight('who', 'v2_bail_let', 12)], ends: [[(s) => s.p('who')?.sex === 'm', 'They came for {who.him} at the barber\'s. {who.He} went with half of {who.his} face shaved.'], 'They came for {who.him} at supper, and let {who.him} finish the soup. {who.He} asked who had made the call, and nobody would say.', '{who.full} was on a ladder, putting up a shelf. They waited for {who.him} to come down. The shelf is still on the floor.'] },
    },
  }),
];
