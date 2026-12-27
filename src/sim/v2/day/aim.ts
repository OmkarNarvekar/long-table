// Something of his own to want. He chooses it, it takes years, and sooner or later somebody finds out. A man who knows what you want
// can help you to it or get in the way of it, and either is worth more to him than your street.
import { evOpt as opt, registerSpecs } from '../../events';
import { makePerson } from '../../gen';
import { addressLevel } from '../../kit';
import { He, he, him, nm } from '../../text';
import type { World } from '../../types';
import { age, hatredOf, isInside, remember } from '../../world';
import { craftOf, present } from '../craft';
import { KINDS_OF_NIGHT } from '../plays/kit';
import { AIM_KEYS, AIMS, type AimKey } from '../data/aims';
import { about } from '../heard';
import { rate, regardOf } from '../regard';
import { addFriend, isSmall } from '../small';
import { cases, cold } from '../trail';
import type { AimV2 } from '../types';
import { acts, big, boss, cap, era, free, isAlive, known, leads, lim, me, members, mine, offers, orgOf, orgs, P, pay, raise, skill, tell, v2, yearOf, $, type Ctx, type Part, type Person, type Z } from '../kit';
import { dayOf, fill, goodIn, jotDay, lead, moveGood } from './kit';

const aimOf = (w: World): AimV2 | undefined => v2(w).day?.aim;
const kids = (w: World) => me(w).children.map((id) => w.people[id]).filter((p) => isAlive(p));
const clean = (w: World, years: number) => kids(w).filter((p) => p.outfitId === null && age(w, p) >= years && !isInside(w, p)).sort((a, b) => age(w, b) - age(w, a))[0];
const nerve = (w: World, n: number) => { const g = v2(w).small; if (g) g.nerve = lim(g.nerve + n); };
/** How a man stands, all together: his rank, his money and his freedom. */
const standing = (w: World, p: Person | undefined) => (!isAlive(p) || isInside(w, p) ? 0 : { none: 10, associate: 20, soldier: 35, capo: 60, consigliere: 70, underboss: 75, boss: 100 }[p.rank as string] ?? 20);
const nobody = (w: World) => me(w).outfitId === null && !cases(w).some((k) => k.man !== undefined);

