// The letters of a score: the word the men bring back, the night itself, and what comes of it in the weeks after: a capo who
// reads the paper, a watchman with an album of photographs in front of him, a man in the crew who has bought something yellow.
import { asWritten, Caught, Offer, Reckoning } from '../cards/formula';
import { director } from '../director';
import { evMonth, evOpt as opt } from '../events';
import { Later, NotePart, PersonPart, ReasonPart, SumPart, dollars } from '../directors/parts';
import type { Stage } from '../cards/stage';
import { hooks as jobHooks, jobNoun, labelOf } from '../jobs';
import { infl } from '../kit';
import { Cap, first, he, He, nm } from '../text';
import type { Job, Person, World } from '../types';
import { chron, has, isAlive, nid, P, remember, skill, type Ctx } from '../world';
import { hears } from './after';
import { approachOf } from './build';
import { Heard, jobOf, judge, OfTheScore, Owner, Scored, TheJob } from './cardkit';
import { touchHolds } from '../seats';

const round = (n: number) => (n < 200 ? Math.max(5, Math.round(n / 5) * 5) : Math.round(n / 50) * 50);
const era = (w: World, n: number) => round(n * infl(w));
const purse = (c: Ctx, n: number, line: string) => { c.w.people[c.w.player.charId].wealth += n; (c.w.ledger ??= []).push({ day: c.w.day, line, amount: n }); };
const clampP = (p: number) => Math.max(0.06, Math.min(0.95, p));
const listOf = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export interface Doors {
  goIn: (c: Ctx, job: Job) => string; putOff: (c: Ctx, job: Job) => string; callOff: (c: Ctx, job: Job) => void;
  letItRun: (c: Ctx, job: Job) => string; whyNot: (w: World, job: Job) => string | undefined;
}
let d: Doors;

// ---------------------------------------------------------------- before

const WORD = new OfTheScore('score_word', {
  stamp: 'THE FILE', art: 'vault', gone: { title: 'They are back', words: 'It had been settled before you came to it.' },
  title: (_s, j) => `They are back: ${jobNoun(j.def)}`,
  words: ({ c }, j) => { const s = j.score; return `${evMonth(c)}. ${(s?.fresh ?? s?.notes.slice(-3).map((n) => n.s) ?? []).join('\n\n')}`; },
  choices: () => [opt('open', 'Get the file out', 'Look at the plan with what you know now.'), opt('ok', 'Put it with the rest')],
  auto: 'ok',
  chosen: () => undefined,
});
const TONIGHT = new OfTheScore('score_tonight', {
  stamp: 'TONIGHT', art: 'car', gone: { title: 'Tonight', words: 'It is the night.' },
  title: (_s, j) => `Tonight: ${jobNoun(j.def)}`,
  words: ({ c, w }, j) => {
    const p = j.score?.plan;
    if (!p) return `${evMonth(c)}. It is the night.`;
    const men = p.crew.map((id) => P(w, id)).filter((q): q is Person => !!q).map((q) => first(q));
    const a = approachOf(j, p.approach);
    return `${evMonth(c)}. The money is there tonight. ${a.label}. ${men.length ? `${Cap(listOf(men))} ${men.length > 1 ? 'are' : 'is'} downstairs in the car with the engine off.` : 'There is nobody downstairs. You are doing it alone.'}`;
  },
  choices: ({ w }, j) => { const why = j.score?.plan && d.whyNot(w, j); return [why ? { ...opt('go', '"All right. Let us go and get it."', why, why), off: true } : opt('go', '"All right. Let us go and get it."'), opt('later', '"Not tonight."', 'It comes round again in about a week. The place has that week to notice things.'), opt('off', '"It smells wrong. Burn it."', 'The file goes in the stove.')]; },
  auto: 'go',
  chosen: ({ c }, j, k) => { if (j.done) return; if (k === 'go') return d.goIn(c, j) || undefined; if (k === 'later') return d.putOff(c, j); d.callOff(c, j); return j.text; },
});
const NIGHT = new OfTheScore('score_night', {
  stamp: 'TONIGHT', art: 'vault', gone: { title: 'The night', words: 'You are there.' },
  title: (_s, j) => labelOf(j),
  words: ({ c }, j) => `${evMonth(c)}. You are there. ${approachOf(j, j.approach).label}.`,
  choices: () => [opt('run', 'Let them get on with it', 'The men do what they were posted to do, and you hear about it afterwards.')],
  auto: 'run',
  chosen: ({ c }, j) => d.letItRun(c, j),
});

