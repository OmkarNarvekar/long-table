// The evening as it is played, from the door to the coats. There is time for five to seven things. Going over to somebody
// opens an ordinary sit-down (talk/), short, with people listening; taking him outside is longer and private, and the whole
// room sees it. A man may be taken across to somebody he isn't speaking to, or to the one who could give him what he wants.
// In between, things happen (BEATS), and at the end the ones the player never got to remember that he never got to them.
import type { Person, Room, RoomKind, Talk, TalkMove, World } from '../types';
import { age, chron, has, hatred, isAlive, isAway, isInside, P, remember, type Ctx } from '../world';
import { promote } from '../gen';
import { reconcile } from '../acts';
import { rankValue } from '../outfits';
import { isFriend } from '../ties';
import { scuffle } from '../threads/rivalry';
import { first, He, he, him, his, nm } from '../text';
import { luck, openTalk, registerPlaces, WANTS } from '../talk/kit';
import { sum } from '../talk/places';
import { closeTalk } from '../talk/sitdown';
import { giversOf, helpWant, knowsWant, learnWant, outfitFor } from '../talk/wants';
import { canCome, choose, stand, watchSpot } from './guests';
import { above, BEATS, chance, does, fair, hostOf, isThere, likes, lim, met, mv, past, presence, put, ROOMS, says, shiva, spotOf, take, tell, there, turns, wits, word } from './kit';
import { hall, parlour } from './rooms';
import { ease, speak, speeches } from './beats';
import { spent } from './beats2';

// ---------------------------------------------------------------- walking in

export interface OpenRoom { kind: RoomKind; host: number; about: number[]; title: string; at?: string; gave?: number; place?: number; mine?: boolean; asked?: number[]; beside?: number[] }
const SIZE: Record<RoomKind, number> = { wedding: 14, wake: 11, feast: 12, table: 13, party: 10 };

/** Where it is held. */
export function whereIs(w: World, kind: RoomKind, host: Person, n: number): string {
  if (kind === 'wedding') return hall(w, host.heritage, n);
  if (kind === 'wake') return parlour(w, host.heritage, n);
  if (kind === 'feast') return w.venues.find((v) => v.hood === host.hood && v.street)?.street ?? 'the avenue';
  return kind === 'table' ? (host.id === w.player.charId ? 'your house' : `${nm(host)}'s house`) : 'the back room of the club';
}

/** The player comes in at the door. */
export function openRoom(c: Ctx, o: OpenRoom): Room | undefined {
  const { w } = c, me = P(w, w.player.charId), host = P(w, o.host);
  if (!isAlive(me) || !isAlive(host) || w.player.auto || isInside(w, me) || isAway(w, me)) return undefined;
  if (host.id !== me.id && !canCome(w, host)) return undefined;   // he has gone to ground since the card went out
  if (w.player.talk?.done) closeTalk(w);
  if (w.player.talk || (w.player.room && !w.player.room.done && !w.player.room.plan)) return undefined;
  const d = ROOMS[o.kind];
  const r: Room = {
    kind: o.kind, host: host.id, about: o.about, title: o.title, at: o.at ?? whereIs(w, o.kind, host, o.about[0] ?? host.id), day: w.day, spot: d.door, left: d.turns, turn: 0,
    guests: [], lines: [], beats: [], used: [], got: [], time: {}, gave: o.gave, place: o.place, mine: o.mine || undefined,
  };
  const xs = o.asked ? [...new Set([...o.about, ...o.asked, ...(me.spouse !== undefined ? [me.spouse] : [])])].map((id) => P(w, id)).filter((x): x is Person => canCome(w, x) && x.id !== me.id && !(o.kind === 'wake' && o.about.includes(x.id)))
    : choose(w, me, r, SIZE[o.kind]);
  for (const x of xs) { if (x.tier !== 'full') promote(c, x); r.guests.push({ id: x.id, spot: '' }); r.guests[r.guests.length - 1].spot = stand(c, r, x); }
  w.player.room = r;
  (w.player.marks ??= {})['gather:last'] = w.day;
  tell(r, d.scene(c, me, r));
  if (host.id !== me.id) { put(r, host.id, d.host); says(r, host, d.greet(c, host, me, r)); }
  w.metrics.evenings++;
  return r;
}

// ---------------------------------------------------------------- the two ways of talking to somebody in it

