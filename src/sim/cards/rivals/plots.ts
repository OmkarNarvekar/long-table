// Plots from the other end of them: somebody wants the player in his, the player's own has come to nothing at the table, or the
// man it was for has seen. schemes.ts and talk/plots.ts bring them.
import { warn } from '../../acts';
import { grantFavour, settleFavour } from '../../favours';
import { infl } from '../../kit';
import { startOp } from '../../ops';
import { startScheme } from '../../schemes';
import { splitOutfit } from '../../family';
import type { Cast } from '../../director';
import { SumPart } from '../../directors/parts';
import { backersOf } from '../../talk/plots';
import { endWord, wordOn } from '../../talk/word';
import { outfitFor } from '../../talk/wants';
import { him, nm } from '../../text';
import type { Person } from '../../types';
import { getRel, has, isAlive, loyalty, remember, skill, type Ctx } from '../../world';
import { EVENT } from '../formula';
import type { Line } from '../say';
import type { Stage, When } from '../stage';
import { blank, flag, Found, me, named, note, rivals } from './kit';

// ---------------------------------------------------------------- somebody is one short

const lost = 'It came to nothing. One of them was dead before the month was out.';
const owner = (s: Stage) => s.p('owner')!;
const target = (s: Stage) => s.p('target')!;
const scheme = (c: Ctx, x: Cast) => c.w.schemes.find((q) => q.id === Number(x.scheme));
const favour = (s: Stage) => s.w.favours.find((q) => q.id === Number(s.x.favour) && q.status === 'open');
const pledged = (c: Ctx, x: Cast) => wordOn(c.w, me(c).id, 'join', { to: Number(x.owner), who: Number(x.target) });
const reason = (c: Ctx, x: Cast) => scheme(c, x)?.reason ?? '';
const debt = (x: Cast) => Number(x.favour) >= 0;
/** He is in it, and whatever was owed or promised is paid. */
const get = (s: Stage) => {
  const q = scheme(s.c, s.x), f = favour(s), pledge = pledged(s.c, s.x);
  if (q && !q.done && !q.accomplices.includes(s.you.id)) q.accomplices.push(s.you.id);
  if (f) settleFavour(s.c, f, true, s.you, owner(s));
  if (pledge) endWord(s.c, pledge, 'kept');
};
const broke = (s: Stage) => { const pledge = pledged(s.c, s.x); if (pledge) endWord(s.c, pledge, 'broken'); };
const asked = rivals('asked_to_join', {
  formula: EVENT, stamp: 'A REQUEST', art: 'alley', waits: null, gone: lost,
  cast: {
    owner: named(), target: named(), scheme: note(() => -1), favour: note(() => -1),
    beating: flag((c, x) => scheme(c, x)?.kind === 'beating'),
    why: flag((c, x) => !!reason(c, x) && !/^(your order|pressure)$/.test(reason(c, x))),
    reason: note((c, x) => reason(c, x) || '-'),
    debt: flag((_c, x) => debt(x)),
    pledge: flag((c, x) => !!pledged(c, x)),
    told: flag((c, x) => !debt(x) && !!pledged(c, x)),
    paid: new SumPart(() => 0), got: blank(), found: blank(),
  },
  title: `{owner.full} needs somebody`,
  words: `{owner.full} walked you twice round the block before {owner.he} said it. [beating?{target.full} is to be hurt, and {owner.he} wants somebody there who will know when to stop.|{target.full} is to die, and {owner.he} is one short.] [why?{owner.He} says it is for {reason}.] [debt?{owner.He} mentioned what your house owes {owner.theirs}. {owner.He} mentioned it to a lamp post, but you were standing next to it.] [told?You had told {owner.him} you would be there.]`,
  answers: {
    join: {
      say: `Tell {owner.him} you are in it`, hint: [['debt', 'And the debt is paid. You will be part of whatever comes after.'], ['!debt', 'You will be part of it, and of whatever comes after.']],
      does: [(s) => { get(s); remember(s.w, owner(s).id, s.you.id, { kind: 'bond', act: 'in_it_together', w: 13 }); }],
      ends: `{owner} put a hand on the back of your neck and left it there a moment. You will be told the day on the day.`,
    },
    price: {
      say: 'Ask what is in it for you',
      hint: [[(s) => debt(s.x) || !!pledged(s.c, s.x), 'It is an odd time to ask.'], [(s) => !debt(s.x) && !pledged(s.c, s.x), `{owner.He} may think less of you. {owner.He} may also have an envelope.`]],
      does: [(s) => {
        const o = owner(s), n = Math.round((has(o, 'greedy') ? 60 : 160) * infl(s.w) / 10) * 10;
        s.x.paid = n;
        s.x.got = !favour(s) && !pledged(s.c, s.x) && o.wealth > n * 2 && s.rng.chance(0.62 - (has(o, 'proud') ? 0.15 : 0)) ? 'yes' : '';
      }],
      goes: [
        {
          when: (s) => !!s.x.got,
          does: [(s) => { const o = owner(s), n = s.n('paid'); o.wealth -= n; s.you.wealth += n; (s.w.ledger ??= []).push({ day: s.w.day, line: `${nm(o)}, for being there`, amount: n }); get(s); }],
          ends: `{owner} had it on {owner.him} already: {paid}, in a tobacco tin. {owner.He} had hoped you would not ask.`,
        },
        {
          does: [(s) => { const o = owner(s), f = favour(s); remember(s.w, o.id, s.you.id, { kind: 'slight', act: 'asked_the_price', w: 8 }); if (f) settleFavour(s.c, f, false, s.you, o); broke(s); }],
          ends: `“Forget it,” {owner} said. “Forget I asked.” {owner.He} walked back the other way.`,
        },
      ],
    },
    refuse: {
      say: 'Say no',
      hint: [['pledge', 'You gave your word. It will be told.'], [['!pledge', 'debt'], 'Refusing a debt is a betrayal, and will be written down.'], [['!pledge', '!debt'], `{owner.He} will remember that you know.`]],
      does: [(s) => {
        const o = owner(s), f = favour(s);
        if (f) settleFavour(s.c, f, false, s.you, o); else if (pledged(s.c, s.x)) broke(s); else remember(s.w, o.id, s.you.id, { kind: 'slight', act: 'refused_favour', w: 8 });
      }],
      ends: `{owner} said {owner.he} understood. {owner.He} asked you, twice, who you were seeing that night, and where.`,
    },
    warn: {
      say: `Say yes, and go and tell {target.full}`, hint: `{target} would owe you a life. {owner} may work out who it was.`,
      does: [(s) => {
        const q = scheme(s.c, s.x), o = owner(s), t = target(s);
        s.x.found = '';
        if (!q || q.done) return;
        q.done = true; q.exposed = true; warn(s.c, s.you, t, o); grantFavour(s.c, s.you, t, 'life', `heard about it in time, and got word to ${him(t)}`);
        if (s.rng.chance(0.35)) { remember(s.w, o.id, s.you.id, { kind: 'betrayal', act: 'gave_up_plot', w: 55 }); broke(s); s.x.found = 'yes'; }
      }],
      goes: [
        { when: (s) => !!s.x.found, ends: `{target} did not sleep at home that night, or for a month of nights. {owner} went through everybody who had known, which was three people, and crossed off two.` },
        { ends: `{target} did not sleep at home that night. {owner} does not know who it was. {owner.He} is being very pleasant to everybody.` },
      ],
    },
  },
  auto: (s) => (loyalty(s.w, s.you.id, Number(s.x.owner)) > loyalty(s.w, s.you.id, Number(s.x.target)) ? 'join' : 'refuse'),
});