// ---------------------------------------------------------------- after: the short envelope

/** What was missing from it, and something on top. */
const short = ({ w, x }: Stage) => { const j = jobOf(w, x)!, o = j.outfit !== null ? w.outfits[j.outfit] : undefined; return round(Number(x.n) * 0.4 * (o?.kickup ?? 0.2) * 1.3); };
const over = ({ w, x }: Stage) => { const j = jobOf(w, x); return j ? hears(w, j) : undefined; };
const paperOdds = ({ you }: Stage) => clampP(0.42 + (skill(you, 'cunning') - 6) * 0.035);
const neckOdds = ({ you }: Stage) => clampP(0.36 + (skill(you, 'nerve') - 6) * 0.035 + (you.rep.menace > 40 ? 0.06 : 0));
const lose = (kg: number) => (s: Stage) => { remember(s.w, s.p('capo')!.id, s.you.id, { kind: 'betrayal', act: 'skimmed', w: kg }); s.you.standing = Math.max(0, s.you.standing - 3); };
const handOver = (s: Stage) => { const j = jobOf(s.w, s.x)!, o = j.outfit !== null ? s.w.outfits[j.outfit] : undefined, pay = short(s); purse(s.c, -pay, 'what was missing from the envelope'); if (o) o.cash += pay; };
const slight = (kg: number) => (s: Stage) => remember(s.w, s.p('capo')!.id, s.you.id, { kind: 'slight', act: 'skimmed', w: kg });

const SHORT = new Scored('score_short', {
  stamp: 'THE SHORT ENVELOPE', art: 'envelope', waits: null, mood: 'plain',
  formula: asWritten(new Reckoning('capo')),
  cast: {
    job: new TheJob(), n: new SumPart(() => 0), who: new Later(), capo: new Heard(),
    told: new NotePart((_c, so) => dollars(Number(so.n) * 0.6)),
    pay: new NotePart((c, so) => { const j = jobOf(c.w, so), o = j && j.outfit !== null ? c.w.outfits[j.outfit] : undefined; return dollars(round(Number(so.n) * 0.4 * (o?.kickup ?? 0.2) * 1.3)); }),
  },
  title: [[(s) => !!over(s), '{capo} has read the paper'], [(s) => !over(s), 'Somebody has read the paper']],
  words: '{capo.full} has the paper folded to page three. "{n}," {capo.he} reads, and puts it down between the coffee cups. "You told me {told}." {capo.He} is not shouting. [who?{capo.He} does not say who has been to see {capo.him}, but {who} crossed the street on Tuesday so as not to say good morning.|{capo.He} would like it explained, that is all, by somebody who is good at sums.]',
  auto: ({ you }) => (you.wealth > 600 ? 'pay' : 'paper'),
  // whoever is over him now is the one who is answered
  first: (s) => { const q = over(s); if (q) s.x.capo = q.id; return !!q; },
  answers: {
    paper: {
      is: 'deny', say: '"They count the insurance twice. They always do."',
      shown: { odds: paperOdds, basis: ({ you }) => `leans on cunning, yours is ${skill(you, 'cunning')}`, good: () => 'he lets it lie', bad: () => 'he knows you have lied to him twice' },
      goes: [
        { odds: paperOdds, ends: '{capo.He} thinks about it. "They do, you know," {capo.he} says. {capo.He} turns to the racing.' },
        { does: [lose(16)], ends: '"I telephoned the paper," says {capo}. {capo.He} folds it up small. "You could have said you forgot."' },
      ],
    },
    pay: {
      is: 'pay', say: '"I was bringing you the rest today."', hint: '{pay}: what was missing, and something for {capo.his} feelings.',
      due: short, does: [handOver, slight(4)], ends: '{capo.He} counts it, squares the edges, and puts it away. "There," {capo.he} says. "Now I can enjoy my coffee."',
    },
    neck: {
      is: 'stand', say: '"It was my neck in there. I took what it was worth."',
      shown: { odds: neckOdds, basis: ({ you }) => `leans on nerve, yours is ${skill(you, 'nerve')}`, good: () => 'he thinks more of you', bad: () => 'he will not forget it' },
      goes: [
        { odds: neckOdds, does: [(s) => remember(s.w, s.p('capo')!.id, s.you.id, { kind: 'esteem', act: 'noticed_nerve', w: 8 })], ends: 'Nobody says anything for a time. Then {capo} laughs, once, and pushes the sugar across. "Next time, say so first."' },
        { does: [lose(22)], ends: '"Is that what it was worth?" says {capo}. {capo.He} looks at your neck for some time.' },
      ],
    },
    name: {
      is: 'pay', say: '"Who told you that?"', hint: '{capo.He} may say. It will still cost you {pay}.', if: 'who',
      due: short, does: [handOver, (s) => slight(s.p('who') ? 6 : 4)(s)],
      goes: [
        { when: (s) => !!s.p('who'), odds: 0.6, does: [(s) => remember(s.w, s.you.id, s.p('who')!.id, { kind: 'betrayal', act: 'talked', w: 14 })], ends: '{capo.He} counts it first. "{who}," {capo.he} says, when {capo.he} has finished. "{who.He} had a thin envelope. You want to be careful who you give those to."' },
        { when: (s) => !!s.p('who'), ends: '{capo.He} counts it. "I have a cousin in the garage," {capo.he} says, and does not say which garage.' },
        { ends: '{capo.He} counts it, squares the edges, and puts it away. "There," {capo.he} says. "Now I can enjoy my coffee."' },
      ],
    },
  },
});

