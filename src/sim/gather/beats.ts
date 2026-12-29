// What happens in the room, first half: the quarrel, the man with a grudge and a bottle, the old man wanting a word, the men
// taking down the numbers of the cars, the one nobody expected, the wrong door, the widow, and the glass being tapped for a
// few words. Each is made from something that is so: a memory, an affair, a killing nobody has answered for. A quarrel here
// ends in a scuffle and never in a wound the street counts (see threads/rivalry.ts), so an evening out starts no wars.
import type { Person, Room, World } from '../types';
import { yearOf } from '../calendar';
import { age, getRel, has, hatred, isAlive, P, recompute, remember, type Ctx } from '../world';
import { rankValue } from '../outfits';
import { addHeat } from '../law';
import { scuffle } from '../threads/rivalry';
import { learn } from '../rumour';
import { first, He, he, him, his, memoryLine, nm, theirs } from '../text';
import { openTalk } from '../talk/kit';
import { outfitFor } from '../talk/wants';
import { beliefOdds, learnSecret, rethink } from '../talk/tells';
import { promiseWant, wordOn } from '../talk/word';
import { roadTo } from '../talk/roads';
import { desks } from '../force/kit';
import { canCome } from './guests';
import { above, chance, cleric, hostOf, isThere, lim, mv, nerve, presence, put, registerBeats, ROOMS, shiva, sorePair, take, tell, there, turns, wits, word, type BeatDef } from './kit';