const kindOf = (w: World): RoomKind => w.player.room?.kind ?? 'party';
const pickOne = (c: Ctx, by: Partial<Record<RoomKind | 'shiva', string[]>> & { all: string[] }, share = 0.7, key = 'over') => { const k = c.w.player.room && shiva(c.w, c.w.player.room) ? 'shiva' : kindOf(c.w), xs = by[k]; return xs && c.rng.chance(share) ? turns(c, `${key}:${k}`, xs) : turns(c, key, by.all); };
registerPlaces([
  {
    key: 'room', label: () => 'Here', hint: () => '', at: (w) => w.player.room?.title ?? 'a party', fits: () => false, hours: 0, turns: 3, guard: -8, temper: -6, crowd: true,
    scene: (c, _me, x) => pickOne(c, {
      wedding: [`You took the empty chair next to ${first(x)}. There was a handbag on it, and you held the handbag.`, `It was too loud to talk. You put your mouth by ${first(x)}'s ear and talked.`, `${first(x)} was guarding a plate of almonds from the children. You were let have one.`, `You got ${first(x)} by the cake, where nobody stands, in case they're asked to cut it.`],
      shiva: [`You sat down next to ${first(x)}, and the two of you looked at the covered mirror.`, `You found ${first(x)} in the kitchen with a cup and no saucer, in front of eleven platters.`, `${first(x)} moved over on the sofa. Everybody else on the sofa moved over too.`],
      wake: [`You stood next to ${first(x)}, and the two of you looked at the flowers.`, `You sat down on the next folding chair to ${first(x)}'s. It folded, a little.`, `${first(x)} was reading the cards on the wreaths. You read a few of them too.`, `You found ${first(x)} downstairs with a cup and no saucer.`],
      feast: [`${first(x)} had a sausage in a roll, and a good deal of it was on ${his(x)} cuff.`, `You got ${first(x)} out of the crowd and up against a lamp-post, where you could hear.`, `You stood in line for clams with ${first(x)}. It was a long line, and that was the use of it.`],
      table: [`You got ${first(x)} in the corner by the coats, with a tangerine each.`, `${first(x)} moved over on the stairs to let you sit.`, `${first(x)} had been told to open the wine, and was glad of the company.`],
      party: [`You put a fresh glass in ${first(x)}'s hand, and that was worth a minute.`, `You asked ${first(x)} if ${he(x)} had everything ${he(x)} wanted. ${He(x)} looked round, and said that ${he(x)}'d need to think.`],
      all: [`${first(x)} had a plate in one hand and a glass in the other and no way of eating. You took the glass.`, `${first(x)} saw you coming, and got rid of the man ${he(x)} was talking to.`, `You waited until ${first(x)} had finished with somebody's aunt.`, `${first(x)} pulled a chair out for you with one foot.`],
    }),
    room: (w) => (w.player.room && shiva(w, w.player.room) ? ['Everybody stopped, and stood up for the prayers, and sat down again.', 'A woman you didn\'t know put a plate in your hand, and one in the other hand.', 'Somebody came in without ringing, and sat, and said nothing, and was given a plate.']
      : kindOf(w) === 'wake' ? ['Somebody asked you both, in a whisper, if you had signed the book.', 'A woman you didn\'t know took both your hands, and said that he was at peace, and then took somebody else\'s.', 'The man in front had stopped turning the pages of his prayer book.']
      : ['A child ran between you, and then another child, and then a waiter.', 'Somebody\'s aunt kissed you both and went away again.', 'The man at the next table had stopped chewing.', 'You had to stop while they brought a tray through.']),
  },
  {
    key: 'aside', label: () => 'Outside', hint: () => '', at: (w) => `${w.player.room?.title ?? 'a party'}, outside`, fits: () => false, hours: 0, turns: 4, guard: -4, temper: -2, private: true,
    scene: (c, _me, x) => pickOne(c, {
      shiva: [`You went and stood on the landing, among everybody's galoshes. You could hear the prayers through the door.`, `You went down to the step. There was a jug of water on it, and a towel. A neighbour went round the two of you and up.`],
      wake: [`You went down the side steps into the alley. There was a hearse standing there with a boy asleep at the wheel.`, `You walked ${first(x)} as far as the corner and stood under the undertaker's awning. The rain had held off. It was only the awning dripping.`],
      feast: [`You stepped into a doorway off the street. There were two people in it already, and they went and found another one.`, `You walked ${first(x)} down to where the lights stopped. It was quieter there, and it smelled of the river.`],
      table: [`You went out on the back porch without your coats, and neither of you was going to be the first to mention it.`, `You went out to look at ${first(x)}'s car. There was nothing wrong with the car.`],
      party: [`You climbed out on the fire escape. The iron was cold, and you could see into eleven kitchens.`, `You took ${first(x)} down the back stairs to the landing, where the empties were. Somebody was asleep on them.`],
      all: [`You went out through the kitchen and stood among the crates. The door had a round window in it, and there was a face in the window, and then a different face.`, `The whole room watched ${first(x)} put down ${his(x)} glass and go out after you.`, `You went out by the side. It was cold enough to keep it short, and neither of you wanted it short.`],
    }, 0.8, 'out'),
    room: () => ['The door opened by the width of a hand, and closed.', 'You could hear it going on behind the wall, all drum.', 'A waiter came out to smoke, looked at the two of you, and went in again.'],
  },
]);

// ---------------------------------------------------------------- what he can do

const DANCING = new Set<RoomKind>(['wedding', 'feast', 'party']);
const GAME: Partial<Record<RoomKind, string>> = { wedding: 'Sit down to cards, out in the yard', feast: 'Put something on the wheel', table: 'Sit down to cards, after the coffee', party: 'Sit down at the card table' };
const spare = (me: Person, n: number) => (me.wealth < n ? 'You haven\'t got it on you.' : undefined);

/** Two of them who would sooner not be brought together: how likely it is that the player can do it all the same. */
const mendOdds = (w: World, me: Person, x: Person, y: Person) => chance(presence(me) + likes(w, x, me) * 0.005 + likes(w, y, me) * 0.005 - (Math.max(hatred(w, x.id, y.id), hatred(w, y.id, x.id)) - 16) * 0.008 + (kindOf(w) === 'wake' ? 0.06 : 0));
const givesTo = (w: World, x: Person, y: Person) => !!x.want && giversOf(w, x, x.want).some((g) => g.id === y.id);
function bringTo(w: World, me: Person, r: Room, x: Person): TalkMove[] {
  return there(w, r).filter((y) => y.id !== x.id && y.houseId !== x.houseId && y.id !== me.spouse).map((y) => {
    const h = Math.max(hatred(w, x.id, y.id), hatred(w, y.id, x.id));
    const free = !isAlive(P(w, x.spouse)) && !isAlive(P(w, y.spouse)) && x.sex !== y.sex && Math.abs(age(w, x) - age(w, y)) <= 12;
    const [v, hint] = h >= 16 ? [4 + h * 0.02, `They aren't speaking. ${word(mendOdds(w, me, x, y))}.`]
      : knowsWant(w, x) && givesTo(w, x, y) ? [7, `${first(y)} could give ${him(x)} what ${he(x)}'s after.`]
        : knowsWant(w, y) && givesTo(w, y, x) ? [6, `${first(x)} could give ${him(y)} what ${he(y)}'s after.`]
          : free ? [3, 'They both came alone.'] : [luck(w, y, `br${x.id}`, 40) + Math.min(1.6, rankValue(y.rank) * 0.3), `They've never had a reason to talk.`];
    // two men who have worked out of the same club for years do not need introducing
    return h >= 16 || v >= 3 || !met(w, x, y) ? { v, m: mv(String(y.id), nm(y), hint) } : undefined;
  }).filter((q): q is { v: number; m: TalkMove } => !!q).sort((a, b) => b.v - a.v).slice(0, 6).map((q) => q.m);
}

