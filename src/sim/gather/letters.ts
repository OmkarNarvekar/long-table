// How an evening gets to the player: a card with a bell on it, a wreath to be sent, the boss's wife on the telephone, the
// lights going up along the avenue. He may go with a fat envelope or a fair one or a thin one, send one without himself, or
// stay at home. They come two or three times a year at the most, and only when the room would have people in it that he has
// something to do with; a wedding or a wake of his own family's always comes.
import { anew } from '../again';
import type { Person, Room, RoomKind, World } from '../types';
import { dateOf, yearOf } from '../calendar';
import { age, closeKin, feel, hatred, hoursLeft, houseMembers, isAlive, isAway, isInside, P, remember, spendHours, type Ctx } from '../world';
import { promote } from '../gen';
import { raise } from '../events';
import { director } from '../director';
import { dollars as cash, NotePart } from '../directors/parts';
import { EVENT } from '../cards/formula';
import type { Outcome } from '../cards/card';
import type { Stage } from '../cards/stage';
import { Told } from '../cards/told';
import { Dead, Named } from '../talk/card';
import { Evening, sent, stayed } from './card';
import { members, rankValue } from '../outfits';
import { atWar } from '../ops';
import { addHeat } from '../law';
import { isFriend } from '../ties';
import { isOwn } from '../crews';
import { sum } from '../talk/places';
import { circleOf, outfitFor } from '../talk/wants';
import { first, He, he, him, his, nm } from '../text';
import { canCome, choose } from './guests';
import { gatherHooks } from './hooks';
import { cleric, ROOMS, sorePair, then } from './kit';
import { openRoom, whereIs } from './run';
import { planRoom } from './plan';
import { spent } from './beats2';

const per = (c: Ctx, v: unknown): Person => c.w.people[Number(v)];
const pl = (c: Ctx): Person => c.w.people[c.w.player.charId];
const words = (n: number) => ['none', 'one', 'two', 'three', 'four', 'five', 'six'][n] ?? String(n);
const marks = (w: World) => (w.player.marks ??= {});
const since = (w: World, k: string) => w.day - (marks(w)[k] ?? -9e9);

// ---------------------------------------------------------------- is it worth the walk

/** Can he be asked to anything just now? */
function free(c: Ctx, gap: number): Person | undefined {
  const { w } = c, me = P(w, w.player.charId);
  if (!isAlive(me) || w.player.auto || age(w, me) < 16 || isInside(w, me) || isAway(w, me) || w.player.room || w.player.talk) return undefined;
  if (w.pending.some((d) => d.kind.startsWith('gather_')) || w.director?.held.some((d) => d.kind.startsWith('gather_'))) return undefined;
  return since(w, 'gather:last') >= gap && since(w, 'gather:asked') >= gap ? me : undefined;
}
/** The people in it who are something to the player. */
function theOnes(w: World, me: Person, r: Pick<Room, 'kind' | 'host' | 'about'>): Person[] {
  const near = new Set(circleOf(w, me).map((x) => x.id));
  return choose(w, me, r, 13).filter((x) => x.houseId !== me.houseId && (near.has(x.id) || (x.outfitId !== null && x.outfitId === me.outfitId && rankValue(x.rank) >= 3) || hatred(w, x.id, me.id) >= 18));
}
const asked = (c: Ctx) => { marks(c.w)['gather:asked'] = c.w.day; };

/** Who else is going, as whoever brought the card would put it. */
function whoLine(c: Ctx, x: { kind: RoomKind; host: number; about: number[] }): string {
  const { w } = c, me = pl(c), xs = choose(w, me, x, 13).filter((y) => y.id !== x.host && !x.about.includes(y.id) && y.houseId !== me.houseId);
  const foe = xs.find((y) => hatred(w, y.id, me.id) >= 20), pal = xs.find((y) => isFriend(w, me.id, y.id)), top = xs.find((y) => y.rank === 'boss' && y.outfitId === me.outfitId) ?? xs.find((y) => rankValue(y.rank) >= 3);
  const pair = sorePair(w, { guests: xs.map((y) => ({ id: y.id, spot: '' })) } as unknown as Room, 26), out: string[] = [];
  if (top) out.push(`${nm(top)} will be there.`);
  if (foe && foe.id !== top?.id) out.push(`So will ${nm(foe)}, and you know how that stands.`);
  if (pair && pair.a.id !== foe?.id && pair.b.id !== foe?.id) out.push(`They've had to keep ${first(pair.a)} ${pair.a.last} and ${first(pair.b)} ${pair.b.last} at opposite ends.`);
  if (pal && out.length < 3 && pal.id !== top?.id) out.push(`${first(pal)}'s going.`);
  return out.slice(0, 3).join(' ');
}

// ---------------------------------------------------------------- the letters

