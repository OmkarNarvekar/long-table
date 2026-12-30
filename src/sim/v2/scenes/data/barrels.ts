// Bad barrels. Between 1920 and 1932 the government had poison put into factory alcohol, so that nobody would drink it, and people drank it.
// A man with a garage has some to move. If somebody on the player's side is careful, the barrels go back on the Tuesday, and he knows
// something that a wedding doesn't. If nobody is, nine people go blind on the Saturday, and one of the hands was his.
import { Bond, Dread, Esteem, Heat, Learns, Name, Owes, Slight, Wound, Written, type Does } from '../../../cards/results';
// the family's cards say what 'in the life' means
import '../../../cards/family/card';
import type { Stage, When } from '../../../cards/stage';
import type { Cast } from '../../../director';
import { Close, RING } from '../../../directors/close';
import { Later, NotePart, PersonPart, SumPart } from '../../../directors/parts';
import { die, wedding } from '../../../life';
import { newcomer } from '../../../somebody';
import { askedOf } from '../../../scenekit';
import { makeThing } from '../../../things';
import { He, nm } from '../../../text';
import type { Person } from '../../../types';
import { age, chron, isAlive, P, remember, skill, type Ctx } from '../../../world';
import { practice } from '../../craft';
import { me, members, mine, tell, yearOf, type World } from '../../kit';
import { Deed, Marks, said, Says, Story, Then } from '../kit';
import { Earns, marks, Noise, Talk } from '../results';

const single = (w: World, p: Person | undefined): p is Person => isAlive(p) && !isAlive(P(w, p.spouse));
const bridal = (w: World, p: Person | undefined): p is Person => single(w, p) && p.sex === 'f' && age(w, p) >= 18 && age(w, p) < 37 && p.houseId !== me(w).houseId;
const theirs = [RING.children, RING.siblings, RING.nephews];
const stranger = (w: World, p: Person) => p.houseId !== me(w).houseId;
const notIn = (...keys: string[]) => (p: Person, _c: Ctx, so: Cast) => !keys.some((k) => Number(so[k]) === p.id);

// ---------------------------------------------------------------- who is careful

/** Why somebody on his side would put his nose to a barrel. The first that is true is what saves him. */
const CAREFUL: readonly [(s: Stage, d: Person) => boolean, (s: Stage, d: Person) => string][] = [
  [(s) => s.holds(said('offer:taste')), (_s, d) => `You'd said that somebody was to open every barrel. ${d.first} does it, though ${d.sex === 'm' ? 'he' : 'she'} says that it's ruining the taste of coffee.`],
  [(s, d) => practice(s.w, d, 'road') >= 25, (_s, d) => `${d.first} has driven enough nights to know how a load ought to smell.`],
  [(_s, d) => skill(d, 'discretion') >= 13, (_s, d) => `${d.first} doesn't trust a man who smiles while he's loading, and opens one barrel in three.`],
  [(_s, d) => skill(d, 'acumen') >= 13, (_s, d) => `The price had come down by two dollars a barrel, and ${d.first} wanted to know why.`],
  [(s) => !!wise(s), (s) => `${wise(s)!.first} had said in March that somebody ought to smell them now and then. ${He(wise(s)!)} says that about everything, and this time somebody had listened.`],
  [(s) => skill(s.you, 'cunning') >= 14, () => 'You\'d said to start worrying on the day that the price came down, and on Monday it came down.'],
];
/** His consigliere, if he has one with a head. */
function wise(s: Stage): Person | undefined { const o = mine(s.w), p = o && members(s.w, o).find((q) => q.rank === 'consigliere'); return p && p.id !== s.you.id && isAlive(p) && skill(p, 'acumen') >= 13 ? p : undefined; }
const careful = (s: Stage) => { const d = s.p('driver'); return d ? CAREFUL.find(([is]) => is(s, d)) : undefined; };

// ---------------------------------------------------------------- what happens by itself