/** What can be done about one of the people in the room. */
export function personMoves(w: World, me: Person, r: Room, x: Person): TalkMove[] {
  const out: TalkMove[] = [], been = (r.time[x.id] ?? 0) >= 1, wont = hatred(w, x.id, me.id) >= 78 ? `${He(x)} won't have you near ${him(x)}.` : undefined;
  const far = me.outfitId !== null && me.outfitId === x.outfitId && rankValue(x.rank) - rankValue(me.rank) >= 3;
  out.push(mv('go', `Go over to ${him(x)}`, 'Two or three things said, with people listening.', been ? `You have had your word with ${him(x)}.` : wont));
  out.push(mv('aside', `Take ${him(x)} outside for a word`, 'It takes twice as long. Nobody will hear, and everybody will see.', been ? 'You have had your word.' : wont ?? (x.id === r.host ? `${He(x)} can't leave the room.` : far ? `You don't take ${nm(x)} outside. ${He(x)} takes you.` : r.left < 2 ? 'There isn\'t the time.' : undefined)));
  const to = bringTo(w, me, r, x);
  if (to.length && x.id !== me.spouse && x.houseId !== me.houseId) out.push(mv('bring', `Take ${him(x)} over to somebody`, 'A hand on the elbow, and two names said.', r.used.includes(`took:${x.id}`) ? `You've walked ${him(x)} about enough.` : likes(w, x, me) < -10 || (above(me, x) && far) ? `${He(x)} isn't going anywhere with you.` : undefined, to));
  if (DANCING.has(r.kind) && x.sex !== me.sex && age(w, x) >= 15) out.push(mv('dance', `Dance with ${him(x)}`, x.id === me.spouse ? `${He(x)}'s been looking at the floor.` : age(w, x) >= 60 ? `${He(x)}'ll say no, and get up.` : undefined, r.used.includes(`danced:${x.id}`) ? 'You have danced.' : wont ?? (r.used.filter((k) => k.startsWith('danced')).length >= 2 ? 'Your feet have had enough.' : undefined)));
  if (r.kind !== 'wake' && r.kind !== 'table' && x.houseId !== me.houseId) { const n = sum(w, 8); out.push(mv('send', `Send a bottle over to ${him(x)} ($${n})`, 'It takes no time, and it isn\'t as good as going.', been || r.used.includes(`sent:${x.id}`) ? 'It would look odd now.' : r.used.filter((k) => k.startsWith('sent')).length >= 2 ? 'The waiter has other tables.' : spare(me, n))); }
  return out;
}

/** What he can do that is not about any one of them. */
export function roomMoves(w: World, me: Person, r: Room): TalkMove[] {
  const d = ROOMS[r.kind], out: TalkMove[] = [], h = hostOf(w, r);
  const seen = d.spots.filter((s) => there(w, r, s.key).length > 0 && !r.used.includes(`watched:${s.key}:${Math.floor(r.turn / 3)}`));
  if (seen.length) out.push(mv('watch', 'Stand and watch for a while', 'You see more when you\'re not talking.', undefined, seen.map((s) => { const xs = there(w, r, s.key); return mv(s.key, s.label(w, r), xs.slice(0, 3).map(first).join(', ') + (xs.length > 3 ? `, and ${xs.length - 3} more` : '')); })));
  if (!r.used.includes('words') && age(w, me) >= 18 && r.kind !== 'feast') out.push(mv('words', r.kind === 'wake' ? 'Get up and say something' : 'Ask for quiet, and say a few words', r.mine || h?.houseId === me.houseId ? undefined : 'Nobody has asked you to.', undefined, speeches(me, r)));
  const g = GAME[r.kind];
  if (g && age(w, me) >= 16 && !r.used.includes('game')) {
    const n = Math.max(2, Math.round(fair(w, me) * 0.5)), foe = r.kind === 'feast' ? undefined : gamblers(w, me, r)[0];
    if (r.kind === 'feast') out.push(mv('game', g, 'One in four. It pays three to one, and the saint gets the rest.', undefined, [mv('small', `$${n}`, undefined, spare(me, n)), mv('big', `$${n * 6}`, 'People will come and look.', spare(me, n * 6))]));
    else if (foe) out.push(mv('game', g, `${nm(foe)} is dealing.`, undefined, [mv('small', `Play for a little ($${n})`, undefined, spare(me, n)), mv('big', `Play for a lot ($${n * 6})`, `${word(chance(wits(me, foe) - 0.04))}.`, spare(me, n * 6)), mv('throw', `Lose to ${him(foe)}, slowly ($${n * 2})`, 'It has to look like bad luck.', spare(me, n * 2))]));
  }
  return out;
}
const gamblers = (w: World, me: Person, r: Room) => there(w, r).filter((x) => x.sex === 'm' && age(w, x) >= 18 && x.houseId !== me.houseId && x.id !== r.about[0]).sort((a, b) => Number(has(b, 'gambler')) * 20 + b.standing * 0.3 - Number(has(a, 'gambler')) * 20 - a.standing * 0.3 || a.id - b.id);