const pair = (c: Ctx, x: Record<string, unknown>) => { const a = per(c, x.groom), b = per(c, x.bride); return `${first(b)} and ${nm(a)}'s wedding`; };
/** A Jewish house does not have a wake. */
const sitting = (h: Person) => h.heritage === 'jewish';
const wakeTitle = (d: Person, h: Person) => `the ${sitting(h) ? 'shiva' : 'wake'} for ${nm(d)}`;
const DAY = (w: World, h: Person) => (h.heritage === 'jewish' ? 'Passover' : h.heritage === 'chinese' ? 'the New Year' : 'Christmas Eve');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const WEDDING = new Evening('gather_wedding', {
  kind: 'wedding', stamp: 'AN INVITATION', art: 'church', waits: 12,
  cast: { host: new Named(), groom: new Named(), bride: new Named() },
  title: ({ c, x }) => cap(pair(c, x)),
  words: ({ c, x }, h) => {
    const { w } = c, me = pl(c), a = per(c, x.groom), b = per(c, x.bride), at = whereIs(w, 'wedding', h, a.id), who = whoLine(c, { kind: 'wedding', host: h.id, about: [a.id, b.id] });
    const kin = closeKin(w, me).some((k) => k.id === a.id || k.id === b.id), sore = hatred(w, h.id, me.id) >= 16;
    const card = kin ? anew(c, 'wed:kin', [
      `${first(a.houseId === me.houseId ? a : b)} is getting married on Sunday, to ${nm(a.houseId === me.houseId ? b : a)}. There's been nothing else said in the house for a month. It's ${then(at)} from two, and you're to wear the grey.`,
      `It's Sunday, and it's ${nm(a.houseId === me.houseId ? b : a)}, and ${first(a.houseId === me.houseId ? a : b)} has been sick twice. ${cap(then(at))} from two. You're family, so you'll be carrying chairs.`,
      `There's a dress on the back of every door in the house, and one of them is for ${first(b)}. It's Sunday, with ${nm(a.houseId === me.houseId ? b : a)}'s people on the left. ${cap(then(at))} from two. Somebody has to stop your uncle singing, and it has been decided that it's you.`,
      `Nobody can find the ring, and nobody is allowed to say so. ${first(a.houseId === me.houseId ? a : b)} and ${nm(a.houseId === me.houseId ? b : a)}, Sunday, ${then(at)} from two. You've been told to stand by the door and look pleased.`,
      `The two families have met, and it went as well as could be expected, and the plates will be paid for. It's ${first(b)} and ${nm(a)}, on Sunday. ${cap(then(at))} from two.`,
    ]) : sore ? anew(c, 'wed:sore', [
      `The card came late, with the stamp on crooked. ${first(b)} to ${nm(a)}, Sunday, ${then(at)} from two. Somebody had told ${nm(h)} that you had to be asked, and ${he(h)} wanted you to know that somebody had.`,
      `${first(b)} to ${nm(a)}, Sunday, ${then(at)} from two. Your name had been written in over somebody else's. You held it up to the window, and it was the plumber's.`,
    ]) : rankValue(h.rank) - rankValue(me.rank) >= 2 ? anew(c, 'wed:up', [
      `There was a line in ink under the printing, in ${nm(h)}'s own hand. “I would like to see you there.” ${first(b)} to ${nm(a)}, Sunday, and ${then(at)} from two. You read the line in ink twice.`,
      `Your name was on the list for ${nm(h)}'s ${b.houseId === h.houseId ? 'girl' : 'boy'}. People had been told to tell you so. ${first(b)} to ${nm(a)}, Sunday, ${then(at)} from two. A man who gets that card presses his suit himself.`.replace('A man who gets that card presses his suit himself', me.sex === 'm' ? '$&' : 'You had the good dress let out'),
      `${nm(h)}'s driver brought it by hand and waited while you opened it. ${first(b)} is marrying ${nm(a)} on Sunday. ${cap(then(at))} from two.`,
    ]) : anew(c, 'wed', [
      `The card had a silver bell on it and your name spelled right. ${first(b)} to ${nm(a)}, Sunday at eleven, and ${then(at)} from two. ${nm(h)} is paying for it, and has been telling people what a swan costs, in ice.`,
      `${nm(h)} stopped you in the street to ask if you'd had the card. You'd had the card. “So you'll come,” ${he(h)} said, and didn't let go of your sleeve. It's ${first(b)} to ${nm(a)}, on Sunday, and it's ${then(at)} from two.`,
      `${first(b)} and ${nm(a)} are getting married. Everybody had known for a year but ${nm(h)}, and now ${he(h)} is telling people as news. Sunday, ${then(at)} from two. ${cap(he(h))} wants to know if you eat fish.`,
      `A card, with a bell. ${first(b)} and ${nm(a)}, Sunday, ${at}. There's a second card inside it about the parking, and a third card, for the envelope, already addressed.`,
      `A boy brought the card, and stood there until you'd given him a dime. ${first(b)} and ${nm(a)}, Sunday, ${then(at)} from two. It says that there'll be dancing. ${nm(h)} has underlined it.`,
      `It's the second card. The first one had the wrong groom on it, and nobody has mentioned that. ${first(b)} to ${nm(a)}, Sunday, ${then(at)} from two. ${nm(h)} hopes that you'll come as if nothing had happened.`,
      `${nm(h)} has booked a band with eleven men in it, and is telling everybody that it was the only band there was. ${first(b)} to ${nm(a)}, Sunday, ${then(at)} from two.`,
      `They met at a funeral, and the priest who did the funeral is doing this. ${first(b)} and ${nm(a)}, on Sunday, and ${then(at)} from two. ${nm(h)} asked if you'd mind sitting near a cousin who bites.`,
      `${first(b)} has been engaged to ${nm(a)} since anybody can remember, and ${nm(h)} has run out of reasons. Sunday, ${then(at)} from two.`,
      `The card says black tie. Under it, in pencil, ${nm(h)} has written that a clean shirt will do. ${first(b)} and ${nm(a)}, Sunday, ${then(at)} from two.`,
    ]);
    return `${card}${who ? ` ${who}` : ''}`;
  },
  auto: 'send',
  away: (_s, h) => ({ label: 'Stay at home', hint: `${first(h)} will count the chairs.` }),
  send: () => 'Send an envelope, and your regrets',
  off: ({ c, x }, h) => (!isAlive(h) || !isAlive(per(c, x.groom)) || !isAlive(per(c, x.bride)) ? 'It was put off. Nobody would say why, and the hall kept the deposit.' : undefined),
  room: ({ c, x }) => ({ title: pair(c, x), about: [per(c, x.groom).id, per(c, x.bride).id] }),
  home: ({ c, x }, h, k) => {
    if (k === 'send') { sent(c, h, pair(c, x)); return `They sent you round a slice of the cake in a box with a ribbon. There was no note with it. It was good cake.`; }
    stayed(c, h, 8);
    return `You heard about it for three weeks. There was an empty chair next to a dentist, with your name on a card in front of it.`;
  },
});