function wed(s: Stage) { const g = s.p('groom'), b = s.p('bride'); if (single(s.w, g) && single(s.w, b)) wedding(s.c, g, b); }
function poisoned(s: Stage) {
  wed(s);
  const { w } = s, b = s.p('struck'), g = s.p('guest'), h = s.p('host');
  if (isAlive(b)) { marks(s, b, 'blinded', `drank to the bride, ${yearOf(w.day)}`); b.health = Math.max(25, b.health - 20); }
  if (isAlive(g)) die(s.c, g, 'poisoned by bad liquor');
  chron(w, { kind: 'death', text: `Nine people were blinded by bad liquor at the wedding of ${s.p('bride')?.first ?? 'a bride'} and ${s.p('groom')?.first ?? 'a groom'}.`, people: [b, g, h, s.p('bride')].filter((p): p is Person => !!p).map((p) => p.id), houses: [], weight: 3, public: true });
}
/** Somebody has talked, and the man whose table it was knows what the player knew. */
function toldHost(s: Stage) {
  const h = s.p('host'), d = s.p('driver'); if (!isAlive(h)) return;
  remember(s.w, h.id, s.you.id, { kind: 'wound', act: 'v2_knew_tuesday', w: 32 });
  tell(s.c, `${h.first} has heard about the Tuesday`, `Somebody has told ${nm(h)} that a truck turned round four days before the wedding, and whose truck it was. ${isAlive(d) ? `${d.first} says that it wasn't ${d.sex === 'm' ? 'him' : 'her'}, before you've asked.` : 'Nobody will say who it was.'} ${He(h)} hasn't sent any message. ${He(h)}'s only stopped saying your name.`);
}
/** Whoever is asked for the price of this can find it, though he may feel it. */
const sum = (n: number) => new SumPart(({ w }) => askedOf(w, me(w), n));
/** How likely he is to bring it off, by what he's good at. */
const by = (k: 'nerve' | 'presence' | 'cunning', base: number) => (s: Stage) => Math.max(0.1, Math.min(0.9, base + skill(s.you, k) * 0.035));
const later = (how: string, days: readonly [number, number]): Does[] => [new Marks('how', how), new Then('chemist', days)];

/** How it's told, years later. The first of them that's so. */
const TOLD: readonly (readonly [When, string])[] = [
  [said('offer:no'), '{you} was offered some barrels that said Glasgow on the side, and said that {you.he} didn\'t know the barrels, or the man.'],
  [said('truck:go'), 'Nine people went blind at a wedding, and {you} went to {host.name}\'s door in the middle of the night and said that {you.he}\'d known since the Tuesday.'],
  [said('sunday:dear'), 'The week that nine people went blind at a wedding {you} had the only clean whisky in New Harrow, and charged double for it.'],
  [said('sunday:same'), 'The week that nine people went blind at a wedding {you} had the only clean whisky in New Harrow, and charged what it had been the week before.'],
  [said('sunday:shut'), 'The week that nine people went blind at a wedding {you} had the only clean whisky in New Harrow, and wouldn\'t sell anybody a drop.'],
  [said('friday:warn'), '{you} told {host.name} what was in the whisky the night before {bride.name}\'s wedding, and was asked which day {you.he}\'d first known.'],
  [said('smell:warn'), '{you} went to {host.name}\'s door and said what was in the whisky for {bride.name}\'s wedding, and nobody went blind.'],
  [said('smell:buy'), 'Eight barrels of whisky went into the river off the coal pier in the week of a wedding, and {you} had paid twice what they\'d cost, and wouldn\'t say why.'],
  [said('smell:fetch'), '{you} sent a man back to a wedding for eight barrels that he\'d sold it, and he cried at the back door until they let him have them.'],
  [said('returned'), 'Some barrels that {you} was moving turned out to be poison, and {driver.name} drove all of them back with the windows down.'],
  [said('chair:keep'), 'Nine people went blind on whisky that had come off {you}\'s truck, and one of them, {struck.name}, had a chair by {you.his} door after that, and a wage.'],
  [said('chair:tell'), 'Nine people went blind on whisky that had come off {you}\'s truck, and one of them, {struck.name}, came round to ask about it, and {you.he} told {struck.him} all of it.'],
  [said('blind:own'), 'Nine people went blind on whisky that had come off {you}\'s truck, and {you.he} took the money for the doctors round before anybody could come for it.'],
  [said('blind:fetch'), 'Nine people went blind on whisky that had come off {you}\'s truck, and {you.he} went to look for the man who\'d sold it.'],
  [[said('blind:blame'), 'blamed:yes'], 'Nine people went blind at a wedding, and it was all over the city that the truck was {patsy.name}\'s, and {you} never said that it wasn\'t.'],
  [said('blind:blame'), 'Nine people went blind on whisky that had come off {you}\'s truck, and {you.he} tried to say that it was {patsy.name}\'s, and {patsy.name}\'s had been in a garage all week with its engine on the floor.'],
  [said('blind:wait'), 'Nine people went blind on whisky that had come off {you}\'s truck, and {you.he} put the truck away, and said nothing.'],
  [said('shutter'), 'Nine people went blind at a wedding, and one of the trucks was {you}\'s, and {you.he} sold it for less than {you.he} should have got.'],
];

