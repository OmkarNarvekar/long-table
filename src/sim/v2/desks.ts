// What the desks do. The words, prices and people are in data/desks.ts; an effect here is a few lines, keyed by the name the
// table gives it. Quiet weapons cost favours out of the book, big plays take months, and matters arrive with a date on them.
import { releaseFromPrison } from '../prison';
import { addHeat, addOutfitHeat, caseStrength, casesAgainst, closeCase, openCase } from '../law';
import { He, he, nm, his } from '../text';
import { remember } from '../world';
import { CAME_TO_NOTHING, CLASHES, COMBOS, DESKS, DESK_KEYS, PAID_FOR, SORE, SORE_TITLES, type DeskKey, type MatterDef } from './data/desks';
import type { Matter } from './types';
import { mayOffice, consOf } from './office';
import { acts, anew, boss, cap, era, free, has, isAlive, known, lim, members, mine, monthsSince, nid, noise, note, offers, officeOf, orgOf, orgs, P, pay, skill, tell, v2, venuesOf, yearOf, $, type Ctx, type Outfit, type Person, type World, type Z } from './kit';
import { isA } from '../data/rackets';

export const holder = (w: World, o: Outfit, k: DeskKey): Person | undefined => { const f = officeOf(w, o), id = Object.keys(f.up).find((x) => f.up[Number(x)].desk === k), p = id === undefined ? undefined : w.people[Number(id)]; return isAlive(p) && p.outfitId === o.id ? p : orgOf(w, o).tier === 3 && k === 'fix' ? consOf(w, o) : undefined; };
export const deskOf = (w: World, o: Outfit, p: Person): DeskKey | undefined => officeOf(w, o).up[p.id]?.desk ?? (orgOf(w, o).tier === 3 && p.rank === 'consigliere' ? 'fix' : undefined);
const TEXT = (s: string, p: Person | undefined) => { const n = p ? nm(p) : 'Somebody'; let first = true; return s.replace(/\{n\}/g, () => { if (first) { first = false; return n; } return p?.first ?? 'he'; }).replace(/\{self\}/g, p?.sex === 'f' ? 'herself' : 'himself'); };
const men = (w: World, o: Outfit) => members(w, o).filter((p) => free(w, p) && p.id !== w.player.charId);