/** Somebody who will mind if the player goes home without having said a word to him. */
export function due(w: World, me: Person, r: Room, x: Person): boolean {
  if ((r.time[x.id] ?? 0) > 0 || x.id === r.host || x.id === me.spouse || x.houseId === me.houseId) return false;
  if (r.used.some((k) => k === `sent:${x.id}` || k === `danced:${x.id}` || k === `took:${x.id}`)) return false;
  if (hatred(w, x.id, me.id) >= 24) return false;
  return (me.outfitId !== null && me.outfitId === x.outfitId && (x.id === me.capo || (x.rank === 'boss' && me.rank !== 'associate'))) || isFriend(w, me.id, x.id) || (!!r.about.includes(x.id) && r.kind === 'wedding' && !r.mine);
}

// ---------------------------------------------------------------- doing it

const pass = (r: Room, n = 1) => { r.left -= n; r.turn += n; };
const mine = (w: World) => { const me = P(w, w.player.charId); return isAlive(me) ? me : undefined; };
type Out = { ok: boolean; text: string };
const no = (text = 'Not now.'): Out => ({ ok: false, text }), yes: Out = { ok: true, text: '' };
const open = (m: TalkMove | undefined, sub?: string) => !!m && !m.off && (!m.subs?.length || !!m.subs.find((q) => q.key === sub && !q.off));

/** One move, for one of them or for the room. */
export function act(c: Ctx, key: string, who?: number, sub?: string): Out {
  const { w } = c, r = w.player.room, me = mine(w);
  if (!r || !me || r.done || r.plan) return no();
  if (w.player.talk && !w.player.talk.done) return no('You are talking to somebody.');
  if (r.beat) return no('Something is happening.');
  if (key === 'coat') { finish(c, me, r); return yes; }
  if (who === undefined) {
    const m = roomMoves(w, me, r).find((q) => q.key === key);
    if (!open(m, sub)) return no(m?.req);
    if (key === 'watch') { r.spot = sub!; r.used.push(`watched:${sub}:${Math.floor(r.turn / 3)}`); does(r, POST[`${r.kind}:${sub}`] ?? POST[sub!] ?? `You stood where you could see ${lowFirst(ROOMS[r.kind].spots.find((s) => s.key === sub)!.label(w, r))}.`); watchSpot(c, me, r, sub!); pass(r); }
    if (key === 'words') { does(r, `You ${r.kind === 'wake' ? 'got up' : 'asked for quiet'}.`); speak(c, me, r, sub!); pass(r); }
    if (key === 'game') { play(c, me, r, sub!); pass(r); }
    after(c, me, r);
    return yes;
  }
  const x = P(w, who);
  if (!isAlive(x) || !isThere(r, who)) return no(`${x ? He(x) : 'He'} has gone.`);
  const m = personMoves(w, me, r, x).find((q) => q.key === key);
  if (!open(m, sub)) return no(m?.req);
  if (key === 'go' || key === 'aside') {
    const why = openTalk(c, x.id, { place: key === 'go' ? 'room' : 'aside', free: true });
    if (why) return no(why);
    r.spot = spotOf(r, x.id) ?? r.spot;
    r.time[x.id] = (r.time[x.id] ?? 0) + (key === 'go' ? 1 : 2);
    if (key === 'aside') r.used.push(`aside:${x.id}`);
    does(r, key === 'go' ? `You went over to ${nm(x)}.` : `You took ${nm(x)} outside.`);
    r.talking = x.id;
    pass(r, key === 'go' ? 1 : 2);
    return yes;
  }
  if (key === 'send') { const n = sum(w, 8); spent(w, me, n, `a bottle sent over to ${nm(x)}`); r.used.push(`sent:${x.id}`); remember(w, x.id, me.id, { kind: 'esteem', act: 'sent_a_bottle', w: 3, stack: 300 }); does(r, `You sent a bottle over to ${nm(x)}.`); tell(r, turns(c, 'bottle', [`${first(x)} worked out who it was from, and looked for you, and drank it looking at you. It's hard to say what that meant.`, `${He(x)} read the label, and lifted it at you, and gave everybody some.`, `${He(x)} sent the boy back to ask if it was a mistake, and then ${he(x)} sent him back again to say thank you.`, `${He(x)} put it under ${his(x)} chair. It was going home with ${him(x)}, and you were meant to see that it was.`])); return yes; }
  if (key === 'dance') { dance(c, me, r, x); pass(r); }
  if (key === 'bring') { const y = P(w, Number(sub)); if (!isAlive(y)) return no(); bring(c, me, r, x, y); pass(r); }
  after(c, me, r);
  return yes;
}
/** Where a man stands to watch the parts of a room that cannot be seen from the middle of it. */
const POST: Record<string, string> = {
  yard: 'You stood inside the yard door, out of the smoke, and watched the ones who were in it.', kitchen: 'You got in the way of the waiters for a while.', 'wake:kitchen': 'You went half way down the stairs, where you could see the food and who was at it.', 'table:kitchen': 'You stood in the kitchen doorway with a dish towel, and nobody asked you why.',
  steps: 'You stood inside the street door, where you could see the steps.', corner: 'You stood in a doorway across from the parked cars.', stairs: 'You found a reason to stand at the bottom of the stairs.', study: 'You looked at the pictures in the passage, outside the room with the door shut.',
  bar: 'You got an elbow on the bar, and watched it in the mirror.', band: 'You stood by the drum, where nobody expects you to talk.', front: 'You stood at the side, where you could see their faces.', 'table:front': 'You stood where you could see the front room.',
};
const lowFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** An answer to whatever is happening. */
export function answer(c: Ctx, key: string, sub?: string): Out {
  const { w } = c, r = w.player.room, me = mine(w), b = r?.beat, d = b ? BEATS[b.k] : undefined;
  if (!r || !me || !b || !d || r.done) return no();
  const list = d.answers(w, me, r, b), m = list.find((q) => q.key === key);
  if (!open(m, sub)) return no(m?.req);
  const s = m!.subs?.find((q) => q.key === sub);
  does(r, past(m!.label) + (s ? ` ${s.label}.` : ''));
  r.beat = undefined;
  d.run(c, me, r, b, key, sub);
  if (w.player.talk && !w.player.talk.done) return yes;   // it led to a word with somebody
  if (r.left <= 0) finish(c, me, r);
  return yes;
}
/** He has finished talking to somebody and turns round. */
export function backToRoom(c: Ctx, t: Talk | undefined) {
  const { w } = c, r = w.player.room, me = mine(w);
  if (!r || r.done || r.talking === undefined) return;
  r.talking = undefined;
  const x = P(w, t?.who);
  if (t && x) {
    for (const g of t.got.slice(0, 4)) take(r, g.replace(/^You know (him|her) better than you did\.$/, `You know ${nm(x)} better than you did.`).replace(/^(He|She)\b/, nm(x)));
    if (isAlive(x)) tell(r, turns(c, `left ${t.how}`, t.how === 'well' ? [`${He(x)} said something to the people next to ${him(x)} when you'd gone, and they all looked round at you, nicely.`, `${He(x)} was still smiling at something when you left ${him(x)}.`, `${He(x)} kept hold of your arm a little longer than ${he(x)} needed to.`, `“Come to the house,” ${he(x)} said after you. “I mean it. Not one of those.”`, `When you looked back ${he(x)} had moved your glass to where ${he(x)} could see it, and was keeping people off your chair.`]
      : t.how === 'badly' ? [`${He(x)} had ${his(x)} back to you before you had turned round.`, `You could feel ${him(x)} looking at the place between your shoulders the whole way across the floor.`, `${He(x)} was telling somebody about it already. You could see ${his(x)} hands.`]
        : [`You'd each said what people say.`, `${He(x)} lifted ${his(x)} glass an inch, and you lifted yours an inch.`, `${He(x)} went back to ${his(x)} plate, and looked at it, and moved the bread.`, `You left ${him(x)} there and couldn't have said who had got more out of it.`]));
  }
  if (me) after(c, me, r);
}

