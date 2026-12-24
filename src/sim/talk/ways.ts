// What can be done towards a thing somebody wants, by a man with no seat to do it from. Nobody gives an associate a club for
// the asking. But he can put money on a bar, find out what is wrong with a till, ask a girl what she had in mind, look for
// a young man with clean nails, take somebody's boy to supper, and say a word to the one man above him who listens. Each of
// these either gets the thing, or makes it easier for the next man asked to say yes (`proofOf`). What it all comes to, and
// what the player is told about it, is in roads.ts. wants.ts uses these lists; nothing here is worked out at load.
import type { Person, TalkMove, Venue, Want, World } from '../types';
import { YEAR } from '../calendar';
import { addSecret } from '../acts';
import { age, chron, ensureIndex, feel, getRel, has, hatred, houseMembers, isAlive, isAway, isInside, isJailed, isLawman, kinLabel, loyalty, P, remember, skill, type Ctx } from '../world';
import { members, rankValue } from '../outfits';
import { isOwn } from '../crews';
import { friendsOf, isFriend } from '../ties';
import { mentor } from '../acts';
import { infl } from '../kit';
import { promote } from '../gen';
import { skims } from '../ground';
import { wedding } from '../life';
import { activeScheme, startScheme } from '../schemes';
import { usualGross } from '../street';
import { promised } from '../unions';
import { Cap, first, He, he, him, his, His, nm, numberWord } from '../text';
import { luck, type Note, type WantWay } from './kit';
import { learnSecret, toldOf } from './tells';
import { isMade, outfitFor, placeOf } from './wants';

const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const round = (n: number) => (n >= 1000 ? Math.round(n / 50) * 50 : n >= 200 ? Math.round(n / 25) * 25 : Math.max(10, Math.round(n / 5) * 5));
const alive = (w: World, id: number | undefined): Person | undefined => { const p = P(w, id); return isAlive(p) ? p : undefined; };
const sameOutfit = (a: Person, b: Person) => a.outfitId !== null && a.outfitId === b.outfitId;

// ---------------------------------------------------------------- a place somebody else keeps

const keptBy = (w: World, id: number) => w.venues.filter((q) => q.manager === id).length;
/** Its keeper would hardly miss it: there isn't one, he is locked up, he is the player, or he has another. */
export function spare(w: World, v: Venue): boolean {
  const m = alive(w, v.manager);
  return !m || m.id === w.player.charId || isJailed(w, m) || (m.rank !== 'boss' && keptBy(w, m.id) >= 2);
}
/** What he would want to walk away from it: ten months of what it leaves in his own pocket, more or less. */
export function buyOut(w: World, m: Person, v: Venue, x: Person): number {
  const a = Math.max(14 * infl(w), usualGross(w, v) * (skims(w, v, m) ? 0.24 : 0.1));
  return round(a * 10 * (has(m, 'greedy') ? 1.35 : 1) * (has(m, 'proud') ? 1.15 : 1) * (keptBy(w, m.id) > 1 ? 0.8 : 1.15) * (isFriend(w, m.id, x.id) ? 0.75 : 1));
}
/** How much of that he would put up himself. A man above the player only wants somebody to walk across the street for him. */
const share = (me: Person, x: Person, price: number) => (x.wealth > price * 2 ? round(price * (rankValue(x.rank) > rankValue(me.rank) ? 0.8 : 0.5)) : x.wealth > price * 0.8 ? round(price * 0.3) : 0);

/** Places of the same outfit that would do instead, and that could be had without taking a man's only one. */
export function elsewhere(w: World, x: Person, v: Venue): Venue[] {
  const least = usualGross(w, v) * 0.4;
  return w.venues.filter((u) => u.owner === v.owner && u.racket && u.id !== v.id && (u.closedUntil ?? 0) <= w.day && u.manager !== x.id && u.partner !== x.id && spare(w, u) && usualGross(w, u) >= least)
    .sort((a, b) => usualGross(w, b) - usualGross(w, a) || a.id - b.id).slice(0, 5);
}

