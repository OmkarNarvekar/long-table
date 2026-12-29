// The people who stand at the player's posts (connected.ts): somebody has laid a hand on one, one has been taken in a raid, a man of the
// crew is tired of standing there, or one of them has a trouble of his own. What can be done is in connletters.ts. These can wait, so
// what may have changed by then (which post he is on, who the strongest man is) is looked up again when the letter is told.
import { dropMan, takers, takeOn } from '../../connected';
import { at, does, era, heavy, openPlace, reg, short, talks, walk, went, word } from '../../connletters';
import type { Post } from '../../data/houses';
import type { Cast } from '../../director';
import { NotePart, PlacePart, Later, ReasonPart } from '../../directors/parts';
import { enlist } from '../../family';
import { handPlace } from '../../ground';
import { payFrom } from '../../house';
import { addHeat, moveSentiment } from '../../street';
import { nm } from '../../text';
import { scuffle } from '../../threads/rivalry';
import { has, isAlive, P, remember, skill, type Ctx } from '../../world';
import { EVENT } from '../formula';
import { Owes, Written } from '../results';
import { addWords } from '../say';
import type { Stage } from '../stage';
import { Found, Given, matter, not, out } from './kit';

const GONE = 'It sorted itself out before you got there.';
const card = matter({ formula: EVENT, stamp: 'WITH YOU', domain: 'street', gone: GONE, over: { title: 'It is over', answers: { ok: 'Go home' } } });
const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const venue = new PlacePart();
const who = () => new Given();
const live = (s: Stage) => !!at(s.c, s.x);
/** The man, his place and his post, as they are now. */
const here = (s: Stage) => at(s.c, s.x)!;
const man = (s: Stage) => s.p('man')!;
/** What has to be looked up again about him. */
const now = (c: Ctx, x: Cast): Cast => { const a = at(c, x); return a ? { k: a.k, old: (a.p.cutout?.jobs ?? 0) > 0 ? 'yes' : '' } : {}; };
const k = new NotePart((c, x) => at(c, x)?.k ?? '', true);
const flag = (is: (c: Ctx, x: Cast) => boolean) => new ReasonPart({ yes: (c, x) => is(c, x) }, true);
const stood = (s: Stage, w: number) => { remember(s.w, man(s).id, s.you.id, { kind: 'bond', act: 'took_my_part', w }); word(s.c, man(s), 4); };
const grudge = (s: Stage, n: number) => { const by = s.p('by')!, v = here(s).v, o = by.outfitId !== null ? s.w.outfits[by.outfitId] : undefined; if (o && v.owner !== undefined) (o.grudges ??= {})[v.owner] = (o.grudges[v.owner] ?? 0) + n; };
const street = (s: Stage, respect: number, fear: number) => { const v = here(s).v; moveSentiment(s.w, v.hood, v.owner!, respect, fear); };
const drop = (s: Stage) => dropMan(s.w, here(s).v, man(s));
const noMoney = 'Neither the till nor your pocket has it.';
const broke = (s: Stage, n: number) => { const a = at(s.c, s.x); return a && short(s.c, a.v, n) ? noMoney : undefined; };

addWords({
  spldoes: (s) => does(man(s), s.x.k as Parameters<typeof does>[1]),
  splheavy: (s) => heavy(s.w)?.first ?? '',
  splplace: (s) => openPlace(s.w, man(s))?.name ?? 'a place',
  splwent: (s) => went(s.n('went')),
  sple5: (s) => usd(era(s.c, 5)), sple20: (s) => usd(era(s.c, 20)), sple30: (s) => usd(era(s.c, 30)), sple60: (s) => usd(era(s.c, 60)), sple80: (s) => usd(era(s.c, 80)),
  sple140: (s) => usd(era(s.c, 140)), sple160: (s) => usd(era(s.c, 160)), sple170: (s) => usd(era(s.c, 170)),
});

// ---------------------------------------------------------------- somebody hit him

/** Nothing is done, and the others see it. */
const left = (s: Stage) => { street(s, -5, -4); remember(s.w, man(s).id, s.you.id, { kind: 'slight', act: 'shrugged_off', w: 14 }); word(s.c, man(s), -4); };

