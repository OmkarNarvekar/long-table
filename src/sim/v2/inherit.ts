// Handing it on, at every size. Money can be left to somebody. What is owed passes only to whoever was told about it, and the
// chair, the corner and the crew are lent: every one of them decides again. Then come the first hundred days, which end
// when people stop saying whose child you are.
import { evOpt as opt, registerSpecs } from '../events';
import { heirsOpen, heirState, namedHeir, readiness } from '../heirs';
import { splitOutfit } from '../family';
import { jail } from '../prison';
import { seatsOf } from '../seats';
import { He, he, him, his, nm } from '../text';
import { age, bumpGen, hatred, houseMembers, kinLabel, remember } from '../world';
import { KINDS } from './data/kinds';
import { NAMED, NOT_YET, OLD_MAN, PASS, STAGES, type Does, type Pick, type Scene } from './data/heirs';
import { join, leave, seats } from './gangs';
import { addFriend, gameOf, storyLine } from './small';
import type { HundredDays } from './types';
import { acts, anew, boss, cap, era, free, hands, heeds, isAlive, isInside, known, lim, loyalty, me, members, mine, noise, note, offers, orgOf, P, pay, raise, skill, tell, teach, v2, venuesOf, $, type Ctx, type Outfit, type Part, type Person, type World, type Z } from './kit';

const owed = (w: World) => (v2(w).owed ??= { told: [], met: [], deeds: 0 });
const snap = (w: World) => { const p = me(w), o = mine(w); v2(w).was = { id: p.id, outfit: o?.id ?? null, rank: p.rank, tier: o && orgOf(w, o).tier }; };
const kinOf = (w: World, p: Person) => houseMembers(w, p.houseId).filter((q) => q.id !== p.id && isAlive(q) && age(w, q) >= 14 && age(w, q) <= 45 && q.id !== p.father && q.id !== p.mother);

/** Who could go on from a small beginning: blood first, then his second, then whoever was there. */
export function nextOnes(w: World, dead: Person): Person[] {
  const g = v2(w).small; if (!g) return [];
  const was = v2(w).was, o = was?.outfit != null ? w.outfits[was.outfit] : undefined, ok = (p: Person | undefined): p is Person => isAlive(p) && p.id !== dead.id;
  const kids = kinOf(w, dead).filter((p) => p.father === dead.id || p.mother === dead.id), sibs = kinOf(w, dead).filter((p) => !kids.includes(p)).sort((a, b) => Number(b.outfitId === o?.id) - Number(a.outfitId === o?.id) || a.born - b.born);
  return [...new Set([...kids.filter((p) => age(w, p) >= 16), P(w, g.second), ...sibs.slice(0, 2), ...g.friends.map((f) => w.people[f.id]), ...(o ? members(w, o).slice(0, 2) : [])])].filter(ok).filter((p) => free(w, p) || isInside(w, p)).slice(0, 6);
}
/** The rule the base game asks when it has to choose. Bigger outfits keep the base game's own way: the heir who was named, then blood. */
export function successor(w: World, dead: Person): Person | undefined {
  if (!w.v2) return undefined; const small = v2(w).small && (v2(w).was?.tier ?? 4) >= 3;
  return small ? nextOnes(w, dead)[0] : houseMembers(w, w.player.houseId).some((p) => p.id !== dead.id && isAlive(p)) ? undefined : nextOnes(w, dead)[0];
}

