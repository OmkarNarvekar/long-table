// The letters of the law: the raid, a man on a quiet job who is making it hard, the job getting out, and the man on the bench.
import { murder } from '../../acts';
import { addHeat } from '../../law';
import { jail } from '../../prison';
import { numberWord } from '../../text';
import { remember } from '../../world';
import { dealOf, patronOf, strike } from '../affiliates';
import { BIG_JOBS, GRADES, SWEEP } from '../data/law';
import { cover, file, L, nameFor, open } from '../law';
import { taken } from '../room';
import { gameOf } from '../small';
import { era, free, heeds, known, leads, lim, me, members, mine, noise, orgOf, orgs, P, pay, skill, v2 } from '../kit';
import { consOf } from '../office';
import { Later, SumPart } from '../../directors/parts';
import { Gain, Result } from '../../cards/results';
import { asWritten, Caught, EVENT, Found, FoundOutfit, letters, Money, named, note, Order, Reckoning, Says, type Stage, sum } from './kit';

const letter = letters({ stamp: 'THE LAW', art: 'badge' });

// ---- the raid
const home = (s: Stage) => s.n('from') < 0;
const loud = (s: Stage) => { const o = mine(s.w); return !!o && orgOf(s.w, o).noise.jobs > 45; };
const menOf = (s: Stage) => { const o = mine(s.w); return o ? members(s.w, o).filter((q) => q.id !== s.you.id && free(s.w, q)) : []; };
const soft = (s: Stage) => (v2(s.w).small?.chances ?? 0) > 0;
const raided = (s: Stage) => { if (v2(s.w).small) gameOf(s.w).trouble = s.w.day; noise(s.w, mine(s.w), 'jobs', -22); };
function inn(s: Stage, n: number, years: number, hot = 0) {
  const o = mine(s.w), g = s.rng.shuffle(menOf(s)).slice(0, n);
  if (g.length && !taken(s.c, g.map((q) => q.id), 'raid', o ? orgOf(s.w, o).hood : s.you.hood, hot)) for (const q of g) jail(s.c, q, years, 'being in the wrong room');
  return g;
}
/** One of the big outfits sends a lawyer. Its name is kept as `lawyer`, and `had` is whether it was they who sent the police. */
function askLawyer(s: Stage) {
  const { w, x, c } = s, o = mine(w), by = P(w, x.rain !== undefined ? w.outfits[Number(x.rain)]?.boss : undefined), f = by ? w.outfits[Number(x.rain)] : orgs(w, 1).filter((q) => q !== o).sort((a, b) => cover(w, b) - cover(w, a))[0];
  if (!f || !o) return;
  open(w, o, f, era(w, 70)); if (!dealOf(w, o.id)) strike(c, o, f, { depth: 'record', leash: 42, cut: 0.2 }); if (by) (v2(w).tried ??= {})[f.id * 1000 + 9] = w.day;
  x.lawyer = f.id; x.had = by ? 1 : 0;
}
const warned = (s: Stage) => !!s.x.says || !home(s);
/** The way over the roofs, and then what came of it. */
const ROOFS = [`You went over four roofs and down through a dentist's.`, `It was two roofs, a washing line, and a skylight that turned out to be open.`, `There's a plank up there for this, and somebody had borrowed it. You jumped.`, `You went out by the attic and along the gutter, holding on to each other's coats.`];
const roofs = (...how: string[]) => ROOFS.map((r, i) => `${r} ${how[i % how.length]}`);
const LAWYER = `{lawyer}'s lawyer was there within the hour. He had very clean shoes, for a wet day. Everybody was out by lunch. You pay them now, every month, and a fifth on top.`;
const lawyered = [
  { when: ['lawyer', (s: Stage) => !!s.x.had], ends: `${LAWYER} He had brought the right number of coats. You'll think about that later.` },
  { when: 'lawyer', ends: LAWYER },
  { ends: [] },
];
function telephone(s: Stage) {
  const { w, rng } = s, o = mine(w), pat = patronOf(w, o);
  if (!pat) return askLawyer(s);
  const d = dealOf(w, o!.id); if (d) { d.leash = lim(d.leash + 6); d.cut = Math.min(0.4, d.cut + 0.03); }
  if (rng.chance(cover(w, pat) + 0.15)) { s.x.call = 'suit'; for (const q of menOf(s).slice(0, 1)) remember(w, q.id, pat.boss!, { kind: 'debt', act: 'v2_umbrella', w: 8 }); return; }
  s.x.call = 'lunch'; inn(s, 1, 0.4);
}

