// The tailor knows. He has measured somebody for a black suit, in a hurry, for Saturday, and nobody has died. He won't say who it was, but he
// can't help saying how they stood. Three things that he says fit one person out of three. A fourth, about what was on the rail, says whose
// funeral it is: the player's, somebody else's, or the customer's own, who has a train to catch afterwards.
import { murder, reconcile, warn } from '../../../../acts';
import { dateOf } from '../../../../calendar';
import { Dread, Esteem, Gain, Health, Heat, Learns, Marker, Name, Shame, Slight, Wound, Written } from '../../../../cards/results';
import '../../../../cards/family/card';
import { addWords } from '../../../../cards/say';
import type { Stage } from '../../../../cards/stage';
import type { Cast } from '../../../../director';
import { Close, RING } from '../../../../directors/close';
import { NotePart, PersonPart, ReasonPart } from '../../../../directors/parts';
import type { Person, World } from '../../../../types';
import { age, ensureIndex, hatredOf, kinWord, P, remember } from '../../../../world';
import { free, isAlive, me, type Ctx } from '../../../kit';
import { by, christian, kinFeel, notIn, Only, stranger, sum } from '../../cast';
import { Deed, Marks, runOf, Story, Then } from '../../kit';

// ---------------------------------------------------------------- who wants whom in the ground

const HATES = 26;
const grown = (w: World, p: Person | undefined): p is Person => free(w, p) && age(w, p) >= 21 && p.id !== me(w).id && stranger(w, p);
const inLife = (w: World, p: Person | undefined): p is Person => grown(w, p) && p.outfitId !== null && p.rank !== 'boss' && !kinWord(w, me(w), p);
/** Whoever this one hates enough, the worst first. */
const hated = (w: World, p: Person) => [...ensureIndex(w).rm.get(p.id)?.values() ?? []].filter((r) => hatredOf(r) > HATES).map((r) => w.people[r.b]).filter((q) => grown(w, q) && q.houseId !== p.houseId && !kinWord(w, p, q));
const hates = (w: World, p: Person, q: Person) => { const r = ensureIndex(w).rm.get(p.id)?.get(q.id); return !!r && hatredOf(r) > HATES && grown(w, q) && q.houseId !== p.houseId && !kinWord(w, p, q); };
const hatesYou = (w: World, p: Person) => { const r = ensureIndex(w).rm.get(p.id)?.get(me(w).id); return !!r && hatredOf(r) > 14; };
const everybody = (w: World) => [...ensureIndex(w).alive].map((id) => w.people[id]);
/** Somebody who knows him would like to. It's asked of the people he knows: the other way round everybody would be asked about everybody. */
const hunted = (w: World, p: Person) => [...ensureIndex(w).rm.get(p.id)?.keys() ?? []].some((k) => { const q = w.people[k]; return inLife(w, q) && hates(w, q, p); });
const hunters = (w: World) => everybody(w).filter((p) => inLife(w, p) && hated(w, p).length);
const BABY = [RING.children, RING.grandchildren, RING.nephews, RING.siblings];
const babyOf = (w: World, p: Person) => BABY.flatMap((ring) => ring(w, p)).find((q): q is Person => isAlive(q) && age(w, q) < 2);

// ---------------------------------------------------------------- what he was like, and who else has been up the stairs

