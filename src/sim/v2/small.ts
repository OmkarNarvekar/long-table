// The small game: a few friends, a block, a man who collects, a crate that belonged to somebody, and the people he was young
// with. It runs from the first minute until his outfit is one of the street outfits. Nights are in night.ts.
import { jail } from '../prison';
import { claimVenue } from '../street';
import { makePerson } from '../gen';
import { newHouseFor } from '../family';
import { director, type Cast } from '../director';
import { Caller, type Offer } from '../directors/caller';
import { Live } from '../cards/live';
import type { Stage } from '../cards/stage';
import { scuffle } from '../threads/rivalry';
import { age, bumpGen, remember } from '../world';
import { He, he, him, nm, his } from '../text';
import { ORDERS, TAG, WANTS, FEARS, SECRETS } from './data/friends';
import { HABITS } from './data/kinds';
import { onBooks } from './day/post';
import { fold, foundGang, nameIdeas, rename } from './gangs';
import type { Friend, SmallGame } from './types';
import type { Heritage } from '../types';
import { acts, anew, another, boss, cap, cred, era, free, has, heeds, isAlive, isInside, known, lean, leads, lim, me, members, mine, monthsSince, noise, offers, orgOf, orgs, P, pay, raise, skill, tell, v2, venuesOf, $, type Ctx, type Outfit, type Part, type Person, type World, type Z } from './kit';

export const gameOf = (w: World): SmallGame => (v2(w).small ??= { friends: [], next: w.day + 5, nights: 0, story: [], orders: {}, copLike: 0, nerve: 60, class1920: [], chances: 3, hot: 0, block: {} });
export const storyLine = (w: World, t: string) => { const s = gameOf(w).story; s.push({ d: w.day, t }); if (s.length > 60) s.shift(); };
export const sick = (p: Person) => p.health < 30;
const G = (z: Z) => gameOf(z.w);
const friendOf = (z: Z, t: number) => G(z).friends.find((f) => f.id === t);
/** Still a small life: nobody's soldier, and nothing bigger than a gang behind him. */
export const isSmall = (w: World) => { const o = mine(w); return !!v2(w).small && (!o || orgOf(w, o).tier >= 3); };

export function addFriend(c: Ctx, p: Person): Friend {
  const g = gameOf(c.w), used = new Set(g.friends.flatMap((f) => [f.want, f.fear, f.secret])), one = (xs: typeof WANTS) => { const left = xs.filter((x) => !used.has(x.key)); return c.rng.pick(left.length ? left : xs).key; };
  const f: Friend = { id: p.id, want: one(WANTS), fear: one(FEARS), secret: one(SECRETS), known: [] };
  g.friends.push(f);
  return f;
}
/** Everybody in a small gang that he leads is one of his few, whichever way he came in. */
function countIn(c: Ctx) {
  const { w } = c, o = mine(w), g = v2(w).small;
  if (!g || !o || !isSmall(w) || !leads(w, o)) return;
  const have = new Set([w.player.charId, ...g.friends.map((f) => f.id)]);
  for (const p of members(w, o)) if (!have.has(p.id)) addFriend(c, p);
}
/** A friend's line is written for a man. A woman has her own words. */
const HERS: Record<string, string> = { he: 'she', his: 'her', him: 'her', himself: 'herself' };
const said = (p: Person, line: string) => (p.sex === 'f' ? line.replace(/\b(he|his|him|himself)\b/gi, (m) => { const x = HERS[m.toLowerCase()]; return m[0] === m[0].toUpperCase() ? cap(x) : x; }) : line);
/** The night they went without him. */
export function helpOut(c: Ctx, men: Person[]): string {
  const { w, rng } = c, take = era(w, rng.int(20, 90)), ok = rng.chance(0.55), p = men[0], o = mine(w);
  if (ok) { if (o) o.cash += take; known(w, o, 1); return `They went without you. ${p.first} says that it was easy, and puts ${$(take)} in the box with a face like a cat's.`; }
  noise(w, o, 'jobs', 5); p.health = Math.max(35, p.health - 10);
  return `They went without you. ${p.first} says that it would have been all right if you had been there. ${He(p)} is saying it with a steak on ${his(p)} eye.`;
}

// ------------------------------------------------------------------ what he can press on his own street

/** Empty places a small gang could move into: on his own streets if there are any, and otherwise on the nearest streets that have one. */
const place = (z: Z) => {
  const here = z.w.hoods[z.me.hood], far = (h: number) => Math.hypot(z.w.hoods[h].x - here.x, z.w.hoods[h].y - here.y);
  const open = z.w.venues.filter((v) => v.owner === undefined && !['track', 'pier'].includes(v.kind)), own = open.filter((v) => v.hood === here.id);
  return own.length ? own.sort((a, b) => a.tier - b.tier) : open.sort((a, b) => far(a.hood) - far(b.hood) || a.tier - b.tier);
};
/** What a place costs: bigger ones cost more, and so do the ones on richer streets. A tier 1 hole on the Rookery is about $70 (in 1920 money), a tier 3 shop on Exchange Hill about $160. */
const rent = (z: Z, v: { tier: number; hood: number }) => era(z.w, 100 * (0.5 + 0.25 * v.tier) * (0.8 + 0.1 * z.w.hoods[v.hood].wealth));
const small = (z: Z) => (isSmall(z.w) ? undefined : '');
const own = (z: Z) => small(z) ?? (leads(z.w, z.o) ? undefined : '');
const EASE: Record<string, number> = { coat: 60, mother: 45, girl: 25, car: 90, boss: 0, out: 40, home: 35, respect: 0, brother: 30, horses: 0 };