// ---- a man on a quiet job
const calm = (s: Stage) => { const q = L(s.w).quiet!; q.step = Math.max(0, (q.step ?? 1) - 1); };
const isYou = (s: Stage) => s.n('who') === s.you.id;
const hears = (s: Stage) => { const p = s.p('who'); return p ? heeds(s.w, p, me(s.w)) : 50; };
const yours = { when: isYou, does: [calm], ends: ['It was you, as it happens. You have put the catalogue in the stove.', 'It was you, as it happens. You had a word with yourself, and it went better than you\'d expected.'] };

// ---- it is out
const label = (so: Record<string, unknown>) => String(so.label ?? BIG_JOBS.find((b) => b.key === so.what)?.label ?? 'The job');
const theirs = (s: Stage) => s.n('from') >= 0;

// ---- the man on the bench
const bench = (s: Stage) => L(s.w).informant;
const heard = (s: Stage) => { const i = bench(s); if (i) i.ask = undefined; };
const name = (own: boolean) => (s: Stage) => {
  const { w, rng, c } = s, i = bench(s)!, h = P(w, i.handler), g = s.n('grade'), p = nameFor(c, g, own) ?? nameFor(c, Math.max(0, g - 1), own);
  if (!p) { i.trust = lim(i.trust - 5); return; }
  s.x.given = p.id; i.given++; i.names.push(p.id); i.trust = lim(i.trust + 14); i.signs = lim(i.signs + (own ? 17 : 10) + g * 3); addHeat(p, 40); if (rng.chance(0.65)) jail(c, p, rng.int(1, 3 + g * 2), 'something that somebody knew'); noise(w, mine(w), 'jobs', -30); addHeat(me(w), -35); if (h && i.given === 3) h.standing = Math.min(100, h.standing + 12);
};
const nobody = { when: (s: Stage) => !s.x.given, ends: [`You couldn't think of anybody. That made two of you who were sorry.`, `You said that everybody you knew was behaving. {handler.He} wrote that down, and underlined it.`] };
const lied = (s: Stage) => {
  const { w, rng } = s, i = bench(s)!; i.lies++; s.x.caught = 0;
  if (!rng.chance(0.4 + i.lies * 0.12)) return;
  i.trust = lim(i.trust - 30); s.x.caught = 1; if (i.trust < 10) { s.x.caught = 2; addHeat(me(w), 35); L(w).informant = undefined; }
};
const DONE = '{handler.He} looked at the water. "All right," {handler.he} said. {handler.He} gave you {handler.his} hand, and then the notebook. There were eleven pages of it. It burned very well.';
const quit = (s: Stage) => { L(s.w).informant = undefined; };

// ---- somebody has been counting
const out = (s: Stage) => {
  const { w } = s, o = mine(w), p = me(w);
  L(w).informant = undefined; file(w, 'They know that he talked to a policeman.'); for (const q of o ? members(w, o) : []) if (q.id !== p.id) remember(w, q.id, p.id, { kind: 'betrayal', act: 'v2_informed', w: 26 }); known(w, o, 0, -30);
};
const top = (s: Stage) => leads(s.w, mine(s.w));
const LIST = `has asked you to stay behind. There is a list on the table, in pencil, of everybody who has been taken in the last few years. Beside each name there is a date, and beside each date it says where you were. "I can't make it come out any other way,"`;

/** Money that goes to the ones who came with scales. It is as much of it as he has. */
class Half extends Result {
  run(s: Stage) { pay(s.w, -Math.min(s.you.wealth, s.n('take') / 8), `${s.w.outfits[s.n('from')].name}, who had heard`); }
}