const WAKE = new Evening('gather_wake', {
  kind: 'wake', stamp: 'A DEATH', art: 'church', waits: null,
  cast: { host: new Named(), dead: new Dead() },
  title: ({ c, x }, h) => cap(wakeTitle(per(c, x.dead), h)),
  words: ({ c, x }, h) => {
    const { w, rng } = c, me = pl(c), d = per(c, x.dead), at = whereIs(w, 'wake', h, d.id), who = whoLine(c, { kind: 'wake', host: h.id, about: [d.id] });
    const sits = sitting(h), how = d.killer !== undefined && sits ? `They had ${him(d)} in the ground by the next noon, the way they do. Nobody's saying who, and everybody's saying something.` : d.killer !== undefined ? rng.pick([`The lid will be down. Nobody's saying who, and everybody's saying something.`, `The undertaker asked the family for a hat, and they knew from that.`])
      : age(w, d) >= 72 ? rng.pick([`${He(d)} was ${age(w, d)}, and had been complaining about it.`, `${He(d)} was ${age(w, d)}. ${He(d)} had told them in the spring that it would be this year.`])
        : rng.pick([`${He(d)} was ${age(w, d)}. It was quick, they say. They always say that.`, `${He(d)} was ${age(w, d)}, and had been going to see somebody about it.`]);
    const widow = d.spouse === h.id && sits ? `${first(h)} is on the low stool, and hasn't said a word yet but “Who's eating?”` : d.spouse === h.id ? rng.pick([`${first(h)} will be in the front row in borrowed black.`, `${first(h)} hasn't said a word since Tuesday but “Who's eating?”`]) : `${nm(h)} is seeing to it for the family.`;
    const killed = d.killer === me.id ? ` You would be expected there. You'd also be looked at.` : '';
    return `${sits ? `They're sitting shiva for ${nm(d)}, at the house, with the mirrors covered and the door on the latch. You don't ring.` : `They're waking ${nm(d)} at ${then(at)} tonight and tomorrow.`} ${how} ${widow}${killed}${who ? ` ${who}` : ''}`;
  },
  auto: 'send',
  sits: sitting,
  away: (_s, h) => ({ label: 'Stay away', hint: `${first(h)} will remember who came, and who didn't.` }),
  send: (_s, h) => (sitting(h) ? 'Send up a platter, with a card' : 'Send a wreath and an envelope'),
  first: ({ c, w, x }) => { (w.player.cool ??= {})[`wake:${per(c, x.dead).houseId}`] = w.day + 60; },
  off: (_s, h) => (isAlive(h) ? undefined : 'There was nobody left to hold it.'),
  room: ({ c, x }, h) => ({ title: wakeTitle(per(c, x.dead), h), about: [per(c, x.dead).id], place: Number(x.place) >= 0 ? Number(x.place) : undefined }),
  home: ({ c, x }, h, k) => {
    const title = wakeTitle(per(c, x.dead), h), sits = sitting(h);
    if (k === 'send' && sits) { sent(c, h, title); return `It went on the kitchen table with the others. ${first(h)} wrote to thank you in the spring, and said that the whitefish had been very good.`; }
    if (k === 'send') { sent(c, h, title); return `They stood it at the back, between a horseshoe from the union and a harp from nobody knew who. ${first(h)} wrote to thank you in the spring.`; }
    stayed(c, h, 9);
    if (sits) return `Nobody wrote down who came. Nobody had to. It was a week of evenings, and ${first(h)} was facing the door for all of them.`;
    return `There's a book by the door, and it was read afterwards at the kitchen table, all the way through, by somebody looking for a name.`;
  },
});