function after(c: Ctx, me: Person, r: Room) {
  const { rng, w } = c;
  if (r.done || r.beat) return;
  if (r.left <= 0) { finish(c, me, r); return; }
  // people do not stay where they are put
  for (const x of there(w, r)) if (x.id !== r.host && rng.chance(0.2)) r.guests.find((g) => g.id === x.id)!.spot = stand(c, r, x);
  const n = r.beats.length, must = (r.left <= 3 && n < 1) || (r.left <= 1 && n < 2);
  if (must || rng.chance(0.52)) if (beat(c, me, r)) return;
  if (rng.chance(0.55)) tell(r, turns(c, `air:${r.kind}`, ROOMS[r.kind].air(w, r).map((s) => !!s && !r.lines.some((l) => l.text === s) && s)));
}
/** Something happens, if there is anything true to make it of. */
export function beat(c: Ctx, me: Person, r: Room, only?: string): boolean {
  const { w, rng } = c, marks = (w.player.marks ??= {});
  const list = Object.values(BEATS).filter((d) => (only ? d.k === only : true) && (!d.kinds || d.kinds.includes(r.kind)) && !r.beats.includes(d.k)).map((d) => {
    const ago = w.day - (marks[`beat:${d.k}`] ?? -9e9);
    return { d, v: d.weight(w, me, r) * (ago < 300 ? 0.3 : ago < 900 ? 0.65 : 1) };
  }).filter((q) => q.v > 0);
  const p = rng.weighted(list, (q) => q.v);
  if (!p) return false;
  const b = p.d.open(c, me, r);
  if (!b) return false;
  r.beats.push(p.d.k); marks[`beat:${p.d.k}`] = w.day;
  r.beat = { k: p.d.k, ...b };
  return true;
}

