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
import { first, He, he, him, nm } from '../../text';
import type { Person } from '../../types';
import { getRel, has, isAlive, loyalty, remember, skill, type Ctx } from '../../world';
import { EVENT } from '../formula';
import { addWords, type Line } from '../say';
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
/** What he says that it is for, by what the plot carries. */
const FOR: Record<string, (o: Person, t: Person) => string> = {
  hatred: (o, t) => `${He(o)} did not say what ${first(t)} had done. ${He(o)} began to, and had to walk on ahead for a minute.`,
  feud: () => 'It is the old business between the two houses, and nobody who started it is living.',
  vendetta: (o) => `There is blood to answer for, ${he(o)} said, and ${he(o)} has been patient.`,
  'an answer for what he did': (o, t) => `It is for what ${first(t)} did to ${him(o)}, and ${he(o)} told you all of it in order, with the times.`,
  'he crossed the wrong man': (o, t) => `${nm(t)} crossed the wrong ${o.sex === 'f' ? 'woman' : 'man'}, ${he(o)} said.`,
  'the table said yes': () => 'The table has said yes to it.',
};
addWords({ plotfor: (s) => { const say = FOR[reason(s.c, s.x)]; return say ? say(owner(s), target(s)) : ''; } });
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
    debt: flag((_c, x) => debt(x)),
    pledge: flag((c, x) => !!pledged(c, x)),
    told: flag((c, x) => !debt(x) && !!pledged(c, x)),
    paid: new SumPart(() => 0), got: blank(), found: blank(),
  },
  title: [`{owner.full} needs somebody`, `{owner} is one short`, `Are you busy on Thursday?`],
  words: [
    `{owner.full} walked you twice round the block before {owner.he} said it. [beating?{target.full} is to be hurt, and {owner.he} wants somebody there who will know when to stop.|{target.full} is to die, and {owner.he} is one short.] {plotfor} [debt?{owner.He} mentioned what your house owes {owner.theirs}. {owner.He} mentioned it to a lamp post, but you were standing next to it.] [told?You had told {owner.him} you would be there.]`,
    `{owner.full} asked after everybody in your house by name, and got one of them wrong, and you knew then that it was not a visit. [beating?It is {target.full}. {owner.He} means to hurt {target.him}, and would like two people there, so that one of them can say enough.|It is {target.full}. {owner.He} did not use the word. {owner.He} turned a cup over on its saucer, and looked at you to see that you had understood.] {plotfor} [debt?“I would not bring up what is owing,” {owner.he} said, and that was how {owner.he} brought it up.] [told?You gave {owner.him} your word on this once, and {owner.he} has come for it.]`,
    `{owner.full} was sitting on the stairs when you came in, a floor below your own, so that nobody at home would hear. [beating?{owner.He} wants {target.full} hurt, and not killed, and does not trust {owner.his} own temper to know the difference.|{owner.He} wants {target.full} dead. {owner.He} has the evening and the place. {owner.He} has counted the people twice, and it comes out one short.] {plotfor} [debt?{owner.He} said that this would settle what your house owes {owner.theirs}, all of it, and {owner.he} would not speak of it again.] [told?“You said you would,” {owner.he} said, and you had.]`,
  ],
  answers: {
    join: {
      say: `Tell {owner.him} you are in it`, hint: [['debt', 'And the debt is paid. You will be part of whatever comes after.'], ['!debt', 'You will be part of it, and of whatever comes after.']],
      does: [(s) => { get(s); remember(s.w, owner(s).id, s.you.id, { kind: 'bond', act: 'in_it_together', w: 13 }); }],
      ends: [
        `{owner} put a hand on the back of your neck and left it there a moment. You will be told the day on the day.`,
        `{owner} nodded, and asked what size your shoes were. {owner.He} did not say why. You have been thinking about the shoes.`,
      ],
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
          ends: [
            `{owner} had it on {owner.him} already: {paid}, in a tobacco tin. {owner.He} had hoped you would not ask.`,
            `“{paid},” {owner} said, before you had finished the question. {owner.He} had two envelopes, and gave you the thick one, and looked sorry about it.`,
          ],
        },
        {
          does: [(s) => { const o = owner(s), f = favour(s); remember(s.w, o.id, s.you.id, { kind: 'slight', act: 'asked_the_price', w: 8 }); if (f) settleFavour(s.c, f, false, s.you, o); broke(s); }],
          ends: [
            `“Forget it,” {owner} said. “Forget I asked.” {owner.He} walked back the other way.`,
            `{owner} felt in {owner.his} pockets, and you thought that it was for the money. It was for a match. {owner.He} said good night to you by your full name.`,
          ],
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
      ends: [
        `{owner} said {owner.he} understood. {owner.He} asked you, twice, who you were seeing that night, and where.`,
        `“Then I was never here,” {owner} said. A neighbour had been out on the landing with a mop since {owner.he} came.`,
      ],
    },
    warn: {
      say: `Say yes, and go and tell {target.full}`, hint: `{target} would owe you a life. {owner} might work out who it was.`,
      does: [(s) => {
        const q = scheme(s.c, s.x), o = owner(s), t = target(s);
        s.x.found = '';
        if (!q || q.done) return;
        q.done = true; q.exposed = true; warn(s.c, s.you, t, o); grantFavour(s.c, s.you, t, 'life', `heard about it in time, and got word to ${him(t)}`);
        if (s.rng.chance(0.35)) { remember(s.w, o.id, s.you.id, { kind: 'betrayal', act: 'gave_up_plot', w: 55 }); broke(s); s.x.found = 'yes'; }
      }],
      goes: [
        { when: (s) => !!s.x.found, ends: [
          `{target} did not sleep at home that night, or for a month of nights. {owner} went through everybody who had known, which was three people, and crossed off two.`,
          `{target} thanked you, and left by the back, and forgot to put the light out. {owner} saw you on the way home, on a street that you have no reason to be on. {owner.He} crossed the road to say good evening.`,
        ] },
        { ends: [
          `{target} did not sleep at home that night. {owner} does not know who it was. {owner.He} is being very pleasant to everybody.`,
          `{target} heard it standing up, with {target.his} dinner in front of {target.him}, and was on a train by nine. {owner} told you about it {owner.self}. “Somebody talked,” {owner.he} said, and you shook your heads over it together.`,
        ] },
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
  title: [`{target} knows`, `{target} can count`],
  words: [
    `{target.full} goes home by a different street now, and there is a man with {target.him} who walks on the outside. Nobody told {target.him}. {target.He} saw the same car twice, and could count. Whatever you were getting ready is finished, and {target.he} knows whose it was.`,
    `You stood in a doorway across from {target.full}'s most evenings that week, with a newspaper. On Friday {target.he} sent you out a chair. It was a good chair, and there was a card on it, with your name spelled right. {target.He} has moved {target.his} bed to the back of the house, and that is the end of what you were getting ready.`,
    `{target.full} said good morning to you by the church and stood where there were people on every side of {target.him}. “How is it coming along?” {target.he} said. There was a man on the steps who watched your hands while you thought of something. It is not coming along. {target.He} knows all of it but the day, and there will not be one now.`,
  ],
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
          ends: [
            `{target} listened with {target.his} head on one side. You were asked where you had been on three different evenings, and you had been somewhere on all three. {target.He} half believes you, and has kept the man on the outside.`,
            `{target} let you swear to it, and then asked you to swear to it on something else, and you did. {target.He} gave you a glass of wine and waited until you had drunk from it. {target.He} half believes you.`,
          ],
        },
        { ends: [
          `{target} would not come to the door. A voice behind it said {target.he} was at Mass. It was a Tuesday, and it was {target.his} voice.`,
          `{target} heard all of it through the letter box. “That is very good,” {target.he} said when you had finished. “Say hello at home.” You could hear a second person in there, laughing.`,
        ] },
      ],
    },
  },
  auto: 'ok',
});

export const PLOT_CARDS = [asked, refused, seen];