/** Somebody else is the player now. What that costs depends on how well it was prepared. */
function takeOver(c: Ctx, dad: Person, how: HundredDays['how']) {
  const { w } = c, h = me(w), was = v2(w).was, o = was?.outfit != null ? w.outfits[was.outfit] : undefined, od = owed(w);
  const ready = lim(readiness(w, h) * 0.55 + od.told.length * 3 + od.met.length * 6 + od.deeds * 14 + (how === 'down' ? 12 : 0), 5, 95), lost = (100 - ready) / 100;
  const led = was?.rank === 'boss' && o && !o.dissolved, friend = h.houseId !== dad.houseId && h.birthHouse !== dad.houseId;
  // the money comes straight to you, as the page about it says
  if (how !== 'gone' && dad.wealth > 0) { const n = Math.round(dad.wealth); dad.wealth = 0; pay(w, n, `what ${dad.first} left you`); }
  // what nobody told you about is gone; enemies need no telling
  if (how === 'dead') for (const f of w.favours) if (f.status === 'open' && f.creditor === dad.id && !od.told.includes(f.id) && c.rng.chance(friend ? 0.9 : 0.6)) f.status = 'lapsed';
  if (led && was!.tier! >= 3) { if (h.outfitId !== o.id) join(c, o, h); const b = boss(w, o); if (b && b.id !== h.id && b.id !== dad.id) b.rank = 'associate'; o.boss = h.id; h.rank = 'boss'; h.capo = undefined; for (const p of members(w, o)) if (p.id !== h.id && p.rank === 'associate') p.capo = h.id; bumpGen(w); }
  const org = o && !o.dissolved ? orgOf(w, o) : undefined;
  if (org && led) { org.presence *= 1 - lost * 0.55; org.word *= 1 - lost * 0.3; for (const d of v2(w).deals) if (d.to === o.id) d.leash = lim(d.leash - lost * 32); }
  v2(w).days = { since: w.day, until: w.day + 100, dad: dad.id, who: h.id, signs: 0, seen: [], lost: Math.round(lost * 100), how, stage: 0, next: w.day + STAGES[0].day, weight: org ? org.presence : 0, dadTier: was?.tier ?? 4, friend };
  v2(w).owed = undefined; delete v2(w).law.quiet; if (v2(w).law.informant) v2(w).law.informant = undefined;
  storyLine(w, `${dad.first} ${how === 'dead' ? 'died' : how === 'down' ? 'stepped down' : 'went away'}. You are ${h.first} now.`);
  const g = v2(w).small; if (g) { g.friends = g.friends.filter((f) => f.id !== h.id); if (g.second === h.id) g.second = undefined; g.night = undefined; }
  const x = v2(w).work; if (x) { x.outing = undefined; x.loose = x.loose.filter((l) => l.who !== h.id); }
  if (how === 'dead' && g && (was?.tier ?? 4) >= 3 && nextOnes(w, dad).length > 1) { raise(c, 'v2_who', { dad: dad.id }); return; }
  settle(c);
}
/** After it is certain who: the men make up their minds, and each kind of outfit does it its own way. */
function settle(c: Ctx) {
  const { w, rng } = c, d = v2(w).days; if (!d) return; const h = me(w), dad = w.people[d.dad], o = mine(w), org = o && orgOf(w, o); d.who = h.id;
  teach(c, 'days', 'What he left you', 'Money comes straight to you. What people owed comes only if you were told about it. The chair, the corner and the men were only ever lent, and everybody is deciding again. You have about a hundred days in which they look at you. It is over when they stop saying whose child you are.');
  if (o && hands(w, o) && org!.tier >= 3) { const gone = members(w, o).filter((p) => p.id !== h.id && p.id !== dad.id && !rng.chance(lim((heeds(w, p, h) + loyalty(w, p.id, dad.id) * 0.2 + 34) / 100, 0.25, 0.97))); for (const p of gone.slice(0, Math.ceil(members(w, o).length * 0.4))) leave(w, p); if (gone.length) tell(c, 'They made up their minds within the week', `${gone.length === 1 ? `${nm(gone[0])} has` : `${gone.length} of them have`} stopped coming round. Nobody had a quarrel with you. They had come for ${dad.first}, and ${dad.first} isn't here.`); seats(c, o); }
  const kind = o && v2(w).was?.rank === 'boss' && org!.tier <= 2 ? PASS[org!.kind] : undefined; if (kind) raise(c, 'v2_pass', { kind: org!.kind });
  else if (!o && d.dadTier <= 2 && v2(w).was?.outfit != null && !w.outfits[v2(w).was!.outfit!].dissolved && age(w, h) >= 16) raise(c, 'v2_clean', {});
}