// ---------------------------------------------------------------- after: a witness

const man = () => new PersonPart({ anywhere: true, age: [0, 130] });
/** Is there still a man to see, and a night for him to have seen? */
const stillThere = (s: Stage) => isAlive(s.p('who')) && !!jobOf(s.w, s.x);
const known = (s: Stage) => { const j = jobOf(s.w, s.x)!; jobHooks.addHeat?.(s.you, 24); jobHooks.outfitHeat?.(s.w.outfits[j.outfit ?? -1], 3); };
const envelope = ({ w }: Stage) => era(w, 250);
const payOdds = (s: Stage) => (has(s.p('who')!, 'honest') ? 0.55 : 0.9);
const seeOdds = ({ you }: Stage) => clampP(0.55 + (skill(you, 'presence') - 6) * 0.03 + (you.rep.menace > 30 ? 0.08 : 0));

const FACE = new Scored('score_face', {
  stamp: 'A WITNESS', art: 'court', waits: null, mood: 'plain',
  formula: asWritten(new Caught('who')),
  cast: { job: new TheJob(), who: man(), noun: new NotePart((c, so) => { const j = jobOf(c.w, so); return j ? jobNoun(j.def) : 'the job'; }) },
  title: '{who} has been shown some photographs',
  words: 'A detective sat in {who.full}\'s kitchen on Thursday with an album on his knees and turned the pages for an hour. {who.full} was there in the building, the night of {noun}. {who.He} stopped at your picture, went on, and came back to it. {who.He} has told them {who.he} would like to sleep on it.',
  auto: ({ you }) => (you.wealth > 400 ? 'pay' : 'leave'),
  first: stillThere,
  answers: {
    pay: {
      is: 'spare', say: 'Send something round, for {who.his} trouble.',
      shown: {
        odds: payOdds,
        basis: (s) => { const p = s.p('who')!; return has(p, 'honest') ? `they say nobody has ever given ${p.sex === 'm' ? 'him' : 'her'} change ${he(p)} did not count back` : 'most people have a price, and this is above it'; },
        good: (s) => `${he(s.p('who')!)} never saw anybody. ${dollars(envelope(s))}`,
        bad: (s) => `${he(s.p('who')!)} sends it back`,
      },
      due: envelope,
      does: [(s) => { const p = s.p('who')!, n = envelope(s); purse(s.c, -n, `for ${nm(p)}'s trouble`); p.wealth += n; }],
      goes: [
        { odds: payOdds, does: [(s) => remember(s.w, s.p('who')!.id, s.you.id, { kind: 'debt', act: 'paid_off', w: 10 })], ends: '{who.full} told the detective it was a very dark night and that {who.he} has never been good with faces. {who.He} has had the front steps painted.' },
        { does: [(s) => { const n = envelope(s); s.p('who')!.wealth -= n; purse(s.c, n, 'sent back'); }, known], ends: 'It came back, in the same envelope, with the flap still wet. The detective has a name to go with the picture now.' },
      ],
    },
    see: {
      is: 'use', say: 'Go and see {who.him} yourself.',
      shown: { odds: seeOdds, basis: ({ you }) => `leans on presence, yours is ${skill(you, 'presence')}`, good: (s) => `${he(s.p('who')!)} remembers how dark it was`, bad: (s) => `${he(s.p('who')!)} rings the detective before you are down the stairs` },
      goes: [
        { odds: seeOdds, does: [(s) => remember(s.w, s.p('who')!.id, s.you.id, { kind: 'dread', act: 'threatened', w: 16 })], ends: 'You had coffee, and you admired the photographs on the piano, and asked their ages. {who.full} has told the detective it could have been anybody.' },
        { does: [known], ends: '{who.He} gave you coffee, and {who.his} hands were steady. Then {who.he} rang the detective, while you were still on the stairs.' },
      ],
    },
    leave: {
      is: 'leave', say: 'Leave {who.him} alone. {who.He} has had enough of you for one year.', hint: '{who.He} may say nothing. {who.He} may not.',
      goes: [
        { odds: 0.42, does: [known], ends: '{who.He} slept on it. In the morning {who.he} put a finger on your picture and left it there.' },
        { does: [(s) => remember(s.w, s.p('who')!.id, s.you.id, { kind: 'esteem', act: 'decent_on_a_job', w: 5 })], ends: '{who.He} slept on it, and closed the album. "It was dark," {who.he} said. "I had my own troubles."' },
      ],
    },
  },
});