interface Rule { can?: (w: World) => boolean; at: (w: World, a: AimV2) => boolean[]; /** What a friend could do about it, and an enemy. */ help: (c: Ctx, a: AimV2) => string; harm: (c: Ctx, a: AimV2) => string }
const cash = (n: number) => (c: Ctx) => { pay(c.w, era(c.w, n), 'from somebody who wants to be helpful'); return `There was ${$(era(c.w, n))} in it, in an envelope with nothing on it.`; };
const loss = (n: number) => (c: Ctx) => { const v = Math.min(me(c.w).wealth, Math.max(era(c.w, n), me(c.w).wealth * 0.2)); pay(c.w, -v, 'gone from the house'); return `Somebody has been in your room. ${$(v)} has gone, and they'd made the bed.`; };
const RULES: Record<AimKey, Rule> = {
  kin: { can: (w) => yearOf(w.day) < 1966 && !['anglo', 'black'].includes(me(w).heritage), at: (_w, a) => [(a.paid ?? 0) >= 1, (a.paid ?? 0) >= 2, a.who !== undefined], help: (_c, a) => { a.paid = Math.min(2, (a.paid ?? 0) + 1); return '{He} knows a man in an office. It\'s been stamped, and nobody asked you for anything.'; }, harm: (_c, a) => { if (a.ship === undefined) a.paid = Math.max(0, (a.paid ?? 0) - 1); else a.ship += 60; return 'There\'s been a letter from the shipping people. There\'s a question about the papers. There wasn\'t one last week.'; } },
  house: { can: (w) => addressLevel(w) < 2, at: (w) => [me(w).wealth >= era(w, 900) || addressLevel(w) >= 1, addressLevel(w) >= 1, addressLevel(w) >= 2], help: cash(220), harm: loss(120) },
  wife: { can: (w) => !kids(w).some((p) => age(w, p) >= 16), at: (w) => [free(w, P(w, me(w).spouse)) || kids(w).length > 0, kids(w).length > 0, kids(w).some((p) => age(w, p) >= 16)], help: cash(160), harm: loss(90) },
  judge: { can: (w) => !clean(w, 30), at: (w) => [kids(w).length > 0, !!clean(w, 18), !!clean(w, 30)], help: cash(180), harm: loss(110) },
  ruin: { at: (w, a) => { const p = P(w, a.who), n = standing(w, p); return [a.who !== undefined, n < (a.was ?? 0) * 0.8 || n === 0, n === 0]; }, help: (c, a) => { const p = P(c.w, a.who), l = p && lead(c, p.hood, undefined); return l ? `{He} told you where ${nm(p)} keeps things. “${l}” is on The Work page.` : '{He} told you a story that you hadn\'t heard, and you\'ll find a use for it.'; }, harm: (c, a) => { const p = P(c.w, a.who); if (p && isAlive(p)) remember(c.w, p.id, me(c.w).id, { kind: 'slight', act: 'v2_wants_me', w: 14 }); return `${p ? nm(p) : 'He'} has been told. He sent you a wreath, with your name spelt right.`; } },
  firm: { can: (w) => (v2(w).day?.post?.stage ?? 0) < 3, at: (w) => [1, 2, 3].map((n) => (v2(w).day?.post?.stage ?? 0) >= n), help: (c) => { const x = dayOf(c.w).post; if (!x) return cash(120)(c); x.trust = lim(x.trust + 24); return `{He} had a word at ${x.name}. They've begun to call you by your first name.`; }, harm: (c) => { const x = dayOf(c.w).post; if (!x) return loss(80)(c); x.trust = lim(x.trust - 24); return `Somebody has been to see them at ${x.name}, about you. They've moved your coat to a different hook.`; } },
  best: { can: (w) => regardOf(w) < 50, at: (w) => [KINDS_OF_NIGHT.some((k) => craftOf(w, present(w), k) >= 40), regardOf(w) >= 25, regardOf(w) >= 50], help: (c, a) => { const p = P(c.w, a.known); if (p) rate(c.w, p, 16, 'in', 'has told two people about you, and chose them carefully.'); return '{He} has told two people about you. {He} chose them carefully.'; }, harm: (c) => { known(c.w, mine(c.w), 6, -4); return '{He} has told everybody. There are children on your street who can say what you did in March.'; } },
  street: { can: (w) => goodIn(w, me(w).hood) < 85, at: (w) => [30, 60, 85].map((n) => goodIn(w, me(w).hood) >= n), help: (c) => { moveGood(c.w, me(c.w).hood, 16); return 'A lorry came, and four men gave out coal, and they said that it was from you.'; }, harm: (c) => { moveGood(c.w, me(c.w).hood, -16); return 'Four men went down your street, breaking things, and they said that it was from you.'; } },
  table: { can: (w) => { const o = mine(w); return !o || orgOf(w, o).tier > 1; }, at: (w) => { const o = mine(w), t = o && leads(w, o) ? orgOf(w, o).tier : 5; return [t <= 3, t <= 2, t <= 1]; }, help: (c) => { known(c.w, mine(c.w), 9, 7); return '{He} has begun to mention you, at the kind of dinner where being mentioned is the point.'; }, harm: (c) => { known(c.w, mine(c.w), 0, -14); return '{He} has told them a story about you and some money. It isn\'t true. It\'s a good story.'; } },
  out: { at: (w, a) => [(v2(w).day?.post?.stage ?? 0) >= 3, (v2(w).day?.post?.stage ?? 0) >= 3 && !cases(w).some((k) => k.man !== undefined), a.clear !== undefined && w.day - a.clear >= 365], help: (c) => { const k = cases(c.w).filter((q) => q.man !== undefined).sort((a, b) => b.hot - a.hot)[0]; if (!k) return cash(200)(c); const l = k.label; cold(c, k); return `There was a file about “${l}”. There isn't now.`; }, harm: loss(150) },
};