function words(w: World, t: string, d: HundredDays): string {
  const dad = w.people[d.dad], ab = P(w, d.seen[0]), came = P(w, d.seen[1]), test = P(w, d.seen[2]);
  const kin = d.friend ? dad.first : kinLabel(w, dad, me(w)) ?? dad.first;
  return t.replace(/\{dad\}\{n\}/g, dad.first).replace(/([Yy]our) \{dad\}/g, (_m, y: string) => (d.friend || !kinLabel(w, dad, me(w)) ? dad.first : `${y} ${kin}`)).replace(/\{dad\}/g, dad.first).replace(/\{him\}/g, him(dad)).replace(/\{his\}/g, his(dad)).replace(/\{absent\}/g, ab ? nm(ab) : 'one of the neighbours').replace(/\{came\}/g, came ? nm(came) : 'the old baker').replace(/\{test\}/g, test ? nm(test) : 'one of the regulars').replace(/(^|[.!?] )(one of the|the old)/g, (_m, a: string, b: string) => a + cap(b));
}
const cast = (c: Ctx, d: HundredDays) => { const { w } = c, h = me(w), o = mine(w), all = [...(o ? members(w, o) : []), ...(v2(w).small?.friends.map((f) => w.people[f.id]) ?? [])].filter((p) => p.id !== h.id && p.id !== d.dad && free(w, p)); const by = [...all].sort((a, b) => loyalty(w, a.id, h.id) - hatred(w, a.id, h.id) - loyalty(w, b.id, h.id) + hatred(w, b.id, h.id)); d.seen = [by[0]?.id ?? -1, by[by.length - 1]?.id ?? -1, by.slice(1).find((p) => p.sex === 'm')?.id ?? -1]; };   // the last one is written about a man
const chance = (w: World, p: Pick) => lim((p.base ?? 1) + (p.skill ? skill(me(w), p.skill) * 0.028 : 0) + (100 - (v2(w).days?.lost ?? 50)) / 500, 0.04, 0.97);
const options = (c: Ctx, s: Scene, d: HundredDays) => s.picks.map((p) => opt(p.key, words(c.w, p.label, d), words(c.w, p.hint, d)));
function choose(c: Ctx, s: Scene, k: string): string {
  const { w, rng } = c, d = v2(w).days!, p = s.picks.find((x) => x.key === k) ?? s.picks[0], r: Does = !p.skill || rng.chance(chance(w, p)) || !p.bad ? p.ok : p.bad;
  known(w, mine(w), r.presence ?? 0, r.word ?? 0); d.signs += r.signs ?? 0; me(w).standing = lim(me(w).standing + (r.signs ?? 0) * 2 + (r.presence ?? 0) * 0.4);
  if (r.money) pay(w, r.money > 0 ? era(w, 400) * r.money * (5 - d.dadTier) : Math.max(-me(w).wealth, era(w, 400) * r.money), r.money > 0 ? 'what was left to you' : 'something that was left to you');
  if (r.chair) chair(c, r.chair); return words(w, r.say, d);
}
/** Who sits in it, after an outfit has chosen in its own way. */
function chair(c: Ctx, how: NonNullable<Does['chair']>) {
  const { w } = c, h = me(w), o = mine(w); if (!o) return;
  const others = members(w, o).filter((p) => p.id !== h.id && p.id !== v2(w).days?.dad && free(w, p)).sort((a, b) => b.standing - a.standing), top = others[0];
  const crown = (p: Person) => { const b = boss(w, o); if (b && b.id !== p.id) b.rank = 'soldier'; for (const q of members(w, o)) if (q.id !== p.id && q.rank === 'boss') q.rank = 'soldier'; o.boss = p.id; p.rank = 'boss'; p.capo = undefined; p.standing = Math.max(p.standing, 60); };
  if (how === 'you') crown(h);
  else if ((how === 'other' || how === 'second') && top) { crown(top); for (const q of members(w, o)) if (how === 'second' && q.rank === 'underboss') q.rank = 'capo'; h.rank = how === 'second' ? 'underboss' : 'soldier'; if (how === 'second') h.capo = undefined; else h.capo = others.find((p) => p.rank === 'capo')?.id; }
  else if (how === 'leave') { if (o.boss === h.id && top) crown(top); leave(w, h); }
  else if (how === 'cell') { if (o.boss === h.id && top) crown(top); const few = members(w, o).filter((p) => p.id !== h.id && p.rank !== 'boss').sort((a, b) => loyalty(w, b.id, h.id) - loyalty(w, a.id, h.id)).slice(0, 5); splitOutfit(c, o, h, few, 'one telephone'); }
  bumpGen(w);
}