const touched = card('conn_touched', {
  needs: ['an outfit'],
  art: 'alley', waits: 30,
  cast: { venue, man: who(), by: new Given(), them: flag((c, x) => P(c.w, Number(x.by))?.outfitId !== null), sent: new Later(), k },
  now,
  live: (s) => live(s) && !!s.p('by'),
  title: `Somebody hit {man}`,
  words: `{man.full} {spldoes} at {venue}. {man.He} came in on Tuesday with a lip like a plum and said {man.he} had walked into a door. The door was {by.full}[them? , who is with {by.outfit}]. {man.He} isn't in your outfit and never swore to anything, but the whole street knows whose wages {man.he} takes. They're waiting to see if that means something.`,
  answers: {
    word: {
      say: `Go and see {by.him} yourself`, hint: 'It goes by your nerve. The street respects and fears you more, or it hears you were laughed at.',
      goes: [
        {
          odds: (s) => Math.min(0.9, 0.3 + skill(s.you, 'nerve') * 0.035),
          does: [(s) => { street(s, 3, 4); stood(s, 12); }],
          ends: `You found {by} at {by.his} dinner and sat down across from {by.him}. You ate one of {by.his} potatoes. {by.He} was round at {venue} on the Wednesday with {by.his} hat off, and {man} made {by.him} say it twice.`,
        },
        { does: [(s) => { street(s, -2, -2); grudge(s, 4); stood(s, 6); }], ends: `{by} heard you out with {by.his} mouth full. Then {by.he} asked who was minding the shop while you were out. {man} was told that you went, at least.` },
      ],
    },
    back: {
      say: [[(s) => !!heavy(s.w), 'Send {splheavy} to give it back'], [(s) => !heavy(s.w), 'Send somebody to give it back']],
      hint: `The street fears you more. {by.His} people won't like it, and {by.he} will remember who came.`,
      goes: [
        { when: (s) => !heavy(s.w), ends: 'There was nobody to send.' },
        {
          does: [(s) => { const h = heavy(s.w)!; s.x.sent = h.id; scuffle(s.c, h, s.p('by')!, true); street(s, 2, 6); addHeat(s.w, here(s).v.hood, 4); grudge(s, 10); stood(s, 12); }],
          ends: `{sent} met {by} coming out of the barber's and undid most of the barber's work. {man} has been standing up straighter since, and nobody has mentioned doors.`,
        },
      ],
    },
    settle: {
      say: 'Have {by.his} people pay the doctor', hint: 'It goes by your cunning. No bad blood, and a small gain in respect, or you look as if you asked nicely.',
      goes: [
        {
          odds: (s) => Math.min(0.92, 0.35 + skill(s.you, 'cunning') * 0.035),
          does: [(s) => { man(s).wealth += era(s.c, 60); street(s, 1, 0); stood(s, 7); }],
          ends: `It took two cups of coffee and a cousin of somebody's. An envelope came for {man} with {sple60} in it, and no name. {man.He} bought a coat.`,
        },
        { does: [(s) => { street(s, -2, 0); stood(s, 2); }], ends: `They said they would look into it. They said it again the week after. {man} paid {man.his} own doctor.` },
      ],
    },
    let: {
      say: '{man.He} should have ducked', hint: 'You lose respect and fear on the street. {man.He} may go, and some of the others with {man.him}.',
      does: [left],
      goes: [
        { odds: 0.6, does: [(s) => { drop(s); s.x.went = walk(s.c, man(s), 0.12); }], ends: `{man} worked out the week and didn't come back on Monday.{splwent} The butcher says he always thought you looked after your own.` },
        { does: [(s) => { s.x.went = walk(s.c, man(s), 0.12); }], ends: `{man} is still there. {man.He} has stopped saying good evening.{splwent} The butcher says he always thought you looked after your own.` },
      ],
    },
  },
  shut: { back: (s) => (heavy(s.w) ? undefined : 'You have nobody to send.') },
  auto: (s) => (live(s) ? 'settle' : 'ok'),
});

// ---------------------------------------------------------------- taken in a raid

const soft = (s: Stage) => (has(man(s), 'coward') || has(man(s), 'twofaced') ? 0.12 : has(man(s), 'standup') ? -0.08 : 0);
/** What he told them, from where he stood. */
const told = (s: Stage) => talks(s.c, here(s).v, man(s), s.x.k as Parameters<typeof talks>[3]);
/** The same, and he is gone from the post. */
const tells = (s: Stage) => { s.x.out = told(s); drop(s); };