// ---------------------------------------------------------------- he is still in the chair

const boss = (s: Stage) => s.p('boss')!;
/** The ones who stood up with the player and are about, as it stands. */
const backers = (c: Ctx, x: Cast): Person[] => { const q = scheme(c, x); return q ? backersOf(c.w, q) : []; };
const up = (s: Stage) => backers(s.c, s.x).length;
const backer = (i: number) => new Found((c, x) => backers(c, x)[i]?.id);
/** The names of the first four, however many there are. */
const listed = (line: (names: string) => string): Line[] => ([['g2', '{g1} and {g2}'], ['g3', '{g1}, {g2} and {g3}'], ['g4', '{g1}, {g2}, {g3} and {g4}']] as const).map(([, names], i) => [[...(['g1', 'g2', 'g3', 'g4'] as const).slice(0, i + 2), (s: Stage) => Math.min(4, up(s)) === i + 2], line(names)] as const);
/** The names may have changed since it was written. */
const fresh = (s: Stage) => { const go = backers(s.c, s.x); for (const i of [0, 1, 2, 3]) s.x[`g${i + 1}`] = go[i]?.id ?? ''; };
const angry = (s: Stage) => has(boss(s), 'cruel') || has(boss(s), 'paranoid') || has(boss(s), 'hotblooded');
const hit = (s: Stage) => startOp(s.c, outfitFor(s.w, boss(s))!, 'hit', boss(s), { target: s.you.id });
const none: When = (s) => !me(s.c) || !outfitFor(s.w, boss(s)) || !isAlive(boss(s));
const LINE = `{boss.full} looked round the table, and took {boss.his} time over it.`;
const SIT = `“Sit down,” {boss.he} said. “The meat's getting cold.”`;
/** And how they came away with him, by how many there were. */
const named4 = (s: Stage) => [1, 2, 3, 4].filter((i) => s.x[`g${i}`]).length;
const walked = (['{g1} and {g2}', '{g1}, {g2} and {g3}', '{g1}, {g2}, {g3} and {g4}'] as const).map((names, i) => ({
  when: [...(['g1', 'g2', 'g3', 'g4'] as const).slice(0, i + 2), 'house', (s: Stage) => named4(s) === i + 2],
  ends: `You took your hat, and there was a sound of chairs. ${names} came down the stairs behind you, and stood about on the pavement, not knowing which way to walk. Nobody came after you that night. The new house has a name before it has a telephone: {house}.`,
}));