/** How the customer stood, as the tailor saw it, and how anybody else would know the same thing about them. */
const STOOD: Record<string, readonly [pins: (p: Person) => string, street: (p: Person) => string]> = {
  wall: [(p) => `wouldn't have the door behind ${p.sex === 'm' ? 'him' : 'her'}, so I had to do the back by guesswork`, () => 'won\'t eat anywhere that hasn\'t got a table in the corner'],
  foot: [() => 'stood on one leg like a heron, the whole time', () => 'has a bad foot, and tells everybody when it\'s going to rain'],
  still: [(p) => `never moved. I put a pin in ${p.sex === 'm' ? 'him' : 'her'} by accident, and was told thank you`, (p) => `plays cards on Thursdays, and nobody has ever known what ${p.sex === 'm' ? 'he' : 'she'}'s got`],
};
const LEFT = ['smudges everything that {he} signs', 'wears {his} watch on the wrong wrist', 'has to be sat at the end of a table, because of the elbow'];
const RIGHT = ['broke {his} right hand last year, and had to have {his} meat cut up', 'throws darts with {his} right hand, for money'];
const said = (p: Person, t: string) => t.replace(/\{he\}/g, p.sex === 'm' ? 'he' : 'she').replace(/\{his\}/g, p.sex === 'm' ? 'his' : 'her');
const PLACES: Record<string, number> = { one: 0, two: 1, three: 2 };
const ORDERS = [['buyer', 'red', 'blue'], ['red', 'buyer', 'blue'], ['blue', 'red', 'buyer'], ['red', 'blue', 'buyer'], ['blue', 'buyer', 'red'], ['buyer', 'blue', 'red']];
const which = (s: Stage, form: string) => ORDERS[s.n('order') % 6][PLACES[form] ?? 0];
const other = (stood: string) => Object.keys(STOOD).find((k) => k !== stood && (stood !== 'foot' || k === 'still'))!;
addWords({
  tl_stood: (s) => STOOD[String(s.x.stood)][0](s.p('buyer')!),
  tl_name: (s, form) => { const p = s.p(which(s, form))!; return `${p.first} ${p.last}`; },
  tl_first: (s) => s.p(String(s.x.took))?.first ?? '', tl_he: (s) => (s.p(String(s.x.took))?.sex === 'm' ? 'he' : 'she'), tl_him: (s) => (s.p(String(s.x.took))?.sex === 'm' ? 'him' : 'her'),
  /** What the street knows about one of the three. One has the same feet, one has the same hand, and one has both. */
  tl_knows: (s, form) => {
    const k = which(s, form), p = s.p(k)!, at = PLACES[form] ?? 0, stood = String(s.x.stood), baby = babyOf(s.w, p), word = baby && (kinWord(s.w, p, baby) ?? 'baby');
    const any = !!babyOf(s.w, s.p('buyer')!);
    const hand = said(p, k === 'red' ? RIGHT[at % RIGHT.length] : LEFT[at]), stands = STOOD[k === 'blue' ? other(stood) : stood][1](p);
    return `${p.first} ${p.last} ${stands}, and ${hand}. ${any && baby ? `There's a new baby there, ${p.sex === 'm' ? 'his' : 'her'} ${word} ${baby.first}.` : any ? 'There\'s no baby there that you know of.' : ''}`.trim();
  },
});

// ---------------------------------------------------------------- Saturday

/** The next chapter is on Saturday, and not tomorrow. */
const Saturday = (chapter: string) => (s: Stage) => { const r = runOf(s.w, s.x.run); if (!r) return; let d = s.w.day + 3; while (dateOf(d).wd !== 6) d++; r.next = chapter; r.day = d; };
const killsHim = (s: Stage) => { const a = s.p('buyer'), b = s.p('whom'); if (free(s.w, a) && free(s.w, b)) murder(s.c, a, b, { reason: 'an old quarrel' }); };
const youKill = (s: Stage) => { const p = s.p('buyer'); if (isAlive(p)) murder(s.c, s.you, p, { place: 'outside a tailor\'s', reason: 'he had ordered the suit himself'.replace('he', p.sex === 'm' ? 'he' : 'she') }); };
const gone = (s: Stage) => { const p = s.p('buyer'); if (isAlive(p)) p.away = { since: s.w.day, until: s.w.day + s.rng.int(5200, 7600), why: 'his health'.replace('his', p.sex === 'm' ? 'his' : 'her'), where: 'under another name, somewhere up the line' }; };
const settles = (a: string, b: string, how: string) => (s: Stage) => { const p = s.p(a), q = s.p(b); if (isAlive(p) && isAlive(q)) reconcile(s.c, p, q, how); };
const guess = (form: string) => ({
  say: `{tl_name.${form}}.`, goes: [
    { when: (s: Stage) => which(s, form) === 'buyer', does: [new Learns('you', 'cunning', 0.6), new Marks('came', 'found'), new Then('fitting', [1, 2])], ends: `You say the name to {tailor}, across the counter, and nothing else. {tailor.He} drops all the pins. The second fitting's on Thursday at four, it turns out, and there's something about your sleeve that you'd like looked at again.` },
    { does: [(s: Stage) => new Marks('took', which(s, form)).run(s), new Marks('came', 'wrong'), new Gain('price', 2), new Deed('does', 1), Saturday('saturday')], ends: `You go and sit down opposite {tl_first}, and say that you know. {tl_first} goes white, and gives you {price/2}, and says that it was only the once. You'd give it back to know what it was.` },
  ],
});

