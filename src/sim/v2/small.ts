// The small game: a few friends, a block, a man who collects, a crate that belonged to somebody, and the people he was young
// with. It runs from the first minute until his outfit is one of the street outfits. Nights are in night.ts.
import { murder } from '../acts';
import { jail } from '../prison';
import { claimVenue } from '../street';
import { makePerson } from '../gen';
import { newHouseFor } from '../family';
import { evOpt as opt, registerSpecs, type EventCtx } from '../events';
import { scuffle } from '../threads/rivalry';
import { age, bumpGen, remember } from '../world';
import { He, he, him, nm } from '../text';
import { ORDERS, TAG, WANTS, FEARS, SECRETS } from './data/friends';
import { HABITS } from './data/kinds';
import { fold, foundGang, join, nameIdeas, rename, setTier } from './gangs';
import type { Collector, Friend, SmallGame } from './types';
import { acts, anew, boss, cap, cred, era, free, has, heeds, isAlive, isInside, known, lean, leads, lim, me, members, mine, monthsSince, noise, offers, orgOf, orgs, P, pay, raise, skill, tell, v2, venuesOf, $, type Ctx, type Outfit, type Part, type Person, type World, type Z } from './kit';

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
  return `They went without you. ${p.first} says that it would have been all right if you had been there. He is saying it with a steak on his eye.`;
}

// ------------------------------------------------------------------ what he can press on his own street

/** Empty places a small gang could move into: on his own streets if there are any, and otherwise on the nearest streets that have one. */
const place = (z: Z) => {
  const here = z.w.hoods[z.me.hood], far = (h: number) => Math.hypot(z.w.hoods[h].x - here.x, z.w.hoods[h].y - here.y);
  const open = z.w.venues.filter((v) => v.owner === undefined && !['track', 'pier'].includes(v.kind)), own = open.filter((v) => v.hood === here.id);
  return own.length ? own.sort((a, b) => a.tier - b.tier) : open.sort((a, b) => far(a.hood) - far(b.hood) || a.tier - b.tier);
};
const small = (z: Z) => (isSmall(z.w) ? undefined : '');
const own = (z: Z) => small(z) ?? (leads(z.w, z.o) ? undefined : '');
const EASE: Record<string, number> = { coat: 60, mother: 45, girl: 25, car: 90, boss: 0, out: 40, home: 35, respect: 0, brother: 30, horses: 0 };