/** What three evenings at the end of the bar turn up. It is only ever what is so. */
function atTheTill(w: World, v: Venue, m: Person): { bad: boolean; skim?: boolean; text: string } {
  const F = first(m);
  if (skims(w, v, m) || (v.skim ?? 0) > 0) return { bad: true, skim: true, text: `You sat at the end of the bar for three nights with a newspaper. About one dollar in seven never gets as far as the book. It goes home with ${F}, in ${his(m)} hat.` };
  if (has(m, 'drinker')) return { bad: true, text: `${F} opened at five and was asleep by nine, and a boy of fifteen made the change. The boy is honest. That's luck, and it won't last.` };
  if (has(m, 'gambler')) return { bad: true, text: `At six the takings went out of the side door in ${F}'s coat. At eleven they came back, and they'd lost weight.` };
  if (has(m, 'addict')) return { bad: true, text: `${F} goes out to the back every couple of hours and comes in again very pleased with everybody. The last time ${he(m)} left the till open. You went over and shut it.` };
  if (skill(m, 'acumen') < 8) return { bad: true, text: `${F} adds up on ${his(m)} fingers, and starts again if anybody says good evening. You did the sum yourself in the margin of the newspaper. The place should make a third as much again.` };
  return { bad: false, text: `You counted for three nights, and for three nights it came out right. On the last one ${F} sent you over a drink, and a pencil.` };
}

export function placeWays(w: World, me: Person, x: Person, t: Want): WantWay[] {
  const v = placeOf(w, t.venue), o = outfitFor(w, x), out: WantWay[] = [];
  if (!v || !o || !sameOutfit(me, x)) return out;
  const m = alive(w, v.manager);
  if (m && m.id !== me.id) {
    const price = buyOut(w, m, v, x), theirs = share(me, x, price), k = alive(w, m.capo) ?? alive(w, o.boss), piece = k && k.id !== m.id ? k : undefined;
    out.push({
      key: 'buy', label: `Offer ${nm(m)} money to get out`, hours: 2, cost: price - theirs, reach: 3,
      hint: `${money(price)} is about what ${he(m)} would walk away for.${theirs ? ` ${first(x)} would put up ${money(theirs)} of it.` : ''}${piece ? ` A piece of it goes to ${nm(piece)}, who then has no objection.` : ''}`,
      block: isJailed(w, m) ? `${nm(m)} is inside, and that place is what ${he(m)} has waiting for ${him(m)}.` : hatred(w, m.id, x.id) >= 22 ? `${nm(m)} would sooner burn it down than see ${first(x)} behind the counter.` : hatred(w, m.id, me.id) >= 22 ? `${nm(m)} would not take money off you.` : undefined,
      run: (c) => {
        const cut = piece && piece.id !== x.id ? Math.round(price * 0.25) : 0;
        x.wealth -= theirs; m.wealth += price - cut; if (piece && cut) piece.wealth += cut;
        v.manager = x.id; v.partner = undefined;
        remember(w, x.id, me.id, { kind: 'debt', act: 'bought_me_in', w: 9 });
        remember(w, m.id, me.id, { kind: 'esteem', act: 'paid_me_to_go', w: 4 });
        chron(w, { kind: 'action', text: `${nm(m)} gave up ${v.name} for ${money(price)}, and ${nm(x)} has the keys.`, people: [x.id, m.id, me.id], houses: [x.houseId, m.houseId], weight: 1, public: false });
        return c.rng.pick([
          `You put it on the bar in front of ${first(m)} and went to look at the pictures on the wall. When you came back it was gone, and so was ${his(m)} coat.`,
          `${first(m)} counted it twice and asked if the stools went with the place. The stools went with the place. ${He(m)} took one anyway.`,
          `${first(m)} said ${he(m)} had been thinking of getting out. ${He(m)} hadn't been. You could tell from how long ${he(m)} looked at the ceiling fan. Then ${he(m)} gave you the keys and told you which one sticks.`,
        ]);
      },
    });
    if (t.proof === undefined) out.push({
      key: 'till', label: `Find out how ${nm(m)} runs it`, hours: 3, reach: 1,
      hint: `Three evenings at the end of the bar, counting. If there's something wrong with the till, whoever decides these things would want to hear it.`,
      block: isJailed(w, m) ? `${He(m)} is inside. It more or less runs itself.` : undefined,
      run: () => {
        const r = atTheTill(w, v, m);
        t.proof = r.bad ? 1 : -1;
        toldOf(w, m.id);
        const b = alive(w, m.capo) ?? alive(w, o.boss);
        if (r.skim && b && b.id !== m.id) learnSecret(w, m.secrets.find((s) => s.kind === 'skim') ?? addSecret(w, m, { kind: 'skim', about: b.id, severity: 2 }));
        return `${r.text}${r.bad ? ` ${b && b.id !== m.id ? nm(b) : 'The old man'} ought to know that. It would be easier to ask ${b && b.id !== m.id ? him(b) : 'him'} now.` : ''}`;
      },
    });
  }
  const others = elsewhere(w, x, v);
  if (others.length) out.push({
    key: 'other', label: `Show ${him(x)} a different place`, hours: 1, reach: 2,
    hint: `None of these is anybody's only living. That's an easier thing to ask a captain for.`,
    block: has(x, 'proud') && t.bad >= 3 ? `${He(x)} has set ${his(x)} heart on this one, and says so.` : undefined,
    subs: others.map((u): TalkMove => { const k = alive(w, u.manager); return { key: String(u.id), label: `${Cap(u.name)}, ${u.street}`, hint: k?.id === me.id ? 'Yours. You could just give it to him.' : k ? `${nm(k)} has ${numberWord(keptBy(w, k.id))}.` : 'Nobody is minding it.' }; }),
    run: (c, _me, _x, _t, sub) => {
      const u = placeOf(w, Number(sub));
      if (!u) return '';
      t.venue = u.id; t.proof = undefined;
      for (const q of w.words ?? []) if (q.done === undefined && q.by === me.id && q.to === x.id && q.want === 'place') q.ref = u.id;
      return c.rng.pick([
        `You walked ${him(x)} past ${u.name} on a busy night. ${He(x)} counted the hats. ${He(x)} asked what the rent was, and by the corner the whole thing had been ${his(x)} idea.`,
        `${first(x)} said it was smaller than ${he(x)} had been thinking. ${He(x)} went in and stood behind the counter for a minute with ${his(x)} hands flat on it. Then ${he(x)} said it was a good height.`,
      ]);
    },
  });
  return out;
}