function weekly(c: Ctx) {
  const { w, rng } = c, was = v2(w).was, p = me(w);
  if (was && was.id !== p.id && isAlive(p)) { takeOver(c, w.people[was.id], isAlive(w.people[was.id]) ? 'gone' : 'dead'); snap(w); return; }
  if (isAlive(p)) snap(w);
  const d = v2(w).days; if (!d || d.done || !isAlive(p) || age(w, p) < 14 || w.pending.length) return;
  if (d.next <= w.day && d.stage < STAGES.length) { cast(c, d); const st = STAGES[d.stage++], n = Math.floor(rng.next() * st.scenes.length); d.next = STAGES[d.stage] ? Math.max(w.day + 9, d.since + STAGES[d.stage].day) : d.until; raise(c, 'v2_days', { st: d.stage - 1, n }); return; }
  if (d.stage >= STAGES.length && w.day >= d.until) { if (d.signs >= 3 || w.day - d.since > 700) { d.done = true; const o = mine(w); known(w, o, 8 + (100 - d.lost) / 8, 6); note(w, `People have stopped saying whose child ${nm(p)} is.`, [p], 2, true, `${nm(p)} has a name of ${his(p)} own`); storyLine(w, 'They use your own name now.'); tell(c, 'Your own name', words(w, rng.pick(NAMED), d)); } else { d.until = w.day + 90; d.signs++; tell(c, 'A hundred days', words(w, NOT_YET, d)); } return; }
  const dad = w.people[d.dad]; if (d.how === 'down' && isAlive(dad) && rng.chance(0.05)) raise(c, 'v2_oldman', { n: Math.floor(rng.next() * OLD_MAN.length) });
}