export const TAILOR = new Story('v2_s_tailor', {
  name: 'The tailor knows', about: 'He has measured somebody for a funeral suit, in a hurry, and nobody has died.', small: true,
  years: [1920, 2019], rests: 45, first: 'pins',
  arranges: (c) => { const { w } = c; if (everybody(w).some((p) => inLife(w, p) && hatesYou(w, p)) || c.rng.chance(0.6)) return; const p = c.rng.pick(hunters(w)); if (p) remember(w, p.id, me(w).id, { kind: 'wound', act: 'v2_tail_old', w: 30 }); },
  cast: {
    grown: new Only(({ w }) => age(w, me(w)) >= 18),
    whose: new ReasonPart({
      you: ({ w }: Ctx) => (everybody(w).some((p) => inLife(w, p) && hatesYou(w, p)) ? 2 : 0),
      other: ({ w }: Ctx) => (everybody(w).some((p) => inLife(w, p) && hated(w, p).length > 0) ? 1 : 0),
      self: ({ w }: Ctx) => (everybody(w).some((p) => inLife(w, p) && christian(p) && hunted(w, p)) ? 1 : 0),
    }),
    tailor: new PersonPart({ life: false, roles: ['shopkeeper', 'seamstress', 'clerk'], age: [45, 82], also: (p, { w }) => stranger(w, p) }),
    // the one who ordered it; and whoever they'd bury, or whoever would like to bury them
    buyer: new PersonPart({ life: true, age: [21, 78], also: (p, { w }, so) => inLife(w, p) && (so.whose === 'you' ? hatesYou(w, p) : so.whose === 'other' ? hated(w, p).length > 0 : christian(p) && hunted(w, p)), better: (p, { w }, so) => (so.whose !== 'self' && babyOf(w, p) ? 12 : 1) }),
    whom: new PersonPart({ optional: true, age: [21, 90], also: (p, { w }, so) => { const b = P(w, Number(so.buyer)); return !!b && grown(w, p) && (so.whose === 'other' ? hates(w, b, p) : so.whose === 'self' && inLife(w, p) && hates(w, p, b)); } }),
    red: new PersonPart({ life: true, age: [21, 78], also: (p, { w }, so) => inLife(w, p) && p.sex === P(w, Number(so.buyer))?.sex && notIn('buyer', 'whom')(p, { w } as Ctx, so) }),
    blue: new PersonPart({ life: true, age: [21, 78], also: (p, { w }, so) => inLife(w, p) && p.sex === P(w, Number(so.buyer))?.sex && notIn('buyer', 'whom', 'red')(p, { w } as Ctx, so), better: (p, { w }) => (babyOf(w, p) ? 6 : 1) }),
    baby: new Close(BABY, { to: 'buyer', age: [0, 1], never: [], optional: true, anywhere: true }),
    stood: new NotePart((c) => c.rng.pick(Object.keys(STOOD))), order: new NotePart((c) => c.rng.int(0, 5)), door: new NotePart((c) => (c.rng.chance(0.5) ? 'pins' : 'loss')),
    does: new NotePart((c, so: Cast) => (christian(c.w.people[Number(so.buyer)]) ? 'a christening' : 'a new baby\'s party')),
    // the tailor only lets slip the party afterwards when there's a baby for it to be about
    clue: new NotePart((c, so: Cast) => (babyOf(c.w, c.w.people[Number(so.buyer)]) ? 'yes' : 'no')),
    // nobody is told half of it: without the other one there's no story
    whole: new ReasonPart({ yes: (_c: Ctx, so: Cast) => so.whose === 'you' || so.whom !== undefined }),
  },
  later: { price: sum(55) },
  doors: { saturday: (s) => (s.x.whose === 'you' ? 'window' : s.x.whose === 'other' ? (s.p('whom') && !isAlive(s.p('whom')) ? 'pew' : '') : 'box'), fitting: (s) => `mirrors_${String(s.x.whose)}` },
  deeds: { does: (s) => { if (s.x.whose === 'other') killsHim(s); } },
  chapters: {
    pins: {
      stamp: 'YOUR LEFT SLEEVE', art: 'paper', mood: 'light', size: 0.3, with: ['tailor'], title: 'Nobody has died',
      words: `[door:pins? "Keep your arm up," says {tailor.name}, who has pins in {tailor.his} mouth, and talks round them.|You've gone in about a sleeve. {tailor.name} is on {tailor.his} knees with the chalk, and is upset about something.] "I had somebody in on Monday for a black suit. It has to be for Saturday, and never mind what it costs. So I say that I'm sorry for the loss, as you do. And I get, 'What loss?'"\n\n{tailor.He} has read all the notices since. Nobody has died. "{buyer.He} {tl_stood}. The inside pocket has got to be on the right. [clue:yes? Would black do for {does}, {buyer.he} says, afterwards?|] [whose:you? And then {buyer.he} looks at this, with your name on it, and says that I needn't hurry with yours.|][whose:other? And then {buyer.he} turns over the ticket on {whom.name}'s good coat, and says that I'll never be paid for that one.|][whose:self? And two of them, the same, and what would it save if I left the back out of one?|]" {tailor.He} never discusses customers, so {tailor.he} won't say who it was.`,
      answers: {
        who: { say: `"Who else has been up your stairs this week?"`, hint: `{tailor.He} wouldn't tell you which. {tailor.He} might tell you who.`, does: [new Then('who', [1, 1])], ends: `"I couldn't possibly," says {tailor}, and gives you three names, and what each of them owes.` },
        suit: { say: `"Make me one as well. Black. For Saturday."`, cost: 'price', booked: 'a black suit, for Saturday', hint: `{tailor} tells everybody everything. By tonight {tailor.he}'d have told {buyer.him}.`, does: [new Marks('came', 'suit'), new Then('fitting', [2, 3])], ends: `{tailor.He} takes the pins out of {tailor.his} mouth, one after another. "I'm sorry for your loss," {tailor.he} says, very carefully.` },
        late: { say: `"Let it be ready on Monday."`, cost: 'price', booked: 'a tailor, to have a bad week', hint: `Nobody can go to a funeral in brown. You'd be paying {tailor.him} to be slow, and somebody would come to ask why.`, does: [new Marks('came', 'late'), new Then('fitting', [2, 3])], ends: `{tailor.He} says that {tailor.he}'s never been late in {tailor.his} life. {tailor.He} counts the money twice. "It could be my eyes," {tailor.he} says. "I might have trouble with my eyes until Monday."` },
        mind: { say: `"Mind the lining."`, hint: `It isn't any business of yours. It might be by Saturday.`, does: [new Deed('does', 1), Saturday('saturday')], ends: `{tailor.He} does the other sleeve without a word. You've hurt {tailor.his} feelings. You're charged for it.` },
      },
    },
    who: {
      stamp: 'THREE PEOPLE', art: 'street', mood: 'tense', size: 0.4, with: ['buyer', 'red', 'blue'], broken: 'nobody', title: 'Who goes to a tailor on a Monday?',
      words: `You've asked about them, here and there, and this is what there is.\n\n{tl_knows.one}\n\n{tl_knows.two}\n\n{tl_knows.three}\n\nOne of them is sure of somebody's funeral. The others wanted trousers.`,
      answers: {
        one: guess('one'), two: guess('two'), three: guess('three'),
        wait: { say: `Leave it. You'll know on Saturday.`, hint: `So will everybody.`, does: [new Deed('does', 1), Saturday('saturday')], ends: `You look at your own black one, at the back of the wardrobe. It still does up, if nobody makes you sing.` },
      },
    },

    // -------------------------------------------------------------- side by side, and neither can move for pins
    mirrors_you: {
      stamp: 'THREE MIRRORS', art: 'door', mood: 'tense', size: 0.6, with: ['buyer', 'tailor'], broken: 'nobody', title: 'The other half of a suit',
      words: `[came:found? You've come about the sleeve.|][came:suit? You've come to be fitted, and somebody else has been told to come at the same time, by somebody who'd like to see what happens.|][came:late? The customer has been in to ask why it isn't ready, and {tailor} has sent for you to explain.|] There are two stools in the back room, and {buyer.name} is up on the other one, in half of a black suit. It's a good cut. There's chalk where the heart goes.\n\nYou ask {buyer.him} who's died.\n\n"Nobody that you'd know," says {buyer.first}, to the middle mirror. "It's more of a feeling." {buyer.He} looks at your jacket on the rail, with your name on it, that there was no hurry for. {tailor} has a pin at {buyer.his} neck, and has stopped breathing. Neither of you can get down without help.`,
      answers: {
        friday: { say: `"I'll want mine on Friday, {tailor}. I've plans for the summer."`, hint: `{buyer.He}'d see that you know, and that you're still here. It goes by your presence.`, goes: [
          { odds: by('presence', 0.35), does: [new Dread('buyer', 'v2_tail_friday', 24), new Name('cunning', 5), new Learns('you', 'presence', 0.6), (s) => new Marks('ended', 'talked').run(s)], ends: `Nobody says anything until the hem's done. Then {buyer.first} asks if it could be finished in grey, after all. "It's more use," {buyer.he} says. {tailor} has already cut it. There are people wearing worse things than a black suit with nobody to bury.` },
          { does: [new Slight('buyer', 'v2_tail_friday', 8), Saturday('saturday')], ends: `"Plans," says {buyer.first}. {buyer.He} holds out the other arm, and tells {tailor} that Saturday will be quite all right.` },
        ] },
        why: { say: `"What did I do?"`, hint: `{buyer.He}'d have to say it out loud, in front of a tailor, with no trousers on. It goes by your presence.`, goes: [
          { odds: by('presence', 0.3, 0.85), does: [settles('buyer', 'you', 'in a tailor\'s back room, on two stools'), new Name('honour', 6), new Marks('ended', 'peace')], ends: `You'd forgotten it. {buyer.He} hasn't: {buyer.he} has the date, and what you were wearing. It takes four minutes, and at the end of it {tailor} says, "Is that all?" Nobody had asked {tailor.him}. {buyer.first} looks at {buyer.his} own bare knees in three mirrors, and starts to laugh, and gets the pin in {buyer.his} neck.` },
          { does: [new Slight('buyer', 'v2_tail_asked', 10), Saturday('saturday')], ends: `"You see, that's it," says {buyer.first}, very quietly. "You don't even know."` },
        ] },
        bury: { say: `See that {buyer.he}'s the one who's wearing it on Saturday.`, if: 'in the life', hint: `There would be a funeral, and {buyer.he}'d be dressed for it. {buyer.His} people would ask who had known.`, does: [youKill, new Marks('ended', 'buried')], ends: `It was ready on the Friday. {tailor} pressed it, and took the gun pocket out, and sewed the lining up so that nobody could tell. {tailor.He} has asked you to find another tailor.` },
        away: { say: `Go to the shore until Sunday.`, hint: `It's hard to bury somebody who's paddling. It wouldn't be the end of it.`, does: [new Shame('buyer', 'v2_tail_shore', 8), new Marks('ended', 'shore')], ends: `It rained. On Saturday, they tell you, there was a car outside your house from eight in the morning with {buyer.first} in it, in beautiful black, eating a sandwich over a newspaper so as not to mark the trousers. At four {buyer.he} went home.` },
      },
    },
    mirrors_other: {
      stamp: 'THREE MIRRORS', art: 'door', mood: 'tense', size: 0.6, with: ['buyer', 'tailor', 'whom'], broken: 'nobody', title: 'The other half of a suit',
      words: `[came:found? You've come about the sleeve.|][came:suit? You've come to be fitted, and somebody else has been told to come at the same time, by somebody who'd like to see what happens.|][came:late? The customer has been in to ask why it isn't ready, and {tailor} has sent for you to explain.|] There are two stools in the back room, and {buyer.name} is up on the other one, in half of a black suit.\n\nYou ask {buyer.him} if it was anybody close.\n\n"Not very," says {buyer.first}. "We were never close." {tailor} goes away to look for the chalk, which is behind {tailor.his} ear.\n\nYou both look at the rail. {whom.name}'s good coat has been ready since last week, and somebody has turned the ticket to the wall. {buyer.first} has hated {whom.first} for years, in front of everybody, and lately {buyer.he} has stopped mentioning it.`,
      answers: {
        grey: { say: `"I'd have it in grey, if I were you."`, hint: `{buyer.He}'d have to think about who else knew. It goes by your presence.`, goes: [
          { odds: by('presence', 0.35), does: [new Dread('buyer', 'v2_tail_grey', 14), new Slight('buyer', 'v2_tail_grey', 5), settles('buyer', 'whom', 'on a Saturday, over a coat'), new Name('honour', 4), new Marks('ended', 'talked')], ends: `{buyer.first} watches you do up your cuffs. "Grey," {buyer.he} says in the end, "makes me look like a bank." On Saturday {buyer.he} buys {whom.first} a drink, which neither of them enjoys, and {whom.first} never finds out what it was instead of.` },
          { does: [new Deed('does', 1), Saturday('saturday')], ends: `"It's a christening as well," says {buyer.first}. "You can't have grey at both."` },
        ] },
        warn: { say: `Tell {whom.name} to stay at home.`, hint: `{whom.He}'d live, and {whom.he}'d owe you for it. Then {whom.he}'d do something about {buyer}.`, does: [(s) => { const a = s.p('whom'), b = s.p('buyer'); if (isAlive(a) && isAlive(b)) warn(s.c, s.you, a, b); }, new Marker('whom', 'large', 'told {whom} about a suit'.replace('{whom}', 'somebody')), new Marks('ended', 'warned')], ends: `{whom.first} hears you out in the hall, in {whom.his} socks. "How much was it?" {whom.he} says. You tell {whom.him}. "{buyer.He}'s never spent that on anybody," {whom.he} says. {whom.He} sends round for {whom.his} coat, and pays for it, and tells {tailor} not to put the black one away.` },
        both: { say: `Have {tailor} call {whom.him} in for {whom.his} coat. Now.`, hint: `There are only two stools, and nobody has anywhere to keep a gun. It goes by your cunning.`, goes: [
          { odds: by('cunning', 0.35), does: [settles('buyer', 'whom', 'at a tailor\'s, in their shirts'), new Name('cunning', 6), new Esteem('tailor', 'v2_tail_stools', 8), new Marks('ended', 'peace')], ends: `It's bad for a minute. Then {whom.first} sees the chalk marks, and works out what day it's for. "That's good cloth," {whom.he} says. "For me?" {buyer.first} goes red from the collar up, in three mirrors. It turns out that nobody had ever told {whom.first} what it was about. {whom.He} thought that it was the dog.` },
          { does: [new Slight('whom', 'v2_tail_stools', 8), new Slight('buyer', 'v2_tail_stools', 12), new Deed('does', 1), Saturday('saturday')], ends: `They're very polite. {whom.first} admires the lapels. {buyer.first} asks after the family, and which way {whom.he} walks home now, since they closed the bridge.` },
        ] },
        price: { say: `"What would it be worth, if I'd never been in here?"`, hint: `{buyer.He}'d pay. You'd be able to see it from there, whatever you bought with it.`, does: [new Gain('price', 0.25), new Name('honour', -8), new Marks('ended', 'paid'), new Deed('does', 1), Saturday('saturday')], ends: `{buyer.He} can't reach {buyer.his} own wallet for the pins. {tailor} has to hold it open for the pair of you, looking at the ceiling.` },
      },
    },
    mirrors_self: {
      stamp: 'THREE MIRRORS', art: 'door', mood: 'warm', size: 0.5, with: ['buyer', 'tailor', 'whom'], broken: 'nobody', title: 'One with no back in it',
      words: `[came:found? You've come about the sleeve.|][came:suit? You've come to be fitted, and somebody else has been told to come at the same time, by somebody who'd like to see what happens.|][came:late? The customer has been in to ask why it isn't ready, and {tailor} has sent for you to explain.|] {buyer.name} is up on the other stool in a black suit. When {buyer.he} turns round there isn't any back to it.\n\nThat's for the box. There's only one sort of person who never turns round, and {whom.name} has been promising for years to make {buyer.first} one of them. So on Saturday {buyer.he}'s going to be dead, of something quick, with a hundredweight of sand from the shoulders down. The other suit has got a back, and a ticket in the inside pocket, and by Sunday it'll be answering to another name.[clue:yes?  That was the christening.|]\n\n"You wouldn't have a free shoulder?" {buyer.he} says. "I've only got five."`,
      answers: {
        carry: { say: `Take a corner of the box.`, hint: `Six people would know, and you'd be one of them for the rest of your life.`, does: [new Marker('buyer', 'life', 'carried a box of sand'), new Name('honour', 4), new Marks('ended', 'carried'), new Marks('knew', 'yes'), Saturday('box')], ends: `"Left or right?" {buyer.he} says. You tell {buyer.him} the left. {buyer.He} says that it's a pity, and won't say why.` },
        settle: { say: `Go and talk to {whom.name}.`, hint: `If it came off nobody would have to be dead. It goes by your presence, and you'd be letting {whom.him} know that there's something to talk about.`, goes: [
          { odds: by('presence', 0.3, 0.8), does: [settles('whom', 'buyer', 'over a suit with no back'), new Marker('buyer', 'large', 'saw to it that nobody had to die'), new Name('honour', 7), new Marks('ended', 'peace')], ends: `You take the suit with you, over your arm. {whom.first} holds it up to the light for some time. "{buyer.He} was going to be seen in this?" {whom.he} says. {whom.He} has it on the wall now, in a frame, and {buyer.first} has to have dinner under it twice a year.` },
          { does: [gone, new Slight('whom', 'v2_tail_word', 8), new Slight('buyer', 'v2_tail_word', 10), new Marks('ended', 'early')], ends: `{whom.first} listens to all of it, and thanks you, and sends two people round to the tailor's before you've finished your coffee. {buyer.first} has gone by the roof. {buyer.He} took the wrong suit. Somewhere up the line there's a person who can only walk into rooms.` },
        ] },
        charge: { say: `"I've a free shoulder. It isn't free."`, hint: `{buyer.He}'s got everything that {buyer.he} owns in that pocket.`, does: [new Gain('price', 0.2), new Shame('buyer', 'v2_tail_charged', 12), new Name('honour', -5), new Marks('knew', 'yes'), new Marks('ended', 'carried'), Saturday('box')], ends: `{buyer.He} counts it out onto {tailor}'s cutting table, and then has to ask you for the tram fare back.` },
        sell: { say: `Let {whom} know what's in the box.`, hint: `{whom.He}'d be grateful. There'd be a real one.`, does: [new Gain('price', 0.25), new Name('honour', -12), new Marks('ended', 'sold'), (s) => { const a = s.p('whom'), b = s.p('buyer'); if (isAlive(a) && isAlive(b)) { kinFeel(s.w, b, s.you, 'betrayal', 'v2_tail_sold', 14); murder(s.c, a, b, { reason: 'an old quarrel' }); } }], ends: `They used the one with no back. {tailor} had been told that it would only have to be looked at from the front, and it was.` },
      },
    },

    // -------------------------------------------------------------- Saturday, for somebody who hadn't got to the bottom of it, or had
    window: {
      stamp: 'SATURDAY', art: 'street', mood: 'tense', size: 0.7, with: ['buyer'], broken: 'nobody', title: 'It was ready after all',
      opens: [new Health('you', -12), new Heat(2)],
      words: `{tailor} did have yours ready. You'd put it on, and bent down to look at the hem, and the window came in.\n\nIt went over you and into a dummy, which fell down like a person. You've got some of the window in your ear. When you looked up there was somebody across the street in a new black suit, with the tacking thread still in it, putting something away on the right hand side. {buyer.name}. [came:found,suit,late? So that's what the other half was for.|So that's who was measured on the Monday.] {buyer.He} had come dressed to be sorry.\n\n{tailor} is under the cutting table. "I told you," {tailor.he} says. "I said there was no hurry for yours. I told you {buyer.he}'d said it."`,
      answers: {
        bill: { say: `Send {buyer.him} the bill for the window.`, hint: `And for the dummy. {buyer.He}'d know that you'd counted.`, does: [new Dread('buyer', 'v2_tail_window', 14), new Name('cunning', 3), new Marks('ended', 'bill')], ends: `It's paid by return, in full, to the penny. {tailor} says that {buyer.he}'s always been good about bills.` },
        bury: { say: `Let there be a funeral, then.`, if: 'in the life', hint: `{buyer.He} has the suit for it. {buyer.His} people would want to know who was at the tailor's.`, does: [youKill, new Marks('ended', 'buried')], ends: `It didn't take long, because {buyer.he}'d gone home to change. They put {buyer.him} in it anyway. There was still thread in the shoulder, and nobody liked to pull it.` },
        sit: { say: `Go across the street now, with glass in your ear.`, hint: `You'd ask what it was about. {buyer.He}'d have to say it to somebody bleeding. It goes by your nerve.`, goes: [
          { odds: by('nerve', 0.35), does: [settles('buyer', 'you', 'on the pavement outside a tailor\'s'), new Name('honour', 6), new Learns('you', 'nerve', 0.8), new Marks('ended', 'peace')], ends: `{buyer.first} watches you wait for the traffic. It takes some time. By the time that you're across, neither of you can quite go through with it, and {buyer.he} gives you the handkerchief out of {buyer.his} top pocket. It was only for show.` },
          { does: [new Wound('buyer', 'v2_tail_window', 6), new Learns('you', 'nerve', 0.4), new Marks('ended', 'bill')], ends: `You've got one foot off the kerb when the car pulls out. {buyer.first} is holding on to {buyer.his} hat. The conductor of the next tram tells you that you're bleeding on the timetable.` },
        ] },
      },
    },
    pew: {
      stamp: 'SATURDAY', art: 'church', mood: 'dark', size: 0.6, with: ['buyer'], broken: 'nobody', title: 'It\'s a beautiful suit',
      words: `Somebody shot {whom.name} on the Thursday night, on {whom.his} own street. So there was a death after all, and it was in the notices, and {tailor} has cut it out and sent it to you without a word.\n\n{buyer.name} is in the third row, in a new black suit. [came:found,suit,late? So that's what the other half was for.|So that's who was measured on the Monday.] You've never seen a better fit. It moves when {buyer.he} does. {buyer.He} shakes hands with all of the family, and holds on to each of them, and afterwards there are people saying how hard {buyer.he} has taken it. {tailor}'s there as well, at the back, and all that {tailor.he} can look at is the shoulders.`,
      answers: {
        feel: { say: `Feel the cloth. "That's nice. Who did it?"`, hint: `{buyer.He}'d never know how much you meant by that.`, does: [new Dread('buyer', 'v2_tail_cloth', 20), new Name('cunning', 4), new Marks('ended', 'cloth')], ends: `{buyer.He} opens {buyer.his} mouth, and has a look at your face, and then says that {buyer.he} got it off the peg. Across the grave you hear {tailor} make a noise.` },
        tell: { say: `Tell the family who was measured on the Monday.`, hint: `They'd want to know. Then there'd be another Saturday.`, does: [(s) => { const a = s.p('buyer'); if (isAlive(a)) kinFeel(s.w, s.p('whom'), a, 'wound', 'v2_tail_monday', 34, true); }, new Wound('buyer', 'v2_tail_told', 24), new Name('honour', 3), new Marks('ended', 'told')], ends: `You tell one of them, by the cars. It's enough to say what day it was. You can see it go from one black hat to the next, all the way down the path, and then all of them turn round at once to look at a very good suit.` },
        go: { say: `Say what everybody says, and go home.`, hint: `You'd heard about it on the Tuesday, and so had {tailor}.`, does: [new Learns('you', 'discretion', 0.8), new Slight('tailor', 'v2_tail_quiet', 6), new Marks('ended', 'quiet')], ends: `"Very sudden," you say. "Yes," says {buyer.first}. It was the week that {tailor} stopped telling you things.` },
      },
    },
    box: {
      stamp: 'SATURDAY', art: 'church', mood: 'light', size: 0.4, with: ['buyer', 'whom'], broken: 'nobody', title: 'Mind the step',
      opens: [gone],
      words: [
        ['knew:yes', `You've got the left, at the front. {buyer.name}, who ordered the black suit, is in the notices this morning: suddenly, at home, no visitors. The lid was open for ten minutes and everybody said how peaceful {buyer.he} looked, for a pillow with a hat on it, with the light behind.\n\nThe trouble is that whoever filled it was thinking of somebody larger. It's sand, and it moves. On every step it runs down to your end with a noise like the sea. {whom.name} has come, in the second row, to be certain, and is listening to it.`],
        `{buyer.name}, who ordered the black suit, has died: suddenly, at home, no visitors. It was in the notices this morning, and there wasn't time to find six people who'd been fond of {buyer.him}, so you've been asked to take a corner.\n\nThe lid's shut. {tailor}, your tailor, is by the door, blowing {tailor.his} nose, and won't look at anybody. And on the step the box tips, and something inside it runs from one end to the other with a noise like the sea.\n\nThe man in front of you doesn't turn round. {whom.name} does. {whom.He} has been promising for years to put {buyer.first} in a box, and has come to see it done. {whom.He}'s in the second row, with {whom.his} head on one side.`,
      ],
      answers: {
        sing: { say: `Start the hymn. Loudly.`, hint: `You don't know the second verse. It goes by your nerve.`, goes: [
          { odds: by('nerve', 0.5), does: [new Esteem('tailor', 'v2_tail_sang', 10), new Learns('you', 'presence', 0.6), new Written('They buried {buyer} on a Saturday. It was a noisy funeral.', 'buyer'), new Marks('ended', 'carried')], ends: `You sing the first verse four times. By the third the whole place has come in, and nobody could have heard a horse in there. {whom.first} takes {whom.his} hat off. There's a card in the spring, from a town that you've never heard of, with a picture of a beach on it.` },
          { does: [new Slight('whom', 'v2_tail_sand', 10), new Heat(3), new Marks('ended', 'carried')], ends: `You're by yourself for all of it. {whom.first} waits until it's over, and puts two fingers under the lid, and looks at them. Then {whom.he} rubs them together, and tips the sand out onto your shoe.` },
        ] },
        heavy: { say: `"Always was heavy on {buyer.his} feet."`, hint: `It's a joke, at a funeral. It goes by your cunning.`, goes: [
          { odds: by('cunning', 0.4), does: [new Name('cunning', 4), new Marks('ended', 'carried')], ends: `Somebody laughs, and has to pretend to be crying, and that sets off the front row. {whom.first} doesn't laugh. {whom.He} looks at how you're all standing, and does a sum, and decides that {whom.he}'d rather have won. {whom.He} throws in the first handful {whom.self}. It sounds just like the rest of it.` },
          { does: [new Slight('whom', 'v2_tail_sand', 8), new Marks('ended', 'carried')], ends: `"{buyer.He} was a hundred and thirty pounds," says {whom.first}, to nobody. Afterwards {whom.he} asks at the station what goes north on a Sunday.` },
        ] },
        look: { say: `Look at {whom.first}, and shake your head.`, hint: `You'd be telling {whom.him}, without a word. {whom.He}'d know which side you were on, and it's a small box.`, does: [new Esteem('whom', 'v2_tail_shook', 12), new Name('honour', -4), new Marks('ended', 'nodded')], ends: `{whom.first} stays where {whom.he} is, right to the end, and puts something in the plate. Then {whom.he} gets a road map out of the car, and opens it on the roof, over the top of the wreaths.` },
      },
    },
    nobody: {
      stamp: 'SATURDAY', art: 'paper', mood: 'plain', size: 0.2, title: 'It\'s still on the rail',
      words: `Nobody has been for the suit. {tailor.name} has it on the rail, pressed, in brown paper, with SATURDAY on the ticket. It was a good deposit. {tailor.He} has rung the number twice.\n\nIt's nearly your size.`,
      answers: {
        try: { say: `Try it on.`, hint: `It has a pocket on the wrong side.`, does: [new Marks('ended', 'wore')], ends: `It only wants letting out under the arms. You wore it for years. People said that it was a wonderful suit, and asked you whose funeral it was, and you never could tell them.` },
        leave: { say: `Leave it where it is.`, does: [new Learns('you', 'discretion', 0.3), new Marks('ended', 'left')], ends: `{tailor} moved it to the back in the spring. {tailor.He} still brushes it on Fridays.` },
      },
    },
  },
  memories: {
    v2_tail_old: '{who} did something in {yr}, in front of people, and it\'s remembered down to the weather.',
    v2_tail_friday: '{who} stood on the next stool in {yr}, and wanted a jacket for the Friday.',
    v2_tail_asked: '{who} asked {you} in {yr} what it was all about, and really didn\'t know.',
    v2_tail_shore: '{who} stayed indoors all of one Saturday in {yr}, with {you} across the street in a new suit.',
    v2_tail_grey: '{who} told {you} in {yr} that a suit would look better in grey.',
    v2_tail_stools: '{who} had a tailor put two people who weren\'t speaking on two stools in {yr}, in their shirts.',
    v2_tail_word: '{who} went to have a word with somebody in {yr} about a suit with no back in it.',
    v2_tail_charged: '{who} charged {you} in {yr} for the use of a shoulder.',
    v2_tail_sold: '{who} told somebody in {yr} what was going to be in the box, and after that it wasn\'t sand.',
    v2_tail_window: '{who} came out of a tailor\'s window in {yr} with glass in one ear, and sent {you} the bill.',
    v2_tail_cloth: '{who} felt {your} sleeve at a funeral in {yr}, and asked who had made it.',
    v2_tail_monday: '{who} was measured for black on a Monday in {yr}. The funeral was on the Saturday, and the shooting was in between.',
    v2_tail_told: '{who} told a family in {yr} what day {you} had been to the tailor.',
    v2_tail_quiet: '{who} was told about a suit in {yr}, days before, and only said to mind the lining.',
    v2_tail_sang: '{who} sang one verse four times at a funeral in {yr}, so that nobody would hear the sand.',
    v2_tail_sand: '{who} carried a box in {yr} that sounded like the seaside, and hoped that nobody would say so.',
    v2_tail_shook: '{who} looked across the box at a funeral in {yr}, and gave one shake of the head.',
  },
  after: (s) => ({
    talked: 'A tailor once told {you} that nobody had died yet, and {you.he} saw to it that nobody did.', peace: 'A tailor once told {you} about a black suit, and two people who weren\'t speaking ended up shaking hands in their shirts.', warned: 'A tailor told {you} who was going to be buried on the Saturday, and {you.he} told the person whom it was going to be.',
    shore: '{you} was going to be shot one Saturday, and went paddling.', bill: 'Somebody missed {you} once through a tailor\'s window, and was sent the bill for the glass.', carried: '{you} once took a corner of a coffin that was full of sand.', wore: 'For years {you} wore a black suit that had been made for somebody else, and never knew whose funeral it was for.',
    quiet: 'A tailor once told {you} on the Tuesday about a funeral on the Saturday.', cloth: 'A tailor once told {you} on the Tuesday about a funeral on the Saturday.',
  } as Record<string, string>)[String(s.x.ended)],
});