acts('st', {
  walk: { label: 'Walk the block', hint: 'Back doors, late sleepers, roofs that join. Every one you learn makes your nights go better.', hours: 2, can: (z) => small(z) ?? ((G(z).block?.doors ?? 0) >= 5 ? 'You know it better than the rats do.' : undefined), run: (z) => { const b = (G(z).block ??= {}); b.doors = (b.doors ?? 0) + 1; return anew(z.c, 'v2:walk', ['The baker\'s cellar and the chandler\'s cellar are the same cellar.', 'You can go from the corner to the river without touching the ground, if you do not mind pigeons.', 'Mrs Oakes sleeps with her good ear down. The left side of her stair creaks and the right side doesn\'t.', 'There is a door behind the coal door. There is always a door behind the coal door.', 'The man at number nine goes to work at ten at night and leaves his key on a string.', 'You found out which dog is deaf.']); } },
  place: { label: 'Get a place of your own', hint: 'A back room, a cellar, half a shop. Somewhere to be found, and the first of the three things that make you a gang.', hours: 3, tip: 'The first of the three things that make you a gang: a room your crew can be found in. What it costs depends on how big it is and how well off the street is, and each price is on the list. Taking a place from somebody by leaning on him is free and can fail, and it also counts. You can only do this while your crew holds nowhere. It is not your home, and where you sleep does not change.', can: (z) => own(z) ?? (venuesOf(z.w, z.o!).length ? '' : !place(z).length ? 'There is nothing empty anywhere.' : undefined), subs: (z) => place(z).slice(0, 6).map((v) => ({ key: String(v.id), label: v.name, price: rent(z, v), hint: `${$(rent(z, v))}. ${v.hood === z.me.hood ? v.street : `${v.street}, in ${z.w.hoods[v.hood].name}. Nothing is empty on your own streets.`}` })), run: (z, _t, a) => {
    const v = z.w.venues.find((x) => x.id === Number(a))!; claimVenue(z.c, v, z.o!); v.manager = z.me.id; orgOf(z.w, z.o!).home = v.id; (G(z).gang ??= {}).place = true; known(z.w, z.o, 5, 2); noise(z.w, z.o, 'rackets', 3);
    storyLine(z.w, `You took ${v.name}.`); return `${cap(v.name)}, on ${v.street}. There is a stove, eleven chairs and a smell. By the evening somebody had already lost four dollars at the table and somebody else had hung up a picture of his grandmother.`; } },
  crew: { label: 'Make it a crew', hint: 'You and the ones who came with you. Give it a name, or let the street do that.', hours: 1, can: (z) => small(z) ?? (z.o ? '' : G(z).friends.filter((f) => isAlive(z.w.people[f.id]) && z.w.people[f.id].outfitId === null).length < 2 ? 'You need two people who would come if you called.' : undefined), run: (z) => {
    const men = G(z).friends.map((f) => z.w.people[f.id]).filter((p) => isAlive(p) && p.outfitId === null), o = foundGang(z.c, { hood: z.me.hood, tier: 4, boss: z.me, men, n: men.length + 1, cash: 10, places: 0 });
    orgOf(z.w, o).presence = 4; storyLine(z.w, `You and ${men.map((p) => p.first).join(', ')} started something.`); return `Nobody made a speech. ${men[0].first} said, "So what are we?", and somebody said ${o.name}, and somebody laughed. You can call it whatever you like.`; } },
  tin: { label: 'Your name on a tin', hint: 'Bring in one thing from home, choose its name, and sell it honestly. Small money now. It outlives everybody.', hours: 3, price: (z) => era(z.w, 200), can: (z) => (G(z).tin ? '' : small(z)), subs: () => [['oil', 'Olive oil'], ['tea', 'Tea'], ['fish', 'Salt fish'], ['tobacco', 'Tobacco'], ['biscuits', 'Biscuits'], ['coffee', 'Coffee']].map(([key, label]) => ({ key, label })), run: (z, _t, a) => { G(z).tin = { name: `${z.me.last}`, what: a, since: z.w.day, made: 0 }; storyLine(z.w, `The first case of ${a} with ${z.me.last} on the label.`); return `Forty tins with ${z.me.last} on the side, and a drawing of a lady who looks like nobody you know. The grocer took six. He put them at the front.`; } },
  step: { label: 'Sit on the step for an evening', hint: 'Do nothing, all together. It steadies everybody.', hours: 2, can: (z) => small(z) ?? (G(z).friends.length ? undefined : ''), run: (z) => { const g = G(z); g.nerve = lim(g.nerve + 9); for (const f of g.friends) if (isAlive(z.w.people[f.id])) remember(z.w, f.id, z.me.id, { kind: 'bond', act: 'friends', w: 2.5, stack: 200 }); return anew(z.c, 'v2:step', ['Somebody had a melon. Somebody told the one about the bishop. It got dark and nobody lit anything.', 'You argued for two hours about who would win, a bear or four policemen.', 'A girl went by, and four grown men looked at their boots.', 'Nobody had any money, and it was the best night of the month.', 'It rained. You all moved up one step.']); } },
});
acts('fr', {
  talk: { label: 'Walk home with {f}', hint: 'He talks more when nobody else is there. You may find out what he wants, or what he is afraid of.', hours: 1, can: (z, t) => { const f = friendOf(z, t); return !f ? '' : !free(z.w, z.w.people[t]) ? `${String(nm(z.w.people[t]))} is not about.` : f.known.length >= 3 ? 'You know him as well as his mother does. Better.' : undefined; }, run: (z, t) => {
    const f = friendOf(z, t)!, p = z.w.people[t], next = (['want', 'fear', 'secret'] as const).find((k) => !f.known.includes(k))!;
    remember(z.w, t, z.me.id, { kind: 'bond', act: 'friends', w: 4, stack: 120 });
    if (!z.rng.chance(next === 'secret' ? 0.35 : 0.62)) return `${p.first} talked about football for eleven streets.`;
    f.known.push(next); return said(p, next === 'want' ? `It came out by the pump. What ${p.first} wants is ${TAG[f.want].line}.` : next === 'fear' ? `${p.first} went the long way round, and you asked ${him(p)} why. It is ${TAG[f.fear].line}.` : `${TAG[f.secret].line} ${p.first} told you ${him(p)}self, looking at the wall.`); } },
  ease: { label: (z, t) => `See to what ${z.w.people[t].first} wants`, hint: (z, t) => { const f = friendOf(z, t); return f?.known.includes('want') ? said(z.w.people[t], TAG[f.want].ease ?? '') : ''; }, hours: 1, price: (z, t) => era(z.w, EASE[friendOf(z, t)?.want ?? ''] ?? 0), can: (z, t) => { const f = friendOf(z, t); return !f || !f.known.includes('want') || f.eased ? '' : undefined; }, run: (z, t) => { const f = friendOf(z, t)!; f.eased = z.w.day; f.slip = undefined; remember(z.w, t, z.me.id, { kind: 'debt', act: 'friends', w: 16 }); return said(z.w.people[t], `You did it, and said nothing about it. ${z.w.people[t].first} worked it out by ${him(z.w.people[t])}self in about a day. ${He(z.w.people[t])} came and stood next to you for a time.`); } },
  second: { label: 'Sit {f} next to you', hint: 'Your second. When you are a gang he is the one they come to if you are out, and it says something about you.', can: (z, t) => own(z) ?? (friendOf(z, t) ? (G(z).second === t ? 'He is there already.' : undefined) : ''), run: (z, t) => { const g = G(z), was = P(z.w, g.second), p = z.w.people[t]; g.second = t; remember(z.w, t, z.me.id, { kind: 'esteem', act: 'spoke_for', w: 10 }); if (was && was.id !== t) remember(z.w, was.id, z.me.id, { kind: 'slight', act: 'passed_over', w: 9 }); return `${p.first} has moved ${his(p)} chair. ${was && was.id !== t ? `${was.first} has moved his the other way.` : 'Nobody said a word about it, and they all watched him do it.'}`; } },
  word: { label: 'A quiet word with {f}', hint: (z, t) => said(z.w.people[t], 'He has been slipping. Say it once, kindly, before he does something that everybody sees.'), hours: 1, can: (z, t) => (friendOf(z, t)?.slip ? undefined : ''), odds: (z, t) => heeds(z.w, z.w.people[t], z.me) / 100, run: (z, t) => { const f = friendOf(z, t)!, p = z.w.people[t], ok = z.rng.chance(heeds(z.w, p, z.me) / 100 + 0.1); if (ok) { f.slip = undefined; return said(p, `${p.first} went red, and then ${he(p)} went home and took the thing back to the shop.`); } return said(p, `${p.first} said, "Sure, sure." ${He(p)} said it very quickly.`); } },
  hard: { label: 'Put {f} up against a wall', hint: 'He will stop. He will also remember the wall.', hours: 1, hard: true, can: (z, t) => (friendOf(z, t)?.slip ? undefined : ''), run: (z, t) => { const f = friendOf(z, t)!, p = z.w.people[t]; f.slip = undefined; scuffle(z.c, z.me, p, false); known(z.w, z.o, 0, 1); return `It took a minute. ${p.first} gave the coat to ${his(p)} cousin, and ${he(p)} walks a half step behind you now.`; } },
});
/** Names go into the labels here, so the table above can stay a table. */
const named = (z: Z, t: number, a: ReturnType<typeof import('./kit').offer>) => ({ ...a, label: a.label.replace('{f}', z.w.people[t]?.first ?? 'him') });