export const LAW_LETTERS = [
  letter('v2_sweep', {
    formula: EVENT,
    cast: {
      from: new FoundOutfit(() => undefined, { optional: true, stays: true }), pat: new FoundOutfit(({ w }) => patronOf(w, mine(w)), { optional: true, stays: true }), lawyer: new FoundOutfit(() => undefined, { optional: true, stays: true }),
      says: note(() => '', true), first: new Later(), second: new Later(), many: note(() => 'several'), bail: sum(160),
    },
    title: [[warned, 'Company is coming'], [warned, 'You\'ve been told in time'], [(s) => !warned(s), 'Through both doors'], [(s) => !warned(s), 'They have a list'], [(s) => !warned(s), 'Boots on the stairs'], 'An easy arrest'],
    words: [
      ['says', '{says} You have about as long as it takes to put out the cigars.'],
      ['says', '{says} That leaves you a quarter of an hour, and there are a good many stairs in it.'],
      ['says', '{says} Somebody has begun to count the money, and somebody else has begun to eat what was on the plates.'],
      [['!says', 'from'], `The telephone rang in the shop downstairs, and nobody ever rings it. "I'm sorry to trouble you," somebody said. "You'll have company at five." It was one of {from}'s people. That is what you pay them for.`],
      [['!says', 'from'], `A boy brought up a hat that doesn't belong to any of you. There was a bit of paper inside the band. "Five o'clock. The police," it said. You know the writing, and it's one of {from}'s. You pay for that writing every month.`],
      [['!says', 'from'], `One of {from}'s people came in for a box of matches, and looked at the ceiling. "If this were my place," he said, "I'd have everybody at the pictures by five." You pay them every month for remarks like that.`],
      ...SWEEP.map((x) => [['!says', '!from', loud], `${x.t} ${x.loud}`] as const),
      ...SWEEP.map((x) => [['!says', '!from', (s: Stage) => !loud(s)], `${x.t} ${x.calm}`] as const),
    ],
    auto: (s) => (home(s) ? 'bail' : 'empty'),
    answers: {
      empty: { if: (s) => !home(s), say: 'Empty the room, and put the kettle on', hint: 'They will find four people and a cake.', does: [raided], ends: ['They found four men and a cake, and one of them had to have a slice, out of politeness. The sergeant looked at the ceiling for a long time.', 'They found four people round one hymn book, and none of them could sing. The sergeant stood through two verses with his hat off.', 'There were four people in there, having an argument about how to cut a cake. The sergeant was asked to settle it. He did it very fairly, and it took up most of his raid.'] },
      roof: {
        if: home, say: 'Over the roof, everybody', hint: `Most of you will be quick enough. Running makes the bail dearer for whoever isn't.`,
        does: [raided, (s) => { const g = inn(s, Math.min(menOf(s).length, soft(s) ? 1 : s.rng.int(1, 2)), 0.5, 1); if (g[0]) s.x.first = g[0].id; if (g[1]) s.x.second = g[1].id; s.x.held = g[0]?.inside ? 1 : 0; }],
        goes: [
          { when: ['first', (s) => !!s.x.held], ends: roofs(`{first.full} was not quick enough. {first.He}'ll be six months, and {first.he} has not said a word.`, `{first.full} went back for {first.his} cigarettes. That's six months, and {first.he} hasn't told them whose idea the roof was.`) },
          { when: ['first', 'second'], ends: roofs(`{first.full} and {second.full} weren't quick enough. It's night court tonight, on the ground floor.`, `When you counted heads there were two short. {first.full} and {second.full} are downtown, and it's night court tonight.`) },
          { when: 'first', ends: roofs(`{first.full} wasn't quick enough. It's night court tonight, on the ground floor.`, `{first.full} had stopped to shut the window, out of habit. It's night court tonight.`) },
          { ends: roofs(`Nobody was missing at the end of it.`, `You counted heads at the bottom, and there was one too many. A chimney sweep had been up there, working, and had thought it best to run.`, `They had the place to themselves for an hour. They've left it tidier than you do.`) },
        ],
      },
      go: {
        if: [home, (s) => !!menOf(s).length], say: 'Let them come in, and go down to the courthouse after', hint: `More of you will be in the cage. You'll have until morning to get them out.`,
        does: [raided, (s) => { const g = inn(s, Math.min(menOf(s).length, soft(s) ? 2 : s.rng.int(2, 4)), 0.4); s.x.count = g.length; if (g[0]) s.x.first = g[0].id; s.x.many = numberWord(g.length); }],
        goes: [
          { when: (s) => s.n('count') === 1, ends: ['Nobody ran. The sergeant said that it made a nice change. They took {first.full} down the front stairs, one step at a time, and you went to find your good coat.', 'You opened the door before they could break it, and it took the wind out of them. They only wanted one, and they had {first.full}, who was nearest.', 'Everybody stood against the wall, and somebody found the sergeant a chair. He picked {first.full}, after some thought. You know where the courthouse is.'] },
          { ends: ['Nobody ran. The sergeant said that it made a nice change. They took {many} of yours down the front stairs, one step at a time, and you went to find your good coat.', 'You opened the door before they could break it, and it took the wind out of them. They took {many} of yours, and said good night to the rest.', 'Everybody stood against the wall, and somebody found the sergeant a chair. He picked {many}, after some thought. You know where the courthouse is.'] },
        ],
      },
      take: {
        if: home, say: 'Go down yourself with your hands out', hint: [['men who answer to him', 'They want a name on the sheet. Let it be yours. Your men will not forget it.'], ['!men who answer to him', 'They want a name on the sheet. Let it be yours. Nobody there will forget it.']],
        does: [raided, (s) => { for (const q of menOf(s)) remember(s.w, q.id, s.you.id, { kind: 'debt', act: 'stood_up', w: 14 }); known(s.w, mine(s.w), 3, 9); jail(s.c, s.you, soft(s) ? 0.1 : 0.4, 'saying that it was all his'); }],
        ends: ['You told them that it was all yours, including the dog. They were so pleased that they let the others finish their coffee.', '"That\'s all mine," you said, and held out your hands, and somebody had to go back down for the handcuffs. Nobody else was asked for a name.', 'You signed for everything on the table, one thing at a time. The sergeant said that he wished there were more like you. The others were let out by the back.'],
      },
      // only for the autopilot
      bail: { if: [home, (s) => !!s.w.player.auto], say: 'Pay for it afterwards: {bail}', hint: 'A bondsman, a clerk, and a sergeant with a birthday.', does: [raided, new Money('bail', -1, 'a bondsman, a clerk and a sergeant')], ends: 'Everybody was home by Sunday lunch. The sergeant sent you a card, to say thank you.' },
      call: {
        if: [home, 'pat'], say: 'Telephone {pat}', hint: 'It is why you pay them. It costs you some standing with them.',
        does: [raided, telephone],
        goes: [
          { when: (s) => s.x.call === 'suit', ends: ['A man in a grey suit arrived before the wagon did. He asked the sergeant about his pension. You will be paying them a little more from now on, and nobody has said so, but you know.', 'They rang back, and asked for the sergeant by his first name. He said "yes" four times, and took his men down again. It\'ll be on what you pay, under something else.'] },
          { when: (s) => s.x.call === 'lunch', ends: [`It rang for a long time. "He's at lunch," somebody said. One of yours went downtown, and you have learnt something about who you pay.`, `"Somebody will ring you back," they said, and at half past eleven that night somebody did. One of yours was downtown by then. They wanted to know if there was anything that they could do.`] },
          ...lawyered,
        ],
      },
      ask: { if: [home, '!pat'], say: 'Ask one of the big outfits for a lawyer', hint: 'They will say yes. After a raid the price is very different.', does: [raided, askLawyer], goes: lawyered },
    },
  }),
  letter('v2_slip', {
    settled: (s) => (!L(s.w).quiet ? {} : undefined),
    formula: asWritten(new Caught('who')), domain: 'notices',
    cast: { who: new Later({ you: true }), line: note(), step: note(), cost: sum(60) },
    title: ['{who} is making it hard', `Somebody can't sit still`, `It was going so well`],
    words: [
      `{line} [step:1?It's nothing yet. It is what nothing looks like just before it is something.|People have started to look. One more like that, and it is all out.]`,
      `You heard it from somebody who thought that it was funny. {line} [step:1?You laughed as well. You've been awake since.|You didn't laugh this time. One more, and everybody will know why.]`,
      `{line} [step:1?Nobody has noticed but you, and you notice everything at the moment.|Two people have asked you about it, and both of them were smiling. It won't stand another.]`,
    ],
    auto: 'word',
    answers: {
      word: {
        is: 'spare', say: 'Have a word, in private',
        hint: [[(s) => hears(s) > 60, `{who.He}'ll listen. {who.He} nearly always does.`], [(s) => hears(s) > 35 && hears(s) <= 60, '{who.He} might listen.'], [(s) => hears(s) <= 35, '{who.He} has stopped listening to you.']],
        goes: [
          yours,
          { odds: (s) => lim(hears(s) / 100 + 0.15, 0.1, 0.97), does: [calm], ends: [`You didn't raise your voice. {who.full} looked at the floor, and then at the shop window, and then came home with you.`, `You only asked how long you'd all agreed on. {who.full} told you, and went red.`, `You walked round the block with {who.full}, twice. You did the talking the first time. By the second there was nothing left to say.`] },
          { ends: ['{who.full} nodded all the way through it. {who.He} was still nodding when {who.he} walked into the hat shop.', '{who.full} swore on {who.his} own eyes. By the evening {who.he} had sworn to two other people as well, and told them what about.', '"You worry too much," said {who.full}, loudly, in the middle of the street, with one hand on your shoulder.'] },
        ],
      },
      give: {
        is: 'spare', say: 'Give {who.him} what {who.he} wants, quietly: {cost}', hint: 'It costs you, and it nearly always works.', cost: 'cost', booked: 'something for {who}, to keep quiet',
        goes: [
          { ...yours, does: [calm, new Gain('cost')] },
          { does: [(s) => { L(s.w).quiet!.step = 0; remember(s.w, s.n('who'), s.you.id, { kind: 'debt', act: 'generous', w: 6 }); }], ends: [`It was not even a big thing. {who.full} has not stopped smiling, and hasn't said why to anybody.`, `It turned out to be a bed that doesn't squeak. It came after dark, and {who.full} sleeps very well in it.`, `{who.full} keeps it in a drawer, and opens the drawer in the evenings. That seems to be enough.`] },
        ],
      },
      away: {
        is: 'punish', say: `Send {who.him} to {who.his} uncle's for the summer`, hint: `{who.He} won't like it. Nobody can see {who.him} there.`,
        goes: [
          yours,
          { does: [(s) => { s.p('who')!.hiding = s.w.day + 100; L(s.w).quiet!.step = 0; remember(s.w, s.n('who'), s.you.id, { kind: 'slight', act: 'kept_waiting', w: 5 }); }], ends: `There are cows. {who.He} has written to you about the cows, and it's the longest letter that you've ever had.` },
        ],
      },
      leave: { is: 'leave', say: 'Leave {who.him} be', hint: 'It may pass.', goes: [yours, { ends: ['You left it. You have started waking up at four.', 'You said nothing, and {who.full} said nothing either, which is a beginning.', 'You let it go by. You look up now whenever a door shuts.'] }] },
    },
  }),
  letter('v2_leak', {
    formula: asWritten(new Reckoning('from')),
    cast: {
      from: new FoundOutfit(() => undefined, { optional: true, stays: true }), other: new FoundOutfit(() => undefined, { optional: true, stays: true }),
      job: new Says((_c, v, _so, form) => (form === 'low' ? String(v).charAt(0).toLowerCase() + String(v).slice(1) : String(v)), (_c, so) => label(so)),
      half: new SumPart(({ w }, so) => Math.min(me(w).wealth, Number(so.take) / 8)),
    },
    title: 'It is out',
    words: [
      ['from', `{from} have sent two men and a set of scales. {job} was done on their ground, they say, and nobody had asked them. They aren't angry. They'd like half. One of them says that it was beautiful work, and he means it.`],
      ['!from', `There are detectives outside, in two cars, eating sandwiches. They know about {job.low}. They don't know enough yet to come in. They wave.`],
    ],
    auto: (s) => (theirs(s) ? 'half' : 'lie'),
    answers: {
      half: { is: 'pay', if: theirs, say: 'Give them half: {half}', hint: 'They will know your name, and think well of it.', does: [new Half(), (s) => known(s.w, mine(s.w), 6, 6)], ends: 'They weighed it, and gave you a receipt, as a joke. You have kept the receipt.' },
      join: { is: 'own', if: theirs, say: '"Next time you can hold the lamp."', hint: 'Offer to work with them. It is a way in.', does: [(s) => { const o = mine(s.w), f = s.w.outfits[s.n('from')]; if (o && leads(s.w, o) && !dealOf(s.w, o.id)) strike(s.c, o, f, { depth: 'record', leash: 62, cut: 0.12 }); known(s.w, o, 9, 6); }], ends: `He laughed until he had to sit down. Then he stopped, and asked you how you'd got past the dog.` },
      no: { is: 'deny', if: theirs, say: '"What job?"', hint: 'They will be back, without the scales.', does: [(s) => { const o = mine(s.w), f = s.w.outfits[s.n('from')]; (f.grudges ??= {})[o?.id ?? -1] = ((f.grudges ?? {})[o?.id ?? -1] ?? 0) + 18; if (v2(s.w).small) gameOf(s.w).hunted = { by: f.id, due: s.w.day + 25 }; }], ends: `"That's what we thought you would say," the man said, and folded up the scales.` },
      lie: { is: 'deny', if: (s) => !theirs(s), say: 'Go about your business, and be very boring', hint: 'For a year.', does: [(s) => noise(s.w, mine(s.w), 'jobs', -18)], ends: `You bought a rake. You haven't got a garden. They went away in March.` },
      blame: {
        is: 'deny', if: (s) => !theirs(s), say: `Let them find it in somebody else's cellar`, hint: 'It costs a little, and somebody else pays the rest.',
        does: [(s) => { const { w, rng } = s, o = mine(w), t = rng.pick(orgs(w, 2, 3).filter((q) => q !== o)); if (!t) return; noise(w, t, 'jobs', 40); s.x.other = t.id; if (rng.chance(0.25)) { (t.grudges ??= {})[o?.id ?? -1] = 20; s.x.minded = 1; } }],
        goes: [
          { when: ['other', (s) => !!s.x.minded], ends: 'They found some of it in a cellar that belongs to {other}. {other} have been asking who has been in their cellar.' },
          { when: 'other', ends: 'They found some of it in a cellar that belongs to {other}, who were more surprised than anybody.' },
          { does: [(s) => noise(s.w, mine(s.w), 'jobs', -18)], ends: `You bought a rake. You haven't got a garden. They went away in March.` },
        ],
      },
      claim: { is: 'stand', if: (s) => !theirs(s), say: 'Wave back', hint: 'It will be worth something, to be known for this.', does: [(s) => { known(s.w, mine(s.w), 18, 6); addHeat(s.you, 30); }], ends: `You waved. By night everybody in the neighbourhood knew that it was you, and so did everybody's cousin downtown.` },
    },
  }),
  letter('v2_handler', {
    settled: (s) => (!bench(s) ? {} : undefined),
    formula: asWritten(new Order('handler')),
    cast: { handler: new Found(({ w }) => P(w, L(w).informant?.handler), { stays: true }), where: note(), grade: new Says((_c, v) => GRADES[Number(v)]), given: new Later() },
    title: ['Twice a month', '{handler.He} wants a name', 'The bench', 'Your friend in the brown hat', 'You were careful to be late', 'Nobody saw you go'],
    words: [
      `"I've got a captain," said {handler.full}, "and he'd like to see something for the money." You'd found {handler.him} {where}, with a cold. What the captain would like to see is {grade}.`,
      `There was a time chalked on a wall that you pass every day, so you went. It was {where}. {handler.full} had brought you something to eat, and waited until your mouth was full. "A name," {handler.he} said. "{grade}, this time."`,
      `You talked about the weather first, and then about {handler.his} feet. You were {where}, and nobody could have heard, and {handler.full} still lowered {handler.his} voice. {handler.He} needs {grade}, by Friday.`,
      `{handler.full} showed you a photograph of a boat that's for sale. That was {where}, with your collar up. {handler.He} has been getting on, {handler.he} said. To go on getting on {handler.he} needs {grade}, and {handler.he} thought that you might know one.`,
      `{handler.full} met you {where}. {handler.He} asked about your family, because {handler.he} always does. Then {handler.he} said that {handler.he} needs a name, and that it should be {grade}. [grade:2,3?The last two did well for {handler.him}. That's the trouble with doing well.|{handler.He} didn't look at you while {handler.he} said it.]`,
    ],
    auto: 'half',
    answers: {
      rival: { is: 'do', say: 'Give {handler.him} one of theirs', hint: 'It is true, and it is useful to you. Your rivals fall over, one after another, and you never do.', does: [heard, name(false)], goes: [nobody, { ends: ['You said that it was {given.full}. {handler.He} wrote it down on {handler.his} cuff. By Friday there was a car outside {given.his} house.', '"{given.full}," you said, and had to spell it. There has been a man with a newspaper behind {given.him} ever since.', 'You wrote {given.full} on the inside of a matchbook, and left it on the seat. {handler.He} lit a cigarette with the first match, and kept the rest.', 'You gave {handler.him} {given.full}, with the address, and the name of the dog next door. "That\'s very thorough," {handler.he} said, and looked at you for a bit too long.'] }] },
      own: { is: 'more', say: 'Give {handler.him} one of your own', hint: '{handler.He} will think the world of you.', does: [heard, name(true)], goes: [nobody, { ends: [`You said {given.full}'s name out loud. {given.He} had lent you {given.his} umbrella on the way in.`, `It was {given.full}. You said it to the ground. {handler.He} patted your arm, and you both looked at something else.`, `{given.full} said good night to you that evening, and told you to mind the step. You'd already said the name by then.`] }] },
      half: { is: 'dodge', say: 'Give {handler.him} half of it', hint: 'Enough to look like something.', does: [heard, (s) => { const i = bench(s)!; i.trust = lim(i.trust - 4); i.signs = lim(i.signs + 4); noise(s.w, mine(s.w), 'jobs', -10); }], ends: ['You gave {handler.him} a street and a day. {handler.He} said that {handler.he} had been hoping for a person.', 'You told {handler.him} what they call the man, and nothing else. "There are nine people called that," {handler.he} said, and wrote it down anyway.', 'You said that something was coming in on a truck, one of these nights. {handler.He} asked which truck. You said that it was a green one.'] },
      lie: {
        is: 'dodge', say: 'Make something up', hint: '{handler.He} checks. {handler.He} is not stupid.', does: [heard, lied],
        goes: [
          { when: (s) => s.x.caught === 2, ends: `"That man's been dead since April," {handler.he} said. {handler.He} closed the notebook. "You're on your own now," {handler.he} said, and {handler.he} sounded as if {handler.he} would miss it.` },
          { when: (s) => s.x.caught === 1, ends: [`"That man's been dead since April," {handler.he} said. {handler.He} was very patient about it, which was worse.`, `"That address is a school," {handler.he} said. {handler.He} had shut the notebook before you got to the end of it.`, `{handler.He} let you finish, and asked you to describe him again. "That's the man on the soup tin," {handler.he} said.`] },
          { does: [(s) => { const i = bench(s)!; i.trust = lim(i.trust + 3); }], ends: ['You made up a man with a limp. They are looking for him now. You nearly feel sorry for the man.', 'You gave {handler.him} somebody who went to sea a long time ago. {handler.He} was pleased with it. They\'ve written to the shipping line.', 'It came out very easily: a name, a scar, a cousin at the docks. Halfway through you added a stammer, and you\'re rather proud of the stammer.'] },
        ],
      },
      stop: {
        is: 'refuse', say: '"No more."', hint: 'You can only stop if {handler.he} lets you.', does: [heard],
        goes: [
          { when: (s) => { const i = bench(s); return !!i && (i.given >= 5 || i.trust < 25); }, does: [quit], ends: DONE },
          { odds: 0.35, does: [quit], ends: DONE },
          { does: [(s) => { const i = bench(s)!; i.signs = lim(i.signs + 12); }], ends: [`"It doesn't work like that," {handler.he} said. {handler.He} wasn't unkind about it. "I send you a Christmas card, and where do you think I'd send it?"`, `"I'd like to stop too," {handler.he} said. "I've got a bad back." {handler.He} stayed where {handler.he} was, and so did you.`, `{handler.He} didn't answer. {handler.He} took out the notebook, found your page, and held it so that you could see how much of it was yours.`] },
        ],
      },
    },
  }),
  letter('v2_found_out', {
    formula: asWritten(new Reckoning('cons')),
    cast: { cons: new Found(({ w }) => { const o = mine(w), k = o && consOf(w, o); return k && k.id !== w.player.charId ? k : undefined; }, { optional: true, stays: true }), said: new Later() },
    title: 'Somebody has been counting',
    words: [
      ['cons', `{cons.full} ${LIST} {cons.he} says. {cons.He} looks as if {cons.he} has been up all night trying to.`],
      ['!cons', `One of your own ${LIST} he says. He looks as if he has been up all night trying to.`],
    ],
    auto: 'run',
    answers: {
      deny: {
        is: 'deny', say: 'Be very, very angry', hint: 'It has worked for other people.',
        goes: [
          { odds: (s) => lim(0.25 + skill(s.you, 'presence') / 40 + (100 - (bench(s)?.signs ?? 50)) / 250, 0.1, 0.85), does: [(s) => { const i = bench(s); if (i) i.signs = 20; }], ends: `You threw a chair. You were so angry that you believed it yourself, and that's what did it. They have gone back to the list to look for somebody else.` },
          { does: [out, (s) => { if (!top(s)) { const p = s.you; p.outfitId = null; p.rank = 'none'; p.hiding = s.w.day + 300; } }], ends: 'You threw a chair. Nobody moved. When it had stopped, somebody picked up the chair and put it back.' },
        ],
      },
      other: {
        is: 'deny', say: 'Give them somebody else', hint: 'It has to be somebody who could have known.',
        does: [(s) => {
          const { w, rng, c } = s, o = mine(w), p = s.you, i = bench(s), q = o && rng.pick(members(w, o).filter((z) => z.id !== p.id && free(w, z) && z.rank !== 'boss'));
          if (q && rng.chance(0.6)) { const k = members(w, o!).find((z) => z.id !== q.id && z.id !== p.id && free(w, z)); if (k) murder(c, k, q, { reason: 'they thought that he had talked', sanctioned: true }); if (i) i.signs = 5; s.x.said = q.id; } else out(s);
        }],
        goes: [
          { when: (s) => !!s.x.said, ends: 'You said {said.full}, and once it was said everything fitted. {said.He} had the same dates as you. {said.He} had been driving you.' },
          { ends: 'You said a name, and they all looked at each other. The man that you named had been in hospital that year.' },
        ],
      },
      run: {
        is: 'run', say: 'Ask if you can fetch your coat', hint: 'And go out of the window. The policeman owes you that much.',
        does: [out, (s) => { const p = s.you; p.outfitId = null; p.rank = 'none'; p.capo = undefined; p.hiding = s.w.day + 400; p.wealth *= 0.4; for (const v of s.w.venues) if (v.manager === p.id) v.manager = undefined; }],
        ends: `You went out of the window with one arm in your coat. There was a car, and a man in a brown hat in it. "I'm sorry," he said. He'd brought you a sandwich.`,
      },
      tell: {
        is: 'own', if: (s) => !top(s), say: 'Tell the truth', hint: `You might live. Your name won't.`,
        does: [out, (s) => { const p = s.you; p.outfitId = null; p.rank = 'none'; p.standing = 0; p.health = Math.max(15, p.health - 40); }],
        ends: 'You told them. It took an hour and twenty minutes. They let you walk out of there, because of your father, and nobody in the city has said your name since.',
      },
    },
  }),
];