export const BARRELS = new Story('v2_barrels', {
  name: 'Bad barrels', about: 'Somebody has nineteen barrels to move. It depends on how your people work.',
  years: [1920, 1932], rests: 60, first: 'offer', needs: ['in the life'],
  cast: {
    driver: new Close([RING.men, RING.friends, RING.siblings, RING.siblingsMates, RING.matesSiblings, RING.cousins], { age: [16, 62] }),
    seller: new PersonPart({ sex: 'm', life: false, age: [28, 64], roles: ['shopkeeper', 'dockworker', 'clerk', 'baker', 'landlord', 'idle'], also: (p, { w }) => stranger(w, p) }),
    cut: sum(320),
  },
  later: {
    host: new PersonPart({ life: true, age: [28, 80], also: (p, c, so) => p.outfitId !== me(c.w).outfitId && stranger(c.w, p) && notIn('driver', 'seller')(p, c, so) && theirs.some((ring) => ring(c.w, p).some((q) => bridal(c.w, q))), better: (p) => (p.rank === 'capo' || p.rank === 'boss' || p.rank === 'underboss' ? 6 : 1) }),
    bride: new Close(theirs, { to: 'host', sex: 'f', age: [18, 37], never: [], also: (p, { w }) => bridal(w, p) }),
    groom: new PersonPart({ sex: 'm', age: [19, 44], also: (p, { w }, so) => single(w, p) && stranger(w, p) && notIn('host', 'seller', 'driver')(p, { w } as Ctx, so) && p.houseId !== w.people[Number(so.bride)]?.houseId && Math.abs(age(w, p) - age(w, w.people[Number(so.bride)])) < 13, better: (p, { w }, so) => (p.heritage === w.people[Number(so.bride)]?.heritage ? 12 : 1) }),
    struck: new Close([RING.siblings, RING.uncles, RING.children, RING.nephews, RING.cousins, RING.men, RING.friends], { to: 'host', age: [18, 75], never: [], also: (p, c, so) => stranger(c.w, p) && notIn('bride', 'groom', 'driver', 'seller')(p, c, so) }),
    guest: new PersonPart({ life: false, age: [48, 85], also: (p, c, so) => stranger(c.w, p) && notIn('bride', 'groom', 'driver', 'seller', 'struck', 'host')(p, c, so) }),
    patsy: new PersonPart({ optional: true, life: true, age: [22, 65], also: (p, c, so) => p.outfitId !== me(c.w).outfitId && p.outfitId !== c.w.people[Number(so.host)]?.outfitId && stranger(c.w, p) && notIn('driver', 'struck', 'groom')(p, c, so) }),
    chemist: new Later(), price: sum(900), small: sum(160), why: new NotePart(({ w }, so) => String(so.why ?? w.day)),
  },
  doors: { tuesday: (s) => (careful(s) ? 'smell' : 'blind') },
  deeds: { wedding: wed, poisoned, told: toldHost },
  fades: 'The garage has a padlock on it, and nobody has seen the man. Nothing more has been said about the barrels.',
  chapters: {
    offer: {
      stamp: 'THE STREET', art: 'car', with: ['driver', 'seller'],
      title: 'Six barrels, every other week',
      words: `{driver} has found somebody. His name is {seller.name}, and he has a garage in {seller.hood} with nineteen barrels in it that say Glasgow on the side. They've never been to Glasgow. He wants them moved, six at a time, at night, by people who don't stop for a sandwich. It's worth {cut} to you, and {cut} again every month that it goes on.\n\n{driver} has seen the garage and shaken hands on it. {driver.He} says that the stuff takes the varnish off a table, and that it's a compliment.`,
      answers: {
        taste: { say: `"All right. And somebody opens every barrel before it moves."`, hint: `A little less money, because it's slow. {driver} will complain about it.`, does: [new Earns('cut', 0.8, 'the barrels'), new Then('tuesday', [45, 90])], ends: `{driver} bought a tin cup and a hammer, and asked you how many nights a person was supposed to do this for. The first six barrels went out on Thursday. They tasted terrible in the ordinary way.` },
        take: { say: `"Tell him yes."`, hint: `All of the money, and no fuss.`, does: [new Earns('cut', 1, 'the barrels'), new Then('tuesday', [45, 90])], ends: `The first six went out on Thursday. The truck was back before the milk, {seller} paid in fives, and he'd put a bow on them.` },
        no: { say: `"I don't know him, and I don't know his barrels."`, hint: `He'll find somebody else by the weekend.`, does: [new Slight('driver', 'v2_passed_up', 4)], ends: `He'd found somebody else by Thursday. {driver} told you the figure twice, once at lunch and once as you were getting out of the car.` },
      },
    },

    // -------------------------------------------------------------- the careful way in
    smell: {
      stamp: 'TUESDAY', art: 'car', meets: ['host', 'bride', 'groom', 'struck', 'guest', 'price'], with: ['driver', 'seller', 'host', 'bride', 'groom'], broken: 'returned',
      opens: [new Earns('cut', 1, 'the barrels'), new Marks('why', (s) => careful(s)?.[1](s, s.p('driver')!) ?? 'The price had come down by two dollars a barrel, and it had been on everybody\'s mind since Monday.')],
      title: '{driver} turned the truck round',
      words: `{why} So tonight {driver.he} knocked the bung out of the third one, put {driver.his} nose to it, and drove all six back to {seller.hood} with the windows down. It's wood alcohol. One glass gets you drunk and two make you blind, and nobody finds out which it was until the morning.\n\nBefore ten o'clock {seller.name} is on your step with his hat in his hands. He says that he was cheated himself. He'd take it as a kindness if you didn't mention it to anybody, because he sold eight more this morning, for a wedding on Saturday. {bride.name} is marrying {groom.name}. She's {host.name}'s {bride.kin}, and {host} is with {host.outfit}.`,
      answers: {
        warn: {
          say: `Go and see {host} tonight.`, hint: `You'd be telling another outfit what's in its barrels. {host.He}'ll owe you for it, and people don't enjoy that.`,
          does: [new Esteem('host', 'v2_told_in_time', 12), new Owes('host', 'v2_told_in_time', 24), new Slight('seller', 'v2_gave_my_name', 12), (s) => { const p = s.p('seller'); if (isAlive(p)) p.health = Math.max(20, p.health - 25); }, new Deed('wedding', 4), new Then('saved', [5, 7])],
          ends: `{host} came to the door with a napkin in {host.his} collar and heard all of it standing up. Then {host.he} asked you, very politely, for the address of the garage. The eight barrels went down a drain before midnight. {seller} has eight broken fingers.`,
        },
        buy: {
          say: `Buy the eight back, and don't tell anybody why.`, hint: `Nobody will thank you, since nobody will know that there was anything to thank you for.`, cost: 'price',
          does: [new Deed('wedding', 4), new Bond('driver', 'v2_paid_for_it', 10), ...later('asked', [24, 42])],
          ends: `{driver} got them at the back door of the hall on Wednesday, for twice what they'd cost, and said that they were wanted for a funeral. They went into the river off the coal pier. On Saturday the wedding ran out of whisky at nine o'clock, and the bride's side said that it was just like the groom's side.`,
        },
        fetch: {
          say: `"You sell for me now. And you're getting those eight back tonight, yourself."`, hint: `It costs you nothing if he's more frightened of you than of the hall. It goes by your nerve.`,
          goes: [
            { odds: by('nerve', 0.3), does: [new Dread('seller', 'v2_sent_him_back', 14), new Earns('cut', 2, 'a man with a garage'), new Deed('wedding', 4), ...later('asked', [24, 42])], ends: `He was at the back door of the hall within the hour. He cried, and they gave him the barrels so that he'd go away and do it somewhere else. He hasn't sold a drop since that {driver} didn't smell first, and he has brought you {cut} twice without being asked.` },
            { does: [new Then('friday', [3, 3])], ends: `He said yes. He said it several times, and he left so quickly that he forgot his hat.` },
          ],
        },
        silent: {
          say: `"I haven't seen you, and you haven't seen me."`, hint: `By Sunday, yours will be the only clean whisky that anybody has heard of.`,
          does: [new Deed('poisoned', 4), new Then('sunday', [6, 8])],
          ends: `He put his hat on and went. {driver} looked at you, and then went out and moved the truck, which was perfectly all right where it was.`,
        },
      },
    },
    returned: {
      stamp: 'TUESDAY', art: 'car', with: ['driver'],
      title: 'Six barrels went back', words: `{driver} opened one, smelled it, and drove all six back where they'd come from with the windows down. It was wood alcohol. The garage was empty by the morning, and there's a rectangle on the wall where the calendar was.`,
      answers: { ok: { say: `"Good. Leave it at that."`, does: [new Bond('driver', 'trusted_me', 8), ...later('asked', [24, 42])], ends: `{driver} left it at that. {driver.He} smells everything now, including {driver.his} dinner.` } },
    },
    friday: {
      stamp: 'FRIDAY', art: 'street', with: ['host', 'bride', 'groom'], broken: 'returned',
      title: 'He forgot his hat', words: `{seller} never went to the hall. There's a man at the railway station who sold him a ticket and remembers it, because he had no hat on in the rain. The eight barrels are still in the cellar under {bride}'s wedding, and it's Friday night. You have his hat.`,
      answers: {
        warn: {
          say: `Go and see {host} now.`, hint: `{host.He}'ll want to know which day you found out.`,
          does: [new Owes('host', 'v2_told_in_time', 16), new Slight('host', 'v2_told_late', 8), new Deed('wedding', 1), new Then('saved', [2, 4])],
          ends: `{host} was having {host.his} suit pressed. {host.He} heard you out, sent two men to the cellar, and then asked you what day it had been when you first knew. You told {host.him}. {host.He} went on nodding for longer than the answer needed.`,
        },
        silent: { say: `Hang the hat up, and go to bed.`, hint: `Whatever happens tomorrow, it isn't your wedding.`, does: [new Deed('poisoned', 1), new Then('sunday', [3, 5])], ends: `It's a good hat. It has his initials in it.` },
      },
    },
    saved: {
      stamp: 'THE RECEPTION', art: 'table', with: ['host'],
      title: 'The third table from the front',
      words: `They sat you between a priest and a man who sells trusses. At eleven o'clock {host.name} came and stood behind your chair with a glass of something from another garage altogether. "I keep counting up who'd have had some," {host.he} said. [struck? "I get as far as {struck}, and I stop. {struck.He}'s my {struck.kin}. {struck.He} drinks like a horse."|"I get as far as my own chair, and I stop."]\n\n{host.He} doesn't like owing. You could see {host.him} adding it up, and getting a number that {host.he} didn't care for. "So what is it that you want?"`,
      answers: {
        nothing: { say: `"Nothing. It's a wedding."`, hint: `It's worth nothing today. People will hear that you said it.`, does: [new Bond('host', 'v2_asked_nothing', 14), new Talk(3, 7), new Name('honour', 5), ...later('asked', [20, 38])], ends: `{host} looked for the catch, and went round the back of it, and looked again. Then {host.he} kissed you on both cheeks in front of four hundred people, and told the band to play something that you'd like. They guessed wrong.` },
        owe: { say: `"I'll think of something. Not tonight."`, hint: `{host.He}'ll be waiting for it, and so will {host.his} people.`, does: [new Owes('host', 'v2_owes_a_wedding', 22), new Talk(4, 2), new Name('cunning', 4), ...later('asked', [20, 38])], ends: `{host} shook your hand for slightly too long. {host.His} people nod to you in the street now, and none of them look happy about it.` },
        price: { say: `"What were eight barrels worth to you?"`, hint: `Money tonight, and then you're square.`, does: [new Earns('price', 2, 'eight barrels, and a wedding'), new Slight('host', 'v2_named_a_price', 7), new Name('cunning', 2), ...later('asked', [20, 38])], ends: `{host.He} paid it in front of the priest, in twenties, and looked ten pounds lighter. You're square. {host.He} said so to you, and to the priest, and to the man who sells trusses.` },
      },
    },
    sunday: {
      stamp: 'SUNDAY', art: 'church', meets: ['price'], with: ['driver'], broken: 'chemist',
      title: 'They\'d got as far as the cake',
      words: `[struck? {struck.name} stood up to make a speech, and asked who'd put the lights out. {struck.He}'s {host}'s {struck.kin}.|Somebody's uncle stood up to make a speech, and asked who'd put the lights out.] There are nine of them who can't see, and one old [guest? {guest.man}, {guest.name}, who's|man who's] dead and had only gone for the band.\n\nNobody has asked you anything about it. What they've asked you for is whisky. Every back room between here and the river has heard that there's one truck with nothing wrong on it, and it's yours. {driver} has loaded it twice today, and hasn't whistled once.`,
      answers: {
        dear: { say: `"It's twice the price, starting tonight."`, hint: `They'll pay it. They'll talk about it too.`, does: [new Earns('price', 3, 'clean whisky'), new Talk(5, -8), new Name('honour', -5), new Slight('driver', 'v2_raised_price', 8), new Noise('rackets', 5), new Then('truck', [12, 24])], ends: `They paid it. One of them asked if there was a price for people who'd been to the wedding, and it took you a moment to see that he was making a joke, and another to see that he wasn't.` },
        same: { say: `"The same price as last week."`, hint: `Good money, and people will remember that you didn't lean on them.`, does: [new Earns('price', 1.5, 'clean whisky'), new Talk(4, 4), new Noise('rackets', 3), new Then('truck', [12, 24])], ends: `You sold more in nine days than in the nine weeks before them. A barman in the next street told you that you were a saint, and held the door for you.` },
        shut: { say: `"Nobody buys a drink from us this week."`, hint: `It costs you the best week that there's ever been.`, does: [new Talk(1, 6), new Name('honour', 3), new Bond('driver', 'v2_shut_the_week', 9), new Then('truck', [12, 24])], ends: `They bought it from somebody else, and paid him double. {driver} went to the church and stood at the back, and came home and said that there'd been nowhere to park.` },
      },
    },
    truck: {
      stamp: 'TWO IN THE MORNING', art: 'car', meets: ['price', 'small'], with: ['driver'], broken: 'chemist',
      title: '{driver} wants to talk in the car',
      words: `{driver.He} has been driving round since ten. "It's eleven minutes," {driver.he} says. "Your door to {host}'s door. I've timed it. I've timed it in the rain." The two of you knew on the Tuesday. [struck? {struck} sits on a kitchen chair outside {struck.his} building in the mornings now, and says good day to people by their shoes. {driver} went past three times yesterday, in three different pairs of shoes.|{driver} has been past the hall every day, and they've put flowers on the railings.]\n\n{driver.He} hasn't told anybody. {driver.He} says that twice.`,
      answers: {
        carry: { say: `"I knew. You drove a truck, and you brought it back."`, hint: `You'd be taking it off {driver.him}, and keeping it.`, does: [new Bond('driver', 'v2_carried_it', 16), ...later('knew', [14, 30])], ends: `{driver} said nothing as far as the bridge. Then {driver.he} asked if you wanted to get some eggs. {driver.He} ate four.` },
        pay: { say: `"Take a month off. Take this with you."`, hint: `It's worked before, on other people.`, cost: 'small', goes: [{ odds: 0.7, does: [new Bond('driver', 'v2_paid_for_it', 5), ...later('knew', [14, 30])], ends: `{driver.He} went to the sea, and sent a postcard with a donkey on it. It said that the weather was good. You've read it several times.` }, { does: [new Deed('told', 12), ...later('knew', [16, 30])], ends: `{driver.He} counted it, and then looked at you as if you'd paid {driver.him} for something. {driver.He} took it all the same.` }] },
        scare: { say: `"Who else would you be telling?"`, hint: `{driver.He}'ll be quiet, or {driver.he}'ll be frightened.`, does: [new Dread('driver', 'threatened', 14)], goes: [{ odds: by('presence', 0.15), does: later('knew', [14, 30]), ends: `Nobody. {driver.He} said it at once, and then at every red light until {driver.he} got you home.` }, { does: [new Deed('told', 8), ...later('knew', [16, 30])], ends: `"Nobody," {driver.he} said, and drove you home at eleven miles an hour, with both hands on the wheel. {driver.He}'d never used both hands before.` }] },
        go: {
          if: 'host', say: `"Drive there now. I'll tell {host} myself."`, hint: `It could go very badly. After that, nobody could tell {host.him} anything.`,
          goes: [
            { odds: by('presence', 0.2), does: [new Wound('host', 'v2_knew_tuesday', 10), new Esteem('host', 'v2_came_and_said', 14), new Name('honour', 9), new Bond('driver', 'v2_carried_it', 18), ...later('knew', [14, 30])], ends: `{host} came down in a dressing gown. You said it in one sentence, which was the only way that it would come out. {host.He} didn't hit you. {host.He} asked if you'd come and say it again on Sunday, after lunch, to all of them, so you did. There was a place laid for you, and nobody passed you anything.` },
            { does: [new Wound('host', 'v2_knew_tuesday', 24), new Name('honour', 6), new Bond('driver', 'v2_carried_it', 18), (s) => { s.you.health = Math.max(20, s.you.health - 25); }, ...later('knew', [20, 34])], ends: `{host} came down in a dressing gown and heard it. You remember the first part of the next bit. {driver} got you back into the car, and says that you apologised to the lamp post. {host} has said that {host.he}'s finished with it. {host.He} said it to {driver}, and not to you.` },
          ],
        },
      },
    },

    // -------------------------------------------------------------- the careless way in
    blind: {
      stamp: 'SUNDAY', art: 'church', meets: ['host', 'bride', 'groom', 'struck', 'guest', 'patsy', 'price'], with: ['driver', 'seller', 'host', 'bride', 'groom'], broken: 'shutter',
      opens: [new Earns('cut', 1, 'the barrels'), poisoned],
      title: 'The shortest name',
      words: `They'd got as far as the cake. {bride.name} had married {groom.name}, and [struck? {struck.name} stood up to make a speech, and asked who'd put the lights out.|an uncle stood up to make a speech, and asked who'd put the lights out.] There are nine of them who can't see. [guest? {guest.name} had only gone for the band, and is dead.]\n\nThey're following it back a barrel at a time. The hall got it from a barman, and the barman got it off a truck, and the truck was yours. {driver} never opened one. Nobody had told {driver.him} to. Everybody along the line has been asked for a name, and yours is the shortest, so it's the one that they've all remembered. The bride is {host.name}'s {bride.kin}, and {host} is with {host.outfit}. {host.He}'ll have heard it by tonight.`,
      answers: {
        own: {
          say: `Go to {host} before {host.he} comes to you.`, hint: `With the doctors' money, and nobody behind you. It goes by your presence.`, cost: 'price',
          goes: [
            { odds: by('presence', 0.3), does: [new Slight('host', 'v2_my_wedding', 10), new Esteem('host', 'v2_came_and_said', 16), new Name('honour', 8), new Then('chair', [16, 28])], ends: `There were fourteen people in the kitchen, and they all stopped eating. You put the money on the table and said whose truck it was. {host} let you get to the end. "I've had six men in here today," {host.he} said, "and every one of them was in Philadelphia." {host.He} pushed the money across to somebody's wife, who counted it, and wrote down the name of a doctor.` },
            { does: [new Wound('host', 'v2_my_wedding', 16), new Name('honour', 5), (s) => { s.you.health = Math.max(20, s.you.health - 25); }, new Then('chair', [20, 32])], ends: `There were fourteen people in the kitchen, and three of them took you out to the yard. {host} came out at the end, put your hat back on your head, quite straight, and said that the money would go to the doctors. You think that it's finished. It was hard to hear on that side.` },
          ],
        },
        fetch: {
          say: `Find {seller} first, and take him with you.`, hint: `They want somebody. It goes by your cunning, and how fast he can pack.`,
          goes: [
            { odds: by('cunning', 0.25), does: [new Esteem('host', 'v2_brought_him', 14), new Slight('host', 'v2_my_wedding', 6), new Dread('driver', 'v2_took_him_there', 8), (s) => { const p = s.p('seller'), h = s.p('host'); if (isAlive(p) && isAlive(h)) die(s.c, p, 'murder', h.id); }, new Then('chair', [16, 28])], ends: `He was in the garage with two suitcases, trying to decide between them. {driver} drove. He talked the whole way there, about the war, and a dog he'd had. You left him in {host}'s kitchen and they offered you coffee, and you said that you'd just had one. They found him on Wednesday.` },
            { does: [new Wound('host', 'v2_my_wedding', 20), new Noise('jobs', 4), new Then('chair', [20, 32])], ends: `The garage was swept. He'd even taken the calendar. {host} has heard that you were asking for him all over {seller.hood}, and says that a man who's looking for somebody to blame has already looked in the mirror.` },
          ],
        },
        blame: {
          if: 'patsy', say: `Let it be heard that the truck was {patsy.name}'s.`, hint: `{patsy.He}'s with {patsy.outfit}, and has a truck. It goes by your cunning.`,
          goes: [
            { odds: by('cunning', 0.2), does: [new Wound('host', 'v2_my_wedding', 26, 'patsy'), new Marks('blamed', 'yes'), new Name('cunning', 4), new Slight('driver', 'v2_let_him_carry', 8), new Then('chair', [16, 28])], ends: `It took a day and a half. A barber told a barman, and the barman remembered it as something that he'd seen. {patsy} has been saying that it wasn't {patsy.his} truck to anybody who'll stand still. That's how they know.` },
            { does: [new Wound('host', 'v2_my_wedding', 24), new Slight('patsy', 'v2_put_it_on_me', 16), new Then('chair', [20, 32])], ends: `{patsy}'s truck was in a garage that week with its engine on the floor, and eleven people had been to look at it. Now {host} and {patsy} are both saying your name, and they've never agreed about anything before.` },
          ],
        },
        wait: {
          say: `Put the truck away, and say nothing.`, hint: `Somebody else on the line might have a shorter name after all.`,
          goes: [{ odds: 0.4, does: [new Slight('host', 'v2_my_wedding', 8), new Then('chair', [18, 30])], ends: `By Thursday they'd found the barman who sold it to the hall, and he'd found somebody of his own to mention. Nobody has been to see you. {host} said good morning to {driver} in the street, and {driver} dropped a melon.` }, { does: [new Wound('host', 'v2_my_wedding', 22), new Heat(6), new Then('chair', [18, 30])], ends: `{host} waited until Wednesday for you to come and say something. Then {host.he} told the table that {host.he} wasn't waiting any more.` }],
        },
      },
    },
    shutter: {
      stamp: 'SUNDAY', art: 'church',
      title: 'The truck was yours', words: `Nine people have gone blind from bad whisky at a wedding across the river. There were a good many trucks, and one of them was yours. Nobody ever opened a barrel, because nobody had been told to. The garage in {seller.hood} has its shutter down.`,
      answers: { ok: { say: `Sell the truck.`, does: later('caught', [20, 36]), ends: `It fetched less than it should have. The man said that it smelled of something.` } },
    },
    chair: {
      stamp: 'A VISITOR', art: 'bar', meets: ['small'], with: ['struck'], broken: 'chemist', opens: [new Learns('driver', 'discretion', 1)],
      title: '{struck} would like to sit down',
      words: `{struck.name} got here alone, with a stick, counting the kerbs. {struck.He}'s {struck.age}. It took {struck.him} an hour and ten minutes, and there's a rip in the knee of {struck.his} trousers. {struck.He} asked for you by name, and turned to the right place when you answered.\n\n{struck.He} isn't here to shout. {struck.He} says that {struck.he}'s been told eleven stories about that whisky, and that {struck.he} can't see people's faces any more while they're telling them. So {struck.he}'s going round, to listen. It's your turn.`,
      answers: {
        tell: { say: `Tell {struck.him} all of it.`, hint: `{struck.He}'ll know if you leave any out, and {struck.he}'ll take it home to {host}.`, does: [new Esteem('struck', 'v2_told_the_truth', 14), new Name('honour', 5), (s) => { const h = s.p('host'); if (isAlive(h)) remember(s.w, h.id, s.you.id, { kind: 'esteem', act: 'v2_told_the_truth', w: 8 }); }, ...later('caught', [10, 24])], ends: `{struck.He} asked what colour the barrels were. You told {struck.him}. {struck.He} thought about that for some time, with {struck.his} hands on top of the stick, and said that it was funny, because {struck.he}'d been imagining them green.` },
        keep: { say: `"There's a chair here every day, and a wage with it."`, hint: `{struck.He} hears everything. You'd have to look at {struck.him}.`, cost: 'small', does: [new Bond('struck', 'v2_gave_a_chair', 18), new Noise('jobs', -8), new Bond('driver', 'v2_gave_a_chair', 6), ...later('caught', [10, 24])], ends: `{struck.He} sits by the door. {struck.He} can tell you who's on the stairs, what they had for lunch, and if they've walked past once already. On Friday {struck.he} said that a man with a policeman's heels had been by four times. You hadn't noticed him.` },
        lie: { say: `"It was somebody else's truck."`, hint: `{struck.He}'s come here to listen to how you say it.`, goes: [{ odds: by('cunning', 0.05), does: [new Esteem('struck', 'v2_civil', 4), ...later('caught', [10, 24])], ends: `{struck.He} nodded, and thanked you, and asked which way the door was. You watched {struck.him} count the kerbs as far as the corner. {struck.He} seems to have believed it.` }, { does: [new Slight('struck', 'v2_lied_to_the_blind', 16), (s) => { const h = s.p('host'); if (isAlive(h)) remember(s.w, h.id, s.you.id, { kind: 'slight', act: 'v2_lied_to_the_blind', w: 12 }); }, ...later('caught', [10, 24])], ends: `"There," {struck.he} said. "You breathed in." {struck.He} got up and found the door by {struck.self}, first time.` }] },
      },
    },

    // -------------------------------------------------------------- both ways lead here
    chemist: {
      stamp: 'THE KITCHEN DOOR', art: 'door',
      brings: (c, x): Cast => (x.chemist !== undefined ? {} : { chemist: newcomer(c, { role: 'official', heritage: 'anglo', years: c.rng.int(27, 44), hood: me(c.w).hood }).id }),
      with: ['chemist'],
      title: 'Somebody from a laboratory',
      words: `He came to the back, after dark, in good shoes that he's walked in all day. His name is {chemist.name} and he's a chemist. The laboratory belongs to the government. [how:caught? He's come to tell you that it wasn't you.|He'd like to know how you knew.]\n\nIt's they who put it in. Every gallon of factory alcohol in the country gets a measure of poison, so that nobody will drink it, and in the autumn somebody upstairs wrote a number on a piece of paper, and the measure was doubled. There were nine people at the table. Somebody said that they'd drink it anyway, and somebody else said yes, and they went on to the next thing. {chemist} typed the paper. He has it inside his coat, and he keeps touching the place.`,
      answers: {
        paper: { say: `"Leave the paper with me."`, hint: `It has names on it. One day it might be worth more than money.`, does: [(s) => { const t = makeThing(s.w, 'annex_memo', 'A page from a government laboratory', { owner: s.you, text: `${nm(s.p('chemist')!)} typed it, and left it on a kitchen table.` }); new Marks('memo', () => t.id).run(s); }, new Dread('chemist', 'v2_has_my_paper', 6), new Name('cunning', 3)], ends: `He put it on the table and took his hand off it one finger at a time. Then he asked if you had any whisky, and heard what he'd said, and laughed until you had to take him outside.` },
        print: { say: `"I know somebody at the Clarion."`, hint: `Everybody would know. So would his office, and they'd wonder who his friends are.`, does: [new Marks('printed', 'yes'), new Name('honour', 6), new Talk(2, 5), new Bond('chemist', 'v2_printed_it', 10), new Written('The Clarion printed a page from a government laboratory, with a number on it. A senator said that nobody had been made to drink anything.', 'chemist', { weight: 3, public: true })], ends: `It was on the front page for two days, and then a film star got married. {chemist} has lost his job. He sent you a card to say that he's sleeping.` },
        soup: { say: `Give him some soup, and let him talk.`, hint: `It'll take until morning. He looks as if he hasn't told anybody.`, does: [new Marks('warned', 'yes'), new Bond('chemist', 'v2_gave_me_soup', 12)], ends: `He talked until it was light. Most of it was about his mother. In the morning he said that he'd come here on the wrong tram, on purpose, and that he hoped it was wrong enough. If anybody ever does come, he says, ask them for something first. They think more of a person who asks.` },
      },
    },
  },
  after: (s) => TOLD.find(([when]) => s.holds(when))?.[1],
});
// whatever he said to the man, somebody has noticed him
for (const a of Object.values(BARRELS.chapters.chemist.own.answers)) (a as unknown as { does: Does[] }).does.push(new Says('noticed', (s) => ({ how: s.x.how ?? 'asked', about: 'barrels', who: s.x.chemist, ...(s.x.memo !== undefined ? { memo: s.x.memo } : {}), ...(s.x.printed ? { printed: 'yes' } : {}), ...(s.x.warned ? { warned: 'yes' } : {}) })));
