// A house coming apart (schism.ts): the boss hears that a capo is counting men, the player is asked along, or thinks of leaving, or is
// the one counting.
import { NotePart, Later } from '../../directors/parts';
import { bid, brewSchism, end, lean, promise, sc, SENIOR, sitOdds } from '../../schism';
import { gripesOf } from '../../gripes';
import { members } from '../../outfits';
import { startScheme } from '../../schemes';
import { has, isAlive, P, remember } from '../../world';
import type { GripeKey, Schism } from '../../types';
import { EVENT } from '../formula';
import { Esteem } from '../results';
import { addWords } from '../say';
import type { Stage } from '../stage';
import { Found, matter, out } from './kit';

const card = matter({ formula: EVENT, waits: null, dated: true, gone: 'It had settled itself before the letter was opened.', live: (s) => !!sc(s.c, s.x) });
const brew = (s: Stage): Schism => sc(s.c, s.x)!;
const house = (s: Stage) => s.w.outfits[brew(s).outfit];
const leader = new Found((c, x) => P(c.w, sc(c, x)?.leader));
const boss = new Found((c, x) => P(c.w, sc(c, x)?.boss));
const which = new NotePart(() => 0);
const ruthless: (s: Stage) => boolean = (s) => has(s.p('leader')!, 'ruthless');
const cash = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
/** The other capos, and how many of them would go today, at least so much. */
const others = (s: Stage) => members(s.w, house(s)).filter((k) => k.id !== brew(s).leader && k.id !== brew(s).boss && SENIOR.has(k.rank));
const leaning = (s: Stage, at: number) => others(s).filter((k) => lean(s.w, house(s), brew(s), k) >= at).length;

addWords({
  splcause: (s) => sc(s.c, s.x)?.cause ?? '',
  splhouse: (s) => (sc(s.c, s.x) ? house(s).name : ''),
  spllistening: (s) => { const n = leaning(s, 0); return n ? `${n === 1 ? 'One capo is' : `${n} capos are`} listening.` : 'So far nobody is listening, but nobody has told you so either.'; },
  spltill: (s) => cash(Math.min(3000, Math.max(0, house(s).cash) * 0.4)),
  splpurse: (s) => cash(Math.min(3000, Math.max(0, s.you.wealth) * 0.3)),
  splsit: (s) => String(Math.round(sitOdds(s.c, brew(s)) * 100)),
  splwhy: (s) => { const why = String(s.x.why ?? ''); return why.charAt(0).toUpperCase() + why.slice(1); },
  splyes: (s) => { const n = others(s).length; return `${leaning(s, 6)} of the other ${n} ${n === 1 ? 'capo' : 'capos'}`; },
  splleft: (s) => { const n = Math.round((brew(s).until - s.w.day) / 30); return `${Math.max(1, n)} ${n <= 1 ? 'month' : 'months'}`; },
});