acts('kid', {
  game: { label: 'Challenge them to a ball game', hint: 'Saturday, on the lot. Nobody gets hurt on purpose.', hours: 2, can: (z, t) => (G(z).kids === t && small(z) === undefined ? ((G(z).block?.game ?? 0) > z.w.day ? 'Not again so soon. People have stitches.' : undefined) : ''), odds: (z) => 0.5 + (skill(z.me, 'nerve') - 8) * 0.03, run: (z, t) => { const them = z.w.outfits[t], ok = z.rng.chance(0.5 + (skill(z.me, 'nerve') - 8) * 0.03), b = boss(z.w, them); (G(z).block ??= {}).game = z.w.day + 40; known(z.w, z.o, 1.5, ok ? 2 : 0.5); if (b) remember(z.w, b.id, z.me.id, { kind: 'esteem', act: 'was_tested', w: 7, stack: 300 }); return ok ? `You won by two and a tooth. ${b?.first ?? 'Their captain'} shook hands, and held on to yours a second too long.` : `They won. ${b?.first ?? 'Their captain'} bought the lemonade, which was worse.`; } },
  truce: { label: 'Draw a line down the street', hint: 'You keep to your side, they keep to theirs. It holds until somebody has a good reason.', hours: 1, can: (z, t) => (G(z).kids === t && small(z) === undefined ? ((G(z).block?.line ?? 0) > z.w.day ? 'There is a line. It is chalk.' : undefined) : ''), odds: (z) => 0.45 + skill(z.me, 'presence') * 0.025, run: (z) => { if (!z.rng.chance(0.45 + skill(z.me, 'presence') * 0.025)) return 'They said yes, and laughed when you had gone round the corner.'; (G(z).block ??= {}).line = z.w.day + 300; return 'You shook on it, both of you spat, and that is a contract.'; } },
  scrap: { label: 'Have it out with them', hint: 'Fists and dustbin lids, tonight. It settles who stands on the corner.', hours: 2, hard: true, can: (z, t) => (G(z).kids === t && small(z) === undefined ? undefined : ''), odds: (z, t) => scrapOdds(z.w, t), run: (z, t) => scrap(z.c, t) },
});
const power = (w: World, o: Outfit | undefined, extra: Person[] = []) => [...new Set([...(o ? members(w, o) : []), ...extra])].filter((p) => free(w, p)).reduce((s, p) => s + 4 + skill(p, 'nerve'), 0);
const ours = (w: World) => power(w, mine(w), [me(w), ...gameOf(w).friends.map((f) => w.people[f.id])]);
const scrapOdds = (w: World, t: number) => { const a = ours(w), b = Math.max(1, power(w, w.outfits[t])); return lim(a / (a + b), 0.1, 0.9); };
export function scrap(c: Ctx, t: number): string {
  const { w, rng } = c, them = w.outfits[t], o = mine(w), ok = rng.chance(scrapOdds(w, t)), foes = members(w, them).filter((p) => free(w, p)), us = [me(w), ...gameOf(w).friends.map((f) => w.people[f.id]).filter((p) => free(w, p))];
  for (let i = 0; i < 3; i++) if (foes.length) { const a = rng.pick(us), b = rng.pick(foes); if (rng.chance(ok ? 0.7 : 0.35)) scuffle(c, a, b, true); else scuffle(c, b, a, true); }
  known(w, o, 3, ok ? 4 : -3); known(w, them, 1, ok ? -4 : 4); noise(w, o, 'jobs', 4);
  gameOf(w).nerve = lim(gameOf(w).nerve + (ok ? 6 : -10));
  storyLine(w, `You fought ${them.name}, and ${ok ? 'they went home first' : 'you went home first'}.`);
  return ok ? `It lasted four minutes and has been getting longer ever since. They went home first. ${boss(w, them)?.first ?? 'Their leader'} walked, so as to be seen walking.` : 'They had brought cousins. You all got home, by different roads. The dustbin lid was the only one of you with any sense.';
}