const refused = rivals('chair_refused', {
  formula: EVENT, stamp: 'THE TABLE', art: 'table', waits: null,
  cast: {
    boss: named(), scheme: note(() => -1), g1: backer(0), g2: backer(1), g3: backer(2), g4: backer(3),
    count: note((c, x) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'][backers(c, x).length] ?? 'a number'),
    mine: note((c) => String(skill(me(c), 'nerve'))), theirs: note((c, x) => String(skill(c.w.people[Number(x.boss)], 'nerve'))),
    house: blank(),
  },
  title: `{boss} is still in the chair`,
  words: [
    [(s) => up(s) === 0, `${LINE} Every one of them was looking at you. ${SIT}`],
    [['g1', (s: Stage) => up(s) === 1], `${LINE} One of them was on {g1.his} feet, and wishing {g1.he} was not. ${SIT}`],
    [(s) => up(s) > 1, `${LINE} {count} of them were on their feet with you. The rest had found something to look at. ${SIT}`],
  ],
  answers: {
    sit: {
      say: 'Sit down', hint: `It is over. {boss.He} will not forget it, and the ones who stood up will not either.`,
      goes: [
        { when: none, ends: '' },
        {
          does: [(s) => {
            fresh(s);
            s.you.standing = Math.max(0, s.you.standing - 12);
            for (const q of backers(s.c, s.x)) remember(s.w, q.id, s.you.id, { kind: 'slight', act: 'led_me_wrong', w: 11 });
            remember(s.w, s.you.id, boss(s).id, { kind: 'humiliation', act: 'told_to_sit', w: 14, witnesses: 6 });
            if (angry(s) && s.rng.chance(0.3)) hit(s);
          }],
          ends: `You sat down. The others sat down after you, one at a time, and somebody asked for the peppers. [g1?{g1} did not look at you again that evening.]`,
        },
      ],
    },
    walk: {
      say: 'Walk out, and take them with you',
      hint: [[(s) => up(s) < 2, 'You would be walking out alone.'], ...listed((n) => `${n} would come. You would have an outfit of your own, and theirs across the street from it.`)],
      does: [(s) => {
        fresh(s);
        const go = backers(s.c, s.x);
        if (go.length >= 2 && !s.holds(none)) s.x.house = splitOutfit(s.c, outfitFor(s.w, boss(s))!, s.you, go, 'the chair').name;
      }],
      goes: [...walked, { ends: '' }],
    },
    blood: {
      say: `Sit down, and have it out of {boss.him} another way`, hint: `A murder plot, and {boss.he} knows your face now. Nerve {mine} against {theirs}.`,
      goes: [
        { when: none, ends: '' },
        {
          does: [(s) => {
            const p = startScheme(s.c, 'murder', s.you, boss(s), 'the chair', { accomplices: backers(s.c, s.x).filter((q) => skill(q, 'nerve') >= 8).slice(0, 4), noRecruit: true });
            p.progress = 45;
            if (angry(s) && s.rng.chance(0.45)) hit(s);
          }],
          ends: `You sat down. You ate the meat. {boss} passed you the salt before you asked for it, and each of you knew.`,
        },
      ],
    },
  },
  auto: 'sit',
}, { shut: { walk: (s) => (up(s) < 2 ? 'Two men, at the least' : undefined) } });

// ---------------------------------------------------------------- he has seen

const seen = rivals('plot_seen', {
  formula: EVENT, stamp: 'SOMEBODY NOTICED', art: 'telephone', waits: null,
  cast: { target: named() },
  title: `{target} knows`,
  words: `{target.full} has changed {target.his} barber. {target.He} goes home by a different street, and there is a man with {target.him} now who walks on the outside. Nobody told {target.him}. {target.He} saw the same car twice, and could count. Whatever you were getting ready is finished, and {target.he} knows whose it was.`,
  answers: {
    ok: { say: 'Call them all off', ends: '' },
    go: {
      say: `Go and see {target.him}, and say it was never so`, hint: 'Your presence, and your face.',
      goes: [
        { when: (s) => !isAlive(target(s)), ends: '' },
        {
          odds: (s) => { const t = target(s), p = s.you; return Math.max(0.05, Math.min(0.7, 0.18 + (skill(p, 'presence') + skill(p, 'cunning') - skill(t, 'cunning') * 1.4) * 0.025 + (has(t, 'trusting') ? 0.2 : 0) - (has(t, 'paranoid') ? 0.15 : 0))); },
          does: [(s) => {
            for (const m of getRel(s.w, target(s).id, s.you.id)?.mems ?? []) if (m.act === 'plotted_murder') m.w *= 0.45;
            remember(s.w, target(s).id, s.you.id, { kind: 'slight', act: 'made_excuses', w: 4 });
          }],
          ends: `{target} listened with {target.his} head on one side. You were asked where you had been on three different evenings, and you had been somewhere on all three. {target.He} half believes you, and has kept the man on the outside.`,
        },
        { ends: `{target} would not come to the door. A voice behind it said {target.he} was at Mass. It was a Tuesday, and it was {target.his} voice.` },
      ],
    },
  },
  auto: 'ok',
});

export const PLOT_CARDS = [asked, refused, seen];