acts('st', {
  work: { label: 'A day\'s honest work', hint: 'Unloading, sweeping, carrying. It pays little, and explains where your money comes from.', hours: 4, can: small, run: (z) => { const n = era(z.w, z.rng.int(2, 5)); pay(z.w, n, 'a day\'s work'); noise(z.w, z.o, 'jobs', -1.5); return anew(z.c, 'v2:work', [`${$(n)} for a day of bananas. One of them had a spider in it.`, `You swept a theatre from end to end. ${$(n)} and a lady's glove.`, `${$(n)}, and the foreman spelt your name three ways.`, `You carried a piano up five floors for ${$(n)}. The lady plays it with one finger.`, `Eight hours in a laundry. ${$(n)}, and your hands are the cleanest in the neighbourhood.`]); } },
  walk: { label: 'Walk the block', hint: 'Back doors, late sleepers, roofs that join. Every one you learn makes your nights go better.', hours: 2, can: (z) => small(z) ?? ((G(z).block?.doors ?? 0) >= 5 ? 'You know it better than the rats do.' : undefined), run: (z) => { const b = (G(z).block ??= {}); b.doors = (b.doors ?? 0) + 1; return anew(z.c, 'v2:walk', ['The baker\'s cellar and the chandler\'s cellar are the same cellar.', 'You can go from the corner to the river without touching the ground, if you do not mind pigeons.', 'Mrs Oakes sleeps with her good ear down. The left side of her stair creaks and the right side doesn\'t.', 'There is a door behind the coal door. There is always a door behind the coal door.', 'The man at number nine goes to work at ten at night and leaves his key on a string.', 'You found out which dog is deaf.']); } },
  cop: { label: (z) => `An envelope for ${P(z.w, G(z).cop)?.first ?? 'the beat cop'}`, hint: 'He looks the other way for a while, and remembers who was polite.', hours: 1, price: (z) => era(z.w, 8 + G(z).nights * 0.3), can: (z) => small(z) ?? (isAlive(P(z.w, G(z).cop)) ? undefined : ''), run: (z) => { const g = G(z); g.copLike = lim(g.copLike + 16, -100, 100); noise(z.w, z.o, 'jobs', -7); const c = P(z.w, g.cop)!; remember(z.w, c.id, z.me.id, { kind: 'bond', act: 'kept_sweet', w: 6, stack: 200 }); return anew(z.c, 'v2:cop', [`He put it in his hat without counting it. "Cold night," said ${c.first}. It was July.`, `${c.first} said that he couldn't possibly, and could.`, 'He told you about his feet for ten minutes. You have paid for worse.', `"What's this?" said ${c.first}. "I never saw it," and it was gone.`]); } },
  talkcop: { label: (z) => `Pass the time with ${P(z.w, G(z).cop)?.first ?? 'the beat cop'}`, hint: 'Free, and slower than an envelope. He may be somebody one day.', hours: 1, can: (z) => small(z) ?? (isAlive(P(z.w, G(z).cop)) ? undefined : ''), run: (z) => { const g = G(z), c = P(z.w, g.cop)!, ok = z.rng.chance(0.5 + skill(z.me, 'presence') * 0.03); g.copLike = lim(g.copLike + (ok ? 7 : -3), -100, 100); if (ok) remember(z.w, c.id, z.me.id, { kind: 'bond', act: 'friends', w: 4, stack: 200 }); return ok ? `${c.first} wants to be a sergeant, and his wife wants him to be a sergeant more. You said that he had the shoulders for it.` : `${c.first} asked where you were on Thursday. You had been doing so well.`; } },
  rent: { label: 'Pay the rent', hint: 'Three missed and you are on the pavement with your boots in a sack.', price: (z) => (G(z).rent?.owed ?? 0), can: (z) => (G(z).rent && G(z).rent!.owed > 0 ? small(z) : ''), run: (z) => { G(z).rent!.owed = 0; return 'She counted it on the stairs, and asked if you had eaten. You had cabbage.'; } },
  parole: { label: 'See the parole officer', hint: 'Once a month at the least. He has your file, and a cold.', hours: 1, can: (z) => { const p = G(z).parole; return !p || p.until < z.w.day ? '' : p.seen && z.w.day - p.seen < 20 ? 'You have been. Once is plenty.' : undefined; }, run: (z) => { const p = G(z).parole!; p.seen = z.w.day; p.missed = 0; return anew(z.c, 'v2:parole', ['He asked if you were keeping good company. You said that you were keeping no company. He wrote down "none".', '"Any trouble?" he said. "None," you said. He looked at your knuckles, then at the clock.', 'He gave you a leaflet about bricklaying.', 'He was out. You sat with his hat for an hour, and signed the book.']); } },
  place: { label: 'Get a place of your own', hint: 'A back room, a cellar, half a shop. Somewhere to be found, and the first of the three things that make you a gang.', hours: 3, price: (z) => era(z.w, 120), can: (z) => own(z) ?? (venuesOf(z.w, z.o!).length ? '' : !place(z).length ? 'There is nothing empty anywhere.' : undefined), subs: (z) => place(z).slice(0, 6).map((v) => ({ key: String(v.id), label: v.name, hint: v.hood === z.me.hood ? v.street : `${v.street}, in ${z.w.hoods[v.hood].name}. Nothing is empty on your own streets.` })), run: (z, _t, a) => {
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
    f.known.push(next); return said(p, next === 'want' ? `It came out by the pump. What ${p.first} wants is ${TAG[f.want].line}.` : next === 'fear' ? `${p.first} went the long way round, and you asked him why. It is ${TAG[f.fear].line}.` : `${TAG[f.secret].line} ${p.first} told you himself, looking at the wall.`); } },
  ease: { label: (z, t) => `See to what ${z.w.people[t].first} wants`, hint: (z, t) => { const f = friendOf(z, t); return f?.known.includes('want') ? said(z.w.people[t], TAG[f.want].ease ?? '') : ''; }, hours: 1, price: (z, t) => era(z.w, EASE[friendOf(z, t)?.want ?? ''] ?? 0), can: (z, t) => { const f = friendOf(z, t); return !f || !f.known.includes('want') || f.eased ? '' : undefined; }, run: (z, t) => { const f = friendOf(z, t)!; f.eased = z.w.day; f.slip = undefined; remember(z.w, t, z.me.id, { kind: 'debt', act: 'friends', w: 16 }); return said(z.w.people[t], `You did it, and said nothing about it. ${z.w.people[t].first} worked it out by himself in about a day. He came and stood next to you for a time.`); } },
  second: { label: 'Sit {f} next to you', hint: 'Your second. When you are a gang he is the one they come to if you are out, and it says something about you.', can: (z, t) => own(z) ?? (friendOf(z, t) ? (G(z).second === t ? 'He is there already.' : undefined) : ''), run: (z, t) => { const g = G(z), was = P(z.w, g.second), p = z.w.people[t]; g.second = t; remember(z.w, t, z.me.id, { kind: 'esteem', act: 'spoke_for', w: 10 }); if (was && was.id !== t) remember(z.w, was.id, z.me.id, { kind: 'slight', act: 'passed_over', w: 9 }); return `${p.first} has moved his chair. ${was && was.id !== t ? `${was.first} has moved his the other way.` : 'Nobody said a word about it, and they all watched him do it.'}`; } },
  word: { label: 'A quiet word with {f}', hint: (z, t) => said(z.w.people[t], 'He has been slipping. Say it once, kindly, before he does something that everybody sees.'), hours: 1, can: (z, t) => (friendOf(z, t)?.slip ? undefined : ''), odds: (z, t) => heeds(z.w, z.w.people[t], z.me) / 100, run: (z, t) => { const f = friendOf(z, t)!, p = z.w.people[t], ok = z.rng.chance(heeds(z.w, p, z.me) / 100 + 0.1); if (ok) { f.slip = undefined; return said(p, `${p.first} went red, and then he went home and took the thing back to the shop.`); } return said(p, `${p.first} said, "Sure, sure." He said it very quickly.`); } },
  hard: { label: 'Put {f} up against a wall', hint: 'He will stop. He will also remember the wall.', hours: 1, hard: true, can: (z, t) => (friendOf(z, t)?.slip ? undefined : ''), run: (z, t) => { const f = friendOf(z, t)!, p = z.w.people[t]; f.slip = undefined; scuffle(z.c, z.me, p, false); known(z.w, z.o, 0, 1); return `It took a minute. ${p.first} gave the coat to his cousin, and he walks a half step behind you now.`; } },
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

// ------------------------------------------------------------------ the letters that make the first years

const X = (x: EventCtx, k: string) => Number(x[k]);
function wire() {
  registerSpecs({
    // ---- the man who collects
    v2_collector: {
      title: (c) => anew(c, 'v2:ct', ['The man in the good coat', 'Two dollars from everybody', 'He does the whole street on a Friday']),
      text: (c, x) => { const p = c.w.people[X(x, 'who')], o = c.w.outfits[X(x, 'from')]; return `${nm(p)} comes round on Fridays in a coat with a velvet collar, and every shop on the street gives ${him(p)} something out of the till. The baker gives him a cake as well. ${He(p)} says he's with ${o?.name ?? 'people'}, and he says it often. This Friday he put his hand on your shoulder. "You boys have been busy," he said. "Fifteen a month. It's insurance." His nails were very clean. He'd like to hear by the end of the week.`; },
      options: (c) => [opt('pay', '"Fifteen. Sure."', 'He goes away happy. You see where he goes next, and how he does it.'), opt('above', 'Find out who is above him, and go there', 'If he is what he says, somebody will be glad of your manners. You\'ll owe them.'), opt('rob', 'Take the bag off him, in daylight', 'The whole street will see it. So will whoever he is with.'), opt('outlast', '"I run a shop now. Talk to my mother."', 'Honest and slow, and he may break a window.'), ...(skill(me(c.w), 'nerve') >= 7 ? [opt('vanish', 'He could stop coming', 'You would never be able to say so to anybody.')] : [])],
      auto: () => 'pay',
      resolve: (c, x, k) => {
        const { w, rng } = c, g = gameOf(w), p = w.people[X(x, 'who')], o = w.outfits[X(x, 'from')], truth = String(x.truth), b = boss(w, o), m = mine(w);
        const q: Collector = { who: p.id, from: X(x, 'from'), sum: era(w, 15), day: w.day, months: 0, how: k }; g.collector = q;
        if (k === 'pay') { storyLine(w, `You started paying ${nm(p)}.`); return `He counted it with one thumb. You walked behind him for the rest of the afternoon, forty yards back. Twenty-six shops, and he writes it all down in a school exercise book.`; }
        if (k === 'above') {
          q.done = w.day; storyLine(w, `You went over ${nm(p)}'s head.`);
          if (truth === 'real') { if (b) remember(w, b.id, me(w).id, { kind: 'esteem', act: 'honoured_me', w: 10 }); g.invited = { from: o.id, stage: 1, since: w.day }; return `He was theirs. A man with a toothpick heard you out in the back of a shop, and said that you had been well brought up. ${nm(p)} takes ten from you now. The man with the toothpick has written your name down.`; }
          known(w, m, 4, 4); if (b) remember(w, b.id, me(w).id, { kind: 'debt', act: 'friends', w: 14 }); g.invited = { from: o.id, stage: 1, since: w.day };
          return truth === 'bluff' ? `They had never heard of him. There was a silence, then somebody laughed so much that he had to be given water. ${nm(p)} has moved to another city. They'd like to see you again.` : `He used to be theirs. He'd been told to stop in the spring. "You did right to come," the man said, and asked how old you were.`;
        }
        if (k === 'rob') {
          const ok = rng.chance(0.55 + (skill(me(w), 'nerve') - 8) * 0.03), n = era(w, 180);
          known(w, m, 12, ok ? 6 : -4); noise(w, m, 'jobs', 12); storyLine(w, `You robbed ${nm(p)} on a Friday afternoon.`); q.done = w.day; g.hunted = truth === 'real' ? { by: o.id, due: w.day + 25 } : undefined;
          remember(w, p.id, me(w).id, { kind: 'humiliation', act: 'robbed_him', w: 20 });
          if (ok) { pay(w, n, 'a collector\'s bag'); return `It took nine seconds. ${$(n)}, a clean handkerchief and the exercise book. The baker had come out to look. He went in again, and put a cake in the window with nobody's name on it.${truth === 'real' ? ' By dark there was a car at the end of the street with its lamps off.' : ''}`; }
          me(w).health = Math.max(35, me(w).health - 15); return `He was quicker than the coat. He broke your nose with the bag, in front of the whole street, then he fixed his cuffs. People will be talking about it anyway: nobody had ever tried.`;
        }
        if (k === 'vanish') {
          q.done = w.day; g.nerve = lim(g.nerve - 12);
          if (!rng.chance(0.62 + (skill(me(w), 'nerve') - 8) * 0.03)) { me(w).health = Math.max(30, me(w).health - 22); remember(w, p.id, me(w).id, { kind: 'wound', act: 'tried_to_kill', w: 40 }); g.hunted = { by: o.id, due: w.day + 20 }; return 'He turned round. It was a stair, and it was dark, and you had thought about it so many times that you had left out the part where he turns round. You got away over a roof.'; }
          murder(c, me(w), p, { reason: 'he collected on your street', place: 'on a stair, during the feast' }); known(w, m, 3, 8); g.invited = { from: o.id, stage: 0, since: w.day }; storyLine(w, 'The man in the good coat stopped coming.');
          return 'On Friday nobody came. The Friday after, nobody came. The baker sent up a cake that you hadn\'t asked for, and would not take money for it, and would not look at you.';
        }
        q.done = w.day; lean(w, m, 8); known(w, m, 1, 5); storyLine(w, 'You told the collector to talk to your mother.');
        if (truth === 'real') { pay(w, -Math.min(me(w).wealth, era(w, 20)), 'a new window'); return 'He talked to your mother. She gave him coffee and her opinion. There was a brick on Monday, and a new window on Tuesday, and he has started to walk past on the other side.'; }
        return 'He talked to your mother. He was in there an hour. He came out with a jar of peppers and has not been back.';
      },
    },
    // ---- whose crate was it
    v2_crate: {
      title: () => 'Whose crate was it?',
      text: (c, x) => { const b = c.w.people[X(x, 'who')], o = c.w.outfits[X(x, 'from')]; return `The third crate from the other night had something else in it. Under the straw there's ${String(x.what)}. Since Tuesday there have been two men going from door to door, asking very politely. They bought the barber a new chair. It belongs to ${nm(b)}, of ${o.name}. Your friends are all looking at it, and then at you.`; },
      options: (c) => { const g = gameOf(c.w), k = g.kids !== undefined ? c.w.outfits[g.kids] : undefined; return [opt('back', 'Take it back to him yourself', 'With clean hands and your cap off. He will have a good look at you.'), opt('sell', 'Sell it tonight, for whatever it brings', 'Real money, and a man who will never stop asking.'), ...(k && !k.dissolved ? [opt('blame', `Leave the crate where ${k.name} sleep`, 'They will be asked about it. It is a dirty thing to do, and it might hold.')] : []), opt('keep', 'Put it back under the straw and say nothing', 'Nobody knows. Four of you know.')]; },
      auto: () => 'back',
      resolve: (c, x, k) => {
        const { w, rng } = c, g = gameOf(w), b = w.people[X(x, 'who')], o = w.outfits[X(x, 'from')], m = mine(w), p = me(w); g.crate = { owner: b.id, what: String(x.what), found: w.day, stage: 1, done: k };
        if (k === 'back') { remember(w, b.id, p.id, { kind: 'esteem', act: 'told_the_truth', w: 22 }); known(w, m, 5, 9); g.invited = { from: o.id, stage: 1, since: w.day }; storyLine(w, `You took it back to ${nm(b)}.`); return `He looked at it, and he looked at you. He asked who had told you to come. "Nobody," you said. He gave you a cigar and lit it for you, and watched you try not to be sick. "Nobody," he said to the other man in the room. "You hear that?"`; }
        if (k === 'sell') { const n = era(w, 420); pay(w, n, 'something out of a crate'); noise(w, m, 'jobs', 8); g.crate.stage = 2; storyLine(w, 'You sold what was in the crate.'); return `${$(n)}, from a man with one lamp who did not ask and would rather that you didn't say. It is more money than any of you has ever seen. The two men are still going from door to door.`; }
        if (k === 'blame') { const them = w.outfits[g.kids!], tb = boss(w, them); known(w, them, 0, -14); if (tb) { tb.health = Math.max(20, tb.health - 25); if (rng.chance(0.4)) { remember(w, tb.id, p.id, { kind: 'betrayal', act: 'set_up', w: 30 }); g.crate.stage = 2; } } storyLine(w, 'You left the crate where somebody else would be blamed.'); return `They found it on Thursday. ${tb ? `${nm(tb)} was in bed for a fortnight.` : ''} You told each other that it was them or you. {f} did not say anything, and has gone home early three nights running.`.replace('{f}', w.people[g.friends[0]?.id]?.first ?? 'Somebody'); }
        g.crate.stage = 2; return 'You put the straw back, neatly. Everybody swore on something. One of them swore on his mother, who is a great talker.';
      },
    },
    v2_crate2: {
      title: () => 'About that crate',
      text: (c) => { const b = c.w.people[gameOf(c.w).crate!.owner]; return `${nm(b)} has worked it out. He didn't send anybody: he came himself, on foot, with a paper bag of figs, and sat down on your step in a two hundred dollar suit. "I'm not angry," he said. He ate a fig. "I was angry in the spring."`; },
      options: (c) => [opt('own', '"It was us. What do we owe you?"', 'He came alone. That means something.'), opt('pay', `Put ${$(era(c.w, 300))} in his hand`, 'It is less than it was worth, and he knows that you know.', me(c.w).wealth < era(c.w, 300) ? 'You have not got it.' : undefined), opt('deny', '"What crate?"', 'He will look at you for a long time.')],
      auto: () => 'own',
      resolve: (c, _x, k) => {
        const { w } = c, g = gameOf(w), b = w.people[g.crate!.owner], o = w.outfits[b.outfitId ?? -1], m = mine(w); g.crate!.stage = 3;
        if (k === 'deny') { remember(w, b.id, me(w).id, { kind: 'slight', act: 'lied_to', w: 14 }); known(w, m, 4, -6); if (o) g.hunted = { by: o.id, due: w.day + 40 }; return 'He folded up the bag and put it in his pocket, and thanked you for the seat.'; }
        if (k === 'pay') pay(w, -era(w, 300), 'for a crate'); known(w, m, 5, 6); remember(w, b.id, me(w).id, { kind: 'esteem', act: 'told_the_truth', w: 12 }); if (o) g.invited = { from: o.id, stage: 1, since: w.day };
        return k === 'pay' ? 'He counted it, took half, and gave you back the other half with a fig on top.' : 'He said that you owed him one evening, some day. He didn\'t say which. He left the figs.';
      },
    },
    // ---- somebody the outfit has robbed comes to collect
    v2_hunted: {
      title: () => 'There\'s a car at the end of the street',
      text: (c, x) => { const o = c.w.outfits[X(x, 'by')], b = boss(c.w, o); return `It has been there since Sunday, and the men in it eat their lunch off the dashboard. They are ${o.name}. ${b ? `${nm(b)} is said to have asked how old you are, and to have laughed.` : ''} Your friends are taking turns at the window. {q}`.replace('{q}', 'Somebody will have to go out there.'); },
      options: (c) => [opt('sorry', `Go out to them, with ${$(era(c.w, 120))} and an apology`, 'It costs you money and a red face.', me(c.w).wealth < era(c.w, 120) ? 'You haven\'t got it.' : undefined), opt('hide', 'Over the roofs, and stay with an aunt', 'Six weeks of somebody else\'s soup. They get bored.'), opt('stand', 'Sit on the step and look at them', 'If they get out of the car it will hurt. If they don\'t, everybody will know.'), opt('join', '"Who do I talk to about working for you?"', 'They may even be pleased.')],
      auto: () => 'sorry',
      resolve: (c, x, k) => {
        const { w, rng } = c, g = gameOf(w), o = w.outfits[X(x, 'by')], m = mine(w), p = me(w); g.hunted = undefined;
        if (k === 'sorry') { pay(w, -era(w, 120), 'an apology'); known(w, m, 2, 1); return 'The one at the wheel wiped his fingers first. He said that you had a nerve, and that he\'d had one too at your age, and to look after your knees.'; }
        if (k === 'hide') { g.next = Math.max(g.next, w.day + 45); g.nerve = lim(g.nerve - 8); noise(w, m, 'jobs', -8); return 'It was cabbage, mostly. When you came back the car had gone. So had some of the looks you used to get.'; }
        if (k === 'join') { g.invited = { from: o.id, stage: 2, since: w.day }; return 'They looked at each other. One of them moved a sandwich off the back seat. "Get in," he said. "He\'ll want to see this."'; }
        const ok = rng.chance(0.45 + (skill(p, 'nerve') - 8) * 0.03);
        known(w, m, 9, ok ? 9 : 3); if (ok) return 'You sat there from four until it was dark. Your friends came down one at a time and sat behind you. At nine the car started up. As it went by, the driver touched his hat.';
        p.health = Math.max(g.chances > 0 ? 35 : 12, p.health - 30); if (g.chances) g.chances--; return 'They got out of the car. It wasn\'t personal, and they told you so while they did it. {n} pulled you in by the collar afterwards.'.replace('{n}', w.people[g.friends[0]?.id]?.first ?? 'The baker');
      },
    },
    // ---- the three things that make a gang
    v2_stranger: {
      title: (c) => anew(c, 'v2:str', ['Somebody you don\'t know', 'He\'s been standing there since noon', 'Is this the place?']),
      text: (c, x) => { const p = c.w.people[X(x, 'who')]; return `He has been across the street for two days, looking at your step. Today he came over. He's called ${nm(p)}, he's ${age(c.w, p)}, and he has his other shirt in a paper bag. He'd heard there was somebody here. ${String(x.why)} None of you has ever seen him before. ${(gameOf(c.w).gang ?? {}).stranger ? '' : 'It is the first time that anybody has come to you who didn\'t grow up on the block.'}`; },
      options: () => [opt('yes', '"Can you run?"', 'One more. He will cost you a share, and he comes with his own reasons.'), opt('try', '"Come back Thursday. We\'ll see."', 'You find out a bit about him first.'), opt('no', '"You\'ve got the wrong street."', 'Fewer mouths.')],
      auto: () => 'yes',
      resolve: (c, x, k) => {
        const { w, rng } = c, g = gameOf(w), p = w.people[X(x, 'who')], o = mine(w), sent = String(x.kind) === 'sent';
        if (!o || !isAlive(p) || p.outfitId !== null) return 'He had gone by the time you looked up.';
        (g.gang ??= {}).stranger = true;
        if (k === 'no') { known(w, o, 1); return 'He said sorry and picked up the bag. He looked back twice.'; }
        if (k === 'try' && sent && rng.chance(0.7)) { known(w, o, 0, 3); return `You had somebody walk behind him on Wednesday. He went in by the back door of the police station and came out eating a doughnut. On Thursday there was nobody on the step at all.`; }
        join(c, o, p); addFriend(c, p); if (sent) { p.turned = { by: g.cop ?? p.id, outfit: null, since: w.day }; }
        remember(w, p.id, w.player.charId, { kind: 'debt', act: 'took_me_in', w: 14 }); storyLine(w, `${nm(p)} came and asked to join.`);
        return `He can run. ${He(p)} sat at the end of the step, then in the middle of it, and by the end of the week somebody had given him a name you can't print.`;
      },
    },
    v2_gangnight: {
      title: () => 'Both sides of the street',
      text: (c) => { const g = gameOf(c.w), k = c.w.outfits[g.kids ?? -1], b = boss(c.w, k); return `You have a door, there are strangers who want to come in by it, and the greengrocer has begun saying ${mine(c.w)!.name} to people who ask. All of that has been noticed from across the street. ${b ? `${nm(b)} has sent a boy over with a message, and the boy has learnt it by heart: there's one corner, and it's theirs, and ${he(b)}'ll be standing on it at nine.` : 'Somebody has painted over your name in the night, and they will be on the corner at nine.'}`; },
      options: (c) => { const g = gameOf(c.w), k = c.w.outfits[g.kids ?? -1]; return [opt('all', 'Everybody, at nine, down the middle of the road', 'Fists, and whatever comes off a fence.'), opt('two', 'Two of you, with your hands empty', 'Talk first. It takes more nerve than the other thing.'), opt('in', k ? 'Ask them to come in with you' : 'Leave them the corner for tonight', k ? 'They\'re your age and they fight well. Somebody would have to be second.' : 'You will want it back.')]; },
      auto: () => 'all',
      resolve: (c, _x, k) => {
        const { w, rng } = c, g = gameOf(w), o = mine(w)!, them = w.outfits[g.kids ?? -1], b = boss(w, them), p = me(w); (g.gang ??= {}).night = true;
        let out = '';
        if (k === 'all' && them && !them.dissolved) out = scrap(c, them.id);
        else if (k === 'two') { const ok = rng.chance(0.4 + skill(p, 'presence') * 0.03); if (ok) { (g.block ??= {}).line = w.day + 700; known(w, o, 4, 7); if (b) remember(w, b.id, p.id, { kind: 'esteem', act: 'was_tested', w: 14 }); } else p.health = Math.max(35, p.health - 14); out = ok ? `You talked until the lamps went out, mostly about a girl that both of you had known. ${b ? He(b) : 'He'} took the far corner and you took the near one, and you shook on it with the whole street hanging out of its windows.` : 'It takes more nerve, and it hurts more too. But you had walked over there with empty hands, and people saw that.'; }
        else if (k === 'in' && them && !them.dissolved) { const ok = rng.chance(lim(0.2 + cred(orgOf(w, o)) / 90 + skill(p, 'presence') * 0.015, 0.1, 0.8)); if (ok) { const n = members(w, them).length; takeIn(c, them, o); out = `${b ? nm(b) : 'He'} laughed, and then saw that you meant it. "Who's in charge?" ${b ? he(b) : 'he'} said. You looked at ${b ? him(b) : 'him'}. "All right," ${b ? he(b) : 'he'} said. That is ${n} more of you.`; } else out = `They thought about it. They thought that it was the funniest thing they had ever heard. ${scrap(c, them.id)}`; }
        else { known(w, o, 0, -4); out = 'You let them have the corner for a night. It was cold out there, and by midnight they had gone home as well.'; }
        setTier(c, o, 3); storyLine(w, `${cap(o.name)} is a street gang.`);
        raise(c, 'v2_habit', { q: 'money' });
        return out;
      },
    },
    // ---- the four early choices
    v2_habit: {
      title: (_c, x) => HABITS[String(x.q)].q,
      text: (c, x) => { const o = mine(c.w); return ({ money: `The box is full. It has never been full before. ${cap(o?.name ?? 'Your people')} are all sitting round it with their chins on their hands, and nobody will be the first to say what it's for.`, second: 'There\'s the big table now, and somebody has to have the chair next to yours. Three people have looked at it. One of them has dusted it.', attack: 'Somebody broke the window of your place last night and wrote a word on the door. It\'s spelt wrong. Everybody has an opinion about what happens next.', quarrel: 'Two of yours have not spoken since Friday. It is about eleven dollars and a hat. Each has been to see you, alone, to explain about the other.' } as Record<string, string>)[String(x.q)]; },
      options: (_c, x) => HABITS[String(x.q)].a.map((a) => opt(a.key, a.label)),
      auto: (c, x) => c.rng.pick(HABITS[String(x.q)].a).key,
      resolve: (c, x, k) => { const o = mine(c.w); if (!o) return; const org = orgOf(c.w, o), i = HABITS[String(x.q)].a.findIndex((a) => a.key === k), a = HABITS[String(x.q)].a[i]; (org.habits ??= {})[String(x.q)] = i; lean(c.w, o, a.lean); return `So that is how you do it. Nobody wrote it down. ${{ money: 'The box was empty by Sunday, and full again by the Sunday after.', second: 'The chair next to yours has somebody in it.', attack: 'They fixed the window. They left the word on the door for a week.', quarrel: 'The hat was given to the priest.' }[String(x.q)]} It's a small thing. People have started to say what kind of outfit you are.`; },
    },
    // ---- being asked to step aside
    v2_aside: {
      title: () => 'They have been talking',
      text: (c, x) => { const p = c.w.people[X(x, 'who')]; return `They were all there when you came in, and nobody was sitting down. ${nm(p)} had been chosen to say it, and ${he(p)} said it to the stove. ${He(p)} thinks that somebody else should have a turn at the head of things. ${He(p)} thinks that it should be ${him(p)}.`; },
      options: () => [opt('give', 'Give him the chair', 'You stay, and you keep your friends. It is his to get wrong.'), opt('talk', '"Which of you wants to say it to my face?"', 'If they still respect you, that ends it.'), opt('fight', 'Take your coat off', 'You and him, in the yard. It\'s an old way of voting.')],
      auto: () => 'talk',
      resolve: (c, x, k) => {
        const { w, rng } = c, g = gameOf(w), p = w.people[X(x, 'who')], o = mine(w); if (!o) return; g.asked = w.day;
        const pull = members(w, o).filter((q) => q.id !== p.id && q.id !== w.player.charId).reduce((s, q) => s + heeds(w, q, me(w)) - heeds(w, q, p), 0);
        const ok = k === 'talk' ? pull > -10 && rng.chance(0.75) : k === 'fight' && rng.chance(lim(0.5 + (skill(me(w), 'nerve') - skill(p, 'nerve')) * 0.05, 0.1, 0.9));
        if (ok) { remember(w, p.id, me(w).id, { kind: 'humiliation', act: 'stood_up', w: 8 }); known(w, o, 1, 4); return k === 'fight' ? `It went on longer than either of you had meant it to. At the end you helped him up. ${He(p)} said that ${he(p)} had only been asking.` : 'Nobody did. One by one they sat down. Somebody put the coffee on.'; }
        o.boss = p.id; p.rank = 'boss'; p.capo = undefined; me(w).rank = 'associate'; me(w).capo = p.id; g.leader = p.id; for (const q of members(w, o)) if (q.id !== p.id) q.capo = p.id;
        remember(w, p.id, me(w).id, { kind: 'debt', act: 'stood_aside', w: 12 });
        return `${nm(p)} has the chair. ${He(p)} sat in it for a minute, moved it a foot to the left, and asked you what you usually did on a Monday.`;
      },
    },
  }, {});
}
/** The kids across the street come in with him. */
const takeIn = (c: Ctx, them: Outfit, o: Outfit) => { const ms = members(c.w, them); fold(c, them, 'They joined the boys across the street.', o); for (const p of ms) if (isAlive(p)) { remember(c.w, p.id, c.w.player.charId, { kind: 'bond', act: 'took_me_in', w: 7 }); } countIn(c); gameOf(c.w).kids = undefined; };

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

const WHY_JOIN: [string, string][] = [['hungry', 'He has eaten once since Sunday, and says so before you ask.'], ['hiding', 'He would rather not say which street he has come from.'], ['trouble', 'He saw you come off a roof last month and has thought about nothing else.'], ['sent', 'He is very well fed for a boy with a paper bag.'], ['home', 'His father has married again.']];
const CRATE = ['a rolled painting of a cow', 'nine ledgers with a ribbon round them', 'eleven pistols in grease', 'a christening robe, wrapped round four hundred gold coins', 'a box of letters from a lady, and he has numbered them'];
function months(c: Ctx) {
  const { w, rng } = c, g = v2(w).small, p = me(w), o = mine(w);
  if (!g || !isAlive(p)) return;
  if (g.tin) { const n = era(w, 6 + Math.min(260, monthsSince(w, g.tin.since) ** 1.05 * 0.9)); g.tin.made += n; pay(w, n, `tins of ${g.tin.what}`); }
  if (w.player.auto || !isSmall(w)) return;
  g.friends = g.friends.filter((f) => isAlive(w.people[f.id]));
  g.nerve = lim(g.nerve + (g.nerve < 60 ? 3 : -1));
  if (g.rent) { g.rent.owed += era(w, 11); if (g.rent.owed > era(w, 34)) { g.rent.owed = 0; p.wealth = Math.max(0, p.wealth * 0.5); g.nerve = lim(g.nerve - 15); tell(c, 'Your boots are in a sack', 'She had been patient, she said, and she had. Your things were on the pavement in a sack, and somebody had already had the good belt. You are on a cousin\'s floor for now, and it cost you half of what you had to be let on to it.'); } }
  if (g.words && g.words.length < 40) for (let i = 0; i < 4; i++) g.words.push(String(g.words.length));
  if (g.parole && g.parole.until > w.day && !(g.parole.seen && w.day - g.parole.seen < 34) && w.day - (g.parole.seen ?? g.parole.until - 540) > 34) { if (++g.parole.missed >= 3) { g.parole.missed = 0; jail(c, p, 0.2, 'missing his parole'); return; } if (g.parole.missed === 2) tell(c, 'The man with your file', 'You have missed him twice. He has written "TWICE" and gone over it again in ink. If you miss him a third time you\'ll be explaining it to somebody through a grille.'); }
  if (g.collector?.how === 'pay' && !g.collector.done) { g.collector.months++; pay(w, -Math.min(p.wealth, g.collector.sum), 'the man in the good coat'); if (g.collector.months === 8) { known(w, o, 2, 2); tell(c, 'You know his round by heart', `Eight months behind the velvet collar, forty yards back. You know all twenty-six shops, what each of them pays, and that he skips the undertaker because he's superstitious. You could do it yourself. You could do it for less.`); g.collector.done = w.day; g.block = { ...g.block, round: 1 }; pay(w, era(w, 30), 'three shops that prefer you'); } }
  slips(c, g);
  const quiet = !w.pending.length && w.day - (g.trouble ?? -99) > (g.chances > 0 ? 40 : 24), t = monthsSince(w, w.player.started);
  const big = o && orgOf(w, o).tier;
  if (g.hunted && g.hunted.due <= w.day && w.outfits[g.hunted.by] && !w.outfits[g.hunted.by].dissolved) { raise(c, 'v2_hunted', { by: g.hunted.by }); g.trouble = w.day; return; }
  if (!quiet) return;
  const turn = () => { g.trouble = w.day; };
  if (!g.collector && t > 1.5 && (o || t > 5) && leads(w, o)) {
    const from = orgs(w, 1).sort((a, b) => Number(b.turf.includes(p.hood)) - Number(a.turf.includes(p.hood)))[0]; if (!from) return;
    const truth = rng.pick(['real', 'bluff', 'dropped']), h = newHouseFor(c, from.heritage, p.hood), man = makePerson(c, { sex: 'm', age: rng.int(31, 47), heritage: from.heritage, houseId: h.id, last: h.name, hood: p.hood, tier: 'full', role: 'enforcer', ...(truth === 'real' ? { outfitId: from.id, rank: 'associate' as const } : {}) });
    h.head = man.id; bumpGen(w); raise(c, 'v2_collector', { who: man.id, from: from.id, truth }); return turn();
  }
  if (!g.crate && g.nights >= 4 && leads(w, o)) { const from = rng.pick(orgs(w, 1)), who = members(w, from).filter((q) => q.rank === 'capo' || q.rank === 'boss' || q.rank === 'consigliere'); if (who.length) { raise(c, 'v2_crate', { who: rng.pick(who).id, from: from.id, what: rng.pick(CRATE) }); return turn(); } }
  if (g.crate?.stage === 2 && w.day - g.crate.found > 150 && isAlive(w.people[g.crate.owner])) { raise(c, 'v2_crate2', {}); return turn(); }
  if (leads(w, o) && big === 4) {
    const gg = (g.gang ??= {}); if (cred(orgOf(w, o!)) >= 15) gg.name = true; if (venuesOf(w, o!).length) gg.place = true;
    if (gg.place && gg.stranger && gg.name && !gg.night && members(w, o!).length >= 5) { raise(c, 'v2_gangnight', {}, true); return turn(); }
  }
  if (leads(w, o) && members(w, o!).length < 12 && g.nights >= 3 && rng.chance(0.18 + cred(orgOf(w, o!)) / 160 + (orgOf(w, o!).hot === 3 ? 0.3 : 0))) { const [kind, why] = rng.pick(WHY_JOIN), h = newHouseFor(c, rng.pick(w.hoods[p.hood].heritage), p.hood), q = makePerson(c, { sex: 'm', age: rng.int(16, 24), heritage: h.heritage, houseId: h.id, last: h.name, hood: p.hood, tier: 'full', role: 'runner' }); h.head = q.id; raise(c, 'v2_stranger', { who: q.id, kind, why }); return turn(); }
  if (big === 3 && leads(w, o)) { const next = Object.keys(HABITS).find((q) => orgOf(w, o!).habits?.[q] === undefined); if (next && rng.chance(0.3)) { raise(c, 'v2_habit', { q: next }); return turn(); } }
  if (leads(w, o) && members(w, o!).length >= 4 && w.day - (g.asked ?? -999) > 700 && t > 10) { const men = members(w, o!).filter((q) => q.id !== p.id && free(w, q)), low = men.reduce((s, q) => s + heeds(w, q, p), 0) / Math.max(1, men.length), who = men.sort((a, b) => skill(b, 'presence') - skill(a, 'presence'))[0]; if (who && low < 40 && rng.chance(0.2)) { raise(c, 'v2_aside', { who: who.id }); return turn(); } }
}

/** Trouble keeping quiet comes in steps: a sign, a slip, then the whole street knows. Each can be dealt with in time. */
function slips(c: Ctx, g: SmallGame) {
  const { w, rng } = c, o = mine(w);
  if (!o || !leads(w, o) || g.nights < 2) return;
  for (const f of g.friends) {
    const p = w.people[f.id]; if (!free(w, p) || p.outfitId !== o.id) continue;
    const h = heeds(w, p, me(w)) / 100, strain = (TAG[f.want].strains && !f.eased ? 0.05 : 0.01) + (has(p, 'spendthrift') || has(p, 'drinker') || has(p, 'addict') ? 0.05 : 0) + (has(p, 'proud') ? 0.02 : 0) - (has(p, 'humble') || has(p, 'shy') || has(p, 'content') || has(p, 'oldschool') ? 0.03 : 0), held = (g.orders.nospend ? 0.45 : 0) + (g.orders.hold ? 0.25 : 0) + (g.orders.hometell ? 0.15 : 0);
    const risk = Math.max(0, strain) * (1 - Math.min(0.92, held * h * 1.3));
    if (!f.slip) { if (rng.chance(risk)) f.slip = { step: 0, since: w.day }; continue; }
    if (rng.chance(h * 0.45)) { f.slip = undefined; continue; }
    if (f.slip.step === 0) { f.slip.step = 1; tell(c, `${p.first} has been shopping`, `${TAG[f.want].strains ? `It is about ${TAG[f.want].line}.` : `${p.first} bought a round for eleven people ${p.sex === 'f' ? 'she' : 'he'} had never met.`} The barber has asked where ${p.sex === 'f' ? 'a girl' : 'a boy'} like that gets the money. You could have a quiet word. You could have a loud one.`); }
    else { f.slip = undefined; noise(w, o, 'jobs', 16); known(w, o, 4, -5); tell(c, 'Everybody knows', `${p.first} told a girl, who has a sister, who does the ironing for a sergeant. There's a policeman on the corner now with a notebook, and he can spell.`); }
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
    gang: org?.tier === 4 && leads(w, o) ? [{ k: 'A place of your own', tip: 'A room where your gang can be found, such as a back room or a cellar. Look for "Get a place of your own" in what to do with the day. If your own streets are full, it offers the nearest ones. A place you took from somebody counts. The home you sleep in does not.', done: !!g.gang?.place || venuesOf(w, o!).length > 0 }, { k: 'A stranger who asks to join', tip: 'Somebody who did not grow up with you, and has heard there is something here. He comes by himself, some time after your third night out, and sooner when you are better known.', done: !!g.gang?.stranger }, { k: 'The street says your name', tip: `This is street cred, and it has to reach 15. You are at ${Math.round(cred(org))}. Nights that go well and favours on the block bring it up.`, done: !!g.gang?.name || cred(org) >= 15 }, { k: 'Five of you', tip: `Everybody in the gang, with you among them. There ${members(w, o!).length === 1 ? 'is one' : `are ${members(w, o!).length}`} of you now.`, done: members(w, o!).length >= 5 }] : undefined,
    crewless: !o,
  };
}
const offersFor = (z: Z, t: number) => offers(z, t, 'fr.talk', 'fr.ease', 'fr.word', 'fr.hard', 'fr.second').map((a) => named(z, t, a));
const offersOf = (z: Z) => offers(z, 0, 'st.crew', 'st.place', 'st.rent', 'st.parole', 'st.work', 'st.walk', 'st.step', 'st.cop', 'st.talkcop', 'st.tin');
const offers3 = (z: Z, t: number) => offers(z, t, 'kid.game', 'kid.truce', 'kid.scrap');

export const smallGame: Part = {
  key: 'small', wire, month: months, day: countIn, joined: countIn,
  pages: { street: streetView, names: (z) => (z.o ? nameIdeas(z.w, orgOf(z.w, z.o).hood, z.me).slice(0, 8) : []) },
  commands: {
    rename: (c, name) => rename(c, String(name ?? '')),
    order: (c, k) => { const g = gameOf(c.w), key = String(k); if (!ORDERS[key] || !leads(c.w, mine(c.w))) return ''; g.orders[key] = !g.orders[key]; return g.orders[key] ? `You said it once, on the step. ${ORDERS[key].label}.` : 'You have told them that they can stop.'; },
  },
  keep: (w) => { const g = v2(w).small; return g ? [...g.friends.map((f) => f.id), ...g.class1920, ...(g.collector ? [g.collector.who] : [])] : []; },
};