// ------------------------------------------------------------------ the four early choices

/** What is said of each, and what there is to see afterwards. */
const HABIT_WORDS: Record<string, [string, string]> = {
  money: ['', 'The box was empty by Sunday, and full again by the Sunday after.'], second: ['There\'s the big table now, and somebody has to have the chair next to yours. Three people have looked at it. One of them has dusted it.', 'The chair next to yours has somebody in it.'],
  attack: ['Somebody broke the window of your place last night and wrote a word on the door. It\'s spelt wrong. Everybody has an opinion about what happens next.', 'They fixed the window. They left the word on the door for a week.'], quarrel: ['Two of yours have not spoken since Friday. It is about eleven dollars and a hat. Each has been to see you, alone, to explain about the other.', 'The hat was given to the priest.'],
};
class Habit extends Live<(typeof HABITS)[string]> {
  protected matter(s: Stage) { return HABITS[String(s.x.q)]; }
}
const habit = new Habit('v2_habit', {
  stamp: 'THE STEP', art: 'street', waits: null,
  title: (_s, m) => m.q,
  words: (s) => { const q = String(s.x.q); return q === 'money' ? `The box is full. It has never been full before. ${cap(mine(s.w)?.name ?? 'Your people')} are all sitting round it with their chins on their hands, and nobody will be the first to say what it's for.` : HABIT_WORDS[q][0]; },
  choices: (_s, m) => m.a.map((a) => ({ key: a.key, label: a.label })),
  auto: (s, m) => s.rng.pick(m.a).key,
  chosen: (s, m, k) => {
    const o = mine(s.w); if (!o) return;
    const i = m.a.findIndex((a) => a.key === k);
    (orgOf(s.w, o).habits ??= {})[String(s.x.q)] = i; lean(s.w, o, m.a[i].lean);
    return `So that is how you do it. Nobody wrote it down. ${HABIT_WORDS[String(s.x.q)][1]} It's a small thing. People have started to say what kind of outfit you are.`;
  },
});
function wire() { director.add(habit); director.hire(STEP_CALLS); }
/** The kids across the street come in with him. */
export const takeIn = (c: Ctx, them: Outfit, o: Outfit) => { const ms = members(c.w, them); fold(c, them, 'They joined the boys across the street.', o); for (const p of ms) if (isAlive(p)) { remember(c.w, p.id, c.w.player.charId, { kind: 'bond', act: 'took_me_in', w: 7 }); } countIn(c); gameOf(c.w).kids = undefined; };