function wire() {
  registerSpecs({
    v2_who: {
      title: () => 'Who goes on', text: (c, x) => { const d = w0(c, x); return `They have put ${d.first} in the ground, and it is still raining. ${d.first} was ${age(c.w, d)}. There isn't any house to go on with, or any business. There's a step, and the people who used to sit on it. One of them will get up and do something about it.`; },
      options: (c, x) => { const { w } = c, d = w0(c, x); return [me(w), ...nextOnes(w, d).filter((p) => p.id !== me(w).id)].slice(0, 5).map((p) => { const kin = kinLabel(w, p, d), g = v2(w).small; return opt(String(p.id), `${nm(p)}, ${age(w, p)}`, `${kin ? cap(`${his(d)} ${kin}`) : g?.second === p.id ? `${cap(his(d))} second` : 'A friend, who was there'}. ${kin ? 'Has the name, and a reason.' : 'Has the men, or some of them. The family will watch what happens to it.'}`); }); },
      auto: (c) => String(me(c.w).id),
      resolve: (c, x, k) => { const { w } = c, dad = w0(c, x), h = w.people[Number(k)], d = v2(w).days!, before = me(w); if (isAlive(h) && h.id !== before.id) { const o = mine(w); w.player.charId = h.id; w.player.houseId = h.houseId; if (o && o.boss === before.id) { if (h.outfitId !== o.id) join(c, o, h); before.rank = 'associate'; before.capo = h.id; o.boss = h.id; h.rank = 'boss'; h.capo = undefined; } d.friend = h.houseId !== dad.houseId && h.birthHouse !== dad.houseId; const g = gameOf(w); if (!g.friends.some((f) => f.id === before.id) && before.outfitId === h.outfitId) { const his = g.friends.find((f) => f.id === h.id); if (his) g.friends.push({ ...his, id: before.id }); else addFriend(c, before); } g.friends = g.friends.filter((f) => f.id !== h.id && f.id !== undefined); bumpGen(w); } snap(w); v2(w).was!.rank = 'boss'; settle(c); return d.friend ? `You are ${nm(me(w))}. You went to see ${dad.first}'s mother. She gave you ${his(dad)} coat, and it nearly fits.` : `You are ${nm(me(w))}. You've got ${his(dad)} coat, and it nearly fits.`; },
    },
    v2_pass: { title: (c, x) => PASS[x.kind as 'set']!.title, text: (c, x) => words(c.w, PASS[x.kind as 'set']!.text, v2(c.w).days!), options: (c, x) => options(c, PASS[x.kind as 'set']!, v2(c.w).days!), auto: (_c, x) => PASS[x.kind as 'set']!.picks[0].key, resolve: (c, x, k) => choose(c, PASS[x.kind as 'set']!, k) },
    v2_days: { title: (c, x) => words(c.w, STAGES[Number(x.st)].scenes[Number(x.n)].title, v2(c.w).days!), text: (c, x) => words(c.w, STAGES[Number(x.st)].scenes[Number(x.n)].text, v2(c.w).days!), options: (c, x) => options(c, STAGES[Number(x.st)].scenes[Number(x.n)], v2(c.w).days!), auto: (_c, x) => STAGES[Number(x.st)].scenes[Number(x.n)].picks[0].key,
      resolve: (c, x, k) => { const { w } = c, d = v2(w).days!, ab = P(w, d.seen[0]), came = P(w, d.seen[1]), h = me(w); if (STAGES[Number(x.st)].key === 'funeral') { if (came) remember(w, h.id, came.id, { kind: 'bond', act: 'v2_buried', w: 9 }); if (ab) remember(w, h.id, ab.id, { kind: 'slight', act: 'v2_too_soon', w: 6 }); } return choose(c, STAGES[Number(x.st)].scenes[Number(x.n)], k); } },
    v2_clean: {
      title: () => 'The one they kept out of it', text: (c) => { const d = v2(c.w).days!, dad = c.w.people[d.dad]; return `You were never told anything, and you learned early not to ask. ${dad.first} used to say that one of you was going to have clean hands. Now there are two men in the hall with their hats off. They'd like to know if you are coming. They won't ask twice, and the taller one looks as if he hopes that you'll say no.`; },
      options: () => [opt('in', 'Get your coat', 'You\'ll start near the bottom, with a famous name.'), opt('corner', 'Go down to the corner yourself', 'On your own, with whoever turns up.'), opt('out', 'Stay out of it', 'There\'s money, and a good name for nobody in particular. The door stays open.')], auto: () => 'in',
      resolve: (c, _x, k) => { const { w } = c, d = v2(w).days!, h = me(w), id = v2(w).was?.outfit, dadO = Object.values(w.outfits).find((o) => !o.dissolved && o.id === (w.people[d.dad].outfitId ?? id)); if (k === 'in' && dadO) { join(c, dadO, h, 'associate'); h.standing = Math.max(h.standing, 18); const cp = members(w, dadO).filter((p) => p.rank === 'capo').sort((a, b) => loyalty(w, b.id, d.dad) - loyalty(w, a.id, d.dad))[0]; h.capo = cp?.id ?? dadO.boss; d.signs++; return 'You got your coat. The taller one held the door, and looked at the floor. In the car somebody gave you a hat. It had been your size all along.'; } if (k === 'corner') { d.signs++; h.skills.nerve = Math.min(18, h.skills.nerve + 1); return 'You said that you\'d walk. By the time you got to the corner there were two boys there who had heard whose child you were, and one who hadn\'t. You liked that one best.'; } return 'You thanked them, and shut the door. You could hear them on the path, not saying anything. Then you heard them laugh, and it sounded like relief.'; },
    },
    v2_oldman: {
      title: (c) => `${c.w.people[v2(c.w).days!.dad].first} is only there for the warm`, text: (c, x) => words(c.w, OLD_MAN[Number(x.n)], v2(c.w).days!),
      options: () => [opt('ask', 'Ask his advice, where people can see', 'He\'s earned it. It puts off your own day.'), opt('word', 'Have a word with him, at home', 'It may hurt him.'), opt('chair', 'Move the radiator', 'Everybody will understand.')], auto: () => 'ask',
      resolve: (c, _x, k) => { const { w, rng } = c, d = v2(w).days!, dad = w.people[d.dad], h = me(w); if (k === 'ask') { known(w, mine(w), 0, 5); d.until += 10; remember(w, dad.id, h.id, { kind: 'bond', act: 'asked_advice', w: 6 }); return `${He(dad)} gave it, and it was good. ${He(dad)} was so pleased that ${he(dad)} did it again, later, about the soup.`; } if (k === 'word') { if (rng.chance(0.45 + skill(h, 'presence') / 50)) { d.signs++; known(w, mine(w), 4); return `${He(dad)} looked at ${his(dad)} hands. "I know," ${he(dad)} said. "I hear myself doing it." ${He(dad)} comes on Thursdays now, and plays cards.`; } remember(w, dad.id, h.id, { kind: 'slight', act: 'kept_waiting', w: 10 }); return `${He(dad)} said that ${he(dad)} had only been keeping it warm for you. ${He(dad)} has not come in since, and everybody asks where ${he(dad)} is.`; } d.signs++; known(w, mine(w), 6, -6); remember(w, dad.id, h.id, { kind: 'humiliation', act: 'kept_waiting', w: 16 }); return `Two men carried it out while ${he(dad)} was at lunch. ${He(dad)} came back, and stood where it had been for a while with ${his(dad)} coat on.`; },
    },
  }, { v2_oldman: 'notices' });
}
const w0 = (c: Ctx, x: Record<string, unknown>) => c.w.people[Number(x.dad)];