const pinched = card('conn_pinched', {
  art: 'bars', waits: 20,
  cast: { venue, man: who(), k, old: flag((c, x) => (P(c.w, Number(x.man))?.cutout?.jobs ?? 0) > 0) },
  now, live,
  title: `They took {man} as well`,
  words: `When they came through {venue} they took {man.full} out with the furniture. {man.He} {spldoes}. [k:pit? {man.He} ran it for you, so {man.he} knows all of it, and whose it is.] [k:book? {man.He} kept the book, so {man.he} has seen every figure and knows who reads them.] [k:front? {man.His} name is on the licence, so they'd like to know who gave {man.him} the pen.] [!k:pit,book,front? {man.He} knows what goes on in that room and who runs it, and not much else.] [old? {man.He} also used to do quieter work for you, and {man.he} hasn't forgotten it.] A detective has bought {man.him} a sandwich.`,
  answers: {
    lawyer: {
      say: 'Send a lawyer, and something for the family ({sple160})', hint: '{man.He} almost certainly says nothing, and comes back to work.',
      does: [(s) => payFrom(s.c, here(s).v, era(s.c, 160), `a lawyer for ${nm(man(s))}`)],
      goes: [
        { odds: (s) => Math.max(0.02, 0.06 + soft(s)), does: [tells], ends: `The lawyer was very good. {man} had already started talking when he got there. {splout}` },
        { does: [(s) => { remember(s.w, man(s).id, s.you.id, { kind: 'debt', act: 'stood_behind', w: 14 }); word(s.c, man(s), 4); }], ends: `{man} was out by the Thursday. {man.He} had told them {man.his} name and what {man.he} thought of the sandwich. {man.He} was at {man.his} post on Friday, telling it to everybody.` },
      ],
    },
    friend: {
      say: 'Have somebody sit with {man.his} mother', hint: 'It costs nothing and it goes by your nerve. {man.He} says nothing, or {man.he} is frightened enough to talk.',
      goes: [
        {
          odds: (s) => Math.min(0.88, 0.3 + skill(s.you, 'nerve') * 0.03 - soft(s)),
          does: [(s) => remember(s.w, man(s).id, s.you.id, { kind: 'dread', act: 'threatened', w: 10 })],
          ends: `Your friend sat in the kitchen for an afternoon and praised the curtains. {man} got word of it, and remembered nothing at all. {man.He} is back at work. {man.He} doesn't stay for a drink any more.`,
        },
        { does: [tells], ends: `{man.His} mother threw your friend down one flight of stairs and telephoned the precinct. {splout}` },
      ],
    },
    leave: {
      say: `{man.He} doesn't know anything`, hint: `More likely than not {man.he} tells them what {man.he} saw. {man.He} won't be back.`,
      does: [(s) => { drop(s); remember(s.w, man(s).id, s.you.id, { kind: 'slight', act: 'shrugged_off', w: 14 }); word(s.c, man(s), -4); }],
      goes: [
        { odds: (s) => 0.6 + soft(s), does: [(s) => { s.x.out = talks(s.c, s.w.venues.find((v) => v.id === s.n('venue'))!, man(s), s.x.k as Parameters<typeof talks>[3]); }], ends: '{splout}' },
        { ends: `{man} said nothing for two days and was let go. {man.He} walked past {venue} on the way home and didn't go in.` },
      ],
    },
  },
  shut: { lawyer: (s) => broke(s, era(s.c, 160)) },
  auto: (s) => (!live(s) ? 'ok' : short(s.c, here(s).v, era(s.c, 160)) ? 'leave' : 'lawyer'),
});

// ---------------------------------------------------------------- tired of standing there

const manager = (c: Ctx, x: Cast) => { const a = at(c, x), m = a && P(c.w, a.v.manager); return m && isAlive(m) && m.id !== c.w.player.charId ? m : undefined; };
const spot = (s: Stage) => (live(s) ? openPlace(s.w, man(s)) : undefined);