function play(c: Ctx, me: Person, r: Room, key: string) {
  const { w, rng } = c, n = Math.max(2, Math.round(fair(w, me) * 0.5));
  r.used.push('game');
  const pays = (v: number, line: string) => { me.wealth += v; (w.ledger ??= []).push({ day: w.day, line, amount: v }); };
  if (r.kind === 'feast') {
    const s = key === 'big' ? n * 6 : n;
    r.spot = 'wheel';
    does(r, `You put $${s} on the ${rng.pick(['nine', 'seven', 'eleven', 'three'])}.`);
    if (rng.chance(0.25)) { pays(s * 3, 'the wheel at the feast'); tell(r, `It went past, and thought about it, and came back. The man counted it out as if they were his own teeth. ${key === 'big' ? 'Half of the money was in people\'s hands again before you got to the end of the block, and everybody in the block knew whose it had been.' : 'A small boy you had never seen told everybody that he was with you.'}`); take(r, `You won $${s * 3} on the saint's wheel.`); if (key === 'big') me.standing = lim(me.standing + 1); }
    else { pays(-s, 'the wheel at the feast'); tell(r, `It came up on the next one along. It always comes up on the next one along. ${key === 'big' ? '“For the roof,” said the priest, and shook your hand.' : ''}`); }
    return;
  }
  const x = gamblers(w, me, r)[0];
  if (!x) return;
  r.spot = spotOf(r, x.id) ?? r.spot; r.time[x.id] = Math.max(r.time[x.id] ?? 0, 0.5);
  does(r, `You sat down across from ${nm(x)}.`);
  if (key === 'throw') {
    const p = chance(wits(me, x) + 0.16);
    pays(-n * 2, `lost at cards to ${nm(x)}`); x.wealth += n * 2;
    if (rng.chance(p)) { remember(w, x.id, me.id, { kind: 'bond', act: 'lost_at_cards', w: 9 }); tell(r, `You threw away two queens in an hour and swore about it. ${first(x)} got happier and happier. By the end ${he(x)} was giving you advice.`); take(r, `${first(x)} took $${n * 2} off you, and likes you for it.`); }
    else { remember(w, x.id, me.id, { kind: 'slight', act: 'let_me_win', w: 6 }); tell(r, `${first(x)} turned your last hand over with one finger, and looked at the queen you had thrown away. ${He(x)} pushed the money back into the middle of the table. “I'm not a girl at a fair,” ${he(x)} said. Then ${he(x)} thought, and took it.`); take(r, `${first(x)} saw that you were letting ${him(x)} win.`); }
    return;
  }
  const s = key === 'big' ? n * 6 : n;
  if (rng.chance(chance(wits(me, x) - 0.04 + (has(me, 'gambler') ? 0.05 : 0)))) { pays(s, `cards with ${nm(x)}`); x.wealth -= s; remember(w, x.id, me.id, { kind: key === 'big' ? 'slight' : 'esteem', act: 'won_at_cards', w: key === 'big' ? 6 : 3 }); tell(r, `${turns(c, 'cards+', [`${first(x)} had three tens and had been looking pleased with them for some time. You had three jacks.`, `You had nothing, and bet like a man with a full house, and ${first(x)} looked at you for a long time and put ${his(x)} cards face down.`, `It was one hand all night, really. ${first(x)} drew to a flush, and got four of them and the queen of hearts.`, `The luck came and sat on your knee. By the end people had moved their chairs round to your side.`])} ${key === 'big' ? `${He(x)} wrote you a note for the last of it, on a napkin, and pressed too hard with the pen.` : `“Deal,” ${he(x)} said.`}`); take(r, `You took $${s} off ${nm(x)}.`); }
  else { pays(-s, `cards with ${nm(x)}`); x.wealth += s; remember(w, x.id, me.id, { kind: 'esteem', act: 'lost_at_cards', w: key === 'big' ? 7 : 4 }); tell(r, `${turns(c, 'cards-', [`The cards came like bad news, one after another, each worse. ${first(x)} was very decent about it.`, `You had kings, and you'd have put the house on kings. ${first(x)} had aces, and was sorry about it.`, `You drew one card all night that you wanted, and you'd folded.`, `${first(x)} hummed when ${he(x)} had something. You worked that out at about the time it stopped mattering.`])} ${key === 'big' ? `You paid ${him(x)} at the table with people looking on, and made a joke, and it was a fairly good joke.` : ''}`); take(r, `You lost $${s} to ${nm(x)}.`); }
}

function dance(c: Ctx, me: Person, r: Room, x: Person) {
  const { w, rng } = c;
  r.used.push(`danced:${x.id}`); r.time[x.id] = Math.max(r.time[x.id] ?? 0, 0.5);
  if (r.kind === 'wedding') { r.spot = 'floor'; put(r, x.id, 'floor'); }
  does(r, `You asked ${nm(x)} to dance.`);
  const wife = x.id === me.spouse, old = age(w, x) >= 60;
  remember(w, x.id, me.id, { kind: 'bond', act: 'danced_with', w: wife ? 10 : old ? 9 : 6 });
  if (wife) { remember(w, me.id, x.id, { kind: 'bond', act: 'danced_with', w: 7 }); tell(r, rng.pick([`You still can't do it, and ${he(x)} still leads. ${He(x)} put ${his(x)} forehead against your collar and neither of you said anything about anything.`, `“You're counting,” ${first(x)} said. You were. “Stop counting.” You trod on ${him(x)}. “All right,” ${he(x)} said. “Count.”`, `They played the one from your own wedding. Neither of you mentioned it until you had gone round twice.`, `${first(x)} told you what everybody in the room had on, and what they'd paid for it, without once moving ${his(x)} head.`])); return; }
  if (old) {
    const hd = P(w, w.houses[x.houseId]?.head);
    if (isAlive(hd) && hd.id !== x.id && hd.id !== me.id) remember(w, hd.id, me.id, { kind: 'esteem', act: 'danced_with', w: 6, victim: x.id });
    tell(r, `${first(x)} said no, and that ${he(x)} was too old, and that ${he(x)} had bad feet, and was up before you'd finished asking. ${He(x)} knew steps that they don't have any more. The ${x.last}s had all stopped talking and turned their chairs round.`);
    take(r, `You danced with ${nm(x)}, and the whole family saw it.`); return;
  }
  const h = P(w, x.spouse), s = P(w, me.spouse);
  tell(r, rng.pick([`${first(x)} danced as if ${he(x)} had been waiting for somebody to ask since about 1912, and ${he(x)} was laughing by the second time round.`.replace('since about 1912', 'all night'), `${first(x)} was good, and you weren't, and ${he(x)} covered for you so well that a man by the wall clapped.`, `${first(x)} talked the whole way round and you didn't hear a word of it for the trumpet. You said yes twice. You'll have to find out to what.`, `You went round three times with ${first(x)}, and didn't disgrace anybody. ${He(x)} said that you had been taught. You had, by your sister, in a kitchen.`.replace('by your sister, ', '')]));
  if (isAlive(h) && isThere(r, h.id) && (has(h, 'hotblooded') || has(h, 'paranoid') || has(h, 'proud')) && rng.chance(0.55)) { remember(w, h.id, me.id, { kind: 'slight', act: 'danced_with', w: 7, victim: x.id }); tell(r, `${first(h)} stood at the edge of it with ${his(h)} coat over ${his(h)} arm. ${He(h)} had brought ${his(x)} coat too.`); take(r, `${first(h)} didn't care for it.`); }
  else if (isAlive(s) && isThere(r, s.id) && age(w, x) < 40 && rng.chance(0.4)) { remember(w, s.id, me.id, { kind: 'slight', act: 'danced_with', w: 5, victim: x.id }); tell(r, `${first(s)} was holding your glass for you when you got back. It was empty.`); }
}