// ------------------------------------------------------------------ the class of 1920 and how a life begins

const CLASS: { career: 'police' | 'law' | 'politics' | 'union' | 'press'; role: string; age: [number, number]; line: string }[] = [
  { career: 'law', role: 'clerk', age: [15, 18], line: 'The altar boy, who has read every book in the library and corrects the priest' }, { career: 'politics', role: 'clerk', age: [16, 20], line: 'The ward boss\'s runner, who shakes hands with dogs' },
  { career: 'press', role: 'clerk', age: [15, 19], line: 'The boy who sells the papers and reads them first' }, { career: 'union', role: 'dockworker', age: [17, 22], line: 'The loud one at the pier who counts how many hours everybody has worked' },
];
export function setBlock(c: Ctx) {
  const { w, rng } = c, g = gameOf(w), p = me(w);
  const one = (ageAt: number, role: string) => { const h = newHouseFor(c, rng.pick(w.hoods[p.hood].heritage), p.hood); h.civilian = true; const q = makePerson(c, { sex: 'm', age: ageAt, heritage: h.heritage, houseId: h.id, last: h.name, hood: p.hood, tier: 'full', role }); h.head = q.id; q.legit = true; return q; };
  const cop = one(rng.int(22, 27), 'patrolman'); cop.career = { path: 'police', since: w.day, step: 1 }; g.cop = cop.id; g.class1920.push(cop.id);
  for (const k of CLASS) { const q = one(rng.int(...k.age), k.role); q.career = { path: k.career, since: w.day, step: 0 }; g.class1920.push(q.id); remember(w, q.id, p.id, { kind: 'bond', act: 'grew_up_together', w: 9 }); remember(w, p.id, q.id, { kind: 'bond', act: 'grew_up_together', w: 7 }); }
  const kids = orgs(w, 4).find((o) => orgOf(w, o).hood === p.hood && o.id !== p.outfitId) ?? foundGang(c, { hood: p.hood, tier: 4 });
  g.kids = kids.id; const b = boss(w, kids); if (b) { remember(w, b.id, p.id, { kind: 'esteem', act: 'grew_up_together', w: 8 }); }
}
export const classLine = (w: World, id: number) => { const p = w.people[id], g = gameOf(w), i = g.class1920.indexOf(id); return id === g.cop ? 'Walks your beat' : i > 0 && i <= CLASS.length ? CLASS[i - 1].line : He(p); };

// ------------------------------------------------------------------ months