const TABLE = new Evening('gather_table', {
  kind: 'table', stamp: 'AN INVITATION', art: 'table', waits: 12,
  cast: { host: new Named() },
  title: ({ w }, h) => `${cap(DAY(w, h))} at ${nm(h)}'s`,
  words: ({ c }, h) => {
    const { w } = c, s = P(w, h.spouse), who = whoLine(c, { kind: 'table', host: h.id, about: [] }), day = DAY(w, h);
    const by = isAlive(s) ? anew(c, 'xmas', [
      `Not everybody is asked to ${nm(h)}'s house for ${day}. You were asked by ${his(h)} ${h.sex === 'm' ? 'wife' : 'husband'}, who said that there'd be too much food, and that you'd know not to come empty-handed.`,
      `${first(s)} ${s.last} telephoned herself. It was ${day}, and there was a place, and she wouldn't hear about your mother's. “He said to ask you,” she said. “He said it twice.”`.replace('telephoned herself', s.sex === 'f' ? (yearOf(w.day) < 1928 ? 'came to the door herself' : 'telephoned herself') : 'came to the door himself').replace("she wouldn't", s.sex === 'f' ? "she wouldn't" : "he wouldn't").replace('“He said to ask you,” she said. “He said', `“${He(h)} said to ask you,” ${he(s)} said. “${He(h)} said`),
      `It's ${day} at ${nm(h)}'s, and somebody has dropped out, or somebody has been dropped. You didn't ask which. ${first(s)} says that it's seven o'clock, and that there'll be eleven of you, and not to bring wine, because ${first(h)} only drinks ${his(h)} own.`,
      `Last year there was a fight over the parsnips, and two people aren't being asked back. That's how there comes to be a chair. ${nm(h)}, ${day}, at seven.`,
      `${nm(h)} caught you by the coat rack. “You've got people for ${day}?” ${He(h)} didn't wait to hear. “Good. Then you'll be glad to get out of it. Seven o'clock.”`,
      `There's a list for ${nm(h)}'s table at ${day}, and grown men have been ill over it. ${first(s)} read it to you on the steps of the church. You were ninth. She'd got you next to an aunt.`.replace('She\'d', s.sex === 'f' ? 'She\'d' : 'He\'d'),
      `The goose came first, with a ribbon on it and no card. Then ${first(s)} came to say that the goose was a mistake, and that you were meant to have been asked to eat it. ${nm(h)}'s, on ${day}, at seven.`,
    ]) : `Not everybody is asked to ${nm(h)}'s house for ${day}. A boy came round with it on a card, and wasn't to go away without a yes.`;
    return `${by}${who ? ` ${who}` : ''}`;
  },
  auto: 'away',
  away: ({ w, you }, h) => { const s = P(w, you.spouse); return { label: 'Say that you have a table of your own', hint: isAlive(s) ? `${first(s)} would like that. ${first(h)} will say ${he(h)} quite understands.` : `${first(h)} will say that ${he(h)} quite understands.` }; },
  off: (_s, h) => (isAlive(h) ? undefined : 'There was no table there this year.'),
  room: ({ w }, h) => ({ title: `${DAY(w, h)} at ${nm(h)}'s`, about: [] }),
  home: ({ c, w, you }, h) => {
    const s = P(w, you.spouse);
    stayed(c, h, 5);
    if (isAlive(s)) { remember(w, s.id, you.id, { kind: 'bond', act: 'stayed_in', w: 9 }); return `You had it at home. The bird was dry and the lights went out twice, and ${first(s)} laughed until ${he(s)} had to sit on the stairs. Somebody sent over a parcel from ${nm(h)}'s, tied with string.`; }
    return `You had it at home, by yourself, with the wireless. Somebody sent over a parcel from ${nm(h)}'s, tied with string. It was still warm.`;
  },
});