// ---------------------------------------------------------------- a husband for somebody's daughter

type Mind = 'out' | 'laugh' | 'steady' | 'up' | 'near';
/** What she has in mind. It goes by what she is like, and nobody has asked her. */
export function mindOf(w: World, g: Person): Mind {
  if (has(g, 'climber') || has(g, 'proud') || has(g, 'greedy')) return 'up';
  if (has(g, 'devout') || has(g, 'familyman') || has(g, 'patient')) return 'steady';
  if (has(g, 'merciful') || has(g, 'honest') || has(g, 'paranoid')) return 'out';
  return (['out', 'laugh', 'steady', 'near'] as const)[Math.floor(luck(w, g, 'mind', 1e7) * 4)];
}
const MIND: Record<Mind, { want: string; said: string }> = {
  out: { want: 'a man outside the life', said: `“Somebody who comes home at six,” she said. “He can smell of something. Fish. I don't care. I don't want to lie there listening for a car.”` },
  laugh: { want: 'one who can make her laugh', said: `“They come up here and they talk to my father,” she said. “One of them could turn round and say something funny to me. It wouldn't have to be very funny.”` },
  steady: { want: 'a steady one', said: `She had a list, and it was a short one. He shouldn't drink, he shouldn't play cards, and he should be able to say where he'd be in five years without looking at the ceiling.` },
  up: { want: 'one who is going somewhere', said: `“I'm not sitting in two rooms over a fish shop,” she said. “My cousin has a hall. You go in, and there's a hall, before you're even anywhere.”` },
  near: { want: 'one from the neighbourhood', said: `“They all want to take me across the river to live with their mother,” she said. “I know everybody here. I know what the dogs are called. Find me one from here.”` },
};
const LOOSE = ['drinker', 'gambler', 'philanderer', 'addict'];
/** Is he the kind she had in mind? */
export function suitsHer(w: World, g: Person, q: Person): boolean {
  switch (mindOf(w, g)) {
    case 'out': return q.rank === 'none' && q.outfitId === null;
    case 'laugh': return skill(q, 'presence') >= 11;
    case 'steady': return !LOOSE.some((k) => has(q, k)) && !has(q, 'hotblooded');
    case 'up': return q.standing >= 26 || isMade(q) || has(q, 'climber') || has(q, 'collegeman');
    case 'near': return q.hood === g.hood;
  }
}
/** Free, near her age, and no relation. */
function couldMarry(w: World, girl: Person, q: Person | undefined): q is Person {
  if (!isAlive(q) || q.sex === girl.sex || (q.spouse !== undefined && isAlive(P(w, q.spouse))) || q.houseId === girl.houseId || q.last === girl.last || isInside(w, q) || isAway(w, q) || isLawman(w, q) || promised(w, q.id)) return false;
  const a = age(w, girl), b = age(w, q);
  return b >= 19 && b <= 42 && b - a <= 14 && a - b <= 5 && !kinLabel(w, girl, q) && (q.heritage === girl.heritage || w.day >= 45 * YEAR);
}
/** Single men the player could put in front of the family: the ones around him, and the ones he has found. */
function bachelors(w: World, me: Person, girl: Person, t: Want): Person[] {
  const out: Person[] = [], add = (q: Person | undefined) => { if (couldMarry(w, girl, q) && !out.includes(q) && !t.tried?.includes(q.id)) out.push(q); };
  for (const id of t.men ?? []) add(P(w, id));
  const o = outfitFor(w, me);
  if (o) for (const q of members(w, o)) if (q.capo === me.id || (me.capo !== undefined && q.capo === me.capo) || isOwn(w, q) || me.rank === 'boss') add(q);
  for (const q of friendsOf(w, me)) add(q);
  for (const q of houseMembers(w, me.houseId)) if (q.id !== me.id && !w.player.auto) add(q.father === me.id || q.mother === me.id ? undefined : q);
  return out;
}
/** Men nobody has thought of. They are real, and most of them have nothing to do with the life. */
function strangers(w: World, me: Person, girl: Person, t: Want, most: number): Person[] {
  const known = new Set(bachelors(w, me, girl, t).map((q) => q.id)), out: Person[] = [];
  for (const id of ensureIndex(w).alive) {
    if (out.length >= most) break;
    const q = w.people[id];
    if (q.sex === girl.sex || known.has(id) || t.tried?.includes(id) || id === me.id || q.houseId === me.houseId || TOP.has(q.rank) || !couldMarry(w, girl, q)) continue;
    out.push(q);
  }
  return out;
}
const TOP = new Set(['capo', 'consigliere', 'underboss', 'boss']);