/** People he might want finished: whoever he hates, and whoever has made an enemy of his outfit. */
function marks(w: World): Person[] {
  const p = me(w), o = mine(w), hate = Object.keys(w.rels).filter((k) => k.startsWith(`${p.id}>`)).map((k) => w.people[Number(k.split('>')[1])]).filter((q) => q && free(w, q) && q.outfitId !== o?.id).map((q) => ({ q, n: hatredOf(w.rels[`${p.id}>${q.id}`]) })).filter((x) => x.n > 8);
  const foes = orgs(w).filter((x) => x !== o && isAlive(boss(w, x))).map((x) => ({ q: boss(w, x)!, n: 4 + (o?.grudges?.[x.id] ?? 0) + (o ? x.grudges?.[o.id] ?? 0 : 0) / 2 + (x.turf.includes(p.hood) ? 3 : 0) }));
  return [...new Set([...hate, ...foes].sort((a, b) => b.n - a.n).map((x) => x.q))].slice(0, 8);
}
export function choose(w: World, key: AimKey, who?: number) {
  const a: AimV2 = { key, since: w.day, step: 0, who, was: who === undefined ? undefined : standing(w, P(w, who)) }; dayOf(w).aim = a; me(w).ambition = { kind: AIMS[key].kind, since: w.day, target: who }; return a;
}
const who = (w: World, a: AimV2): Person | undefined => (a.key === 'wife' ? kids(w).sort((x, y) => age(w, y) - age(w, x))[0] : a.key === 'judge' ? clean(w, 18) ?? kids(w)[0] : P(w, a.who));
const words = (w: World, a: AimV2, s: string) => { const p = who(w, a); return fill(w, s.replace(/\{dad\}/g, me(w).sex === 'f' ? 'mother' : 'father'), { n: p }); };

/** One of his own blood, off the boat. */
function arrive(c: Ctx, a: AimV2) {
  const { w, rng } = c, p = me(w), q = makePerson(c, { sex: rng.chance(0.7) ? 'm' : 'f', age: rng.int(17, 25), heritage: p.heritage, houseId: p.houseId, last: w.houses[p.houseId]?.name ?? p.last, hood: p.hood, tier: 'full', role: 'idle', father: p.father, mother: p.mother });
  a.who = q.id; remember(w, q.id, p.id, { kind: 'debt', act: 'v2_sent_for', w: 30 }); remember(w, p.id, q.id, { kind: 'bond', act: 'v2_came_over', w: 20 }); if (isSmall(w)) addFriend(c, q);
}
/** For the Back Room: the step that he is on is done. */
export function step(c: Ctx) { const a = aimOf(c.w); if (!a) return; if (a.key === 'kin' && a.step === 2 && a.who === undefined) arrive(c, a); check(c, a.step); }
export function check(c: Ctx, given = -1) {
  const { w } = c, a = aimOf(w); if (!a) return; const d = AIMS[a.key];
  if (a.key === 'out') a.clear = nobody(w) ? a.clear ?? w.day : undefined;
  if (a.key === 'kin' && (a.paid ?? 0) >= 2) { a.ship ??= w.day + 40; if (a.ship <= w.day && a.who === undefined) arrive(c, a); }
  const done = RULES[a.key].at(w, a).map((x, i) => x || i === given);
  while (a.step < 2 && done[a.step]) { const n = a.step++; nerve(w, 8); tell(c, d.label, words(w, a, d.news[n])); }
  if (a.step === 2 && done[2]) {
    const x = dayOf(w); x.aim = undefined; x.dones.push(a.key); nerve(w, 30); known(w, mine(w), 0, 5); jotDay(w, `${d.label}. You did it.`);
    tell(c, d.label, `${words(w, a, d.done)}\n\nYou'd wanted it since ${yearOf(a.since)}.${a.key === 'kin' ? ` ${a.who !== undefined && isSmall(w) ? 'There\'s another chair on the step.' : ''}` : ' You\'ll have to think of something else to want.'}`);
  }
}
function week(c: Ctx) { const { w } = c; if (!isAlive(me(w)) || w.player.auto) return; if (aimOf(w)) check(c); }
function month(c: Ctx) {
  const { w, rng } = c, a = aimOf(w); if (!a || a.known !== undefined || w.player.auto || !free(w, me(w)) || w.day - a.since < 60 || !rng.chance(a.told ? 0.2 : 0.07) || !big(w)) return;
  const pool = orgs(w, 1, 2, 3).filter((o) => o !== mine(w)).flatMap((o) => members(w, o).filter((p) => (p.rank === 'capo' || p.rank === 'boss') && free(w, p) && p.id !== a.who).map((p) => ({ p, n: (o.turf.includes(me(w).hood) ? 4 : 1) + (o.grudges?.[mine(w)?.id ?? -1] ?? 0) / 20 }))), it = rng.weighted(pool, (q) => q.n)?.p;
  if (it) { a.known = it.id; raise(c, 'v2_aim', { who: it.id, key: a.key }); }
}