// ------------------------------------------------------------------ getting somebody ready, and going

/** The one who comes after: the named heir, or in a small outfit the second. */
const next = (z: Z): Person | undefined => namedHeir(z.w) ?? ((v2(z.w).was?.tier ?? 4) >= 3 ? P(z.w, v2(z.w).small?.second) : undefined);
const need = (z: Z) => { const h = next(z); return !h || !isAlive(h) ? 'You have not said who comes after you.' : isInside(z.w, h) ? `${He(h)} is locked up.` : undefined; };
const untold = (z: Z) => z.w.favours.filter((f) => f.status === 'open' && f.creditor === z.me.id && !owed(z.w).told.includes(f.id) && isAlive(z.w.people[f.debtor]));
/** Hand it over without a funeral. */
function handOver(z: Z, how: 'down' | 'gone'): string {
  const { w, me: dad, o } = z, h = next(z)!; snap(w);
  if (o && o.boss === dad.id) { if (h.outfitId !== o.id) join(z.c, o, h); for (const p of members(w, o)) if (p.rank === 'boss') p.rank = 'soldier'; o.boss = h.id; h.rank = 'boss'; h.capo = undefined; if (how === 'down') { dad.rank = members(w, o).some((p) => p.rank === 'consigliere') || orgOf(w, o).tier === 4 ? 'soldier' : 'consigliere'; dad.capo = undefined; } }
  w.player.charId = h.id; if (h.houseId !== w.player.houseId) w.player.houseId = h.houseId; w.player.heir = undefined; bumpGen(w);
  note(w, how === 'down' ? `${nm(dad)} has stepped down, and is sitting by the radiator. ${nm(h)} has the chair.` : `${nm(dad)} isn't there any more, and ${nm(h)} is.`, [dad, h], 3, true, `${h.first} comes after ${dad.first}`);
  takeOver(z.c, dad, how); snap(w); return how === 'down' ? `You took off your hat and put it on ${h.first}'s head. It was too big. You are ${h.first} now, and you can hardly see.` : `You are ${h.first} now. There was a note on the table, and all it said was where the keys were.`;
}
const oldEnough = (z: Z) => need(z) ?? (age(z.w, next(z)!) < 18 ? `${He(next(z)!)} is ${age(z.w, next(z)!)}.` : undefined);
acts('ih', {
  tell: { label: 'Tell the one who comes after you', hint: 'Who owes you, and what for. What you never say dies with you.', hours: 1, tip: 'What people owe you passes only to whoever knows about it. Your enemies will remember by themselves.', can: need, subs: (z) => untold(z).slice(0, 10).map((f) => ({ key: String(f.id), label: `What ${nm(z.w.people[f.debtor])} owes you`, hint: f.size === 'life' ? 'It\'s the biggest kind.' : f.size === 'large' ? 'It is worth having.' : 'A small thing. They add up.' })), run: (z, _t, a) => { const h = next(z)!; owed(z.w).told.push(Number(a)); remember(z.w, h.id, z.me.id, { kind: 'bond', act: 'v2_told', w: 5 }); return age(z.w, h) < 16 ? `You told ${him(h)} in the car. ${He(h)} is ${age(z.w, h)}. ${He(h)} didn't say anything for four streets, and then asked if everybody knew.` : anew(z.c, 'v2:told', [`You told ${him(h)} on a walk, with the dog between you. ${He(h)} wanted to write it down, and you took the pencil away.`, `${He(h)} said that ${he(h)} had always wondered why he sent a ham.`, `You told ${him(h)} twice, and made ${him(h)} say it back.`]); } },
  intro: { label: 'Introduce them to somebody in office', hint: 'A judge who met your heir at a christening might pick up the telephone.', hours: 2, price: (z) => era(z.w, 40), can: need, subs: (z) => (z.o ? seatsOf(z.w).filter((s) => s.payroll[z.o!.id] !== undefined && s.holder !== undefined && isAlive(P(z.w, s.holder)) && !owed(z.w).met.includes(s.holder)) : []).slice(0, 10).map((s) => ({ key: String(s.holder), label: nm(z.w.people[s.holder!]), hint: s.title })), run: (z, _t, a) => { const h = next(z)!, x = z.w.people[Number(a)]; owed(z.w).met.push(x.id); remember(z.w, x.id, h.id, { kind: 'bond', act: 'v2_introduced', w: 14 }); remember(z.w, h.id, z.me.id, { kind: 'bond', act: 'v2_introduced', w: 5 }); return `${nm(x)} shook ${h.first}'s hand, and then kept hold of it and turned ${him(h)} to the light. "Yes," ${he(x)} said. "I see it."`; } },
  deed: { label: 'Let them do something of their own', hint: 'One thing that came off is worth more than ten introductions. It may not come off.', hours: 1, hard: true, can: (z) => oldEnough(z) ?? ((z.v.tried?.[3] ?? 0) > z.w.day - 240 ? 'Let the last one settle.' : undefined), odds: (z) => deedOdds(z), run: (z) => { const h = next(z)!, p = deedOdds(z); (z.v.tried ??= {})[3] = z.w.day; if (z.rng.chance(p)) { owed(z.w).deeds++; h.standing = Math.min(100, h.standing + 9); h.wealth += era(z.w, 120); known(z.w, z.o, 3, 2); return anew(z.c, 'v2:deed', [`${h.first} came home at four in the morning, and ate everything in the kitchen, and didn't tell you a thing about it. You heard about it from three people before breakfast.`, `You sat up. You heard the car, and then somebody whistling. ${h.first} doesn't whistle.`, `It came off. ${He(h)} did it in a way that you wouldn't have, and it was better. You have not told ${him(h)} that yet.`]); } h.standing = Math.max(0, h.standing - 3); noise(z.w, z.o, 'jobs', 9); if (z.rng.chance(0.3)) { jail(z.c, h, 0.4, 'something of his own'); return `The telephone rang at five. ${h.first} was at the station, and very polite. ${He(h)}'ll be a few months. ${He(h)} asked you not to tell ${his(h)} mother.`; } h.health = Math.max(20, h.health - 25); return `${h.first} came home with one shoe. You asked about it, and ${he(h)} said that ${he(h)} had learnt something. You didn't ask what.`; } },
  down: { label: 'Step down', hint: 'Hand it over while you can still see their face. You go on as the one who comes after you.', hard: true, hours: 1, tip: 'The old one keeps a place by the radiator, and gives advice, and people will go on asking him first for a while.', can: (z) => (z.me.rank !== 'boss' ? '' : oldEnough(z)), run: (z) => handOver(z, 'down') },
  cell: { label: 'Let them run it from now on', hint: 'You\'ve been running it through whoever visits. They\'ve started to forget to ask.', hard: true, anywhere: true, can: (z) => (!isInside(z.w, z.me) || z.me.rank !== 'boss' ? '' : oldEnough(z)), run: (z) => handOver(z, 'gone') },
  vanish: { label: 'Disappear', hint: 'A boat, a border, another name. You go on as the one you leave behind, who will have to live it down.', hard: true, hours: 2, can: (z) => (z.me.standing < 25 && z.me.rank !== 'boss' ? '' : oldEnough(z)), run: (z) => { const dad = z.me, r = handOver(z, 'gone'); leave(z.w, dad); dad.hiding = z.w.day + 365 * 40; dad.wealth *= 0.3; known(z.w, mine(z.w), -4, -10); return r; } },
});
const deedOdds = (z: Z) => { const h = next(z); return h ? lim(0.28 + (skill(h, 'nerve') + skill(h, 'cunning')) / 60 + readiness(z.w, h) / 400, 0.1, 0.92) : 0; };