/** What the family would make of him. `told`: only what the player has found out. */
function lunchOdds(w: World, me: Person, x: Person, g: Person, q: Person, t: Want, told: boolean): number {
  const f = feel(w, x.id, q.id);
  return Math.max(0.08, Math.min(0.92, 0.36 + (q.standing - 20) * 0.006 + (f.affection + f.respect) * 0.003 + loyalty(w, x.id, me.id) * 0.004 + (skill(me, 'presence') - 8) * 0.015
    - (has(q, 'drinker') || has(q, 'gambler') ? 0.12 : 0) - (has(q, 'philanderer') || has(q, 'addict') ? 0.18 : 0) + (has(q, 'familyman') ? 0.08 : 0) - (hatred(w, x.id, q.id) > 8 ? 0.4 : 0)
    // she has a good deal to say about it, and her father gets less particular
    + (told ? (suitsHer(w, g, q) ? 0.22 : -0.1) : 0) + Math.min(0.15, (t.tried?.length ?? 0) * 0.05)));
}
const RANKS: Record<string, string> = { none: 'outside the life', associate: 'an associate', soldier: 'a soldier', capo: 'a captain' };
const FAULT: [string, string][] = [['drinker', 'Drinks.'], ['gambler', 'Plays cards.'], ['philanderer', 'Has an eye.'], ['addict', 'Not well.'], ['hotblooded', 'Quick with his hands.'], ['familyman', 'Good to his mother.']];
const about = (w: World, g: Person, q: Person, t: Want) => `${age(w, q)}, ${RANKS[q.rank] ?? 'in the life'}.${t.asked && suitsHer(w, g, q) ? ' What she had in mind.' : ''} ${FAULT.filter(([k]) => has(q, k)).map(([, s]) => s).slice(0, 2).join(' ')}`.trim();