const FEAST = new Evening('gather_feast', {
  kind: 'feast', stamp: "THE SAINT'S DAY", art: 'street', waits: 10,
  cast: { host: new Named() },
  title: ({ c }) => anew(c, 't:feast', ['The lights are up', 'They\'re getting the saint down', 'Sausage and brass', 'The street is shut', 'Forty men and a statue']),
  words: ({ c }, h) => {
    const { w } = c, me = pl(c), st = whereIs(w, 'feast', me, 0), who = whoLine(c, { kind: 'feast', host: h.id, about: [] });
    return `${anew(c, 'feast', [
      `They've strung the lamps across ${st} from one end to the other, and the saint's been got down and dusted. It's tonight. ${nm(h)} has a table on the corner and has been seen telling a man where to put the sausages.`,
      `You can't get a car down ${st}. There's a bandstand in the way, and a wheel, and a priest up a ladder. They carry the saint out at noon with ribbons on him for the money, and ${nm(h)} is walking behind him this year.`,
      `It takes forty men to carry the saint and there are fifty who say that they've always done it. ${nm(h)} is on the church steps on ${st}, with a list, being shouted at in three dialects. They start at noon.`,
      `The band has been practising since Thursday, and it hasn't helped. There are paper flowers all the way down ${st}, and it hasn't rained, and ${nm(h)} is taking the credit for that. It's tonight.`,
      `Somebody dropped the saint. It was only a finger, and it has been put back with glue, and nobody is to say anything. ${nm(h)} told you about it in the doorway on ${st}, looking both ways. He comes out at noon.`,
      `You can smell it from four streets off: the onions, the wax and the drains. ${cap(st)} is shut from end to end. ${nm(h)} has the big table, next to the man who swallows the watch.`,
      `They've put a chair out for you on ${st}. It has your name on it, on a piece of card, and an old woman sitting in it. ${nm(h)} says that she'll move when the saint comes by.`,
    ])}${who ? ` ${who}` : ''}`;
  },
  auto: 'away',
  away: () => ({ label: 'Watch it from the window', hint: 'You can hear all of it from there.' }),
  room: ({ w, you }) => ({ title: 'the feast', about: [], at: whereIs(w, 'feast', you, 0) }),
  home: () => `You had it all through the window until two in the morning: the small man, the large song, and somebody being sick against your step.`,
});

/** A picture taken at one of them, years on, when somebody in it has gone. */
const PHOTO = new Told('gather_photo', {
  formula: EVENT, stamp: 'IN A DRAWER', art: 'door', waits: null,
  cast: { dead: new Dead(), by: new Named(), to: new Named(true), killer: new Named(true) },
  title: 'Second from the left',
  words: ({ c, x }) => {
    const { w, rng } = c, d = per(c, x.dead), b = per(c, x.by), gone = Number(x.gone), n = Number(x.of);
    const where = d.id === b.id ? rng.pick([`You're next to ${nm(d)}, and ${he(d)} has hold of your sleeve.`, `You and ${nm(d)} are at the end of the row, and one of you has just said something.`])
      : rng.pick([`You're standing with ${nm(b)}. ${nm(d)} is two along from you with ${his(d)} eyes shut.`, `There's you, and ${nm(b)}, and behind ${nm(b)}'s shoulder there's half of ${nm(d)}. It's the better half. ${He(d)} is laughing.`]);
    return `${rng.pick(['You were looking for a deed, and it was in the drawer underneath the deed.', 'It fell out of a prayer book that nobody had opened since.', `It had been behind the clock for ${Math.max(1, yearOf(w.day) - yearOf(Number(x.day)))} years, holding the clock level.`])} ${cap(String(x.title))}, ${yearOf(Number(x.day))}. ${where} ${gone > 1 ? `There are ${n} of you in it. ${cap(words(gone))} are dead. You didn't count until you'd got to the end of the row.` : `Everybody else in it is still alive. You put your thumb over ${first(d)}, to see how it looked, and took it off again.`}`;
  },
  answers: {
    wall: {
      say: 'Put it up where people will see it',
      hint: [['killer', '{killer.full} comes through that room.'], ['!killer', 'They\'ll stop in front of it, and go quiet, and count.']],
      does: [(s) => {
        const { w, you } = s, d = s.p('dead')!, o = outfitFor(w, you);
        for (const y of (o ? members(w, o) : []).filter((y) => y.id !== you.id && feel(w, y.id, d.id).affection >= 16).slice(0, 4)) remember(w, y.id, you.id, { kind: 'esteem', act: 'kept_the_photograph', w: 6, victim: d.id });
        if (yearOf(w.day) >= 1951) addHeat(you, 3);
      }],
      goes: [
        { when: 'killer', does: [(s) => { remember(s.w, s.p('killer')!.id, s.you.id, { kind: 'slight', act: 'kept_the_photograph', w: 7, victim: s.p('dead')!.id }); }], ends: 'You hung it by the door, at the height of a man\'s eyes. {killer.full} was in the room for ten minutes the week after. {killer.He} looked at every other thing on that wall.' },
        { ends: 'You hung it by the door, at the height of a man\'s eyes. By the end of the week there was a clean patch on the glass where people had been pointing.' },
      ],
    },
    send: {
      if: 'to', say: 'Send it to {to.full}', hint: 'There can\'t be many of {dead.him} laughing.',
      goes: [
        { when: 'to', does: [(s) => { remember(s.w, s.p('to')!.id, s.you.id, { kind: 'bond', act: 'sent_me_the_photograph', w: 12, victim: s.p('dead')!.id }); }], ends: 'Nothing came back for a month. Then there was a knock, and it was {to.full}, with {to.his} hat on, on the way to somewhere else. {to.He} wanted to know what the joke had been. You told {to.him} what you could remember of it.' },
        { ends: 'You put it back. You knew where it was now, and that was worse.' },
      ],
    },
    burn: {
      if: ({ w }) => yearOf(w.day) >= 1951, say: 'Burn it in the sink', hint: 'There are men downtown who collect these.',
      does: [({ you }) => addHeat(you, -4)],
      ends: 'It curled from {dead}\'s end. You ran the tap on it. For a moment you\'d had the idea of cutting {dead.him} out and keeping only that, and you were glad that you hadn\'t got the scissors by you.',
    },
    drawer: { if: ({ w }) => yearOf(w.day) < 1951, say: 'Put it back in the drawer', ends: 'You put it back. You knew where it was now, and that was worse.' },
  },
  auto: (s) => (s.there('to') ? 'send' : yearOf(s.w.day) >= 1951 ? 'burn' : 'drawer'),
});

