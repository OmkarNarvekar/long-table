// What the people in an umbrella bring to the step: something that they want, and then that they want to stop. (The umbrella's terms and the
// storm list what there is to be had, so they are live cards, beside their mechanic.)
import { remember } from '../../world';
import { SumPart } from '../../directors/parts';
import { Slight } from '../../cards/results';
import { ASKS_C, type AskC } from '../cover/data/asks';
import { fall } from '../cover/friends';
import { didList, friendOf } from '../cover/state';
import { era, lim, me, zOf } from '../kit';
import { him, NotePart, Owes, ReasonPart, sum, type Stage } from './kit';
import { Ledger, Matter, Silent } from './own_cover';

const umbrella = { stamp: 'THE UMBRELLA', art: 'telephone', waits: null } as const;
/** A friend's line is written for either sex, with {n} and {f} for his names. */
const card = (t: string) => t.replace(/\{n\}/g, '{who.full}').replace(/\{f\}/g, '{who}').replace(/\{(He|he|him|his|His)\}/g, '{who.$1}');
const askOf = (k: unknown) => ASKS_C.find((q) => q.key === k)!;
/** One line for each thing that could be asked. */
const each = (line: (a: AskC) => string) => ASKS_C.map((a): [string, string] => [`a:${a.key}`, card(line(a))]);
const theFriend = (s: Stage) => friendOf(s.w, s.n('who'))!;

export const COVER_LETTERS = [
  new Matter('v2_friend_asks', {
    ...umbrella,
    domain: 'notices',
    formula: new Silent('who'),
    cast: { who: him(), a: new ReasonPart(ASKS_C.map((a) => a.key)), cost: new SumPart(({ w }, so) => { const n = askOf(so.a).cost; return n ? era(w, n) : 0; }) },
    title: ASKS_C.flatMap((a) => a.t.map((t): [string, string] => [`a:${a.key}`, card(t)])),
    words: each((a) => a.x),
    auto: (s) => (s.you.wealth > era(s.w, askOf(s.x.a).cost ?? 0) * 4 ? 'yes' : 'no'),
    answers: {
      yes: {
        is: 'help', say: ASKS_C.map((a): [string, string] => [`a:${a.key}`, `${card(a.yes[0])}${a.cost ? ': ${cost}' : ''}`]), hint: each((a) => a.yes[1]), cost: 'cost',
        does: [new Ledger('cost', 'something for {who.name}'), (s) => { const a = askOf(s.x.a), f = theFriend(s); f.load = lim(f.load - a.eases); f.warm = lim(f.warm + a.warms); a.does?.(zOf(s.c), f); }, new Owes('who', 'v2_cover_saw', 14)],
        ends: each((a) => a.ends),
      },
      no: {
        is: 'refuse', say: each((a) => a.no[0]), hint: each((a) => a.no[1]),
        does: [(s) => { const a = askOf(s.x.a), f = theFriend(s); f.warm = lim(f.warm - a.cools); if (a.cools) new Slight('who', 'refused_favour', 4).run(s); if (a.key === 'conscience') f.load = lim(f.load + 14); }],
        ends: each((a) => a.without),
      },
    },
  }, {
    turns: (x) => `cv:${String(x.a)}`,
    settled: (s) => (theFriend(s) ? undefined : `${s.p('who')!.first} had stopped needing it by then.`),
  }),

  new Matter('v2_friend_bends', {
    ...umbrella,
    formula: new Silent('who'),
    cast: { who: him(), did: new NotePart(({ w }, so) => { const f = friendOf(w, Number(so.who)); return f?.did.length ? didList(f) : ''; }, true), cost: sum(160) },
    title: ['{who} wants to stop', '{who} can\'t sleep', 'One more, and then no more'],
    words: ['{who.full} didn\'t sit down. {who.He} said that {who.he} was going to say it standing up, or {who.he} wouldn\'t say it.', '{who.full} has lost eleven pounds. {who.He} told you so, as if you might have found them.', '{who.full} asked to meet you in a church, and it wasn\'t to pray.']
      .map((t) => `${t} [did? {who.He} counted it off on {who.his} fingers. {who.He} {did}.|] "I'm only one person," {who.he} said.`),
    auto: 'rest',
    answers: {
      rest: { is: 'help', say: 'Leave {who.him} alone for a season', hint: '{who.He}\'ll be no use to you for four months, and {who.he}\'ll be all right.', does: [(s) => { const f = theFriend(s); f.south = s.w.day + 120; f.load = lim(f.load - 45); f.warm = lim(f.warm + 10); }], ends: '{who.full} sat down, then. {who.He} hadn\'t thought that you\'d say it.' },
      pay: { is: 'help', say: 'Something for {who.his} trouble: {cost}', hint: 'It helps. It always helps, for a time.', cost: 'cost', does: [new Ledger('cost', '{who.name}\'s trouble'), (s) => { const f = theFriend(s); f.load = lim(f.load - 28); f.warm = lim(f.warm + 2); }], ends: '{who.full} looked at it, and put it in {who.his} hat, and put the hat on.' },
      go: { is: 'help', say: 'Let {who.him} stop', hint: 'Shake {who.his} hand. {who.He} knows what {who.he} knows, and {who.he}\'ll be grateful.', does: [(s) => { fall(s.c, theFriend(s), 'gone'); remember(s.w, s.n('who'), me(s.w).id, { kind: 'debt', act: 'v2_cover_let_go', w: 18 }); }], ends: '{who.full} shook your hand for a long time. {who.He} crosses the road when {who.he} sees you now, and lifts {who.his} hat from the other side.' },
      lean: { is: 'refuse', say: 'Remind {who.him} what {who.he}\'s done', hint: 'All of it, in order. {who.He}\'ll go on. {who.He} won\'t forgive you.', does: [(s) => { const f = theFriend(s); f.load = lim(f.load - 12); f.warm = lim(f.warm - 34); }, new Slight('who', 'v2_cover_held', 18)], ends: 'You had the dates. {who.full} listened to all of them. "I see," {who.he} said. {who.He}\'ll be at {who.his} desk on Monday.' },
    },
  }, {
    turns: () => 'cv:bend',
    settled: (s) => (theFriend(s) ? undefined : `${s.p('who')!.first} had made up ${s.p('who')!.sex === 'f' ? 'her' : 'his'} own mind.`),
  }),
];