/** One thing that is so about a young man, the way an aunt would put it. */
const AUNT: [string, string][] = [
  ['drinker', 'likes a drink, and is honest about it'], ['gambler', 'plays cards on Fridays, and on other days'], ['philanderer', 'has been seen with two different girls, one of them in church'], ['addict', 'has got thin since the summer'],
  ['hotblooded', 'has had to leave two jobs'], ['familyman', 'still carries his mother\'s shopping up four floors'], ['devout', 'is in church more than the priest is'], ['collegeman', 'has been to college, and lets you know inside a minute'],
  ['veteran', 'was in the war, and sleeps with the light on'], ['climber', 'means to own the place he works in'], ['honest', 'once gave back a wallet with everything still in it'], ['proud', 'has a very high opinion of his own hat'],
  ['handsome', 'is good-looking, and has been told'], ['plain', 'is no oil painting, and gets a laugh out of it'], ['humble', 'apologised to the waiter for being early'], ['generous', 'left the boy a bigger tip than the bill'],
  ['greedy', 'added up the bill himself, twice'], ['slow', 'thought about it for some time and said yes'], ['sharp', 'had worked out why you were there before the coffee came'], ['lonewolf', 'doesn\'t say much, and looks at the door'],
];
const SOFT = ['has clean nails and steady work', 'keeps pigeons, and is sensible about everything else', 'works for his uncle, who would sooner he didn\'t', 'has a room of his own, and has painted it', 'shook your hand as if there might be a test', 'has one good suit, and was wearing it on a Tuesday', 'asked what she was like before he asked what she looked like'];
const auntly = (w: World, q: Person) => AUNT.find(([k]) => has(q, k))?.[1] ?? SOFT[Math.floor(luck(w, q, 'aunt', 1e7) * SOFT.length)];

export function matchWays(w: World, me: Person, x: Person, t: Want): WantWay[] {
  const g = alive(w, t.who), out: WantWay[] = [];
  if (!g) return out;
  const men = bachelors(w, me, g, t).map((q) => ({ q, p: lunchOdds(w, me, x, g, q, t, !!t.asked) })).sort((a, b) => b.p - a.p || a.q.id - b.q.id).slice(0, 8);
  if (men.length) out.push({
    key: 'intro', label: `Bring somebody to Sunday lunch for ${first(g)}`, hours: 2, reach: men[0].p >= 0.45 ? 3 : 2,
    hint: t.asked ? `She wants ${MIND[mindOf(w, g)].want}.` : `The family will look at him. Nobody has asked ${first(g)} what she wants, and it would help to know.`,
    subs: men.map(({ q, p }) => ({ key: String(q.id), label: `${nm(q)}, ${Math.round(p * 100)} in 100`, hint: about(w, g, q, t) })),
    run: (c, _me, _x, _t, sub) => {
      const q = alive(w, Number(sub));
      if (!q) return 'He could not come.';
      const hers = suitsHer(w, g, q);
      if (c.rng.chance(lunchOdds(w, me, x, g, q, t, true))) {
        promote(c, q); promote(c, g);
        wedding(c, g.sex === 'm' ? g : q, g.sex === 'm' ? q : g);
        remember(w, q.id, me.id, { kind: 'debt', act: 'made_the_introduction', w: 10 });
        return c.rng.pick([
          `${first(q)} came in a collar that was too tight and called ${first(x)} sir. ${first(g)} walked him to the corner. It took her forty minutes to walk back from a corner you can see from the window. They were married that season.`,
          `${first(q)} dropped a fork, and went under the table for it, and ${first(g)} went under after him to help. They were a while. ${first(x)} looked at you, and you looked at the ceiling. The banns were up by the end of the month.`,
          ...(hers ? [`${first(q)} was ten minutes in the house before ${first(g)} looked at you over his shoulder and nodded, once, like somebody signing for a parcel. After that it was only a matter of the hall and the band.`] : []),
        ]);
      }
      (t.tried ??= []).push(q.id);
      remember(w, q.id, x.id, { kind: 'slight', act: 'turned_match_down', w: 4 });
      return c.rng.pick([
        `${first(q)} talked about himself through two courses. ${first(g)} cleared the plates while there was still food on his. ${first(x)} thanked you for the trouble.`,
        `${first(q)} was very nice. Everybody said so. ${first(g)} said it too, in the kitchen, in a voice you could have sliced the ham with.`,
        `${first(q)} asked ${first(x)} what the house was worth. He meant it kindly. He was in the street again by two o'clock.`,
        ...(hers ? [] : [`It went all right. ${first(g)} passed him things. When he'd gone she asked you, quite politely, whether anybody had thought of asking her.`]),
      ]);
    },
  });
  if (!t.asked && !isInside(w, g)) out.push({
    key: 'her', label: `Ask ${first(g)} what she has in mind`, hours: 1, reach: 0, hint: 'Nobody seems to have.',
    run: () => {
      t.asked = true;
      remember(w, g.id, me.id, { kind: 'bond', act: 'asked_what_i_wanted', w: 6 });
      return MIND[mindOf(w, g)].said;
    },
  });
  const found = (t.men ?? []).filter((id) => men.some(({ q }) => q.id === id)).length;
  if (found < 4) {
    const any = strangers(w, me, g, t, 1).length > 0;
    if (any || !men.length) out.push({
      key: 'look', label: 'Ask around for somebody', hours: 2, reach: 2, hint: `The barber, the priest, other people's aunts. You'd come back with a name or two.`,
      block: any ? undefined : `There's nobody free in the city of an age for ${first(g)} that you'd bring to the house.`,
      run: (c) => {
        const pool = strangers(w, me, g, t, 60), v = (q: Person) => (t.asked && suitsHer(w, g, q) ? 3 : 0) + (q.hood === g.hood ? 1 : 0) + (LOOSE.some((k) => has(q, k)) ? -1 : 0) + c.rng.next() * 2;
        const got = pool.map((q) => ({ q, v: v(q) })).sort((a, b) => b.v - a.v).slice(0, 1 + Number(skill(me, 'presence') >= 11 || c.rng.chance(0.45))).map((y) => y.q);
        if (!got.length) return 'Two evenings, and every one of them was married or had a cough.';
        t.men = [...(t.men ?? []), ...got.map((q) => q.id)].slice(-8);
        for (const q of got) toldOf(w, q.id);
        const lead = c.rng.pick([
          `You asked the barber, who asked his wife.`, `It took two evenings, and a good deal of coffee with other people's aunts.`,
          `You put it about that somebody's daughter was particular. That brought them out.`,
        ]);
        return `${lead} ${got.map((q, i) => `${i ? 'And there\'s' : 'There\'s'} ${nm(q)}, who is ${age(w, q)}, and ${auntly(w, q)}.`).join(' ')}`;
      },
    });
  }
  return out;
}
/** The player is free himself. Her own page has how. */
export const freeHimself = (w: World, me: Person, g: Person | undefined): boolean => isAlive(g) && couldMarry(w, g, me) && me.sex !== g.sex && !sameOutfit(me, g);