// ---------------------------------------------------------------- after: what was in the box

/** Whoever is sitting when it is answered. */
const sitting = (s: Stage) => { const h = judge(s.w); if (h) s.x.judge = h.id; };
const reward = ({ w }: Stage) => era(w, 900);

const LETTERS = new Scored('score_letters', {
  stamp: 'WHAT WAS IN THE BOX', art: 'envelope', waits: null, mood: 'plain',
  formula: asWritten(new Caught('judge')),
  cast: { reward: new SumPart(({ w }) => era(w, 900)), judge: new Later() },
  title: 'The judge\'s letters',
  words: 'They are in a cigar box on top of your wardrobe: forty-one of them, tied with a ribbon, that came out of the vault with the rest. A judge wrote them to a lady across the river, while his wife was at the sea. He was a long-winded man, on and off the bench, and in every one of them he says to burn it.',
  auto: 'keep',
  answers: {
    sell: {
      is: 'use', say: '"Tell the judge they have been found. Tell him what the reward is."', hint: '{reward}. He will pay it, and he will know who asked.',
      does: [(s) => { const h = judge(s.w); purse(s.c, reward(s), 'a reward, for some letters'); if (h) remember(s.w, h.id, s.you.id, { kind: 'humiliation', act: 'squeezed', w: 10, witnesses: 0 }); }],
      ends: 'He sent his clerk with it, in small notes. The clerk had been told to count them, and counted them twice: the letters, not the money.',
    },
    keep: {
      is: 'leave', say: 'Leave them on the wardrobe.', hint: [[(s) => !!judge(s.w), 'A judge is worth more than money, and he keeps.'], [(s) => !judge(s.w), 'They may come in.']],
      does: [sitting],
      goes: [
        {
          when: 'judge', does: [(s) => { s.p('judge')!.secrets.push({ id: nid(s.w), kind: 'affair', day: s.w.day, severity: 3, knownBy: [s.you.id] }); touchHolds(); }],
          ends: 'They stay on the wardrobe. {judge.full} has started taking off {judge.his} hat to you, and nobody else can think why.',
        },
        { ends: 'They stay on the wardrobe. The ribbon has started to fade on the side by the window.' },
      ],
    },
    burn: {
      is: 'spare', say: 'Do what the judge asked, forty-one times. Burn them.', hint: 'It costs you nothing but the money.',
      does: [(s) => { const h = judge(s.w); s.you.rep.honour = Math.min(100, s.you.rep.honour + 4); if (h) remember(s.w, h.id, s.you.id, { kind: 'debt', act: 'showed_mercy', w: 16 }); }],
      ends: 'It takes longer than you would think. You read one, about a boating lake, and then you did not read any more. Somebody told the judge. He has not said who.',
    },
  },
});