const WHY_JOIN: [string, string][] = [['hungry', 'He has eaten once since Sunday, and says so before you ask.'], ['hiding', 'He would rather not say which street he has come from.'], ['trouble', 'He saw you come off a roof last month and has thought about nothing else.'], ['sent', 'He is very well fed for somebody with a paper bag.'], ['home', 'His father has married again.']];
const CRATE = ['a rolled painting of a cow', 'nine ledgers with a ribbon round them', 'eleven pistols in grease', 'a christening robe, wrapped round four hundred gold coins', 'a box of letters from a lady, and he has numbered them'];
function months(c: Ctx) {
  const { w, rng } = c, g = v2(w).small, p = me(w), o = mine(w);
  if (!g || !isAlive(p)) return;
  if (g.tin) { const n = era(w, 6 + Math.min(260, monthsSince(w, g.tin.since) ** 1.05 * 0.9)); g.tin.made += n; pay(w, n, `tins of ${g.tin.what}`); }
  if (w.player.auto || !isSmall(w)) return;
  g.friends = g.friends.filter((f) => isAlive(w.people[f.id]));
  g.nerve = lim(g.nerve + (g.nerve < 60 ? 3 : -1));
  if (g.rent) { g.rent.owed += era(w, 11); if (g.rent.owed > era(w, 34)) { g.rent.owed = 0; p.wealth = Math.max(0, p.wealth * 0.5); g.nerve = lim(g.nerve - 15); tell(c, anew(c, 'v2:out:title', ['Your boots are in a sack', 'There\'s a new lock on your door']), anew(c, 'v2:out', ['She had been patient, she said, and she had. Your things were on the pavement in a sack, and somebody had already had the good belt. You are on a cousin\'s floor for now, and it cost you half of what you had to be let on to it.', 'Somebody else\'s name was on the bell. She let you have your boots, for half of what you had on you, and she kept the good belt. You\'re on a floor two streets away for now, next to a stove that ticks.'])); } }
  if (g.words && g.words.length < 40) for (let i = 0; i < 4; i++) g.words.push(String(g.words.length));
  if (g.parole && g.parole.until > w.day && !(g.parole.seen && w.day - g.parole.seen < 34) && w.day - (g.parole.seen ?? g.parole.until - 540) > 34) { if (++g.parole.missed >= 3) { g.parole.missed = 0; jail(c, p, 0.2, 'missing his parole'); return; } if (g.parole.missed === 2) tell(c, 'The man with your file', anew(c, 'v2:parole:twice', ['You have missed him twice. He has written "TWICE" and gone over it again in ink. If you miss him a third time you\'ll be explaining it to somebody through a grille.', 'That\'s two that you haven\'t kept. He has moved your file from the left side of his desk to the right. Miss one more, and there\'s a van that comes for the ones on the right.'])); }
  if (g.collector?.how === 'pay' && !g.collector.done) { g.collector.months++; pay(w, -Math.min(p.wealth, g.collector.sum), 'the man in the good coat'); if (g.collector.months === 8) { known(w, o, 2, 2); tell(c, 'You know his round by heart', `Eight months behind the velvet collar, forty yards back. You know all twenty-six shops, what each of them pays, and that he skips the undertaker because he's superstitious. You could do it yourself. You could do it for less.`); g.collector.done = w.day; g.block = { ...g.block, round: 1 }; pay(w, era(w, 30), 'three shops that prefer you'); } }
  slips(c, g);
  // the car at the end of the street comes on its day, whatever else there is
  if (g.hunted && g.hunted.due <= w.day && w.outfits[g.hunted.by] && !w.outfits[g.hunted.by].dissolved) { const { by } = g.hunted, b = boss(w, w.outfits[by]); g.hunted = undefined; raise(c, 'v2_hunted', { by, ...(b ? { head: b.id } : {}) }); g.trouble = w.day; }
  if (!o || !leads(w, o)) return;
  const org = orgOf(w, o); if (org.tier === 4) { const gg = (g.gang ??= {}); if (cred(org) >= 15) gg.name = true; if (venuesOf(w, o).length) gg.place = true; }
  street(c, g, o);
}
/** Whoever has turned up on the street and hasn't spoken to him yet: a man who collects, and somebody who would like to join. The Director says which day they do. */
function street(c: Ctx, g: SmallGame, o: Outfit) {
  const { w, rng } = c, p = me(w), near = (g.near ??= {}), org = orgOf(w, o), said = (k: string) => w.pending.some((d) => d.kind === k), man = (of: Heritage, ages: [number, number], role: string, more: Partial<Parameters<typeof makePerson>[1]> = {}) => { const h = newHouseFor(c, of, p.hood), q = makePerson(c, { sex: 'm', age: rng.int(...ages), heritage: h.heritage, houseId: h.id, last: h.name, hood: p.hood, tier: 'full', role, ...more }); h.head = q.id; return q.id; };
  if (near.collector && !isAlive(w.people[near.collector.who])) near.collector = undefined;
  if (near.stranger && !stillOut(w, near.stranger.who)) near.stranger = undefined;
  if (!g.collector && !near.collector && !said('v2_collector') && monthsSince(w, w.player.started) > 0.6) {
    const from = orgs(w, 1).sort((a, b) => Number(b.turf.includes(p.hood)) - Number(a.turf.includes(p.hood)))[0], truth = rng.pick(['real', 'bluff', 'dropped']);
    if (from) { near.collector = { who: man(from.heritage, [31, 47], 'enforcer', truth === 'real' ? { outfitId: from.id, rank: 'associate' } : {}), from: from.id, truth }; bumpGen(w); }
  }
  // the first one matters, because he makes them a gang. After him they come less often
  if (!near.stranger && !said('v2_stranger') && members(w, o).length < 12 && g.nights >= 3 && rng.chance((0.18 + cred(org) / 160 + (org.hot === 3 ? 0.3 : 0)) * (g.gang?.stranger ? 0.3 : 1))) { const [kind, why] = rng.pick(WHY_JOIN); near.stranger = { who: man(rng.pick(w.hoods[p.hood].heritage), [16, 24], 'runner'), kind, why }; }
}
const stillOut = (w: World, id: number) => { const p = w.people[id]; return isAlive(p) && p.outfitId === null; };

/** What comes to the step, for the Director to choose from. One thing at a time, with some quiet after each. */
const STEP_CALLS = new Caller('the step', {
  offers: (c) => {
    const { w, rng } = c, g = v2(w).small, p = me(w), o = mine(w), out: Offer[] = [];
    if (!g || !isAlive(p) || w.player.auto || !o || !isSmall(w) || !leads(w, o) || w.day - (g.trouble ?? -99) <= (g.chances > 0 ? 40 : 24)) return out;
    const org = orgOf(w, o), men = members(w, o), kids = w.outfits[g.kids ?? -1], near = g.near ?? {}, turn = () => { g.trouble = w.day; };
    const put = (kind: string, given: Cast, more: Partial<Offer> = {}, then?: () => void) => { if (!w.pending.some((d) => d.kind === kind)) out.push({ kind, with: given, ...more, taken: () => { turn(); then?.(); } }); };
    // the night that makes a gang of them waits for nobody else
    if (org.tier === 4 && g.gang?.place && g.gang.stranger && g.gang.name && !g.gang.night && men.length >= 5) { const b = boss(w, kids); put('v2_gangnight', { ...(kids ? { kids: kids.id } : {}), ...(b ? { head: b.id } : {}) }, { matters: 1 }); return out; }
    if (near.collector && !g.collector && isAlive(w.people[near.collector.who])) put('v2_collector', { ...near.collector }, { weight: 3, matters: 0.8 }, () => { near.collector = undefined; });
    if (g.collector && !g.crate && g.nights >= 4) { const from = rng.pick(orgs(w, 1)), who = from ? members(w, from).filter((q) => q.rank === 'capo' || q.rank === 'boss' || q.rank === 'consigliere') : []; if (who.length) put('v2_crate', { who: rng.pick(who).id, from: from.id, what: rng.pick(CRATE), ...(kids && !kids.dissolved ? { kids: kids.id } : {}) }, { weight: 3, matters: 0.8 }); }
    if (g.crate?.stage === 2 && w.day - g.crate.found > 150 && isAlive(w.people[g.crate.owner])) put('v2_crate2', { who: g.crate.owner }, { weight: 2, matters: 0.8 });
    if (near.stranger && men.length < 12 && stillOut(w, near.stranger.who)) put('v2_stranger', { ...near.stranger }, {}, () => { near.stranger = undefined; });
    if (org.tier === 3) { const next = Object.keys(HABITS).find((q) => org.habits?.[q] === undefined); if (next && rng.chance(0.33)) put('v2_habit', { q: next }); }
    if (men.length >= 4 && w.day - (g.asked ?? -999) > 700 && monthsSince(w, w.player.started) > 10) { const l = men.filter((q) => q.id !== p.id && free(w, q)), low = l.reduce((s, q) => s + heeds(w, q, p), 0) / Math.max(1, l.length), who = l.sort((a, b) => skill(b, 'presence') - skill(a, 'presence'))[0]; if (who && low < 40 && rng.chance(0.22)) put('v2_aside', { who: who.id }, { matters: 0.8 }); }
    return out;
  },
});