const bossCard = card('schism_boss', {
  needs: ['capos in his outfit'],
  cast: { s: which, leader },
  title: `{leader} is counting men`,
  over: { title: 'Somebody is counting men', answers: { wait: 'Leave it' } },
  words: `{leader.full} has been to see people. Over {splcause}, they say, and the way they say it tells you they have heard it from {leader.him}. {spllistening} It will come to a head within three months. Whatever you give the others now, you will not have to give them later.`,
  answers: {
    pay: {
      say: 'Open the till for the capos who wobble', hint: `Up to {spltill} of the family's money goes where it counts. It is what {leader} is doing.`,
      goes: [
        { when: (s) => Math.min(3000, Math.max(0, house(s).cash) * 0.4) < 300, ends: 'There was nothing in the till worth giving, and everybody at the table knew it by Friday.' },
        { does: [(s) => { const o = house(s); o.cash -= bid(s.w, o, brew(s), -1, Math.min(3000, Math.max(0, o.cash) * 0.4)); }], ends: 'You had envelopes sent to the right houses, with nothing written inside. A capo does not need to be told what it is for.' },
      ],
    },
    sit: {
      say: `Sit {leader} down`, hint: `{splsit}% to settle it. If it fails {leader.he} knows you are worried.`,
      goes: [
        {
          odds: (s) => sitOdds(s.c, brew(s)),
          does: [(s) => { const L = s.p('leader')!; end(s.w, brew(s), 'settled'); if (L.gripes) for (const g of gripesOf(L)) L.gripes[g.key] = g.n * 0.4; }, new Esteem('leader', 'listened', 12)],
          ends: `You asked {leader} what {leader.he} wanted, and then you let {leader.him} say all of it. {leader.He} left with a handshake and a promise about the kick-up. Nobody is counting men now.`,
        },
        { does: [(s) => { const sch = brew(s); for (const id of Object.keys(sch.paid)) sch.paid[Number(id)] += 3; }], ends: `{leader} nodded at the right places. {leader.He} left sooner than {leader.he} had to.` },
      ],
    },
    break: {
      say: `Break {leader} in front of the others`,
      hint: [
        [ruthless, `{leader.He} is a soldier by Sunday. The men who liked {leader.him} will remember who did it, and {leader.he} is not a forgiving {leader.man}.`],
        [(s) => !ruthless(s), `{leader.He} is a soldier by Sunday. The men who liked {leader.him} will remember who did it.`],
      ],
      does: [(s) => {
        const sch = brew(s), o = house(s), L = s.p('leader')!, p = s.you;
        end(s.w, sch, 'crushed');
        L.rank = 'soldier'; L.standing = Math.max(0, L.standing - 20);
        remember(s.w, L.id, p.id, { kind: 'humiliation', act: 'crushed_faction', w: 24 });
        for (const k of members(s.w, o)) if (k.id !== L.id && lean(s.w, o, sch, k) > 0) remember(s.w, k.id, p.id, { kind: 'dread', act: 'crushed_faction', w: 14 });
        if (has(L, 'ruthless') && s.rng.chance(0.5) && !s.w.schemes.some((z) => z.owner === L.id && !z.done)) startScheme(s.c, 'murder', L, p, 'the chair he was shamed out of');
      }],
      ends: `{leader} was told in front of six men. {leader.He} was a soldier by the time the coffee came, and nobody offered {leader.him} a seat on the way out.`,
    },
    wait: { say: 'Wait and see', hint: 'The others will decide without you.', ends: 'You said nothing. Several people watched you say it.' },
  },
  auto: 'pay',
});

const asked = card('schism_asked', {
  needs: ['people of his own'],
  cast: { s: which, leader, boss },
  title: `{leader} wants you with {leader.him}`,
  over: { title: 'Somebody wants you with them', answers: { wait: 'Leave it' } },
  words: `{leader.full} finds you after Mass and walks you round the block twice. {leader.He} is leaving {splhouse}, {leader.he} says, over {splcause}, and {leader.he} does not intend to leave alone. "A {leader.man} who gets in early is somebody I remember," {leader.he} says. {boss} has not been told. Everybody else seems to know.`,
  answers: {
    go: {
      say: `Go with {leader.him}`, hint: `Your place goes with you. {boss} will call it a betrayal, and there will be a war to be on the wrong end of.`,
      does: [(s) => { brew(s).player = 'go'; }, new Esteem('leader', 'listened', 10)],
      ends: `{leader} shook your hand with both of {leader.theirs}. "You will not be sorry," {leader.he} said, and it was the kind of thing a {leader.man} says when {leader.he} has already thought about being sorry.`,
    },
    stay: {
      say: 'Stay where you are', hint: `{boss} will remember who stayed. Your own crew stays with you.`,
      does: [(s) => { brew(s).player = 'stay'; }, new Esteem('boss', 'listened', 8)],
      ends: `{leader} took it well, or looked it. You will not be walking round that block again.`,
    },
    wait: { say: 'Say you will think about it', hint: 'You will not be asked twice. What you do is decided by who you are closest to when the season ends.', ends: `{leader} said {leader.he} understood. {leader.He} has the face of a {leader.man} who has already counted you.` },
  },
  auto: 'stay',
});