// ---------------------------------------------------------------- somebody's boy

export function eyeWays(w: World, me: Person, x: Person, t: Want): WantWay[] {
  const s = alive(w, t.who), out: WantWay[] = [];
  if (!s) return out;
  if (isMade(me) && age(w, me) >= age(w, s) + 3) out.push({
    key: 'wing', label: `Take ${first(s)} under your wing`, hours: 3, reach: 3, hint: `He would be at your elbow from now on, and what he does would be yours to answer for.`,
    run: (c) => { mentor(c, me, s); return `You told ${first(s)} to be outside at nine. He was outside at eight, in ${x.sex === 'f' ? `${his(x)} husband's` : `${his(x)} father's`} good coat. ${first(x)} watched from the window and thought you couldn't see ${him(x)}.`; },
  });
  const n = t.visits ?? 0, last = getRel(w, s.id, me.id)?.mems.find((m) => m.act === 'took_me_to_supper')?.day;
  out.push({
    key: 'supper', label: `Take ${first(s)} to supper, and have a look at him`, hours: 2, cost: round(5 * infl(w)), reach: 3,
    hint: `${n ? `${Cap(numberWord(n))} so far. ` : ''}Three times would settle it. So would bringing him through two pieces of work.`,
    block: isJailed(w, s) ? 'He is inside.' : n && last !== undefined && w.day - last < 21 ? 'You saw him only the other week.' : undefined,
    run: (c) => {
      t.visits = n + 1;
      remember(w, s.id, me.id, { kind: 'bond', act: 'took_me_to_supper', w: 6 });
      const m = getRel(w, s.id, me.id)?.mems.find((q) => q.act === 'took_me_to_supper');
      if (m) m.day = w.day;
      toldOf(w, s.id);
      const say: string[] = [];
      if (has(s, 'gambler')) say.push(`He'd lost eleven dollars and told you nine. You paid for the supper, and told him about a man you used to know who had a house.`);
      if (has(s, 'drinker')) say.push(`He ordered for the two of you, and then he ordered for himself. You moved the bottle over to your side. He looked at it, and he looked at you, and he ate his veal.`);
      if (has(s, 'hotblooded')) say.push(`He had a cut on his hand, and said it was a door. You said the doors in this town were getting very quick. He laughed, and then he told you whose teeth they were.`);
      if (has(s, 'addict')) say.push(`His watch was being mended, he said. You asked him who by. He couldn't think.`);
      if (n < say.length) return say[n];
      return c.rng.pick([
        `He ate like somebody who's been told to be polite. He asked you four good questions, and you answered three of them.`,
        `He's all right. He's clever and he's bored, and those two want watching. You let him drive you home.`,
        `He's grown an inch and a moustache. The inch suits him. He wanted to know if you'd ever been frightened, and you told him about the once.`,
        `He'd brought a girl, without saying so. She did all the talking and most of the eating. You liked her. You told ${first(x)} about the girl and left out the car.`,
      ]);
    },
  });
  return out;
}