const restless = card('post_restless', {
  stamp: 'IN HAND', art: 'bar', waits: 60,
  cast: { venue, man: who(), mgr: new Found(manager, true), proud: flag((c, x) => !!c.w.people[Number(x.man)] && has(c.w.people[Number(x.man)], 'proud')), taker: new Later() },
  now: (c, x) => ({ mgr: manager(c, x)?.id ?? '' }),
  live,
  title: `{man} is tired of standing there`,
  words: `{man.full} caught you on the stairs at {venue}. {man.He}'s one of the crew, {man.he} said, and {man.he} has been making [mgr? {mgr}'s|your] place look good since last year, and people are starting to ask {man.him} for matches. [proud? {man.His} own brother asked {man.him} for matches.|{man.He} was very polite about it and had plainly practised.] {man.He} wants a place of {man.his} own.`,
  answers: {
    place: {
      say: 'Give {man.him} {splplace}', hint: `{man.He} runs it for you from now on, and leaves this post. {man.He} won't forget it.`,
      goes: [
        { when: (s) => !spot(s), ends: 'There was nothing to give.' },
        {
          does: [(s) => { const p = man(s), q = openPlace(s.w, p)!; drop(s); if (p.want?.kind === 'place') p.want.helped = s.w.day; s.x.out = handPlace(s.c, q, p); }],
          ends: `{splout} {man.His} post at {venue} is empty.`,
        },
      ],
    },
    money: {
      say: 'Something for {man.his} trouble ({sple140})', hint: '{man.He} stays, and asks again in some months.',
      does: [(s) => { const p = man(s), n = era(s.c, 140); payFrom(s.c, here(s).v, n, `a present for ${nm(p)}`); p.wealth += n; (s.w.player.cool ??= {})[`post:${p.id}`] = s.w.day + 300; }, new Owes('man', 'gift', 5)],
      ends: `{man} looked at it, and at you, and put it in {man.his} shoe. {man.He}'ll stand there till the shoe wears out.`,
    },
    free: {
      say: 'Take {man.him} off the post', hint: '{man.He} goes back to the crew with no hard feelings. If anybody in the neighbourhood will do it, they start on Monday.',
      does: [(s) => {
        const { v, k: post } = here(s), k0 = post as Post;
        drop(s);
        const y = takers(s.w, v, k0).find((z) => !z.cutout);
        s.x.taker = y?.id ?? '';
        if (y) { v.book!.posts[k0] = y.id; (v.book!.at ??= {})[k0] = s.w.day; takeOn(s.c, v, y); }
      }],
      ends: [
        [(s: Stage) => !s.p('taker'), `{man} shook your hand and was gone before you'd finished. Nobody in the neighbourhood wants the job yet, so there's a gap where {man.he} stood.`],
        [(s: Stage) => !!s.p('taker'), `{man} shook your hand and was gone before you'd finished. {taker.full} from {venue.hood} starts on Monday. {taker.He} asked about the wages first and the work second.`],
      ],
    },
    no: {
      say: 'Tell {man.him} {man.he} looks good there', hint: '{man.He} holds it against you, and may walk off the post.',
      does: [(s) => remember(s.w, man(s).id, s.you.id, { kind: 'slight', act: 'kept_at_post', w: 10 })],
      goes: [
        { odds: (s) => (s.w.player.cool?.[`no:${s.n('man')}`] ? 0.85 : 0.35), does: [drop], ends: `{man} said thank you, put {man.his} apron on the bar, and went out by the front. {man.He}'s still with the crew. {man.He} isn't at {venue}.` },
        { does: [(s) => { (s.w.player.cool ??= {})[`no:${s.n('man')}`] = 1; }], ends: `{man} said thank you. {man.He} has started leaning on things.` },
      ],
    },
  },
  shut: {
    place: (s) => (spot(s) ? undefined : 'You have no place going that {man.he} could mind.'),
    money: (s) => broke(s, era(s.c, 140)),
  },
  auto: (s) => (live(s) ? 'free' : 'ok'),
});

// ---------------------------------------------------------------- a trouble of his own