function bring(c: Ctx, me: Person, r: Room, x: Person, y: Person) {
  const { w, rng } = c, h = Math.max(hatred(w, x.id, y.id), hatred(w, y.id, x.id)), at = spotOf(r, y.id) ?? r.spot;
  put(r, x.id, at); r.spot = at; r.used.push(`took:${x.id}`, `took:${y.id}`);
  does(r, `You took ${first(x)} by the elbow and walked ${him(x)} over to ${nm(y)}.`);
  if (h >= 16) {
    if (rng.chance(mendOdds(w, me, x, y))) {
      if (h < 44) reconcile(c, x, y, `at ${r.title}`); else { ease(w, x, y, 0.7); ease(w, y, x, 0.7); }
      for (const q of [x, y]) remember(w, q.id, me.id, { kind: 'esteem', act: 'settled_it', w: 8 });
      tell(r, rng.pick([
        `Nobody said anything for a bit. Then ${first(y)} asked after ${first(x)}'s ${age(w, x) >= 50 ? 'knee' : 'mother'}, and ${first(x)} told ${him(y)}, at length. You left them there. When you looked again they had a bottle.`,
        `“You two know each other,” you said. They looked at you, and at each other, and it was so stupid a thing to say that ${first(x)} laughed. It went on from there.`,
      ]));
      take(r, `${first(x)} and ${nm(y)} are speaking again.`); me.standing = lim(me.standing + 1); return;
    }
    if (rng.chance(0.4)) { scuffle(c, x, y, false); tell(r, `You felt ${first(x)}'s elbow go hard in your hand. Somebody's glass broke, and then somebody's nose. People got hold of them. People looked at you.`); }
    else tell(r, `${first(y)} looked at ${first(x)}, and looked at you, and picked up ${his(y)} hat. “You meant well,” ${he(y)} said. You could hear what ${he(y)} thought of that.`);
    for (const q of [x, y]) remember(w, q.id, me.id, { kind: 'slight', act: 'walked_me_into_it', w: 5, victim: q.id === x.id ? y.id : x.id });
    take(r, `${first(x)} and ${nm(y)} are worse than they were.`); return;
  }
  const [a, g] = givesTo(w, x, y) ? [x, y] : givesTo(w, y, x) ? [y, x] : [undefined, undefined];
  if (a && g && a.want) {
    const t = a.want, d = WANTS[t.kind], what = d.what(w, a, t), bar = d.bar?.(w, g, a, t);
    learnWant(w, a); helpWant(w, a);
    remember(w, a.id, me.id, { kind: 'bond', act: 'took_me_over', w: 11, victim: g.id });
    if (!bar && d.give && rng.chance(chance(0.22 + likes(w, g, a) * 0.006 + likes(w, g, me) * 0.006 + (presence(me) - 0.5) * 0.6))) {
      const said = d.give(c, g, a, t);
      tell(r, `${first(a)} had been working up to it for months, and with you standing there it took ${him(a)} a minute and a half. ${first(g)} heard ${him(a)} out. ${said}`);
      take(r, `${first(a)} got it: ${what}. ${He(a)} knows who walked ${him(a)} over.`); return;
    }
    tell(r, `${first(a)} said it. It came out in the wrong order, but it came out. ${first(g)} looked at ${his(g)} glass. “I'll think about it,” ${he(g)} said, ${bar ? 'and you could see that there was something in the way of it' : 'and with him that means he might'}.`.replace('with him that means he might', `with ${him(g)} that means ${he(g)} might`));
    remember(w, g.id, a.id, { kind: 'esteem', act: 'sat_with', w: 6 }); take(r, `${first(g)} has heard what ${first(a)} wants from ${a.sex === 'm' ? 'his' : 'her'} own mouth.`); return;
  }
  remember(w, x.id, me.id, { kind: 'bond', act: 'took_me_over', w: 6 + Math.max(0, rankValue(y.rank) - rankValue(x.rank)), victim: y.id }); remember(w, y.id, me.id, { kind: 'bond', act: 'took_me_over', w: 3 + Math.max(0, rankValue(x.rank) - rankValue(y.rank)), victim: x.id });
  remember(w, x.id, y.id, { kind: 'bond', act: 'met_through', w: 7, victim: me.id }); remember(w, y.id, x.id, { kind: 'bond', act: 'met_through', w: 7, victim: me.id });
  const kin = y.heritage === 'jewish' ? 'town' : y.heritage === 'chinese' ? 'village' : y.heritage === 'black' ? 'church' : 'parish';
  tell(r, turns(c, 'met', [
    `You said each of their names to the other and one true thing about each, and stood there until it caught. It turned out ${first(y)}'s father had owned the horse that kicked ${first(x)}'s uncle.`,
    `They had both heard of each other. They'd both heard the same thing, from the same man, and it wasn't true of either. You left them comparing.`,
    `“This is the one I told you about,” you said to each of them. You hadn't told either of them anything, and they were both very pleased.`,
    `Neither of them had a word to say. Then ${first(x)} said that the soup was cold, and ${first(y)} said it was a disgrace, and you could go.`,
    `${first(y)} looked ${first(x)} up and down and asked what ${kin}. By the time you'd got a drink they had got as far as cousins.`,
    `They shook hands as if one of them might be selling something. Ten minutes on, one of them was. The other one was buying.`,
  ]));
  take(r, `${first(x)} and ${nm(y)} know each other now, and know who saw to it.`);
}