// ---------------------------------------------------------------- a man wanted dead

export function bloodWays(w: World, me: Person, x: Person, t: Want): WantWay[] {
  const y = alive(w, t.who), out: WantWay[] = [];
  if (!y || y.id === me.id) return out;
  const able = x.sex === 'm' && x.rank !== 'none' && age(w, x) < 70 && !isInside(w, x), busy = activeScheme(w, me.id), made = isMade(y) && !isMade(me);
  if (y.houseId !== me.houseId && !kinLabel(w, me, y)) out.push({
    key: 'with', label: able ? `Go in with ${him(x)} on it` : `Say that you'll see to it`, hours: 2, reach: made ? 1 : 2,
    hint: `${able ? `It would be your plot, with ${first(x)} the first man in it.` : 'It would be your plot, and you would have to find the men.'}${made ? ` ${nm(y)} is made and you aren't. If it came out, there's nobody who could speak for you.` : ''}`,
    block: busy ? 'You have something else in hand. One at a time.' : (y.prisonUntil ?? 0) > w.day ? `${He(y)} is inside.` : undefined,
    run: (c) => {
      const s = startScheme(c, 'murder', me, y, `what ${he(y)} did to ${first(x)}`, { noRecruit: true });
      if (able) s.accomplices = [x.id];
      return able ? `You didn't shake hands on it. ${first(x)} went and got two glasses, and then thought better of it and put them back. “After,” ${he(x)} said. Now you have to find out where ${nm(y)} sleeps.`
        : `You told ${first(x)} ${he(x)} wouldn't have to think about it any more. ${He(x)} said ${he(x)} would think about it every day until it was done. Now you have to find out where ${nm(y)} sleeps.`;
    },
  });
  const p = Math.max(0.04, Math.min(0.8, 0.12 + loyalty(w, x.id, me.id) * 0.006 + (skill(me, 'presence') - 8) * 0.015 + (has(x, 'forgiving') ? 0.25 : 0) + (has(x, 'merciful') ? 0.12 : 0) + (has(x, 'devout') ? 0.06 : 0) - (has(x, 'vindictive') ? 0.16 : 0) - (has(x, 'hotblooded') ? 0.06 : 0)));
  out.push({
    key: 'rest', label: `Ask ${him(x)} to put it down`, hours: 2, reach: p >= 0.4 ? 2 : 1, hint: `Stay until it's light, if that's what it takes. ${Math.round(p * 100)} in 100, and ${he(x)} may not thank you for asking.`,
    block: getRel(w, x.id, me.id)?.mems.some((m) => m.act === 'asked_me_to_forget' && w.day - m.day < 400) ? `You asked ${him(x)} that once already.` : undefined,
    run: (c) => {
      if (!c.rng.chance(p)) {
        remember(w, x.id, me.id, { kind: 'slight', act: 'asked_me_to_forget', w: 6, victim: y.id });
        return `${He(x)} heard you out. Then ${he(x)} got a photograph down off the shelf and put it on the table in front of you, and went and stood in the yard until you'd gone.`;
      }
      for (const m of getRel(w, x.id, y.id)?.mems ?? []) if (m.act === 'killed_kin') m.w = Math.min(m.w, 20);
      if (x.vendetta?.target === y.id) x.vendetta = undefined;
      t.settled = true;
      remember(w, x.id, me.id, { kind: 'bond', act: 'talked_me_out_of_it', w: 12, victim: y.id });
      const v = P(w, t.n);
      return `You talked until the milk came. ${He(x)} never said yes. What ${he(x)} said was that ${v ? first(v) : 'the poor soul'} had owed ${him(x)} eleven dollars, and ${he(x)} laughed, and then ${he(x)} wasn't laughing, and you got up and washed the cups. ${He(x)} hasn't asked where ${nm(y)} eats since.`;
    },
  });
  return out;
}