const walk = card('schism_walk', {
  needs: ['capos in his outfit'],
  live: undefined,
  cast: { why: new NotePart(() => ''), gripe: new NotePart(() => '', true) },
  title: 'You could leave',
  words: `{splwhy}. It has been so for a long time, and men have started saying it to you before you have said it yourself. A few capos would come. A few more would, if they were bought. There would be a war, and nobody ever stays surprised about that.`,
  answers: {
    walk: {
      say: 'Start counting men', hint: `A season of bidding for the other capos, yours and the boss's. Then you go, or you do not.`,
      does: [(s) => {
        const p = s.you, o = s.w.outfits[p.outfitId ?? -1], B = o && P(s.w, o.boss), gripe = (s.x.gripe || undefined) as GripeKey | undefined;
        s.x.went = o && isAlive(B) && brewSchism(s.c, o, p, gripe ? String(s.x.why) : `the way ${B.first} runs ${o.name}`, gripe) ? 1 : 0;
      }],
      goes: [{ when: (s) => !!s.n('went'), ends: 'You started eating in different places. People noticed which places.' }, { ends: 'You said nothing, and it went back where it lives.' }],
    },
    swallow: { say: 'Swallow it', hint: 'You will not be asked again for two years.', ends: 'You said nothing, and it went back where it lives.' },
  },
  auto: 'swallow',
});

const lead = card('schism_lead', {
  cast: { s: which, boss, chosen: new Later() },
  title: 'The bidding',
  over: { answers: { hold: 'Hold your nerve' } },
  words: `{splyes} would go with you today. {boss} has not been idle, and some of the men who were not sure last month have started to lean {boss.his} way. The season ends in {splleft}.`,
  answers: {
    pay: {
      say: 'Pay the men who wobble', hint: `Up to {splpurse} of your own money.`,
      goes: [
        { when: (s) => Math.min(3000, Math.max(0, s.you.wealth) * 0.3) < 300, ends: 'You went through your pockets and then your drawers. It was not enough to be an argument.' },
        {
          does: [(s) => { const spent = bid(s.w, house(s), brew(s), 1, Math.min(3000, Math.max(0, s.you.wealth) * 0.3)); s.you.wealth -= spent; (s.w.ledger ??= []).push({ day: s.w.day, line: 'Money for the capos', amount: -spent }); }],
          ends: 'You sent envelopes to the right houses. A man who takes one has made up his mind to be asked again.',
        },
      ],
    },
    promise: {
      say: 'Promise somebody the second chair', hint: 'The best of the capos hears he would be underboss of the new house. Only once.',
      if: [(s) => brew(s).promised === undefined, 'capos in his outfit'],
      does: [(s) => { const sch = brew(s); promise(s.w, house(s), sch); s.x.chosen = sch.promised !== undefined && s.w.people[sch.promised] ? sch.promised : ''; }],
      goes: [{ when: (s) => !!s.p('chosen'), ends: `You told {chosen.full} the second chair was {chosen.theirs}. {chosen.He} did not argue.` }, { ends: 'There was nobody you could say it to.' }],
    },
    hold: { say: 'Hold your nerve', hint: 'Nothing changes this month.', ends: 'You kept your hands where they could be seen.' },
    drop: {
      say: 'Call it off', hint: 'It ends here. You eat at the table again, and it costs you something.',
      does: [(s) => { const sch = brew(s); end(s.w, sch, 'backed down'); s.you.standing = Math.max(0, s.you.standing - 8); remember(s.w, sch.boss, s.you.id, { kind: 'slight', act: 'made_demands', w: 10 }); }],
      ends: 'You were back at the table on Sunday. Nobody asked, and it was all anyone talked about.',
    },
  },
  auto: (s) => (s.you.wealth > 4000 ? 'pay' : 'hold'),
});

export const SCHISM_CARDS = [bossCard, asked, walk, lead];