/** Everybody of his own house who is old enough to notice that it was only them. */
const kept = ({ w, you }: Stage) => { for (const q of houseMembers(w, you.houseId)) if (q.id !== you.id && age(w, q) >= 12) remember(w, q.id, you.id, { kind: 'bond', act: 'kept_it_to_the_family', w: 7 }); };
const FAMILY_ONLY: readonly Outcome[] = [
  { when: ({ you }) => sitting(you), does: [kept], ends: 'You were nine, and it wants ten for the prayers. They sent down to the street for one. The man they got was a plumber, and he had the Hebrew, and he stayed for the soup.' },
  { does: [kept], ends: 'There were nine of you, and {cleric}, and a pot of coffee. Somebody told the one about {dead} and the bicycle. The doorbell went all evening, and nobody got up.' },
];
const OURS = new Told('gather_ours', {
  formula: EVENT, stamp: 'A DEATH IN THE FAMILY', art: 'church', waits: null,
  cast: { dead: new Dead(), cleric: new NotePart(({ w }) => cleric(w.people[w.player.charId])) },
  title: ({ c, x }) => (sitting(pl(c)) ? `Sitting for ${first(per(c, x.dead))}` : `They've brought ${first(per(c, x.dead))} home`),
  words: ({ c, x }) => {
    const { w, rng } = c, me = pl(c), d = per(c, x.dead), at = whereIs(w, 'wake', me, d.id), was = Number(x.was) === 1, father = me.father === d.id || me.mother === d.id;
    if (sitting(me)) return `${first(d)} was in the ground by noon the next day. Now it's seven evenings at the house, with the mirrors covered. ${was ? `Everybody ${he(d)} ever did a favour for will come up those stairs, and some who only want to see what you look like in ${his(d)} chair. Somebody has to sit there and be told that they're sorry. It's you now.` : `Somebody has to say who the door is open to, and they've all turned round to see if it's going to be you.`}`;
    return `${was
      ? `${father ? `Your ${d.sex === 'm' ? 'father' : 'mother'}` : nm(d)} will be at ${at}, two nights, and then the church. Everybody ${he(d)} ever did a favour for will come in through that door, and some who only want to see what you look like in ${his(d)} chair. Somebody has to stand by it and shake their hands. It's you now.`
      : rng.pick([`${first(d)} is at ${at} for two nights. The women have been cooking since they were told. Somebody of the family has to stand at the door, and they've all turned round to see if it's going to be you.`,
        `The undertaker has a catalogue, and turned the pages for you, and coughed when you got to the plain ones. ${first(d)} will be at ${at}, tonight and tomorrow. You'll have to say who's to be let in.`])}`;
  },
  faces: ({ w, you }) => {
    const n = sum(w, 60), short = you.wealth < n;
    return { open: { label: `Open the doors to everybody (${cash(n)})`, hint: sitting(you) ? 'Food for the whole stair, and you in the low chair. You will see who comes.' : 'The food, the flowers, and the whole evening on your feet. You will see who comes.', req: short ? 'You haven\'t got it.' : undefined, off: short } };
  },
  answers: {
    open: {
      say: 'Open the doors to everybody',
      does: [(s) => {
        const { c, w, x, you } = s, d = per(c, x.dead);
        spent(w, you, sum(w, 60), wakeTitle(d, you));
        x.opened = 0;
        if (openRoom(c, { kind: 'wake', host: you.id, about: [d.id], title: wakeTitle(d, you), mine: true, place: Number(x.place) >= 0 ? Number(x.place) : undefined })) { spendHours(w, Math.min(hoursLeft(w), ROOMS.wake.hours)); x.opened = 1; }
      }],
      goes: [{ when: ({ x }) => x.opened === 1, ends: '' }, ...FAMILY_ONLY],
    },
    family: { say: 'Family, and nobody else', hint: '{dead} would have hated a fuss, or said so.', goes: FAMILY_ONLY },
  },
  auto: 'family',
});

const OWN = new Told('gather_own', {
  formula: EVENT, stamp: 'YOUR OWN TABLE', art: 'table', waits: null,
  cast: { a: new Named(true), b: new Named(true) },
  title: ({ c, x }) => (x.kind === 'wedding' ? 'Who is to be asked' : x.kind === 'table' ? `${cap(DAY(c.w, pl(c)))}, at your house` : 'The list'),
  words: ({ x }) => {
    const n = Number(x.n), words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen'][n] ?? String(n);
    return `${x.kind === 'wedding'
      ? `When the two families have sat down there are ${words} chairs left that anybody will count. The aunts have made a list. It's in three colours of pencil, and there are names on it that you haven't said out loud since the war.`
      : x.kind === 'table'
        ? `It's at your house this year. It's at your house every year now, and they all know the way. When the family's down there are ${words} chairs, and more than ${words} men who think that one of them is theirs.`
        : `You've paid for the room. It holds ${words} that matter, and a crowd for them to be seen by. Somebody has to write the names down, and somebody will get hold of the paper afterwards and read it to the rest.`}`;
  },
  faces: ({ w, x, you }) => {
    const n = x.kind === 'table' ? sum(w, 110) : 0, short = you.wealth < n;
    return {
      list: { label: `Sit down with the list${n ? ` (${cash(n)})` : ''}`, req: short ? 'You haven\'t got it.' : undefined, off: short },
      leave: { label: x.kind === 'table' ? 'Have it quietly, with the family' : x.kind === 'wedding' ? 'Leave it to the aunts' : 'Let whoever comes, come', hint: x.kind === 'table' ? 'Nobody is asked, so nobody is left out.' : 'It will be all right. You will be told about it.' },
    };
  },
  answers: {
    list: {
      say: 'Sit down with the list', hint: 'Who is asked, who isn\'t, and which two sit next to you.', ends: '',
      does: [({ c, w, x, you }) => {
        const a = P(w, Number(x.a ?? -1)), b = P(w, Number(x.b ?? -1)), kind = String(x.kind) as RoomKind;
        if (kind === 'table') { spent(w, you, sum(w, 110), `${DAY(w, you)} at your house`); spendHours(w, Math.min(hoursLeft(w), ROOMS.table.hours)); }
        const wed = kind === 'wedding' && isAlive(a) && isAlive(b);
        planRoom(c, { kind, host: you.id, about: wed ? [a.id, b.id] : [], title: wed ? (a.id === you.id || b.id === you.id ? 'your own wedding' : `${first(a.houseId === you.houseId || a.birthHouse === you.houseId ? a : b)}'s wedding`) : kind === 'table' ? `${DAY(w, you)} at your house` : 'your own party', chairs: Number(x.n) });
      }],
    },
    leave: {
      say: 'Leave it',
      goes: [
        { when: ({ x }) => x.kind === 'wedding', ends: 'The aunts did it. There were two fights over it, and both of them were between aunts.' },
        { when: ({ x }) => x.kind === 'table', ends: 'You had the family, and the good plates, and you were asleep in the chair by nine.' },
        { ends: 'They came, and drank it, and went. You were told that it was a very good party.' },
      ],
    },
  },
  auto: 'leave',
});