// ---------------------------------------------------------------- a word in the right ear

/** The one between him and whoever decides, who might be got to speak up. */
function between(w: World, me: Person, x: Person, t: Want): Person | undefined {
  const o = outfitFor(w, x);
  if (!o || !sameOutfit(me, x)) return undefined;
  const k = t.kind === 'crew' ? alive(w, x.capo) ?? members(w, o).find((q) => q.rank === 'consigliere' || q.rank === 'underboss') : alive(w, x.capo) ?? alive(w, x.sponsor);
  return k && k.id !== me.id && k.id !== o.boss && k.id !== x.id ? k : undefined;
}
export function wordInWays(w: World, me: Person, x: Person, t: Want): WantWay[] {
  const k = between(w, me, x, t), o = outfitFor(w, x), b = alive(w, o?.boss);
  if (!k || !b || b.id === me.id || t.proof !== undefined) return [];
  return [{
    key: 'speak', label: `Say a word for ${him(x)} to ${nm(k)}`, hours: 1, reach: 0,
    hint: `It won't get it done. It'll be there the next time ${nm(b)} asks who is ready.`,
    block: loyalty(w, k.id, me.id) < 6 ? `${nm(k)} doesn't know you well enough to listen.` : hatred(w, k.id, x.id) >= 14 ? `${nm(k)} has no wish to hear about ${first(x)}.` : isJailed(w, k) ? `${He(k)} is inside.` : undefined,
    run: (c) => {
      t.proof = 1;
      x.standing = Math.min(100, x.standing + 3);
      remember(w, k.id, x.id, { kind: 'esteem', act: 'spoken_for', w: 7, victim: me.id });
      remember(w, x.id, me.id, { kind: 'debt', act: 'spoke_up_for_me', w: 5 });
      return c.rng.pick([
        `You told ${first(k)} about a night in the rain, and who it was that had held the door. You didn't say why you were telling ${him(k)}. ${first(k)} asked how you spelled ${his(x)} last name.`,
        `“${first(x)},” said ${first(k)}. “The one with the car.” You said ${he(x)} was more than the car. ${first(k)} thought about it, and you watched the car go out of ${his(k)} face.`,
      ]);
    },
  }];
}

// ---------------------------------------------------------------- what it is worth to whoever decides

/** What has been found out or said already, as it weighs with whoever is asked. */
export function proofOf(w: World, x: Person, t: Want): Note | undefined {
  if (!t.proof) return undefined;
  if (t.kind === 'place') {
    const m = alive(w, placeOf(w, t.venue)?.manager);
    return m ? (t.proof > 0 ? { n: 26, text: `You can say what ${first(m)} does with the till` } : { n: -8, text: `${first(m)} runs it well, and you know it` }) : undefined;
  }
  return t.proof > 0 ? { n: 16, text: `${His(x)} own captain speaks up for ${him(x)}` } : undefined;
}
/** What the player could still turn up that would weigh with him. */
export const proofToCome = (w: World, me: Person, x: Person, t: Want): { n: number; text: string } | undefined => {
  if (t.proof !== undefined) return undefined;
  if (t.kind === 'place') { const m = alive(w, placeOf(w, t.venue)?.manager); return m && m.id !== me.id && sameOutfit(me, x) && !isJailed(w, m) ? { n: 26, text: `something on how ${first(m)} runs the place` } : undefined; }
  const y = wordInWays(w, me, x, t)[0];
  return y && !y.block ? { n: 16, text: `${nm(between(w, me, x, t))} on ${his(x)} side` } : undefined;
};