const X = (z: Z) => aimOf(z.w)!;
acts('am', {
  choose: { label: 'Decide what you want', hint: 'Something of your own. It\'ll take years.', tip: 'Each has three steps, and the first two are worth something by themselves. It changes what you hear about on your street. In time somebody will find out what it is, and offer to help, or get in the way.', can: (z) => (X(z) ? '' : undefined),
    subs: (z) => [...AIM_KEYS.filter((k) => k !== 'ruin' && !dayOf(z.w).dones.includes(k) && (RULES[k].can?.(z.w) ?? true)).map((k) => ({ key: k as string, label: AIMS[k].label, hint: AIMS[k].line })), ...marks(z.w).map((p) => ({ key: `ruin:${p.id}`, label: `${nm(p)}, ruined`, hint: p.outfitId === null ? 'You have your reasons.' : `${p.rank === 'boss' ? 'He runs' : 'He\'s with'} ${z.w.outfits[p.outfitId].name}.`.replace(/^He/, He(p)) }))],
    run: (z, _t, k) => { const [key, id] = k.split(':'), a = choose(z.w, key as AimKey, id === undefined ? undefined : Number(id)); check(z.c); return `${AIMS[a.key].line} You haven't told anybody. You said it to yourself on the stairs, and then you looked to see who was behind you.`; } },
  fare: { label: (z) => ((X(z).paid ?? 0) === 0 ? 'Pay for the passage' : 'Pay for the papers'), hint: 'To a man at a window, who counts it with his thumb.', hours: 1, price: (z) => era(z.w, 85), can: (z) => { const a = X(z); return !a || a.key !== 'kin' || (a.paid ?? 0) >= 2 ? '' : undefined; }, run: (z) => { const a = X(z); a.paid = (a.paid ?? 0) + 1; check(z.c); return a.paid === 1 ? 'One passage, steerage, with a blanket. You wrote the letter yourself, and it took you four goes to make it sound as if it had been easy.' : 'There were eleven forms. In the space for "purpose" you put "dinner".'; } },
  tell: { label: 'Tell somebody', hint: 'It gets heavy, by yourself.', hours: 1, can: (z) => (!X(z) || X(z).told ? '' : undefined), tip: 'It steadies you, and binds you to whoever you tell. It also makes it likelier that somebody else hears.', subs: (z) => [...(v2(z.w).small?.friends.map((f) => z.w.people[f.id]) ?? []), P(z.w, z.me.spouse)].filter((p): p is Person => free(z.w, p)).map((p) => ({ key: String(p.id), label: nm(p) })),
    run: (z, _t, k) => { const p = z.w.people[Number(k)]; X(z).told = true; nerve(z.w, 9); remember(z.w, p.id, z.me.id, { kind: 'bond', act: 'v2_told_me', w: 12 }); return `You told ${nm(p)}, on the roof. ${He(p)} didn't laugh. ${He(p)} thought about it, and told you what ${he(p)} wants, and it was a horse.`; } },
  drop: { label: 'Let it go', hint: 'You were younger.', hard: true, can: (z) => (X(z) ? undefined : ''), run: (z) => { const a = X(z); dayOf(z.w).aim = undefined; nerve(z.w, -8); jotDay(z.w, `${AIMS[a.key].label}. You've stopped thinking about it.`); return 'You\'ve stopped thinking about it. You noticed on Thursday that you had.'; } },
});