export const GATHER_LETTERS = [WEDDING, WAKE, TABLE, FEAST, PHOTO, OURS, OWN];
export function wireGatherLetters() { director.add(...GATHER_LETTERS); }

// ---------------------------------------------------------------- when they are sent

const TOP = (p: Person) => rankValue(p.rank) >= 3;
/** Somebody of the family who would be paying, or would be sat in the front row. */
function hostFor(c: Ctx, ids: (number | undefined)[], not: number[]): Person | undefined {
  for (const id of ids) { const x = P(c.w, id); if (canCome(c.w, x) && !not.includes(x.id) && age(c.w, x) >= 18) { if (x.tier !== 'full') promote(c, x); return x; } }
  return undefined;
}

gatherHooks.wedding = (c, groom, bride, brideHouse) => {
  const { w } = c, me0 = P(w, w.player.charId);
  if (!isAlive(me0) || w.player.auto || groom.id === me0.id || bride.id === me0.id) return;
  if ([groom, bride].some((x) => x.father === me0.id || x.mother === me0.id)) return;   // his own children's weddings are his own evening (cards/kin)
  const family = closeKin(w, me0).some((k) => k.id === groom.id || k.id === bride.id) || groom.houseId === me0.houseId || brideHouse === me0.houseId;
  const me = free(c, family ? 0 : 120);
  // the cards come thick in the summer, and only a few of them are worth the suit: other people's weddings are most of a year apart
  if (!me || (!family && since(w, 'gather:wedding') < 300)) return;
  const heads = [bride.father, groom.father, w.houses[brideHouse]?.head, w.houses[groom.houseId]?.head, bride.mother, groom.mother];
  const host = hostFor(c, heads.filter((id) => family || (id !== undefined && P(w, id)?.tier === 'full')), [me.id, groom.id, bride.id]) ?? hostFor(c, [groom.id], [me.id]);
  if (!host) return;
  const o = outfitFor(w, me), z = outfitFor(w, host);
  if (o && z && o !== z && atWar(w, o.id, z.id)) return;
  if (!family && theOnes(w, me, { kind: 'wedding', host: host.id, about: [groom.id, bride.id] }).length < 4) return;
  asked(c); if (!family) marks(w)['gather:wedding'] = w.day;
  raise(c, 'gather_wedding', { host: host.id, groom: groom.id, bride: bride.id });
};

gatherHooks.funeral = (c, dead, cause) => {
  const { w } = c, me0 = P(w, w.player.charId);
  if (!isAlive(me0) || w.player.auto || dead.id === me0.id || cause === 'witsec' || age(w, dead) < 16) return;
  const place = w.venues.find((v) => v.manager === dead.id)?.id ?? -1;
  if (dead.houseId === me0.houseId) {
    if (!free(c, 0)) return;
    asked(c); marks(w)[`wake:${dead.id}`] = w.day;
    raise(c, 'gather_ours', { dead: dead.id, was: 0, place }, true);
    return;
  }
  const me = free(c, 84);
  if (!me || !w.idx) return;
  const mine = closeKin(w, me).some((k) => k.id === dead.id) || isFriend(w, me.id, dead.id) || dead.id === me.capo || isOwn(w, dead), same = me.outfitId !== null && me.outfitId === dead.outfitId;
  if (!mine && !(same && dead.standing >= 18) && !(dead.standing >= 40 && dead.hood === me.hood) && dead.killer !== me.id) return;
  const host = hostFor(c, [dead.spouse, ...dead.children.filter((id) => (P(w, id)?.born ?? 0) < w.day - 16 * 365), w.houses[dead.houseId]?.head === dead.id ? undefined : w.houses[dead.houseId]?.head, dead.mother, dead.father, ...houseMembers(w, dead.houseId).map((x) => x.id)], [me.id, dead.id]);
  if (!host) return;
  const o = outfitFor(w, me), z = outfitFor(w, dead);
  if (o && z && o !== z && atWar(w, o.id, z.id)) return;
  if (!mine && theOnes(w, me, { kind: 'wake', host: host.id, about: [dead.id] }).length < 3) return;
  asked(c); marks(w)[`wake:${dead.id}`] = w.day;
  raise(c, 'gather_wake', { host: host.id, dead: dead.id, place }, true);
};