/** Trouble keeping quiet comes in steps: a sign, a slip, then the whole street knows. Each can be dealt with in time. */
function slips(c: Ctx, g: SmallGame) {
  const { w, rng } = c, o = mine(w);
  if (!o || !leads(w, o) || g.nights < 2) return;
  for (const f of g.friends) {
    const p = w.people[f.id]; if (!free(w, p) || p.outfitId !== o.id) continue;
    const h = heeds(w, p, me(w)) / 100, strain = (TAG[f.want].strains && !f.eased ? 0.05 : 0.01) + (has(p, 'spendthrift') || has(p, 'drinker') || has(p, 'addict') ? 0.05 : 0) + (has(p, 'proud') ? 0.02 : 0) - (onBooks(w, p.id) ? 0.05 : 0) - (has(p, 'humble') || has(p, 'shy') || has(p, 'content') || has(p, 'oldschool') ? 0.03 : 0), held = (g.orders.nospend ? 0.45 : 0) + (g.orders.hold ? 0.25 : 0) + (g.orders.hometell ? 0.15 : 0);
    const risk = Math.max(0, strain) * (1 - Math.min(0.92, held * h * 1.3));
    if (!f.slip) { if (rng.chance(risk)) f.slip = { step: 0, since: w.day }; continue; }
    if (rng.chance(h * 0.45)) { f.slip = undefined; continue; }
    if (f.slip.step === 0) { f.slip.step = 1; const she = p.sex === 'f' ? 'she' : 'he', bought = TAG[f.want].strains ? `It is about ${TAG[f.want].line}.` : another(c, 'v2:slip:bought', [`${p.first} bought a round for eleven people ${she} had never met.`, `${p.first} has new shoes, and has shown them to everybody, including a constable.`, `${p.first} paid for one coffee with a note that the man had to go and get changed.`]); tell(c, `${p.first} has been shopping`, `${bought} ${another(c, 'v2:slip:asked', [`The barber has asked where ${p.sex === 'f' ? 'a girl' : 'a boy'} like that gets the money. You could have a quiet word. You could have a loud one.`, `Somebody's mother wants to know who ${she} works for. It's early yet, and a word would do it, if ${she} heard it.`, 'Two people on the step stopped talking when you went by. A quiet word might do. A loud one might do better.'])}`); }
    else { f.slip = undefined; noise(w, o, 'jobs', 16); known(w, o, 4, -5); tell(c, anew(c, 'v2:slip:title', ['Everybody knows', 'It\'s all over the street']), another(c, 'v2:slip:out', [`${p.first} told a girl, who has a sister, who does the ironing for a sergeant. There's a policeman on the corner now with a notebook, and he can spell.`, `${p.first} drew it for some people on a tablecloth, with arrows. The waiter kept the tablecloth, and now there's a policeman who would like to see it.`, `There's a song about it. ${p.first} says that somebody else wrote it. The policeman on the corner was humming it.`])); }
  }
  if (g.orders.nospend || g.orders.hold) for (const f of g.friends) if (rng.chance(0.08) && heeds(w, w.people[f.id], me(w)) < 45) remember(w, f.id, me(w).id, { kind: 'slight', act: 'kept_waiting', w: 3, stack: 200 });
}

// ------------------------------------------------------------------ the page