// ---------------------------------------------------------------- the coats

/** It is over. What the host remembers, who was passed over, and who saw what. */
export function finish(c: Ctx, me: Person, r: Room) {
  const { w, rng } = c, d = ROOMS[r.kind], host = hostOf(w, r), xs = there(w, r);
  if (r.done) return;
  r.done = true; r.beat = undefined; r.talking = undefined; r.left = 0;
  if (host && !r.mine) {
    const g = r.gave ?? 0;
    const n = r.kind === 'wake' ? { kind: 'bond' as const, act: 'paid_respects', w: 9 } : { kind: 'bond' as const, act: 'came_to_mine', w: 7 };
    remember(w, host.id, me.id, n);
    if (g === 3) remember(w, host.id, me.id, { kind: 'debt', act: 'fat_envelope', w: 10 });
    else if (g === 1) remember(w, host.id, me.id, { kind: 'slight', act: 'thin_envelope', w: 6 });
    else if (r.gave === 0) remember(w, host.id, me.id, { kind: 'slight', act: 'empty_hands', w: 5 });
    if (r.kind === 'wake' || r.kind === 'wedding') for (const x of xs) if (x.id !== host.id && (x.houseId === host.houseId || r.about.includes(x.id))) remember(w, x.id, me.id, { ...n, w: 4 });
    if (g === 3) take(r, `${nm(host)} won't forget the envelope.`);
  }
  if (r.mine && r.kind !== 'wake') for (const x of xs) if (x.houseId !== me.houseId) remember(w, x.id, me.id, { kind: 'esteem', act: 'hosted', w: 6, stack: 30 });
  if (r.mine && r.kind === 'wake') for (const x of xs) if (x.houseId !== me.houseId) remember(w, me.id, x.id, { kind: 'bond', act: 'paid_respects', w: 5 });
  // the ones he never got to
  const missed = xs.filter((x) => due(w, me, r, x)).sort((a, b) => rankValue(b.rank) - rankValue(a.rank) || a.id - b.id).slice(0, 2);
  for (const x of missed) { remember(w, x.id, me.id, { kind: 'slight', act: 'walked_past_me', w: x.rank === 'boss' || x.id === me.capo ? 6 : 4, stack: 400 }); take(r, `You never got to ${nm(x)}. ${He(x)} noticed.`); }
  // and whoever was seen going outside with the wrong man
  const o = outfitFor(w, me), boss = o ? P(w, o.boss) : undefined;
  if (isAlive(boss) && boss.id !== me.id && (isThere(r, boss.id) || rng.chance(0.4))) for (const k of r.used.filter((q) => q.startsWith('aside:'))) {
    const x = P(w, Number(k.slice(6)));
    const odd = isAlive(x) && ((x.outfitId !== null && x.outfitId !== me.outfitId) || w.factions.some((f) => !f.ended && f.leader === x.id && f.id !== me.faction));
    if (odd) { remember(w, boss.id, me.id, { kind: 'slight', act: 'seen_with', w: 6, victim: x!.id }); take(r, `${nm(boss)} saw you go outside with ${nm(x!)}.`); }
  }
  tell(r, turns(c, `coats:${r.kind}`, d.coats(w, r)));
  const s = P(w, me.spouse);
  if (isAlive(s) && isThere(r, s.id)) tell(r, missed.length ? `On the way home ${first(s)} said, “You never went near ${first(missed[0])}.” A block later ${he(s)} said, “${He(missed[0])} saw.”`
    : r.used.includes(`danced:${s.id}`) ? `On the way home ${first(s)} walked with ${his(s)} shoes in one hand and your arm in the other.`
      : turns(c, 'home', [`${first(s)} slept on your shoulder all the way home, and denied it.`, `On the way home ${first(s)} did all their voices. ${He(s)} did yours.`, `“Well, I wouldn't have paid for that band,” ${first(s)} said, on the way home, and that was the whole of the report.`, `On the way home ${first(s)} took ${his(s)} shoes off, and told you who had got fat.`, `On the way home ${first(s)} asked what you had found to talk about all that time. You said nothing. “It took you long enough,” ${he(s)} said.`]));
  chron(w, {
    kind: 'action', text: `You ${r.mine ? 'gave' : 'went to'} ${r.title}, at ${r.at}. ${r.got.length ? r.got.slice(0, 2).join(' ') : 'Nothing happened, and it took all evening.'}`.replace(/You gave your (wake|own)/, 'You gave your $1').replace(/You gave the wake/, 'You held the wake').replace(/You gave (\S+) at your house, at your house/, 'You had $1 at your house').replace(/, at your house, at your house/, ', at your house'),
    people: [me.id, ...(host && host.id !== me.id ? [host.id] : []), ...r.about], houses: [me.houseId], weight: r.mine ? 2 : 1, public: false,
  });
}
/** Put it away once he has read how it ended. */
export function closeRoom(w: World) { if (w.player.room?.done) w.player.room = undefined; }