/** Whom and what it hit over there, which is all that they get to see of it. Without it there was nothing to notice. */
interface Sore { p?: Person; q?: Person; v?: string; n?: number }
/** Each takes the outfit that uses it and the one it is used on, and says what happened. `m` is how good the man is, 0.5 to 1.6. */
const WEAPON: Record<string, (c: Ctx, o: Outfit, on: Outfit, m: number, hit: (x: Sore) => void) => string> = {
  hurry: (c, _o, on, m, hit) => { hit({}); addOutfitHeat(on, 9 * m); noise(c.w, on, 'jobs', 14 * m); const cs = casesAgainst(c.w, on.id)[0]; if (!cs && c.rng.chance(0.35 * m)) openCase(c, 'da', on, 'a file that somebody found'); return `The file on ${on.name} was on the third desk from the window on Monday. On Friday it was on the first.`; },
  ledger: (c, _o, on, m, hit) => { const n = Math.min(Math.max(0, on.cash) * 0.12 * m, era(c.w, 6000)); on.cash -= n; const thief = c.rng.pick(men(c.w, on).filter((p) => p.rank === 'capo' || p.rank === 'soldier')), b = boss(c.w, on); if (thief && b && thief.id !== b.id) { remember(c.w, b.id, thief.id, { kind: 'betrayal', act: 'skimmed', w: 14 }); hit({ p: thief, n }); return `It was ${nm(thief)}, and it was more than you'd think. A page of it was left where ${nm(b)} has ${his(b)} breakfast.`; } return 'The books were clean. It is a rare thing, and he was quite moved.'; },
  rumour: (c, _o, on, m, hit) => { const ms = men(c.w, on), a = c.rng.pick(ms), b = c.rng.pick(ms.filter((x) => x !== a)); if (!a || !b) return 'There is nobody left over there to believe it.'; remember(c.w, a.id, b.id, { kind: 'slight', act: 'heard_worse', w: 9 * m }); remember(c.w, b.id, a.id, { kind: 'slight', act: 'heard_worse', w: 6 * m }); known(c.w, on, 0, -3 * m); hit({ p: a, q: b }); return `By Thursday ${nm(a)} had heard it from three people, and had stopped sitting next to ${nm(b)}.`; },
  strike: (c, _o, on, m, hit) => { const v = venuesOf(c.w, on).filter((x) => isA(x.racket, 'strikable')).concat(venuesOf(c.w, on))[0]; if (!v) return 'There was nothing over there to strike against.'; v.closedUntil = c.w.day + Math.round(30 * m); hit({ v: v.name }); return `Forty men and a drum outside ${v.name}. They know two songs.`; },
  inspect: (c, _o, on, m, hit) => { const v = venuesOf(c.w, on).sort((a, b) => (b.earned ?? 0) - (a.earned ?? 0))[0]; if (!v) return 'They have no premises to inspect.'; v.closedUntil = c.w.day + Math.round(35 * m); hit({ v: v.name }); return `The mouse was found in the kitchen of ${v.name} at ten past nine. It had a ribbon on, but nobody asked.`; },
  front: (c, _o, on, m, hit) => { hit({}); const b = boss(c.w, on); if (b) addHeat(b, 12 * m); addOutfitHeat(on, 6 * m); known(c.w, on, 3, -7 * m); return `Page one, above the fold, with ${b ? `${nm(b)}'s mouth open` : 'a finger over the lens'}. The commissioner has had to buy a new tie.`; },
  find: (c, o, on, m, hit) => { const b = v2(c.w).boards.find((x) => { const war = c.w.wars.find((y) => y.id === x.war); return war && !war.ended && (war.a === on.id || war.b === on.id); }), hid = men(c.w, on).filter((p) => ['boss', 'underboss', 'consigliere', 'capo'].includes(p.rank)); let n = 0; for (const p of hid.slice(0, Math.round(3 * m))) { p.hiding = undefined; n++; if (b && mine(c.w) === o) { b.seen[p.id] = 3; b.exposed.push({ who: p.id, until: c.w.day + 21, why: 'The Road found the house he sleeps in.' }); } } if (n) hit({ p: hid[0] }); return n ? `${n} addresses, one of them over a school.` : 'Whoever is hiding, they are not hiding anywhere that he knows.'; },
  forgotten: (c, o, on, m, hit) => { officeOf(c.w, o).book += 1; const p = c.rng.pick(men(c.w, on).filter((x) => x.rank === 'capo')), b = v2(c.w).boards.find((x) => { const war = c.w.wars.find((y) => y.id === x.war); return war && !war.ended && (war.a === on.id || war.b === on.id); }); if (p && b && mine(c.w) === o) b.seen[p.id] = 3; if (p) { addHeat(p, 6 * m); hit({ p }); } return `She made tea and talked for three hours.${p ? ` ${nm(p)} keeps a second flat, a second overcoat and a third telephone.` : ''} She would like the roof seen to.`; },
};
const PLAY: Record<string, (c: Ctx, o: Outfit) => string> = {
  acquit: (c, o) => { const cs = casesAgainst(c.w, o.id).sort((a, b) => caseStrength(c.w, b, o.boss ?? 0) - caseStrength(c.w, a, o.boss ?? 0))[0]; if (cs) { closeCase(c, cs, 'The evidence was mislaid.', false); return 'It was dismissed on a Wednesday. The judge read it out as if he was reading a menu.'; } addOutfitHeat(o, -30); return 'There was no case to lose any more, so he had them lose the file it would have come from.'; },
  bank: () => 'It has a marble counter and a guard who is asleep. The name on the door is a tree. Clean money comes out of it every month.',
  table: (c, o) => { const r = orgs(c.w, 1).filter((x) => x.id !== o.id).sort((a, b) => (o.grudges?.[b.id] ?? 0) - (o.grudges?.[a.id] ?? 0))[0]; officeOf(c.w, o).counts.ear = r?.id ?? -1; return r ? `There is somebody at ${r.name}'s table now who eats with them on Sundays and rings on Mondays.` : 'There is nobody left to listen to.'; },
  president: () => 'He won by nine hundred votes in a local of seven hundred. He\'d like you to come to the dinner, and to pay for it.',
  man: () => 'He put his hand on the Bible and looked for you in the crowd. There will be two favours a season in the book from now on without anybody asking.',
  hero: (c, o) => { known(c.w, o, 8, 26); const b = boss(c.w, o); if (b) b.heat = Math.max(0, (b.heat ?? 0) - 25); return `They have named a swimming bath after ${b ? nm(b) : 'him'}. The mayor held the scissors.`; },
  lazarus: (c, o) => { const p = members(c.w, o).filter((x) => x.inside && x.id !== c.w.player.charId).sort((a, b) => b.standing - a.standing)[0]; if (!p) return 'He had it all ready, and there was nobody locked up to use it on. He has put it in a drawer.'; releaseFromPrison(c, p, 'escape'); p.heat = Math.max(0, (p.heat ?? 0) - 40); return `The man who walked out was a plumber called Ellis. ${nm(p)} has kept the moustache.`; },
  deaf: () => 'A man was shot in a full barber\'s shop, and there were eleven people in the lavatory.',
};
const monthlyPlays = (w: World, o: Outfit) => { const f = officeOf(w, o), p = f.plays ?? {}; if (p.bank) o.clean += era(w, 420); if (p.president) { o.cash += era(w, 260); f.book += 0.08; } if (p.deaf) { noise(w, o, 'jobs', -3); noise(w, o, 'rackets', -3); addOutfitHeat(o, -0.8); } };

const strength = (w: World, o: Outfit, k: DeskKey) => { const p = holder(w, o, k); return p ? lim(0.45 + skill(p, DESKS[k].skill) / 16, 0.5, 1.6) : 0; };
/** Something small, every month, from every desk with somebody at it. */
const DAILY: Record<DeskKey, (c: Ctx, o: Outfit, m: number, p: Person) => void> = {
  fix: (c, o, m) => { addOutfitHeat(o, -1.6 * m); for (const p of members(c.w, o)) if (p.heat) p.heat = Math.max(0, p.heat - 0.8 * m); },
  books: (c, o, m, p) => { const n = Math.min(Math.max(0, o.cash) * 0.06 * m, era(c.w, 3000)); o.cash -= n; o.clean += n * 0.85; if (has(p, 'greedy')) { o.clean -= n * 0.1; p.wealth += n * 0.1; } },
  ear: (c, o, m) => { if (c.rng.chance(0.25 * m)) officeOf(c.w, o).book += 0.3; },
  halls: (c, o, m) => { noise(c.w, o, 'rackets', -2 * m); o.clean += era(c.w, 40) * m; },
  wards: (c, o, m) => { for (const v of venuesOf(c.w, o)) if (v.closedUntil && v.closedUntil > c.w.day && c.rng.chance(0.3 * m)) v.closedUntil = c.w.day + 2; },
  papers: (c, o, m) => { noise(c.w, o, 'jobs', -1.6 * m); known(c.w, o, 0, 0.4 * m); },
  road: (c, o, m) => { for (const p of members(c.w, o)) if (p.hiding && p.hiding > c.w.day && c.rng.chance(0.2 * m)) p.hiding += 10; },
  widows: (c, o, m) => { const b = boss(c.w, o); if (!b) return; const p = c.rng.pick(members(c.w, o).filter((x) => x.id !== b.id)); if (p && p.outfitId === o.id) remember(c.w, p.id, b.id, { kind: 'bond', act: 'looked_after_family', w: 4 * m, stack: 500 }); },
};
export function deskMonthly(c: Ctx, o: Outfit) {
  const { w, rng } = c, f = officeOf(w, o), yours = mine(w) === o && !w.player.auto, on = DESK_KEYS.filter((k) => holder(w, o, k));
  for (const k of on) DAILY[k](c, o, strength(w, o, k), holder(w, o, k)!);
  monthlyPlays(w, o);
  for (const k of Object.keys(f.run ?? {}) as DeskKey[]) { const r = f.run![k]!; if (r.until > w.day) continue; delete f.run![k]; const p = holder(w, o, k); if (!p || !rng.chance(0.45 + strength(w, o, k) * 0.35)) { if (yours) tell(c, `${DESKS[k].label}: it came to nothing`, `${p ? anew(c, 'v2:nothing', CAME_TO_NOTHING).replace('{p}', nm(p)) : 'There was nobody left at the desk to finish it.'} The money is gone, and so are the months.`); continue; } (f.plays ??= {})[DESKS[k].play.key] = w.day; const t = PLAY[DESKS[k].play.key](c, o); if (yours) tell(c, DESKS[k].play.label, t); else if (orgOf(w, o).tier === 1 && rng.chance(0.4)) note(w, `People say that ${o.name} have a friend they did not have last year. Nobody will say where.`, [], 1); }
  f.used = (f.used ?? []).filter((u) => w.day - u.day < 45);
  // matters: somebody with a problem and a date
  for (const m of f.matters.slice()) if (m.due <= w.day) { f.matters = f.matters.filter((x) => x !== m); }
  if (yours && on.length && f.matters.length < 3 && rng.chance(0.6)) { const k = rng.pick(on), seen = f.counts, defs = DESKS[k].matters.slice().sort((a, b) => (seen[`m:${a.key}`] ?? 0) - (seen[`m:${b.key}`] ?? 0)), d = defs[0], who = rng.pick(Object.values(w.people).filter((p) => isAlive(p) && p.outfitId === null && p.tier === 'full' && w.day - p.born > 7000 && p.hood === rng.pick(venuesOf(w, o))?.hood)); if (who && w.day - (seen[`d:${d.key}`] ?? -9999) > 900) { seen[`m:${d.key}`] = (seen[`m:${d.key}`] ?? 0) + 1; seen[`d:${d.key}`] = w.day; f.matters.push({ id: nid(w), desk: k, key: d.key, who: who.id, since: w.day, due: w.day + rng.int(20, 45) }); } }
  // his own idea
  if (yours && !f.idea && on.length && rng.chance(0.05)) f.idea = { desk: rng.pick(on), good: rng.chance(0.65), day: w.day };
  if (f.idea && w.day - f.idea.day > 120) f.idea = undefined;
  // the others use theirs as well
  if (!yours && f.book >= 3 && rng.chance(0.09)) { const worst = Object.entries(o.grudges ?? {}).sort((a, b) => b[1] - a[1])[0], on2 = worst && worst[1] > 14 ? w.outfits[Number(worst[0])] : undefined; if (on2 && !on2.dissolved) { const k = rng.pick(on); if (k) useWeapon(c, o, on2, k); } }
}
function soreLine(c: Ctx, on: Outfit, key: string, x: Sore): string {
  const { w } = c, b = boss(w, on), yours = b?.id === w.player.charId, all = (yours ? SORE[key].boss : undefined) ?? SORE[key].all, ls = all.filter((l) => (b || !l.includes('{b}')) && ((x.n ?? 0) >= 1 || !l.includes('{sum}')));
  return cap(anew(c, `v2:sore:${key}${yours ? ':you' : ''}`, ls).replace(/\{p\}/g, x.p ? nm(x.p) : '').replace(/\{q\}/g, x.q ? nm(x.q) : '').replace(/\{b\}/g, b ? nm(b) : '').replace(/\{his\}/g, b ? his(b) : 'his').replace(/\{v\}/g, x.v ?? '').replace(/\{sum\}/g, $(x.n ?? 0)));
}
function useWeapon(c: Ctx, o: Outfit, on: Outfit, k: DeskKey): string {
  const { w, rng } = c, f = officeOf(w, o), d = DESKS[k].weapon, m = strength(w, o, k), prev = (f.used ??= []).filter((u) => u.on === on.id && w.day - u.day < 31).map((u) => u.k), combo = COMBOS.find((x) => x.of.includes(d.key) && x.of.some((y) => prev.includes(y) && y !== d.key));
  let sore: Sore | undefined; f.book = Math.max(0, f.book - d.book); const t = WEAPON[d.key](c, o, on, combo ? m * 1.7 : m, (x) => { sore = x; }); f.used.push({ k: d.key, on: on.id, day: w.day });
  const out = rng.chance(0.16); if (out) (on.grudges ??= {})[o.id] = (on.grudges[o.id] ?? 0) + 9;
  // the ones it was done to see the hole, and not the hand
  if (sore && mine(w) === on && !w.player.auto) { const l = soreLine(c, on, d.key, sore); tell(c, anew(c, out ? 'v2:sore:paid' : 'v2:sore:title', out ? PAID_FOR.titles : SORE_TITLES), out ? `${l} ${cap(anew(c, 'v2:sore:who', PAID_FOR.lines).replace('{o}', o.name))}` : l); }
  return combo ? `${t} ${combo.line}` : t;
}

const K = (t: number) => DESK_KEYS[t], can = (z: Z, t: number) => (z.o && mayOffice(z, K(t)) && holder(z.w, z.o, K(t)) ? undefined : '');
const matter = (z: Z, t: number): { m: Matter; d: MatterDef } | undefined => { const m = z.o && officeOf(z.w, z.o).matters.find((x) => x.id === t); return m ? { m, d: DESKS[m.desk].matters.find((x) => x.key === m.key)! } : undefined; };
const matterOdds = (z: Z, t: number) => { const x = matter(z, t)!; return lim(0.32 + strength(z.w, z.o!, x.m.desk) * 0.38, 0.2, 0.93); };
const plain = (z: Z, t: number, k: 'yes' | 'no') => { const x = matter(z, t); return x ? x.d[k].replace(/\{n\}/, P(z.w, x.m.who)?.first ?? 'them').replace(/\{n\}/g, 'them') : ''; };
acts('dk', {
  weapon: { label: (_z, t) => DESKS[K(t)].weapon.label, hint: (_z, t) => DESKS[K(t)].weapon.hint, hours: 1, price: (z, t) => era(z.w, DESKS[K(t)].weapon.price), can: (z, t) => can(z, t) ?? (officeOf(z.w, z.o!).book < DESKS[K(t)].weapon.book ? `It takes ${DESKS[K(t)].weapon.book} favours out of the book.` : (officeOf(z.w, z.o!).used ?? []).some((u) => u.k === DESKS[K(t)].weapon.key) ? 'Not twice in a season.' : undefined), subs: (z) => orgs(z.w, 1, 2).filter((o) => o.id !== z.o!.id).sort((a, b) => (z.o!.grudges?.[b.id] ?? 0) - (z.o!.grudges?.[a.id] ?? 0) || orgOf(z.w, a).tier - orgOf(z.w, b).tier).slice(0, 9).map((o) => ({ key: String(o.id), label: cap(o.name) })), run: (z, t, a) => useWeapon(z.c, z.o!, z.w.outfits[Number(a)], K(t)) },
  play: { label: (_z, t) => DESKS[K(t)].play.label, hint: (_z, t) => `${DESKS[K(t)].play.hint} It takes ${DESKS[K(t)].play.months} months.`, hours: 2, can: (z, t) => { const no = can(z, t); if (no !== undefined) return no; const f = officeOf(z.w, z.o!), p = DESKS[K(t)].play; return f.run?.[K(t)] ? `He is at it. ${Math.max(1, Math.round((f.run[K(t)]!.until - z.w.day) / 30))} months to go.` : f.plays?.[p.key] && !['acquit', 'lazarus', 'hero'].includes(p.key) ? 'It is done, and it is still working.' : f.plays?.[p.key] && monthsSince(z.w, f.plays[p.key]) < 36 ? 'Not again so soon.' : f.book < p.book ? `It takes ${p.book} favours out of the book.` : z.o!.cash < era(z.w, p.price) ? `It takes ${$(era(z.w, p.price))} of the outfit's money.` : undefined; }, odds: (z, t) => lim(0.45 + strength(z.w, z.o!, K(t)) * 0.35, 0, 1), run: (z, t) => { const f = officeOf(z.w, z.o!), p = DESKS[K(t)].play; f.book -= p.book; z.o!.cash -= era(z.w, p.price); (f.run ??= {})[K(t)] = { since: z.w.day, until: z.w.day + p.months * 30 }; return `${nm(holder(z.w, z.o!, K(t))!)} took off ${z.rng.chance(0.5) ? 'his watch' : 'his jacket'} and asked for the door to be shut.`; } },
  yes: { label: (z, t) => plain(z, t, 'yes'), hint: () => 'Whoever is at the desk does the rest.', price: (z, t) => era(z.w, matter(z, t)?.d.cost ?? 0) * (matter(z, t)?.d.cost ? 1 : 0), can: (z, t) => { const x = matter(z, t); return x && mayOffice(z, x.m.desk) ? undefined : ''; }, odds: (z, t) => matterOdds(z, t), run: (z, t) => { const { m, d } = matter(z, t)!, f = officeOf(z.w, z.o!), who = P(z.w, m.who), ok = z.rng.chance(matterOdds(z, t)); f.matters = f.matters.filter((x) => x !== m); if (ok) { if (d.gain === 'cash') { const n = era(z.w, 420); z.o!.clean += n * 0.6; pay(z.w, n * 0.4, 'the desks'); } else if (d.gain === 'word') known(z.w, z.o, 1, 5); else if (d.gain === 'quiet') { noise(z.w, z.o, 'jobs', -9); noise(z.w, z.o, 'rackets', -5); addOutfitHeat(z.o!, -5); } else f.book += 1; if (who) remember(z.w, who.id, z.me.id, { kind: 'debt', act: 'a_favour', w: 12 }); } return TEXT(ok ? d.ok : d.bad, who); } },
  no: { label: (z, t) => plain(z, t, 'no'), hint: () => '', can: (z, t) => { const x = matter(z, t); return x && mayOffice(z, x.m.desk) ? undefined : ''; }, run: (z, t) => { const x = matter(z, t)!, f = officeOf(z.w, z.o!), who = P(z.w, x.m.who); f.matters = f.matters.filter((y) => y !== x.m); if (who) remember(z.w, who.id, z.me.id, { kind: 'slight', act: 'refused_favour', w: 4 }); return who ? `${He(who)} said that it was all right, and that ${he(who)} had only asked.` : 'So nobody did.'; } },
  idea: { label: 'Let him try it', hint: 'He may be a genius. He has a look in his eye.', price: (z) => era(z.w, 150), can: (z) => (z.o && officeOf(z.w, z.o).idea && mayOffice(z, officeOf(z.w, z.o).idea!.desk) ? undefined : ''), run: (z) => { const f = officeOf(z.w, z.o!), i = f.idea!, p = holder(z.w, z.o!, i.desk); f.idea = undefined; if (i.good && z.rng.chance(0.8)) { f.book += 2; known(z.w, z.o, 1, 3); return `It worked. ${p ? nm(p) : 'He'} is trying to look as if it was nothing. Two favours in the book.`; } known(z.w, z.o, 2, -4); return i.good ? 'It nearly worked, which costs the same.' : `It did not work. Four people had to be paid to say that they hadn't seen it. ${p ? `${He(p)} has another idea.` : ''}`; } },
  nope: { label: 'Tell him to sit down', hint: '', can: (z) => (z.o && officeOf(z.w, z.o).idea && mayOffice(z, officeOf(z.w, z.o).idea!.desk) ? undefined : ''), run: (z) => { officeOf(z.w, z.o!).idea = undefined; return 'He sat down. He has left the drawing on your chair.'; } },
});
export function deskView(z: Z) {
  const { w } = z, o = z.o!, f = officeOf(w, o), ins = mayOffice(z), y = yearOf(w.day);
  return {
    list: DESK_KEYS.map((k, i) => ({ k, i, p: holder(w, o, k) })).filter((x) => x.p || ins).map(({ k, i, p }) => ({ key: k, label: DESKS[k].label, has: DESKS[k].has, line: DESKS[k].line, era: DESKS[k].eras.filter(([a]) => a <= y).pop()?.[1], daily: DESKS[k].daily, who: p?.id, skill: DESKS[k].skill, how: p ? (strength(w, o, k) > 1.3 ? 'He was born for it.' : strength(w, o, k) > 0.95 ? 'He is good at it.' : 'He is learning, at your expense.') : undefined, done: !!f.plays?.[DESKS[k].play.key], run: f.run?.[k] ? Math.max(0, Math.round((f.run[k]!.until - w.day) / 30)) : undefined, acts: p ? offers(z, i, 'dk.weapon', 'dk.play') : [] })),
    matters: f.matters.filter((m) => ins || f.up[z.me.id]?.desk === m.desk).map((m) => { const d = DESKS[m.desk].matters.find((x) => x.key === m.key)!, p = P(w, m.who); return { id: m.id, title: TEXT(d.t, p), text: TEXT(d.x, p), who: p?.id, desk: DESKS[m.desk].label, days: Math.max(0, m.due - w.day), acts: offers(z, m.id, 'dk.yes', 'dk.no') }; }),
    idea: f.idea && holder(w, o, f.idea.desk) ? { who: holder(w, o, f.idea.desk)!.id, text: DESKS[f.idea.desk].ideas[f.idea.good ? 0 : 1], acts: offers(z, 0, 'dk.idea', 'dk.nope') } : undefined,
    clash: CLASHES.filter(([a, b]) => holder(w, o, a) && holder(w, o, b)).map((x) => x[2]),
  };
}