export function streetView(z: Z) {
  const { w } = z, g = z.v.small, o = z.o;
  if (!g || !isSmall(w)) return null;
  const org = o ? orgOf(w, o) : undefined, cop = P(w, g.cop), kids = w.outfits[g.kids ?? -1], kb = boss(w, kids);
  return {
    leads: leads(w, o), hood: w.hoods[z.me.hood].name, nights: g.nights, next: Math.max(0, g.next - w.day), quiet: !!g.quiet, box: o?.cash ?? 0,
    gauges: [{ k: 'Nerve', n: Math.round(g.nerve), tip: 'How steady all of you are. Good nights and quiet evenings raise it. A bad night takes it down.' }, { k: 'Your name', n: org ? cred(org) : 0, tip: 'Street cred: how many people know the name, and whether they believe what it says.' }, { k: 'The beat cop', n: lim(50 + (org?.noise.jobs ?? 0) - g.copLike / 3), tip: 'How closely he is looking. Trouble on a night raises it. Manners, envelopes and quiet weeks bring it down.', bad: true }],
    friends: g.friends.map((f) => { const p = w.people[f.id]; return { id: f.id, away: isInside(w, p) ? 'locked up' : !free(w, p) ? 'away' : sick(p) ? 'in bed' : undefined, gone: p.outfitId !== o?.id && !!o, second: g.second === f.id, age: age(w, p), good: (['nerve', 'cunning', 'presence', 'acumen', 'discretion'] as const).slice().sort((a, b) => skill(p, b) - skill(p, a))[0], heeds: Math.round(heeds(w, p, z.me)), slip: f.slip ? said(p, ['He has started looking in shop windows.', 'He is spending, and people have seen it.', ''][f.slip.step]) : undefined, want: f.known.includes('want') ? said(p, TAG[f.want].line) : undefined, eased: !!f.eased, fear: f.known.includes('fear') ? said(p, TAG[f.fear].line) : undefined, secret: f.known.includes('secret') ? said(p, TAG[f.secret].line) : undefined, acts: offersFor(z, f.id) }; }),
    acts: offersOf(z), orders: leads(w, o) ? Object.entries(ORDERS).map(([key, x]) => ({ key, ...x, on: !!g.orders[key] })) : [],
    cop: cop && isAlive(cop) ? { id: cop.id, mood: g.copLike > 45 ? 'He looks the other way before you have done anything.' : g.copLike > 12 ? 'He nods.' : g.copLike > -15 ? 'He knows your face and not your name.' : 'He crosses the street to be on yours.' } : undefined,
    kids: kids && !kids.dissolved && kb ? { id: kids.id, name: kids.name, boss: kb.id, n: members(w, kids).length, line: (g.block?.line ?? 0) > w.day, acts: offers3(z, kids.id) } : undefined,
    klass: g.class1920.filter((id) => id !== g.cop && isAlive(w.people[id])).map((id) => ({ id, line: classLine(w, id), role: w.people[id].role })),
    collector: g.collector && !g.collector.done ? { who: g.collector.who, line: `You pay him ${$(g.collector.sum)} a month and walk behind him. ${g.collector.months} of 8 months, and you will know the whole round.` } : undefined,
    rent: g.rent, parole: g.parole && g.parole.until > w.day ? { missed: g.parole.missed, seen: g.parole.seen } : undefined, tin: g.tin, story: g.story.slice(-14).reverse(),
    gang: org?.tier === 4 && leads(w, o) ? [{ k: 'A place of your own', tip: 'A room where your gang can be found, such as a back room or a cellar. Look for "Get a place of your own" on The Day page. If your own streets are full, it offers the nearest ones. A place you took from somebody counts. The home you sleep in does not.', done: !!g.gang?.place || venuesOf(w, o!).length > 0 }, { k: 'A stranger who asks to join', tip: 'Somebody who did not grow up with you, and has heard there is something here. He comes by himself, some time after your third night out, and sooner when you are better known.', done: !!g.gang?.stranger }, { k: 'The street says your name', tip: `This is street cred, and it has to reach 15. You are at ${Math.round(cred(org))}. Nights that go well and favours on the block bring it up.`, done: !!g.gang?.name || cred(org) >= 15 }, { k: 'Five of you', tip: `Everybody in the gang, with you among them. There ${members(w, o!).length === 1 ? 'is one' : `are ${members(w, o!).length}`} of you now.`, done: members(w, o!).length >= 5 }] : undefined,
    crewless: !o,
  };
}
const offersFor = (z: Z, t: number) => offers(z, t, 'fr.talk', 'fr.ease', 'fr.word', 'fr.hard', 'fr.second').map((a) => named(z, t, a));
const offersOf = (z: Z) => offers(z, 0, 'st.crew', 'st.place', 'st.walk', 'st.step', 'st.tin');
const offers3 = (z: Z, t: number) => offers(z, t, 'kid.game', 'kid.truce', 'kid.scrap');

export const smallGame: Part = {
  key: 'small', wire, month: months, day: countIn, joined: countIn,
  pages: { street: streetView, names: (z) => (z.o ? nameIdeas(z.w, orgOf(z.w, z.o).hood, z.me).slice(0, 8) : []) },
  commands: {
    rename: (c, name) => rename(c, String(name ?? '')),
    order: (c, k) => { const g = gameOf(c.w), key = String(k); if (!ORDERS[key] || !leads(c.w, mine(c.w))) return ''; g.orders[key] = !g.orders[key]; return g.orders[key] ? `You said it once, on the step. ${ORDERS[key].label}.` : 'You have told them that they can stop.'; },
  },
  keep: (w) => { const g = v2(w).small; return g ? [...g.friends.map((f) => f.id), ...g.class1920, ...(g.collector ? [g.collector.who] : []), ...(g.near?.collector ? [g.near.collector.who] : []), ...(g.near?.stranger ? [g.near.stranger.who] : [])] : []; },
};