// ---------------------------------------------------------------- after: loose money

/** What a man says he will do when he has money for the first time, and what he does. */
const LOUD: [what: string, bought: string, text: string][] = [
  ['car', 'a car', 'It is yellow. {who.He} has driven it past the precinct twice with the top down, and the second time {who.he} waved.'],
  ['fur', 'a fur for {who.his} mother', '{who.His} mother wore it to the seven o\'clock, in June. The priest asked her about it from the altar steps, and she told him.'],
  ['ring', 'a ring', 'It is on {who.his} little finger. {who.He} points at things with it. Yesterday it was a waiter, and the waiter told his brother-in-law, who is a sergeant.'],
  ['drinks', 'the bar a drink', 'The whole bar, four nights running, off a roll with a rubber band round it. {who.He} has started telling them where {who.he} got it, and stopping just before the end.'],
  ['horse', 'a horse', 'Half of one. It ran on Saturday and came in after the ambulance. {who.He} was photographed with it, and the photograph is in the paper, with {who.his} name spelled right.'],
];
const talk = (s: Stage) => { const j = jobOf(s.w, s.x)!; jobHooks.addHeat?.(s.p('who')!, 16); jobHooks.addHeat?.(s.you, 9); jobHooks.hoodHeat?.(s.w, j.hood, 6); };
const stopOdds = ({ you }: Stage) => clampP(0.6 + (skill(you, 'presence') - 6) * 0.03);

const LOUD_MONEY = new Scored('score_loud', {
  stamp: 'LOOSE MONEY', art: 'car', waits: null, mood: 'plain',
  formula: asWritten(new Caught('who')),
  cast: {
    job: new TheJob(), who: man(),
    what: new ReasonPart(Object.fromEntries(LOUD.map(([k], i) => [k, (_c: Ctx, so) => Number(so.who) % LOUD.length === i]))),
    ago: new NotePart((c, so) => { const weeks = Math.round((c.w.day - (jobOf(c.w, so)?.score?.end?.day ?? c.w.day)) / 7); return `${Math.max(1, weeks)} ${weeks > 1 ? 'weeks' : 'week'}`; }),
    noun: new NotePart((c, so) => { const j = jobOf(c.w, so); return j ? jobNoun(j.def) : 'the job'; }),
    one: new NotePart((c, so) => (c.w.people[Number(so.who)]?.sex === 'f' ? 'her' : 'the man')),
  },
  title: LOUD.map(([k, bought]): [string, string] => [`what:${k}`, `{who} has bought ${bought}`]),
  words: LOUD.map(([k, , text]): [string, string] => [`what:${k}`, `${text} It is {ago} since {noun}.`]),
  auto: 'stop',
  first: stillThere,
  answers: {
    stop: {
      is: 'punish', say: '"It goes back tomorrow. Say it was your uncle\'s."',
      shown: { odds: stopOdds, basis: ({ you }) => `leans on presence, yours is ${skill(you, 'presence')}`, good: (s) => `${he(s.p('who')!)} does it, and sulks`, bad: (s) => `${he(s.p('who')!)} says yes, and does not do it` },
      goes: [
        { odds: stopOdds, does: [(s) => remember(s.w, s.p('who')!.id, s.you.id, { kind: 'slight', act: 'shouted_at_on_job', w: 3 })], ends: 'It went back. {who} walked home in the rain, on purpose, past your window.' },
        { does: [talk], ends: '{who.He} said yes three times. On Sunday it was outside the church again. A man in a brown suit was writing something down.' },
      ],
    },
    hold: {
      is: 'use', say: '"Give me what is left. You can have it back by the month."', hint: 'It stops. {who.He} will feel like a {who.boy} with a savings book.',
      does: [(s) => remember(s.w, s.p('who')!.id, s.you.id, { kind: 'slight', act: 'kept_down', w: 7 })],
      ends: '{who.He} put it on the table a roll at a time, watching each one go. You gave {who.him} a receipt. {who.He} did not think it was funny.',
    },
    let: {
      is: 'leave', say: '"Let {one} enjoy {who.self}."', hint: '{who.He} will love you for it. So will the detective bureau.',
      does: [(s) => remember(s.w, s.p('who')!.id, s.you.id, { kind: 'bond', act: 'fat_share', w: 7 }), talk],
      ends: '{who} has had the week of {who.his} life. A detective from the bureau has had it with {who.him}, two tables away.',
    },
  },
});