function wire() {
  registerSpecs({
    v2_aim: {
      title: (_c, x) => `He knows what you want${x.key === 'ruin' ? ', and who' : ''}`,
      text: (c, x) => { const { w } = c, p = w.people[Number(x.who)], o = p.outfitId === null ? undefined : w.outfits[p.outfitId], a = aimOf(w), t = a?.key === 'ruin' ? P(w, a.who) : undefined; return `${nm(p)}${o ? `, who's with ${o.name},` : ''} was sitting in the café when you came in, at the table that you like. ${He(p)} had ordered for you, and it was the right thing.\n\n"I hear that you want ${AIMS[x.key as AimKey].said}${t ? `, and that he's called ${t.last}` : ''}," ${he(p)} said. "It's a fine thing to want. I might be able to do something about it. One way," ${he(p)} said, and moved the sugar, "or the other."`; },
      options: (c, x) => { const p = c.w.people[Number(x.who)]; return [opt('yes', '"What would it cost me?"', `${He(p)}'ll help, and you'll owe ${him(p)}.`), opt('lie', '"Me? I want a dog."', skill(me(c.w), 'cunning') >= 11 ? 'You can say it with a straight face.' : `${He(p)}'ll be watching your face.`), opt('no', '"It\'s nobody\'s business."', 'It isn\'t. That has never stopped anybody.')]; },
      auto: () => 'no',
      resolve: (c, x, k) => {
        const { w, rng } = c, p = w.people[Number(x.who)], a = aimOf(w); if (!isAlive(p) || !a || a.key !== x.key) return 'It had stopped mattering by the time that you answered.'; const r = RULES[a.key], y = me(w);
        if (k === 'yes') { const s = about(p, r.help(c, a)); remember(w, y.id, p.id, { kind: 'debt', act: 'v2_helped', w: 14 }); remember(w, p.id, y.id, { kind: 'bond', act: 'v2_owes_me', w: 10 }); if (v2(w).work && isAlive(p)) { const h = p.hood, l = lead(c, h, p); check(c); return `"Nothing," said ${nm(p)}. "What are friends for?" ${cap(s)}${l ? ` Then ${he(p)} mentioned “${l}”, in ${w.hoods[h].name}, and how glad ${he(p)}'d be if somebody were to see to it.` : ''}`; } check(c); return `"Nothing," said ${nm(p)}. ${cap(s)}`; }
        if (k === 'lie' && rng.chance(lim(0.45 + (skill(y, 'cunning') - 9) * 0.045, 0.1, 0.93))) { a.known = undefined; a.since = w.day; return `You talked about dogs for twenty minutes. ${nm(p)} went away certain that ${he(p)} had been told something stupid by somebody stupid. You'll have to get a dog.`; }
        if (rng.chance(k === 'lie' ? 0.7 : 0.55)) { remember(w, y.id, p.id, { kind: 'slight', act: 'v2_in_my_way', w: 9 }); return `${k === 'lie' ? `"What kind of dog?" said ${nm(p)}, and you couldn't think of one.` : `"As you like," said ${nm(p)}. ${He(p)} paid for your coffee.`}\n\n${cap(about(p, r.harm(c, a)))}`; }
        return `${nm(p)} looked at you for some time, and put the sugar back where it had been. "Good," ${he(p)} said. "I'd have thought less of you." It isn't clear what that means. Nothing has happened yet.`;
      },
    },
  });
}
export function aimView(z: Z) {
  const { w } = z, d = dayOf(w), a = d.aim, doing = offers(z, 0, 'am.choose', 'am.fare', 'am.tell', 'am.drop'), dones = d.dones.map((k) => AIMS[k].label);
  if (!a) return { aim: undefined, acts: doing, dones };
  const t = AIMS[a.key], ok = RULES[a.key].at(w, a);
  return { acts: doing, dones, aim: { key: a.key, label: a.key === 'ruin' && a.who !== undefined ? `${nm(w.people[a.who])}, ruined` : t.label, line: t.line, tip: t.tip, since: yearOf(a.since), steps: t.steps.map((s, i) => ({ text: s, done: i < a.step || ok[i] })), of: a.key === 'ruin' ? a.who : undefined, by: isAlive(P(w, a.known)) ? a.known : undefined, days: a.key === 'kin' && a.ship !== undefined ? Math.max(1, a.ship - w.day) : undefined } };
}
export const aimPart: Part = { key: 'aim', wire, week, month, keep: (w) => { const a = aimOf(w); return a ? [a.who, a.known].filter((id): id is number => id !== undefined) : []; } };