const owed = (s: Stage) => payFrom(s.c, here(s).v, era(s.c, 170), `what ${nm(man(s))} owed`);
const trouble = card('conn_trouble', {
  art: 'bar', waits: 40, over: { answers: { ok: 'Go home' } },
  cast: { venue, man: who(), m: new NotePart(() => 'join'), k },
  now, live,
  title: [['m:shylock', 'What {man.he} owes'], ['m:fingers', 'The till is short'], ['!m:shylock,fingers', '{man.He} would like to come in']],
  words: [
    ['m:shylock', `A man called at {venue} about {man.full}, who {spldoes}. {man.He} owes {sple170}, and has since the World Series. The man could go to {man.his} house, he said, but {man} is with you, so he has come to you. He kept his hat on. He seems to think this is good manners.`],
    ['m:fingers', `The till at {venue} has been short four Saturdays running. It's never much. It's {sple20}, and it's always on nights when {man.full} is there. {man.He} has a new watch, and has told three people three different things about where {man.he} got it.`],
    ['!m:shylock,fingers', `{man.full} has been at {venue} for years. {man.He} has never been late, and {man.he} has never asked for a thing. On Sunday {man.he} put on a tie and asked. {man.He} wants to come in properly, with your name behind {man.him}. {man.He}'d brought a cake, in case it helped.`],
  ],
  answers: {
    pay: {
      say: 'Pay it ({sple170})', hint: '{man.He} owes you now, and knows it.', if: 'm:shylock',
      does: [owed, new Owes('man', 'took_my_part', 14)],
      ends: `You counted it onto the bar. The man wrote {man} a receipt, which nobody had asked for. {man} has offered to paint your house.`,
    },
    stand: {
      say: 'Tell the man it is your debt now, and he can try collecting', hint: `It goes by your nerve. The man forgets the money, or he tells people you don't pay. Custom down 6.`, if: 'm:shylock',
      goes: [
        {
          odds: (s) => Math.min(0.9, 0.3 + skill(s.you, 'nerve') * 0.035),
          does: [(s) => { street(s, 0, 3); remember(s.w, man(s).id, s.you.id, { kind: 'bond', act: 'took_my_part', w: 10 }); }],
          ends: `The man thought about it. He asked if you'd mind telling people he had been paid, for the look of the thing. {man} has given up baseball.`,
        },
        { does: [(s) => { reg(here(s).v, -6); street(s, -2, 0); }], ends: `He said he'd heard you were a man who paid. He says it now in every bar between here and the river, in the past tense.` },
      ],
    },
    not: {
      say: `Tell the man it's nothing to do with you`, hint: 'You lose respect on the street, and {man} goes.', if: 'm:shylock',
      does: [(s) => { street(s, -4, -2); drop(s); word(s.c, man(s), -3); }],
      ends: `The man was surprised, and said so to everybody. {man} has gone to stay with an uncle who keeps pigs.`,
    },
    work: {
      say: '{man.He} works it off', hint: '{sple80} back. {man.He} stays, and is careful for a while.', if: 'm:fingers',
      does: [(s) => { const v = here(s).v; if (v.book?.on) v.book.till += era(s.c, 80); else s.you.wealth += era(s.c, 80); }],
      ends: `The watch turned out to be worth {sple30}. {man} comes in an hour early now and asks people the time.`,
    },
    out: {
      say: '{man.He} goes tonight', hint: 'The post is empty, and everybody else there counts twice.', if: 'm:fingers',
      does: [drop],
      ends: `{man} said there was an explanation, and began it, and you held the door. The till came out right on Saturday, and then {sple5} over.`,
    },
    blind: {
      say: 'Say you like the watch', hint: 'Custom down 4. The others have seen the watch too.', if: 'm:fingers',
      does: [(s) => { const v = here(s).v; reg(v, -4); if (v.book) v.book.till = Math.max(0, v.book.till - era(s.c, 60)); }],
      ends: `{man.He} went the colour of soap and said it was a gift. There are two new watches there this month.`,
    },
    yes: {
      say: 'Put your name behind {man.him}', hint: '{man.He} joins the outfit as an associate and goes on the chart. {man.He} keeps the post for now, and in time will want more than a post.', if: '!m:shylock,fingers',
      goes: [
        { when: (s) => s.you.outfitId === null, ends: 'You have nothing to bring {man.him} into.' },
        {
          does: [
            (s) => {
              const { v } = here(s), p = man(s), post = s.x.k as string, o = s.w.outfits[s.you.outfitId!];
              if (post === 'front' || post === 'pit') dropMan(s.w, v, p);
              p.conn = undefined; enlist(s.c, o, p, s.you); if (post !== 'pit' && v.book?.at) v.book.at[post as Post] = s.w.day;
            },
            new Owes('man', 'vouched', 16),
            new Written('{man.full} came in from {venue}, with your name behind {man.him}.', 'man', { kind: 'action' }),
          ],
          ends: `{man.He} cried, and then {man.he} was angry that you'd seen it. {man.He}'s with {man.outfit} now. [k:front? {man.His} name isn't clean any more, so the licence at {venue} needs another.] It was a good cake.`,
        },
      ],
    },
    wait: { say: 'Tell {man.him} there is a list', hint: `{man.He} stays as {man.he} is, and doesn't ask again for some years.`, if: '!m:shylock,fingers', ends: `{man} said {man.he} understood about lists. {man.He} asked whether it was a long one.` },
    no: {
      say: 'Eat the cake and say no', hint: '{man.He} holds it against you.', if: '!m:shylock,fingers',
      does: [(s) => remember(s.w, man(s).id, s.you.id, { kind: 'slight', act: 'kept_at_post', w: 9 })],
      ends: `It was a very good cake. {man} took the plate home.`,
    },
  },
  shut: { pay: (s) => broke(s, era(s.c, 170)) },
  auto: (s) => (!live(s) ? 'ok' : s.x.m === 'shylock' ? 'stand' : s.x.m === 'fingers' ? 'work' : 'wait'),
});

export const CONN_CARDS = [touched, pinched, restless, trouble];