// ---------------------------------------------------------------- after: the insurance

const THING: Record<string, string> = { jeweller: 'one ring, with a family\'s initials in it', loft: 'a sable, with a name sewn in the lining', bonds: 'the ones with numbers they can read', gallery: 'the picture', gems: 'the largest of the stones' };

const BACK = new Scored('score_back', {
  stamp: 'WHAT WAS IN THE BOX', art: 'envelope', waits: null, mood: 'plain',
  formula: asWritten(new Offer('boss')),
  cast: { job: new TheJob(), n: new SumPart(() => 0), thing: new NotePart((c, so) => THING[jobOf(c.w, so)?.def ?? ''] ?? 'some of it'), boss: new Owner() },
  title: 'A man from the insurance',
  words: 'He has a brown case and a clean handkerchief, and before he sits down he wants it understood that he is not a policeman. His company would give {n} to have {thing} back, and would not ask where it had been. "We find it is cheaper," he says. He says it without shame, like a man giving you the price of coal.',
  auto: 'sell',
  first: (s) => !!jobOf(s.w, s.x),
  answers: {
    sell: {
      is: 'take', say: '"A friend of mine might have seen it somewhere."', hint: '{n}. One in eight of these men is a policeman after all.',
      goes: [
        { odds: 1 / 8, does: [(s) => jobHooks.addHeat?.(s.you, 26)], ends: 'You met the man on a bench by the reservoir. He opened the brown case, and there was a badge in it. He let you walk away. He wanted you to know that he could.' },
        { does: [(s) => purse(s.c, s.n('n'), 'from the insurance company')], ends: 'You met him on a bench by the reservoir. He looked at it through a glass, wrapped it in the clean handkerchief, and gave you a receipt made out to nobody.' },
      ],
    },
    give: {
      is: 'refuse', say: 'Send it back to {boss.full}, with no note.', hint: 'No money. But people hear about a thing like that.', if: 'boss',
      // whoever it was taken from, if he has died since the letter came
      does: [(s) => { const b = P(s.w, jobOf(s.w, s.x)!.score?.real.boss); if (b) s.x.boss = b.id; }],
      goes: [
        {
          when: (s) => !!s.p('boss'),
          does: [(s) => { const b = s.p('boss')!, y = s.you; y.rep.honour = Math.min(100, y.rep.honour + 5); y.rep.generosity = Math.min(100, y.rep.generosity + 3); remember(s.w, b.id, y.id, { kind: 'debt', act: 'showed_mercy', w: 14 }); chron(s.w, { kind: 'action', text: `Something stolen from ${nm(b)} came back in the post, in brown paper. The police have asked the postman, who has asked to be left alone.`, people: [b.id], houses: [b.houseId], weight: 1, public: true }); }],
          ends: 'It went in the post, in brown paper, with too many stamps. {boss.full} has put a candle in the window, and nobody will say for whom.',
        },
        { ends: 'The man put on his hat. The card had a telephone number on it, and nothing else.' },
      ],
    },
    no: { is: 'refuse', say: '"You have the wrong address."', hint: 'The man puts his card on the table and goes.', ends: 'The man put on his hat. The card had a telephone number on it, and nothing else.' },
  },
});

export const SCORE_LETTERS = [WORD, TONIGHT, NIGHT, SHORT, FACE, LETTERS, LOUD_MONEY, BACK];
export function wireAfterLetters(doors: Doors) { d = doors; director.add(...SCORE_LETTERS); }