const sore = (w: World, x: Person, me: Person) => getRel(w, x.id, me.id)?.mems.filter((m) => m.kind === 'wound' || m.kind === 'betrayal' || m.kind === 'humiliation' || m.kind === 'slight').sort((a, b) => b.w - a.w)[0];
/** What one holds against the other weighs a little less, or a little more. */
export function ease(w: World, x: Person, y: Person, k: number) {
  const r = getRel(w, x.id, y.id);
  if (!r) return;
  for (const m of r.mems) if (m.kind === 'wound' || m.kind === 'betrayal' || m.kind === 'humiliation' || m.kind === 'slight') m.w *= k;
  recompute(r);
}
/** A few of the others think something of it. */
export function others(c: Ctx, me: Person, r: Room, act: string, w8: number, n: number, not: number[] = []) {
  const xs = c.rng.shuffle(there(c.w, r).filter((x) => !not.includes(x.id) && x.houseId !== me.houseId)).slice(0, n);
  for (const x of xs) remember(c.w, x.id, me.id, { kind: 'esteem', act, w: w8, stack: 200 });
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const whose = (w: World, r: Room, me: Person) => (r.mine ? 'It is your evening.' : `It is not your ${r.kind === 'wake' ? 'dead' : r.kind === 'wedding' ? 'wedding' : 'house'}.`);

const quarrel: BeatDef = {
  k: 'quarrel',
  weight: (w, _me, r) => { const p = sorePair(w, r, 26); return p ? 1.4 + p.h * 0.02 : 0; },
  open: (c, _me, r) => {
    const { w, rng } = c, p = sorePair(w, r, 26);
    if (!p) return;
    const { a, b } = p, at = r.guests.find((g) => g.id === b.id)!.spot, m = getRel(w, a.id, b.id)?.mems.filter((q) => q.kind !== 'bond' && q.kind !== 'debt' && q.kind !== 'esteem').sort((x, y) => y.w - x.w)[0];
    put(r, a.id, at);
    tell(r, rng.pick([
      `${nm(a)} crossed the room with ${his(a)} napkin still in ${his(a)} collar, and stopped in front of ${nm(b)}.`,
      `A glass went over. When people had finished looking at the glass, ${nm(a)} was standing up, and so was ${nm(b)}.`,
      `${nm(b)} had said something. “Say it again,” ${nm(a)} said, and the talk round them went out a table at a time.`,
    ]) + (m ? ` ${memoryLine(w, a, m, false)}` : ''));
    return { who: a.id, other: b.id };
  },
  answers: (w, me, r, q) => {
    const a = P(w, q.who)!, b = P(w, q.other)!, p = chance(nerve(me) * 0.5 + presence(me) * 0.5);
    return [
      mv('between', 'Get between them', `${word(p)}. It takes nerve, and it helps to be somebody.`),
      mv('out', `Take ${first(a)} out for some air`, `${He(a)} started it. It'll take a while, and you'll miss something.`),
      mv('a', `Say ${first(a)} is right`, `${first(b)} is standing there.`), mv('b', `Say ${first(b)} is right`, `${first(a)} is standing there.`),
      mv('let', 'Stay where you are', whose(w, r, me)),
    ];
  },
  run: (c, me, r, q, key) => {
    const { w, rng } = c, a = P(w, q.who), b = P(w, q.other), host = hostOf(w, r);
    if (!isAlive(a) || !isAlive(b)) return;
    const fight = () => {
      scuffle(c, a, b, false);
      tell(r, rng.pick([
        `It took four waiters and ${cleric(host)}. ${host && !r.mine ? `${first(host)} stood with ${his(host)} hands at ${his(host)} sides and watched the cake go.` : 'You watched the good glasses go.'}`,
        `It was over in the time it takes to say so. ${first(b)} had a tooth in ${his(b)} hand and was looking for somewhere to put it. ${first(a)} had somebody's hat.`,
      ].map((s) => (r.kind === 'wake' ? s.replace('watched the cake go', shiva(w, r) ? 'watched the platters go' : 'watched a stand of lilies go') : s))));
      if (host) for (const x of [a, b]) if (x.id !== host.id) remember(w, host.id, x.id, { kind: 'slight', act: 'spoilt_the_day', w: 6 });
    };
    if (key === 'between') {
      if (rng.chance(chance(nerve(me) * 0.5 + presence(me) * 0.5))) {
        tell(r, rng.pick([
          `You put a hand flat on each of them and said something about the price of the plates. It wasn't funny, but it was somebody's turn to laugh, and they did.`,
          `You walked through the middle of it with a tray. Nobody can hit anybody over a tray of pastry. By the time you'd found somewhere to put it down they'd both sat.`,
          `“Not in front of the old lady,” you said. There were four old ladies, and all of them looked up. ${first(a)} went first.`,
        ]));
        for (const x of [a, b]) remember(w, x.id, me.id, { kind: 'esteem', act: 'stood_between', w: 6 });
        if (host && !r.mine) { remember(w, host.id, me.id, { kind: 'debt', act: 'kept_the_peace', w: 8 }); take(r, `${first(host)} saw who stopped it.`); }
        ease(w, a, b, 0.9); me.standing = lim(me.standing + 1);
      } else {
        me.health = Math.max(5, me.health - rng.int(2, 6));
        fight();
        tell(r, `You had got there as the elbow did. ${first(a)} says it was meant for ${first(b)}. ${first(b)} says ${he(b)}'s sorry about your lip.`);
        for (const x of [a, b]) remember(w, x.id, me.id, { kind: 'esteem', act: 'stood_between', w: 3 });
      }
    } else if (key === 'out') {
      r.left--; r.time[a.id] = (r.time[a.id] ?? 0) + 1;
      tell(r, rng.pick([
        `You got ${first(a)} as far as ${ROOMS[r.kind].aside}. ${He(a)} kicked a crate, and hurt ${his(a)} foot, and after that it was only a conversation.`,
        `${first(a)} said everything to you that ${he(a)} had been going to say to ${first(b)}. It was good. It was wasted on you. By the end ${he(a)} was doing ${first(b)}'s voice.`,
      ]));
      remember(w, a.id, me.id, { kind: 'bond', act: 'heard_me_out', w: 8 }); ease(w, a, b, 0.94);
      if (host && !r.mine) remember(w, host.id, me.id, { kind: 'esteem', act: 'kept_the_peace', w: 5 });
    } else if (key === 'a' || key === 'b') {
      const x = key === 'a' ? a : b, y = key === 'a' ? b : a;
      tell(r, turns(c, 'sided', [`You said it so that it carried. ${first(x)} stood up straighter. ${first(y)} looked at you, and then looked at you again.`, `“${first(x)}'s right,” you said. You hadn't thought about it. You saw it land on ${first(y)}, and you saw ${him(y)} put it somewhere safe.`]));
      remember(w, x.id, me.id, { kind: 'bond', act: 'took_my_side', w: 9, victim: y.id });
      remember(w, y.id, me.id, { kind: 'slight', act: 'took_other_side', w: 9, victim: x.id });
      take(r, `You took ${first(x)}'s side against ${nm(y)}, with people listening.`);
      if (rng.chance(0.35)) fight(); else tell(r, `With two against one it wasn't worth a clean shirt. ${first(y)} went and stood by the window.`);
    } else if (rng.chance(0.55)) fight();
    else tell(r, turns(c, 'cooled', [
      `Somebody's grandmother got up and hit ${first(a)} with her handbag. That was the end of it. Everybody agreed afterwards that there must have been an iron in the bag.`,
      r.kind === 'wedding' && `The cake came in. You can't hit anybody while a cake is going past. When it had gone they were on different sides of the room, and neither of them would say who'd moved.`,
      r.kind === 'wake' && `They'd forgotten how loud they were doing it. The prayers had stopped, and everybody was listening. They both sat down, a long way apart, and looked at the floor.`,
      `The lights went, all of them, for about as long as it takes to say so. When they came on again there were two people standing between ${first(a)} and ${first(b)}, and nobody felt like starting from the beginning.`,
    ]));
  },
};

const grudge: BeatDef = {
  k: 'grudge',
  weight: (w, me, r) => { const x = there(w, r).find((q) => hatred(w, q.id, me.id) >= 16 && sore(w, q, me)); return x ? 1.3 + Number(has(x, 'drinker')) + Number(has(x, 'hotblooded')) * 0.6 : 0; },
  open: (c, me, r) => {
    const { w, rng } = c, x = there(w, r).filter((q) => sore(w, q, me)).sort((a, b) => hatred(w, b.id, me.id) - hatred(w, a.id, me.id))[0], m = x && sore(w, x, me);
    if (!x || !m) return;
    put(r, x.id, r.spot);
    tell(r, rng.pick([
      `${nm(x)} had got to the end of a bottle and the beginning of a speech. ${He(x)} was pointing at you with a fork.`,
      `“Ask ${me.sex === 'm' ? 'him' : 'her'},” ${nm(x)} said, to a table of people who had been talking about something else. “Go on. ${me.sex === 'm' ? 'He' : 'She'}'s right there.”`,
      `${nm(x)} got up on a chair. The chair wasn't sure about it. ${He(x)} said your name, and waited until ${he(x)} had everybody.`,
    ]) + ` ${memoryLine(w, x, m, false)}`);
    return { who: x.id, ref: m.id };
  },
  answers: (w, me, _r, q) => { const x = P(w, q.who)!; return [
    mv('laugh', `Lift your glass to ${him(x)}`, `${word(chance(presence(me)))}. It takes some presence to be laughed with.`),
    mv('back', `Answer ${him(x)}`, `${word(chance(wits(me, x)))}. A quick tongue, and people will repeat it.`),
    mv('door', `Have ${him(x)} walked out`, 'Everybody will see that you could.', above(me, x) ? `Nobody is going to walk ${nm(x)} out.` : undefined),
    mv('hear', `Let ${him(x)} finish`, 'All of it, standing up.'),
  ]; },
  run: (c, me, r, q, key) => {
    const { w, rng } = c, x = P(w, q.who), m = x && getRel(w, x.id, me.id)?.mems.find((y) => y.id === q.ref);
    if (!isAlive(x)) return;
    if (key === 'laugh') {
      if (rng.chance(chance(presence(me)))) { tell(r, turns(c, 'laugh+', [`You drank to ${him(x)}. It's hard work, shouting at somebody who's drinking your health. After a minute ${he(x)} sat down and asked where the bread had gone.`, `“It's all true,” you told the table, “and you should hear the parts ${he(x)}'s leaving out.” Somebody pulled out a chair for ${him(x)}. ${He(x)} looked at the chair, and got into it.`])); ease(w, x, me, 0.88); others(c, me, r, 'laughed_it_off', 4, 3, [x.id]); }
      else { tell(r, turns(c, 'laugh-', [`You laughed. Nobody else did. You could hear the ice.`, `You lifted your glass to ${him(x)}. ${He(x)} lifted ${his(x)} own, and poured it out on the floor, slowly, and put it down empty in front of you.`])); me.standing = lim(me.standing - 1); }
    } else if (key === 'back') {
      remember(w, x.id, me.id, { kind: 'slight', act: 'quick_tongue', w: 7 });
      if (rng.chance(chance(wits(me, x)))) { tell(r, rng.pick([`You said one thing, quite quietly, about ${his(x)} mother-in-law and a rowing boat, and the table had gone before ${he(x)}'d worked it out.`, `“Sit down,” you said, “you're blocking the soup.” It'll be all over the ward by Monday. ${He(x)} sat.`])); me.standing = lim(me.standing + 1); others(c, me, r, 'repeated_it', 4, 3, [x.id]); take(r, `They'll be repeating what you said to ${first(x)}.`); }
      else tell(r, turns(c, 'back-', [`It was a good answer. It would've been better if you hadn't had to say it twice.`, `You said the sort of thing that comes out well in the car. ${He(x)} let it lie there, and so did everybody.`]));
    } else if (key === 'door') {
      goesOut(r, x.id);
      tell(r, turns(c, 'thrown', [`Two of the cousins took an elbow each. ${first(x)}'s feet were still making the argument when they got to the stairs.`, `You only had to look at the door. They had ${him(x)} through it in the middle of a word. The hat went after ${him(x)}. Whoever threw it threw it quite gently.`]));
      remember(w, x.id, me.id, { kind: 'slight', act: 'had_walked_out', w: 11 });
      const h = hostOf(w, r);
      if (h && h.id !== x.id) remember(w, h.id, me.id, { kind: 'esteem', act: 'kept_the_peace', w: 5 });
    } else {
      tell(r, turns(c, 'hadit', [`You let ${him(x)} say all of it. When ${he(x)}'d finished there wasn't a sound but the fan. ${He(x)} sat down first. Then somebody passed you the salt. It was kind of them. You hadn't got any food.`, `You stood there and had it, and it was mostly right. By the end ${he(x)} was crying, and furious about it. You gave ${him(x)} your handkerchief. ${He(x)} took it, and that made it worse.`]));
      if (m) { m.w *= 0.72; const rel = getRel(w, x.id, me.id); if (rel) recompute(rel); }
      me.rep.honour = lim(me.rep.honour + 1, -100, 100); take(r, `${first(x)} has said it now, and you stood there. It weighs less than it did.`);
    }
  },
};
const goesOut = (r: Room, id: number) => { const g = r.guests.find((q) => q.id === id); if (g) g.gone = true; };

const called: BeatDef = {
  k: 'called',
  weight: (w, me, r) => { const x = caller(w, me, r); return x ? 1.1 + (x.want ? 0.3 : 0) : 0; },
  open: (c, me, r) => {
    const { w, rng } = c, x = caller(w, me, r);
    if (!x) return;
    void rng;
    tell(r, turns(c, 'called', [
      `A drink came that you hadn't asked for. “With ${nm(x)}'s compliments,” said the waiter, “and would you bring it over.”`,
      `A boy in a borrowed jacket had been sent to find you. ${nm(x)} would like a minute, if you had one. He'd been told to say “if you had one.”`,
      `${nm(x)} looked at you across the room, and then at the door, and got up. ${He(x)} didn't look back to see if you were coming.`,
      `Somebody touched your arm. “When you've finished your drink,” they said. ${nm(x)} was sitting by ${x.sex === 'm' ? 'himself' : 'herself'} with an empty chair pulled out.`,
    ]));
    return { who: x.id };
  },
  answers: (w, _me, _r, q) => { const x = P(w, q.who)!; return [mv('go', `Go to ${him(x)}`, `${He(x)} has something to say, and nobody else will hear it.`), mv('later', `Send word that you'll be there in a minute`, 'And finish the drink.')]; },
  run: (c, me, r, q, key) => {
    const { w, rng } = c, x = P(w, q.who);
    if (!isAlive(x)) return;
    if (key === 'go') { r.time[x.id] = (r.time[x.id] ?? 0) + 1; r.left--; if (openTalk(c, x.id, { place: 'aside', free: true, came: true })) tell(r, `By the time you had got there somebody else was in the chair.`); else r.talking = x.id; return; }
    const minds = has(x, 'proud') || has(x, 'hotblooded') || rng.chance(0.4);
    tell(r, minds ? turns(c, 'waited', [`You took your time over it. When you looked up the chair was empty and had been pushed in.`, `By the time you'd finished it ${nm(x)} was talking to somebody else. ${He(x)} held up one finger to you, and didn't put it down for some while.`]) : `The boy came back. He said that ${nm(x)} said that you should enjoy the drink.`);
    if (minds) { remember(w, x.id, me.id, { kind: 'slight', act: 'finished_the_drink', w: 6 }); take(r, `You kept ${nm(x)} waiting.`); }
  },
};
function caller(w: World, me: Person, r: Room): Person | undefined {
  return there(w, r).filter((x) => above(me, x) && (x.rank === 'boss' || x.id === me.capo) && !r.time[x.id] && hatred(w, x.id, me.id) < 40).sort((a, b) => rankValue(b.rank) - rankValue(a.rank))[0];
}

const numbers: BeatDef = {
  k: 'numbers', kinds: ['wedding', 'wake', 'table', 'party'],
  weight: (w, me) => (me.outfitId !== null && yearOf(w.day) >= 1926 ? 0.7 + (me.heat ?? 0) * 0.012 : 0),
  open: (c, _me, r) => {
    const y = yearOf(c.w.day);
    const more = y < 1947 ? `Two men were sitting in a Ford across the road with the windows down and a newspaper each. One of the newspapers was upside down.`
      : y < 1972 ? `There were men on the roof of the laundry who weren't mending it. Every time the door opened one of them bent down behind the chimney, and something clicked.`
        : y < 2010 ? `A man with a hot-dog cart had set up on the corner, where there isn't any trade, and he had no mustard. One of the children had reported it.`
          : `Something small was hanging in the air over the car park, about as high as a church, and humming. One of the children waved at it. It came down a little to look at him.`;
    tell(r, turns(c, 'numbers', [more, y < 1947 ? `There was a man across the street writing down the numbers of the cars. He had a flat hat and a cold, and he'd been at it since noon.`
      : y < 1972 ? `There was a florist's van over the road that hadn't sold a flower all day. When the sun came round you could see the lens.`
        : y < 2000 ? `The telephone company had been up the same pole since people started arriving. One of them was waving away a wasp with a camera.`
          : `There was a grey car with two people in it who had been having the same argument for three hours, without either of them opening their mouth.`]));
    return {};
  },
  answers: () => [mv('food', 'Send them out a plate', 'With compliments.'), mv('kitchen', 'Arrange to go home by the kitchen', 'They can\'t write down what they don\'t see.'), mv('wave', 'Stand on the step and give them your good side', 'The men will like it. So will the file.')],
  run: (c, me, r, _q, key) => {
    const { w, rng } = c;
    const s = desks(w).find((q) => q.hoods.includes(me.hood)), h = P(w, s?.holder);
    if (key === 'food') {
      tell(r, `You sent the youngest waiter over with two plates and a bottle. He came back with the plates. ${rng.chance(0.5) ? `They'd kept the bottle, and one of them had asked whose veal it was.` : `One of them had said thank you, he said, and the other had written that down.`}`);
      if (isAlive(h)) { remember(w, h.id, me.id, { kind: 'esteem', act: 'sent_out_a_plate', w: 6, stack: 400 }); take(r, `Captain ${h.last}'s men ate well.`); }
    } else if (key === 'kitchen') { r.used.push('kitchen'); addHeat(me, -2); tell(r, `That settled how you'd be going home: past the ovens, over the crates, in your good shoes. The cook said everybody did it.`); }
    else { addHeat(me, 4); others(c, me, r, 'posed_for_them', 4, 3); me.standing = lim(me.standing + 1); tell(r, `You stood out on the step with your hat pushed back and let them have the left side. Behind you on the stairs they were laughing. Somebody asked you to do the right.`); }
  },
};

/** The head of another family, or a man the host cannot abide, who was not asked and might come all the same. */
function stranger(w: World, r: Room): Person | undefined {
  const h = hostOf(w, r), o = h ? outfitFor(w, h) : undefined;
  if (!h || r.mine) return undefined;
  const xs: { x: Person; n: number }[] = [];
  if (o) for (const z of Object.values(w.outfits)) { const b = P(w, z.boss); if (z !== o && !z.dissolved && canCome(w, b) && !isThere(r, b.id) && ((o.grudges?.[z.id] ?? 0) >= 12 || (z.grudges?.[o.id] ?? 0) >= 12)) xs.push({ x: b, n: 20 + (o.grudges?.[z.id] ?? 0) }); }
  for (const q of Object.values(w.people)) if (q.tier === 'full' && q.died === undefined && q.standing >= 22 && !isThere(r, q.id) && q.id !== w.player.charId && q.houseId !== h.houseId && hatred(w, h.id, q.id) >= 22 && canCome(w, q)) xs.push({ x: q, n: hatred(w, h.id, q.id) });
  return xs.sort((a, b) => b.n - a.n || a.x.id - b.x.id)[0]?.x;
}
const uninvited: BeatDef = {
  k: 'uninvited', kinds: ['wedding', 'wake', 'table'],
  weight: (w, _me, r) => (r.turn >= 2 && stranger(w, r) ? 1.5 : 0),
  open: (c, _me, r) => {
    const { w, rng } = c, x = stranger(w, r), h = hostOf(w, r);
    if (!x || !h) return;
    const of = x.outfitId !== null && x.outfitId !== h.outfitId ? `, of ${w.outfits[x.outfitId]?.name ?? 'another family'},` : '';
    put(r, x.id, ROOMS[r.kind].door);
    tell(r, `${rng.pick(['The talk went out of the room from the door inwards.', 'First the people by the door stopped, and then the people who had been listening to them.'])} ${nm(x)}${of} was standing there in a dark coat, ${shiva(w, r) ? 'with a platter that had taken two men to carry' : r.kind === 'wake' ? 'with a wreath that had taken two men to carry' : 'with a box under one arm, done up in silver paper'}. Nobody had asked ${him(x)}. ${first(h)} had seen.`);
    return { who: x.id };
  },
  answers: (w, me, r, q) => { const x = P(w, q.who)!, h = hostOf(w, r); return [
    mv('walk', `Walk ${him(x)} in yourself`, `Down the whole length of the room, with ${h ? first(h) : 'everybody'} watching.`),
    mv('turn', `Meet ${him(x)} at the door, and say not today`, `${word(chance(nerve(me)))}. Somebody has to, and ${h ? first(h) : 'nobody'} would sooner it wasn't ${h ? him(h) : 'them'}.`),
    mv('watch', `See what ${h ? first(h) : 'they'} will do`),
  ]; },
  run: (c, me, r, q, key) => {
    const { w, rng } = c, x = P(w, q.who), h = hostOf(w, r);
    if (!isAlive(x) || !h) return;
    const o = outfitFor(w, h), z = outfitFor(w, x), soft = has(h, 'forgiving') || has(h, 'merciful') || has(h, 'devout') || has(h, 'oldschool') || r.kind === 'wake';
    const thaw = (k: number) => { ease(w, h, x, k); if (o && z && o !== z) { if (o.grudges?.[z.id]) o.grudges[z.id] *= k; if (z.grudges?.[o.id]) z.grudges[o.id] *= k; } };
    if (key === 'walk') {
      thaw(0.8);
      tell(r, `You went the length of the room beside ${him(x)}, and nobody spoke, and a chair was moved to let you by. ${shiva(w, r) ? `${first(x)} sat down on the floor by the low chairs, in a very good suit. It was a long time before anybody spoke. Then ${he(x)} put out a hand to ${first(h)}, and ${first(h)} looked at it, and took it.` : r.kind === 'wake' ? `${first(x)} knelt. When ${he(x)} got up ${he(x)} put out a hand to ${first(h)}, and ${first(h)} looked at it, and took it.` : `${first(x)} put the box down in front of ${first(h)} and said something about a long time. ${first(h)} told somebody to bring a chair.`}`);
      remember(w, x.id, me.id, { kind: 'debt', act: 'walked_me_in', w: 12 });
      remember(w, h.id, me.id, soft ? { kind: 'esteem', act: 'walked_him_in', w: 7 } : { kind: 'slight', act: 'walked_him_in', w: 8 });
      take(r, `${nm(x)} won't forget who walked ${him(x)} in.${soft ? '' : ` Neither will ${first(h)}.`}`);
    } else if (key === 'turn') {
      const ok = rng.chance(chance(nerve(me)));
      remember(w, x.id, me.id, { kind: 'slight', act: 'said_not_today', w: 9 });
      if (ok) { goesOut(r, x.id); tell(r, `“Not today,” you said. ${first(x)} looked over your shoulder for as long as it takes to count a room, and gave you the ${shiva(w, r) ? 'platter' : r.kind === 'wake' ? 'flowers' : 'box'} to hold, and went.`); remember(w, h.id, me.id, { kind: 'debt', act: 'went_to_the_door', w: 9 }); me.standing = lim(me.standing + 1); take(r, `${first(h)} saw who went to the door.`); }
      else { tell(r, `You said it. ${first(x)} went round you, like a man going round a puddle, and up the room on ${his(x)} own.`); me.standing = lim(me.standing - 1); remember(w, h.id, me.id, { kind: 'esteem', act: 'went_to_the_door', w: 4 }); }
    } else if (soft) { thaw(0.86); tell(r, turns(c, 'let in', [`${first(h)} went to ${him(x)}. It took a long time to cross that floor. Neither of them said anything, and then ${first(h)} took ${his(x)} coat.`, `${first(h)} looked at ${him(x)} for as long as it takes to boil an egg. “You're letting the cold in,” ${he(h)} said. ${first(x)} shut the door behind ${him(x)}, and was on this side of it when it shut.`])); }
    else { goesOut(r, x.id); tell(r, turns(c, 'kept out', [`${first(h)} turned ${his(h)} chair round to face the wall. ${first(x)} put down what ${he(x)} was carrying, very gently, and left it there. Nobody has gone near it.`, `“I don't see anybody,” said ${first(h)}, into all that quiet. “Does anybody see anybody?” ${first(x)} waited for about as long as you'd wait for a trolley. Then the door was shut, and there was nobody at it.`])); }
  },
};

const door: BeatDef = {
  k: 'door',
  weight: (w, me, r) => (there(w, r).some((x) => x.secrets.some((s) => s.kind === 'affair' && !s.knownBy.includes(me.id) && s.about !== me.id && canCome(w, P(w, s.about)))) ? 1.5 : 0),
  open: (c, me, r) => {
    const { w } = c;
    for (const x of there(w, r)) {
      const s = x.secrets.find((q) => q.kind === 'affair' && !q.knownBy.includes(me.id) && q.about !== me.id && canCome(w, P(w, q.about)));
      const y = P(w, s?.about);
      if (!s || !isAlive(y)) continue;
      put(r, y.id, r.guests.find((g) => g.id === x.id)!.spot);
      learnSecret(w, s);
      tell(r, turns(c, 'door', [
        `You'd gone down for ice. The light in the cellar was off, and then it was on, and ${nm(x)} was doing up a button that wasn't ${his(x)} own. ${nm(y)} was looking hard at the ice.`,
        `You went to get your cigarettes and opened the wrong door. ${nm(x)} was in among the coats with ${nm(y)}, and neither of them was looking for a hat.`,
        `The door to the linen room was open the width of a hand. ${nm(x)} was in there with ${nm(y)}, sitting on the tablecloths. They weren't doing anything. They were just holding on, and it was worse than if they had been.`,
      ]));
      take(r, `${nm(x)} and ${nm(y)}. You weren't meant to know.`);
      return { who: x.id, other: y.id, ref: s.id };
    }
  },
  answers: (w, _me, _r, q) => { const x = P(w, q.who)!; return [mv('shut', 'Shut the door again', 'Nobody will know you know.'), mv('cough', 'Cough, and wait', 'They will know, and they will know you were decent about it.'), mv('evening', `Say good evening to ${first(x)}`, 'A name is a small thing to say.')]; },
  run: (c, me, r, q, key) => {
    const { w } = c, x = P(w, q.who), y = P(w, q.other);
    if (!isAlive(x) || !isAlive(y)) return;
    if (key === 'shut') tell(r, `You shut it. You stood in the passage and counted the bottles on a shelf, and there were nineteen.`);
    else if (key === 'cough') { tell(r, `They came out one at a time, with a decent interval. ${first(x)} asked if you had a light, and couldn't get the thing to meet the flame.`); for (const z of [x, y]) { remember(w, z.id, me.id, { kind: 'debt', act: 'kept_my_secret', w: 7 }); remember(w, z.id, me.id, { kind: 'dread', act: 'kept_my_secret', w: 4 }); } }
    else { tell(r, `“Evening, ${first(x)},” you said. ${He(x)} went the colour of the tablecloths.`); for (const z of [x, y]) { remember(w, z.id, me.id, { kind: 'dread', act: 'said_good_evening', w: 12 }); remember(w, z.id, me.id, { kind: 'slight', act: 'said_good_evening', w: 6 }); } }
  },
};

const killing = (w: World, r: Room) => (r.kind === 'wake' ? w.deeds.find((d) => d.act === 'murder' && d.target === r.about[0]) : undefined);
const widow: BeatDef = {
  k: 'widow', kinds: ['wake'],
  weight: (w, me, r) => { const d = killing(w, r), h = hostOf(w, r); return d && h && h.id !== me.id && !d.public ? 3.4 : 0; },
  open: (c, me, r) => {
    const { w, rng } = c, d = killing(w, r), h = hostOf(w, r), dead = P(w, r.about[0]);
    if (!d || !h || !dead) return;
    void rng;
    tell(r, d.actor === me.id
      ? turns(c, 'widow!', [`${nm(h)} had kept you a chair in the front row. “${dead.sex === 'm' ? 'He' : 'She'} liked you,” ${he(h)} said. “${dead.sex === 'm' ? 'He' : 'She'} didn't like people.” You looked where you were supposed to look. ${He(h)} took hold of your arm. “You'd tell me,” ${he(h)} said. “If you knew.”`, `${nm(h)} took both your hands in ${theirs(h)}. They were very cold. ${He(h)} said you had always been straight with ${first(dead)}. ${He(h)} said that ${he(h)} was glad it was you standing there. “If you hear who it was,” ${he(h)} said.`])
      : turns(c, 'widow', [`“They'll none of them tell me,” said ${nm(h)}. ${He(h)} was looking straight ahead of ${him(h)}, and nodding to people as they went by. “They all say how sorry they are, and then they look at each other. You tell me. Who was it?”`, `${nm(h)} had you by the sleeve before you had got your arm out of it. “You hear things,” ${he(h)} said. “Tell me who.”`, `${nm(h)} hadn't cried all evening, and people had remarked on it. ${He(h)} sat down next to you and looked at the ${shiva(w, r) ? 'empty chair' : 'box'}. “Somebody in this room knows,” ${he(h)} said. “Is it you?”`]));
    return { who: h.id, ref: d.id };
  },
  answers: (w, me, r, q) => {
    const d = w.deeds.find((y) => y.id === q.ref), h = P(w, q.who)!, b = d?.known[me.id], out: { key: string; label: string; hint?: string }[] = [];
    if (d) {
      const t = P(w, b);
      if (isAlive(t) && t.id !== me.id) out.push({ key: String(t.id), label: nm(t), hint: 'It is what you believe.' });
      for (const y of [...there(w, r), ...(w.deeds.length ? [P(w, d.actor)] : [])].filter((y): y is Person => isAlive(y) && y.id !== me.id && y.id !== t?.id && y.id !== h.id && y.houseId !== h.houseId && hatred(w, h.id, y.id) + hatred(w, me.id, y.id) >= 10).slice(0, 3)) if (!(d.actor === y.id && b === undefined)) out.push({ key: String(y.id), label: nm(y), hint: 'You have no reason to think so.' });
    }
    return [
      ...(out.length ? [mv('name', `Give ${him(h)} a name`, 'It will be believed or it won\'t, and it can\'t be taken back.', undefined, out)] : []),
      mv('find', 'Say you will find out', h.want?.kind === 'blood' && roadTo(w, me, h)?.days ? `It is your word, and ${he(h)} will hold you to it.` : `${He(h)} will remember that you said it.`),
      mv('dont', `Tell ${him(h)} it is better not to ask`),
    ];
  },
  run: (c, me, r, q, key, sub) => {
    const { w, rng } = c, h = P(w, q.who), d = w.deeds.find((y) => y.id === q.ref);
    if (!isAlive(h) || !d) return;
    if (key === 'name') {
      const t = P(w, Number(sub));
      if (!isAlive(t)) return;
      const lie = d.known[me.id] !== t.id, ok = rng.chance(beliefOdds(w, me, h, t, lie));
      if (ok) { if (d.known[h.id] === undefined) learn(c, d, h, t.id); else rethink(c, d, h, t.id); tell(r, `${first(h)} nodded, the way you'd nod to somebody who had told you the time of a train. ${He(h)} didn't write it down.`); remember(w, h.id, me.id, { kind: 'debt', act: 'told_who', w: 11, victim: d.target }); take(r, `${first(h)} believes that it was ${nm(t)}.`); }
      else { tell(r, `${first(h)} looked at you for some time. “No,” ${he(h)} said. “It wasn't. And I wonder why you'd say it.”`); remember(w, h.id, me.id, { kind: 'slight', act: 'gave_a_wrong_name', w: 8 }); take(r, `${first(h)} didn't believe you.`); }
      if (lie) me.rep.honour = lim(me.rep.honour - 2, -100, 100);
    } else if (key === 'find') {
      // it is only his word when it is something he could do
      const days = h.want?.kind === 'blood' && !wordOn(w, me.id, 'want', { to: h.id }) ? roadTo(w, me, h)?.days : undefined;
      if (days) { promiseWant(c, me, h, days); take(r, `You gave ${first(h)} your word that you would see to it.`); }
      remember(w, h.id, me.id, { kind: 'bond', act: 'would_find_out', w: 9 });
      tell(r, d.actor === me.id ? `“I'll find out,” you said. ${first(h)} put ${his(h)} head on your shoulder. You could see the ${shiva(w, r) ? 'candle' : 'box'} over the top of it.` : `“I'll find out,” you said. ${first(h)} looked to see if it was only something to say. Then ${he(h)} let go of your sleeve and smoothed it flat.`);
    } else { tell(r, `“That's what everybody says,” said ${first(h)}. ${He(h)} went and ${shiva(w, r) ? 'straightened the cloth on the mirror' : 'moved the flowers from one side to the other'}.`); remember(w, h.id, me.id, { kind: 'slight', act: 'said_not_to_ask', w: 4 }); }
  },
};

/** What there is to say about the dead, when it is true of them. */
const PRAISE: [string, (d: Person) => string][] = [
  ['generous', (d) => `You said that one winter ${he(d)} had bought a coat for every child on the stair, and had told each of them that it was from somebody else. A woman in the fourth row put her hand up to her collar.`],
  ['familyman', (d) => `You said that whatever ${he(d)} was in the middle of, and whoever ${he(d)} was in the middle of it with, ${he(d)} stopped at six o'clock and went home to eat. One of the children sat up straight.`],
  ['proud', (d) => `You said that ${he(d)} had worn the same grey hat for eleven years, because a man had once told ${him(d)} that it was a good hat. It was on the hook by the door. People looked at it.`],
  ['honest', (d) => `You said that ${he(d)} had told you once exactly what was wrong with you, on a Tuesday, in front of people, and that you'd gone home and fixed most of it.`],
  ['ruthless', (d) => `You said that ${he(d)} was hard, and that you had crossed the road from ${him(d)} more than once, and that you'd never seen ${him(d)} do it to anybody smaller. It was nearly true. They were grateful for it.`],
  ['oldschool', (d) => `You said that ${he(d)} never got up from a table without going in to thank whoever had cooked. There was some looking at shoes among the younger men.`],
  ['devout', (d) => `You said that ${he(d)} had gone to pray every morning before it was light, and had never once told anybody else that they ought to.`],
  ['patient', (d) => `You said you'd seen ${him(d)} wait four hours in a car for somebody who wasn't coming, and then wait one more, in case. Somebody at the back made a noise. He'd been the one who hadn't come.`],
  ['veteran', (d) => `You said where ${he(d)} had been in the war, because ${he(d)} never had. The family hadn't known the name of the town. ${He(d)} had told you once, in a car, at a red light.`],
];
/** True: only where he is lying in the room. */
const LAUGHS: [string, (d: Person) => string, boolean?][] = [
  ['gambler', (d) => `You said that ${he(d)} had borrowed ten dollars off you for a certainty, and that you'd been watching ${him(d)} all evening in case ${he(d)} sat up and asked for ten more. They howled. Two men behind you began working out what ${he(d)} had owed them.`, true],
  ['drinker', (d) => `You said that ${he(d)} had been thrown out of every bar on the avenue, and asked back into all of them. You could see heads nodding along the rows, one from each bar.`],
  ['paranoid', (d) => `You said that ${he(d)} always took the chair that faced the door. Everybody looked at how the box was lying. It faced the door. It went round the room a row at a time.`, true],
  ['greedy', (d) => `You said that ${he(d)} could have told you what everything in that room had cost. “${He(d)}'d tell you now,” you said, “if you'd let ${him(d)} up.”`, true],
  ['hotblooded', (d) => `You said that ${he(d)} had once put a chair through a window on your account, over something you'd already forgotten. There was a good deal of laughing. Some of them had been sitting by the window.`],
];
/** The player stands up and says something. Used by the beat, and by the move of his own accord. */
export function speak(c: Ctx, me: Person, r: Room, tone: string) {
  const { w, rng } = c, h = hostOf(w, r), dead = r.kind === 'wake' ? P(w, r.about[0]) : undefined;
  r.used.push('words');
  const p = chance(presence(me) + (tone === 'short' ? 0.18 : tone === 'joke' ? -0.06 : 0) + (tone === 'joke' && r.kind === 'wake' ? -0.1 : 0)), ok = rng.chance(p);
  if (ok) {
    const H = h && !r.mine ? first(h) : cleric(h);
    tell(r, dead
      ? tone === 'joke' ? turns(c, 'eulogy joke', [...LAUGHS.map(([t, f, box]) => has(dead, t) && !(box && shiva(w, r)) && f(dead)),
        `You told them about ${first(dead)} and the horse. There was a terrible silence, and then from the front row somebody began to laugh, and it was ${h ? first(h) : 'the family'}, and then it was everybody, and people were holding on to the chairs.`,
        `You did ${first(dead)} trying to get a refund on a hat. You'd forgotten how well you did ${him(dead)}. For about a minute ${he(dead)} was in the room and upright, and then you sat down, and ${he(dead)} wasn't.`])
        : tone === 'short' ? turns(c, 'eulogy short', [
          `“${first(dead)} never owed anybody a dollar on a Friday,” you said, “and ${he(dead)} never let you forget it if you did.” You sat down. A man at the back said, “That's right.”`,
          `“${first(dead)} would've been out of here an hour ago,” you said. There was a laugh, and then a good deal of blowing of noses.`,
          `You said ${his(dead)} name, and that you didn't expect to meet another one. Then you sat down, and the chair creaked, and that was the only noise there was.`])
          : turns(c, 'eulogy', [...PRAISE.map(([t, f]) => has(dead, t) && f(dead)),
            `You said what ${he(dead)} was like at the end of a night, when the place was shut and ${he(dead)} was putting the chairs up. Nobody had known that you knew that. The pen on its string had stopped swinging.`,
            `You told them the last thing ${he(dead)} ever said to you. It was only about the price of fish. You got as far as the fish.`])
      : tone === 'joke' ? turns(c, 'toast joke', [
        `You did ${H}. You did the walk, and you did the voice, and you did the business with the spectacles. ${cap(H)} had to be hit on the back.`,
        r.kind === 'wedding' && `You told them what the groom had asked you out on the steps. The groom put his head down on the table. The bride hit him with a napkin, and then she came round and hit you.`,
        `It was the one about the bishop's car. They knew it. They were ahead of you by the end, and shouting it.`,
        `You read out the bill for the food, line by line, in the voice of a judge. ${cap(H)} wept. The cook stood up and bowed at the fish.`])
        : tone === 'short' ? turns(c, 'toast short', [
          `You lifted your glass and said eleven words, and they were good ones, and you sat down before anybody had time to look at their watch.`,
          r.kind === 'wedding' && `“Be kind to each other,” you said, “and never lend money to her uncle.” It took the roof off. The uncle laughed as well, a little after everybody else.`,
          `You said that it was a good table, and that you'd sat at some bad ones. That was all. People hit the wood with their hands.`])
          : r.kind === 'wedding' ? turns(c, 'toast wedding', [
            `You talked about a kitchen with nothing in it and two people in the kitchen. You didn't know you were going to. When you looked up half the women were at their eyes with the good napkins.`,
            `You told them about a lamp your mother and father had, and who'd been let choose it. You'd only meant to say good luck. ${h && !r.mine ? `${first(h)} got up and came round the table and kissed you on the forehead.` : 'An old man you didn\'t know came round the table and kissed you on the forehead.'}`])
            : turns(c, 'toast', [
              `You thanked the cook by name, and the cook's mother, and then you said who wasn't there this year, and you got all of them.`,
              `You went round the table by the chairs, and said who'd been sitting in each of them the first year you came. There were other people in some of them now. They looked down at what they were sitting on.`]));
    others(c, me, r, 'spoke_for_us', tone === 'joke' ? 6 : 5, 5); me.standing = lim(me.standing + (tone === 'short' ? 1 : 2));
    if (h && h.id !== me.id) remember(w, h.id, me.id, { kind: 'bond', act: 'spoke_for_us', w: 9 });
    take(r, 'You said a few words, and they were the right ones.');
  } else {
    tell(r, tone === 'joke' ? turns(c, 'fell joke', [
      `It was the story about the goat. Half way through you remembered who had been in it, and that he was sitting by the window, and that he'd never known it was him.`,
      `You got to the end of it before you'd got to the middle. Somebody's uncle explained it to the table afterwards, and got the laugh.`,
      `There was a word in it. You heard it go out over the tables, and you watched it get to ${cleric(h)}, who was very good about it. The women weren't.`])
      : tone === 'short' ? turns(c, 'fell short', [
        `You got to the end of it very quickly and found that there wasn't one. Somebody said “hear, hear,” to be kind.`,
        `You said, “Well.” Then you said, “Well,” again. It was over before the people at the back had turned round.`])
        : turns(c, 'fell', [
          `It went on. You could hear it going on. A child asked if it was nearly finished, and was told to be quiet, and asked again.`,
          `You said too much. You could tell when, from how quietly they'd all begun to look after their bread.`,
          `Your voice went, half way, and it wasn't even at the sad part. You finished it in the passage, to a waiter.`]));
    me.standing = lim(me.standing - (tone === 'joke' ? 2 : 1));
    if (h && h.id !== me.id && tone === 'joke') remember(w, h.id, me.id, { kind: 'slight', act: 'wrong_words', w: 6 });
    take(r, 'You said a few words, and they were the wrong ones.');
  }
}
export const speeches = (me: Person, r: Room) => [
  mv('kind', r.kind === 'wake' ? 'Say what the dead were like' : 'Say something from the heart', `${word(chance(presence(me)))}.`),
  mv('joke', r.kind === 'wake' ? 'Tell the one about the horse' : 'Tell a story', `${word(chance(presence(me) - (r.kind === 'wake' ? 0.16 : 0.06)))}. More to win, and more to lose.`),
  mv('short', 'Keep it to a sentence', `${word(chance(presence(me) + 0.18))}.`),
];
const spoon: BeatDef = {
  k: 'spoon',
  weight: (w, me, r) => (!r.used.includes('words') && age(w, me) >= 18 && r.kind !== 'feast' && (me.standing >= 18 || r.mine || hostOf(w, r)?.houseId === me.houseId) ? 1.1 : 0),
  open: (c, _me, r) => { tell(r, r.kind === 'wake' ? `There was a gap after ${cleric(hostOf(c.w, r))} had finished. It got longer. Then one or two of them turned round in their chairs, and they were looking at you.` : turns(c, 'spoon', [(r.kind === 'wedding' || r.kind === 'party') && `The trumpet stopped. Somebody had got up and put a hand over the end of it. “Quiet for ${_me.first}!” he was shouting. You hadn't said anything about saying anything.`, r.kind === 'table' && `The plates had been cleared, and nobody was getting up. ${hostOf(c.w, r) && !r.mine ? first(hostOf(c.w, r)!) : 'Somebody'} tapped the table by your glass with one finger. “Go on, then,” ${hostOf(c.w, r) && !r.mine ? he(hostOf(c.w, r)!) : 'they'} said.`, `Somebody hit a glass with a spoon, and then they all did, and they were looking at you.`, `“Say something!” a woman shouted, and the table took it up, and somebody turned off the music so as to hear.`])); return {}; },
  answers: (_w, me, r) => [...speeches(me, r), mv('no', 'Shake your head, and sit down')],
  run: (c, me, r, _q, key) => {
    if (key !== 'no') { speak(c, me, r, key); return; }
    r.used.push('words');
    tell(r, turns(c, 'spoon-', [`You put up a hand and shook your head, and somebody else was already on his feet. He's still talking.`, `You said that you'd lost your voice. Somebody at the back said that it was the first good news all day, and that got the laugh yours would have got.`]));
  },
};

registerBeats([quarrel, grudge, called, numbers, uninvited, door, widow, spoon]);