/** The heir's first evening on his feet. */
gatherHooks.heir = (c, dead, heir) => {
  const { w } = c;
  if (w.player.auto || !isAlive(heir) || age(w, heir) < 16 || isInside(w, heir) || isAway(w, heir) || dead.cause === 'witsec') return;
  w.player.room = undefined;
  asked(c); marks(w)[`wake:${dead.id}`] = w.day;
  raise(c, 'gather_ours', { dead: dead.id, was: 1, place: w.venues.find((v) => v.manager === dead.id)?.id ?? -1 }, true);
};

gatherHooks.own = (c, kind, chairs, a, b) => {
  const { w } = c, me = P(w, w.player.charId);
  if (!isAlive(me) || w.player.auto || isInside(w, me) || isAway(w, me)) return;
  asked(c);
  raise(c, 'gather_own', { kind, n: chairs, a: a ?? -1, b: b ?? -1 }, true);
};

/** Once a month: the holidays, the saint, and what is owed to a dead man's family out of the place he ran. */
export function gatherMonthly(c: Ctx) {
  const { w } = c;
  for (const v of w.venues) {
    if (v.pension === undefined) continue;
    const x = P(w, v.pension), m = P(w, v.manager);
    if (!isAlive(x) || v.owner === undefined) { v.pension = undefined; continue; }
    const n = Math.round((v.earned ?? 0) * 0.05);
    if (n > 0 && isAlive(m) && m.wealth > n) { m.wealth -= n; x.wealth += n; }
  }
  const me = free(c, 12);
  if (!me) return;
  if (since(w, 'gather:photo') > 900 && c.rng.chance(0.08)) {
    // the picture with somebody in it who has died since, killed for choice, and somebody left to send it to
    const best = (w.player.photos ?? []).filter((f) => w.day - f.day > 500).map((f) => {
      const all = [f.by, ...f.with], dead = all.map((id) => P(w, id)).filter((q): q is Person => !!q && q.died !== undefined && q.died > f.day && q.id !== me.id), d = dead.sort((a, b) => Number(b.killer !== undefined) - Number(a.killer !== undefined) || Number(b.id === f.by) - Number(a.id === f.by))[0];
      return d ? { f, d, gone: dead.length, of: all.length + 1 } : undefined;
    }).filter((q): q is NonNullable<typeof q> => !!q).sort((a, b) => b.gone - a.gone || a.f.day - b.f.day)[0];
    if (best) {
      const { f, d } = best, to = [d.spouse, w.houses[d.houseId]?.head, ...d.children].map((id) => P(w, id)).find((q) => isAlive(q) && q.id !== me.id && q.houseId !== me.houseId);
      marks(w)['gather:photo'] = w.day; w.player.photos = w.player.photos!.filter((q) => q !== f);
      raise(c, 'gather_photo', { dead: d.id, by: f.by, day: f.day, title: f.title, gone: best.gone, of: best.of, to: to?.id ?? -1, killer: d.killer !== undefined && d.killer !== me.id && w.deeds.some((q) => q.target === d.id && q.known[me.id] === d.killer) ? d.killer : -1 });
      return;
    }
  }
  const m = dateOf(w.day).m, o = outfitFor(w, me), boss = o ? P(w, o.boss) : undefined;
  if (o && canCome(w, boss) && since(w, 'gather:table') > 620 && m === (boss.heritage === 'jewish' ? 3 : boss.heritage === 'chinese' ? 1 : 11)) {
    marks(w)['gather:table'] = w.day; asked(c);
    if (boss.id === me.id) raise(c, 'gather_own', { kind: 'table', n: 11, a: -1, b: -1 });
    else raise(c, 'gather_table', { host: boss.id });
    return;
  }
  const hd = w.hoods[me.hood];
  if (m === 7 && since(w, 'gather:feast') > 620 && since(w, 'gather:last') > 60 && (me.heritage === 'italian' || hd?.heritage[0] === 'italian')) {
    const host = [...circleOf(w, me)].filter((x) => canCome(w, x) && x.heritage === 'italian' && x.houseId !== me.houseId && (TOP(x) || x.standing >= 20)).sort((a, b) => b.standing - a.standing || a.id - b.id)[0];
    if (!host) return;
    marks(w)['gather:feast'] = w.day; asked(c);
    raise(c, 'gather_feast', { host: host.id });
  }
}