export function heirsView(z: Z) {
  const { w } = z, h = next(z), od = owed(w), d = z.v.days, o = z.o, k = o && KINDS[orgOf(w, o).kind], st = heirState(w);
  return {
    who: h?.id, named: !!st.id, ready: h ? readiness(w, h) : 0, open: heirsOpen(w).slice(0, 8).map((p) => p.id), next: nextOnes(w, z.me).map((p) => p.id),
    piles: [
      { label: 'Yours', line: 'The cash, the house, the clean businesses.', how: 'It goes straight to them.', n: $(z.me.wealth) },
      { label: 'Owed to you', line: 'Favours and debts.', how: 'Only what you have told them about.', n: `${od.told.length} told, ${untold(z).length} not` },
      { label: 'Lent to you', line: o ? `${cap(o.name)}: ${members(w, o).length} people and ${venuesOf(w, o).length} doors.` : 'Your corner, and your name.', how: 'Everybody decides again.', n: k?.passes.how ?? 'Whoever was there' } ],
    kind: k ? { label: k.label, how: k.passes.how, line: k.passes.line } : undefined, prep: { told: od.told.length, met: od.met.length, deeds: od.deeds },
    acts: offers(z, 0, 'ih.tell', 'ih.intro', 'ih.deed', 'ih.down', 'ih.cell', 'ih.vanish'),
    days: d && !d.done ? { dad: d.dad, day: w.day - d.since, signs: Math.min(3, d.signs), lost: d.lost, how: d.how } : undefined,
  };
}

export const inherit: Part = { key: 'inherit', wire, week: weekly, pages: { heirs: heirsView }, keep: (w) => { const d = v2(w).days, p = v2(w).was; return [d?.dad, p?.id, P(w, v2(w).small?.second)?.id].filter((x): x is number => x !== undefined); } };
