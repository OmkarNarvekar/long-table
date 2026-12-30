// The tables. Every community has one. The street outfits and the big ones have a voice there, and so does a street gang that the
// city has begun to talk about; corner boys are talked about, and not asked. What is decided can be defied at the
// price of the chair. A table is called by somebody, visited by whoever cares, and settled on a day. Nothing is rolled: each voice
// is somebody's opinion, and the visits before it are where the real work is done.
import { He, he, nm } from '../text';
import { remember } from '../world';
import { releaseVenue } from '../street';
import { AGREED, CALLED, CALLED_VOICE, CALLED_WHEN, CAME_UP, COMMUNITIES, COMMUNITY_KEYS, communityOf, COUNTED, EMPTY, EMPTY_WHY, ISSUES, TABLE_TITLES, type CommunityKey, type IssueKey } from './data/tables';
import { TIERS } from './data/tiers';
import { patronOf } from './affiliates';
import { standingOfPlayer } from './town/tales';
import type { TableCall } from './types';
import { acts, anew, boss, cap, cred, era, has, isAlive, known, leads, loyalty, me, members, mine, nid, noise, note, offers, officeOf, orgOf, orgs, raise, teach, tell, v2, venuesOf, yearOf, type Ctx, type Outfit, type Part, type World, type Z } from './kit';

/** Everybody of that people who holds something, whether or not anybody would ask them in. */
const holders = (w: World, k: CommunityKey): Outfit[] => orgs(w).filter((o) => communityOf(o.heritage) === k && orgOf(w, o).outcast !== k && (venuesOf(w, o).length > 0 || (leads(w, o) && (v2(w).town?.door ?? 0) >= 4)) && isAlive(boss(w, o)));
/** Is it big enough to be asked, or well enough known? */
export const ASKED = 45;
export const seated = (w: World, o: Outfit) => orgOf(w, o).tier <= 2 || (leads(w, o) && (v2(w).town?.door ?? 0) >= 4) || (orgOf(w, o).tier === 3 && cred(orgOf(w, o)) >= ASKED);
export const voices = (w: World, k: CommunityKey): Outfit[] => holders(w, k).filter((o) => seated(w, o));
/** Somebody with a chair of his own who would speak for them: the outfit they pay, or a boss who likes the one who leads them. */
export const sponsor = (w: World, o: Outfit): Outfit | undefined => { const pat = patronOf(w, o), b = o.boss; return voices(w, communityOf(o.heritage)).filter((q) => q !== o && orgOf(w, q).tier <= 2).find((q) => q === pat || (b !== undefined && loyalty(w, q.boss!, b) > 12)); };
/** Why the player's outfit can't sit there, or can't call one, if it can't. */
export function noChair(w: World, o: Outfit, calling = false): string | undefined {
  const k = communityOf(o.heritage), t = orgOf(w, o).tier;
  if (orgOf(w, o).outcast === k) return 'They don\'t speak to you.';
  if (seated(w, o) && t >= 3 && (v2(w).town?.door ?? 0) >= 4) return calling && !sponsor(w, o) ? 'You have a chair. To call everybody else to theirs, you\'d need somebody bigger to speak for you: the outfit that you pay, or a boss who likes you.' : undefined;
  if (t === 4) return 'They wouldn\'t send the boy for the coffee on your say. A street gang that people talk about might be asked, one day.';
  if (!venuesOf(w, o).length) return 'You need a place of your own first.';
  if (!seated(w, o)) return `They've heard of you, and that's all. Street gangs with street cred of ${ASKED} are asked in. Yours is ${Math.round(cred(orgOf(w, o)))}.`;
  if (calling && t === 3 && !sponsor(w, o)) return 'You\'d need somebody with a proper chair to speak for you: the outfit that you pay, or a boss who likes you.';
  return undefined;
}
/** How much a voice counts: size, and whether the street knows the name. */
export const voice = (w: World, o: Outfit) => Math.max(1, Math.round(TIERS[orgOf(w, o).tier].weight * (0.5 + cred(orgOf(w, o)) / 100) * 10) / 10);
/** Who gets up for it: the man himself, his underboss, a nephew, or nobody. It goes by what the matter costs him, and by who's asking. */
const COSTS: Record<IssueKey, number> = { killing: 46, narcotics: 40, heat: 22, greed: 24, fixers: 20, border: 9, chair: 12 };
export const PRESENT = { self: 1, under: 0.75, nephew: 0.35, empty: 0 } as const;
export type Comes = keyof typeof PRESENT;
export function comes(w: World, o: Outfit, t: Pick<TableCall, 'issue' | 'by' | 'against' | 'visited'>): Comes {
  const by = w.outfits[t.by], a = boss(w, o), b = boss(w, by); if (!by || !a || o.id === t.by || o.id === t.against) return 'self'; const g = orgOf(w, by), loud = t.issue === 'heat' && t.against !== undefined && w.outfits[t.against] ? orgOf(w, w.outfits[t.against]).noise.jobs / 4 : 0;
  const n = COSTS[t.issue] + loud + [0, 32, 20, 4, 0][g.tier] + cred(g) * 0.24 + (b ? loyalty(w, a.id, b.id) * 0.3 : 0) + (t.visited.includes(o.id) ? 18 : 0) + (g.tier >= 3 && sponsor(w, by) === o ? 25 : 0) - (has(a, 'proud') ? 5 : 0) + (leads(w, by) ? standingOfPlayer(w, 'bosses') / 6 : 0) + ((o.id * 7 + by.id) % 9) - 4;
  return n >= 50 ? 'self' : n >= 37 ? 'under' : n >= 25 ? 'nephew' : 'empty';
}
/** How much of the table would be there, 0 to 1. */
export const turnout = (w: World, t: Parameters<typeof comes>[2] & { who: CommunityKey }) => { const vs = voices(w, t.who).filter((o) => o.id !== t.by), all = vs.reduce((n, o) => n + voice(w, o), 0); return all ? vs.reduce((n, o) => n + voice(w, o) * PRESENT[comes(w, o, t)], 0) / all : 0; };
export const ISSUE = (t: TableCall) => ISSUES[t.issue];
/** What is asked, in the words that it was called with. */
const asked = (w: World, t: TableCall) => ask(w, t, t.ask ?? ISSUE(t).ask[0]);
/** Some of the tables are one table, and some are the elders. */
const titled = (s: string, k: CommunityKey) => { const l = COMMUNITIES[k].label, many = l.endsWith('s'); return s.replace('{L}', cap(l)).replace('{is}', many ? 'are' : 'is').replace('{has}', many ? 'have' : 'has'); };
/** Has he a voice, or the ear of somebody who has? The rest of them hear what was decided from the paper, unless it's about their own. */
const consulted = (w: World, o: Outfit) => leads(w, o) || ['underboss', 'consigliere', 'capo'].includes(me(w).rank);
const ask = (w: World, t: TableCall, s: string) => cap(s.replace(/\{a\}/g, w.outfits[t.against ?? t.by]?.name ?? 'somebody'));

/** What one outfit thinks of it: its quarrels, its pocket, its patron, and who came to see it. */
export function opinion(w: World, o: Outfit, t: TableCall): { n: number; why: string } {
  const b = boss(w, o)!, g = orgOf(w, o); let n = 0, why = 'no strong view';
  const add = (k: number, line: string) => { if (Math.abs(k) > Math.abs(n) || !n) why = line; n += k; };
  if (o.id === t.by) add(80, 'it was their idea');
  if (t.against === o.id) add(-90, 'it is about them');
  const pat = patronOf(w, o); if (pat) { if (pat.id === t.by) add(30, `they are ${pat.name}'s people`); if (pat.id === t.against) add(-30, `they are ${pat.name}'s people`); }
  if (t.against !== undefined && t.against !== o.id) { const a = w.outfits[t.against]; add(Math.min(40, (o.grudges?.[t.against] ?? 0) * 1.2), `they have not forgiven ${a?.name}`); const ab = boss(w, a); if (ab) add(-loyalty(w, b.id, ab.id) * 0.4, loyalty(w, b.id, ab.id) > 0 ? `${nm(b)} likes ${nm(ab)}` : `${nm(b)} can't stand ${nm(ab)}`); }
  const by = boss(w, w.outfits[t.by]); if (by && by.id !== b.id) add(loyalty(w, b.id, by.id) * 0.3, `${nm(b)} and ${nm(by)} go back`);
  if (t.issue === 'narcotics') add(o.narcotics ? -45 : has(b, 'oldschool') ? 40 : has(b, 'greedy') ? -25 : 12, o.narcotics ? 'they are selling it' : has(b, 'greedy') ? 'there is money in it' : 'it brings judges who can\'t be bought');
  if (t.issue === 'heat') add(g.noise.jobs > 40 ? -8 : 14, 'they are tired of policemen');
  if (t.issue === 'chair') add(g.tier < 3 ? -8 : 16, g.tier < 3 ? 'one more mouth' : 'they would like one themselves');
  if (t.visited.includes(o.id)) add(26, 'somebody took the trouble to come and see them');
  if (t.votes?.[o.id]) add(t.votes[o.id] * 26, 'somebody came to see them, and spoke against it');
  return { n, why };
}
export function count(w: World, t: TableCall): { yes: number; no: number } { let yes = 0, no = 0; for (const o of voices(w, t.who)) { const n = mine(w) === o && t.said ? (t.said === 'yes' ? 1 : -1) : opinion(w, o, t).n; const at = PRESENT[comes(w, o, t)]; if (n > 0) yes += voice(w, o) * at; else if (n < 0) no += voice(w, o) * at; } return { yes: Math.round(yes * 10) / 10, no: Math.round(no * 10) / 10 }; }

export function call(c: Ctx, who: CommunityKey, issue: IssueKey, by: Outfit, against?: Outfit, days = 24): TableCall | undefined {
  const { w } = c, v = v2(w); if (v.calls.some((x) => x.who === who)) return undefined;
  const t: TableCall = { id: nid(w), who, issue, by: by.id, against: against?.id, day: w.day + days, visited: [], lean: 0 };
  v.calls.push(t); const o = mine(w);
  if (o && communityOf(o.heritage) === who && !w.player.auto && voices(w, who).includes(o) && consulted(w, o)) {
    t.ask = anew(c, `v2:table:ask:${issue}`, ISSUES[issue].ask);
    teach(c, 'tables', 'A table', 'Outfits of the same people have a table of their own, for things that are bigger than any one of them. The street outfits and the big ones have a voice at it, and so does a street gang with a name. A big name counts for more than a small one. Corner boys aren\'t asked, and nobody thinks of it as an insult. The table itself takes an hour. What matters is who has been to see whom beforehand. You can defy what it decides. Then you keep the thing, and you lose the chair.');
    tell(c, titled(anew(c, 'v2:table:called', TABLE_TITLES.called), who), `${anew(c, 'v2:table:by', CALLED).replace('{By}', cap(by.name)).replace('{by}', by.name).replace('{i}', ISSUES[issue].label.toLowerCase())} ${asked(w, t)} ${anew(c, 'v2:table:when', CALLED_WHEN).replace('{t}', days < 11 ? 'a week' : `${Math.round(days / 7)} weeks`).replace('{where}', COMMUNITIES[who].where)}${leads(w, o) ? ` ${anew(c, 'v2:table:voice', CALLED_VOICE)}` : ''}`);
  }
  return t;
}
export const EFFECT: Record<IssueKey, (c: Ctx, t: TableCall, a: Outfit | undefined) => void> = {
  narcotics: (c, t) => { for (const o of voices(c.w, t.who)) if (!has(boss(c.w, o)!, 'greedy') || c.rng.chance(0.4)) o.narcotics = false; },
  heat: (c, _t, a) => { if (!a) return; noise(c.w, a, 'jobs', -25); for (const f of v2(c.w).feuds) if (!f.done && (f.ao === a.id || f.bo === a.id)) f.done = { d: c.w.day, how: 'A table told them to stop.' }; },
  greed: (c, t, a) => { if (!a) return; const v = venuesOf(c.w, a).filter((x) => x.id !== orgOf(c.w, a).home).sort((x, y) => x.tier - y.tier)[0], by = c.w.outfits[t.by]; if (!v) return; releaseVenue(c.w, v); if (by && !by.dissolved) { v.owner = by.id; v.manager = by.boss; v.since = c.w.day; } },
  fixers: (c, t, a) => { if (a) officeOf(c.w, a).book = Math.max(0, officeOf(c.w, a).book - 3); for (const o of voices(c.w, t.who)) if (o !== a && orgOf(c.w, o).tier <= 2) officeOf(c.w, o).book += 1; },
  border: (c, t, a) => { if (a) (v2(c.w).buffers ??= []).push({ hood: orgOf(c.w, a).hood, a: a.id, b: t.by, until: c.w.day + 300 }); },
  killing: (c, t, a) => { const by = c.w.outfits[t.by]; if (!a || !by) return; const n = Math.min(Math.max(0, a.cash) * 0.4, era(c.w, 5000)); a.cash -= n; by.cash += n; (by.grudges ??= {})[a.id] = Math.max(0, (by.grudges[a.id] ?? 0) - 30); known(c.w, a, 0, -6); },
  chair: (c, t) => { const o = c.w.outfits[t.by]; if (o) { known(c.w, o, 12, 14); } },
};
function settle(c: Ctx, t: TableCall) {
  const { w, rng } = c, v = v2(w), n = count(w, t), ok = n.yes > n.no, a = t.against !== undefined ? w.outfits[t.against] : undefined, i = ISSUE(t), by = w.outfits[t.by];
  v.calls = v.calls.filter((x) => x !== t); if (!by || by.dissolved || (t.against !== undefined && (!a || a.dissolved))) return;
  // a table is only as good as who gets up for it
  if (turnout(w, t) < 0.42) { known(w, by, 0, -6); const t0 = anew(c, 'v2:table:empty', EMPTY).replace('{by}', cap(by.name)).replace('{l}', COMMUNITIES[t.who].label).replace('{i}', i.label.toLowerCase()); v.rulings = [...v.rulings.slice(-24), { d: w.day, t: t0, who: t.who }]; if (by === mine(w)) tell(c, 'There were more chairs than people', `${t0}\n\n${anew(c, 'v2:table:why', EMPTY_WHY)}`); else note(w, t0, [], 2); return; }
  const o = mine(w), ours = !!o && communityOf(o.heritage) === t.who;
  const text = ask(w, t, anew(c, `v2:table:${t.issue}:${ok}${ours ? '' : ':them'}`, ok ? i.passed : i.failed)); v.rulings = [...v.rulings.slice(-24), { d: w.day, t: text, who: t.who }];
  // before 1931 there is nobody to say that a ruling is a ruling
  const loose = yearOf(w.day) < 1931 && t.who === 'italian';
  if (ok && a && mine(w) === a && leads(w, a) && !w.player.auto) { raise(c, 'v2_ruling', { t: JSON.stringify({ ...t }), text }); }
  else if (ok && a && a.boss !== undefined && ['greed', 'heat', 'border'].includes(t.issue) && (has(boss(w, a)!, 'proud') || loose) && rng.chance(loose ? 0.4 : 0.18)) { orgOf(w, a).outcast = t.who; note(w, `${cap(a.name)} were told by ${COMMUNITIES[t.who].label}, and ${a.name} said no. There is a chair against the wall now that nobody is to sit in.`, [boss(w, a)], 3, true, `${cap(a.name)} says no to ${COMMUNITIES[t.who].label}`); }
  else if (ok) EFFECT[t.issue](c, t, a);
  if (ours && ok && a === o && leads(w, o)) return;
  if (ours && !w.player.auto && (consulted(w, o!) || o === by || o === a)) { const k = COMMUNITIES[t.who], side = o === by ? 'by' : 'on', first = consulted(w, o!) ? '' : `${anew(c, `v2:table:came:${side}`, CAME_UP[side]).replace('{L}', cap(k.label)).replace('{l}', k.label).replace('{i}', i.label.toLowerCase())} `; tell(c, titled(anew(c, 'v2:table:spoken', TABLE_TITLES.spoken), t.who), `${first}${anew(c, `v2:table:opens:${t.who}`, [k.custom, ...k.opens])} ${text} ${(n.no < 0.5 ? anew(c, 'v2:table:agreed', AGREED) : anew(c, 'v2:table:count', COUNTED)).replace('{y}', String(Math.round(n.yes))).replace('{n}', String(Math.round(n.no)))}`); }
  else if (ours || orgOf(w, by).tier === 1) note(w, `${cap(COMMUNITIES[t.who].label)} met about ${i.label.toLowerCase()}. ${text}`, [], 2);
}

/** Somebody has a reason to call one. */
function reasons(c: Ctx) {
  const { w, rng } = c, y = yearOf(w.day);
  for (const k of COMMUNITY_KEYS) {
    if (v2(w).calls.some((x) => x.who === k)) continue;
    const vs = voices(w, k), bigs = vs.filter((o) => orgOf(w, o).tier <= 2); if (vs.length < 3 || !bigs.length || !rng.chance(k === 'italian' && y < 1931 ? 0.012 : 0.028)) continue;
    const by = rng.weighted(bigs, (o) => voice(w, o))!, open: [IssueKey, Outfit | undefined, number][] = [];
    const near = holders(w, k), loud = near.filter((o) => o !== by).sort((a, b) => orgOf(w, b).noise.jobs - orgOf(w, a).noise.jobs)[0], fat = bigs.filter((o) => o !== by).sort((a, b) => venuesOf(w, b).length / Math.max(1, members(w, b).length) - venuesOf(w, a).length / Math.max(1, members(w, a).length))[0], fix = bigs.filter((o) => o !== by).sort((a, b) => officeOf(w, b).book - officeOf(w, a).book)[0], hot = near.find((o) => o !== by && (v2(w).temp[orgOf(w, o).hood] ?? 0) > 40);
    if (y >= 1931 && vs.some((o) => o.narcotics)) open.push(['narcotics', undefined, 2]);
    if (loud && orgOf(w, loud).noise.jobs > 35) open.push(['heat', loud, 3]);
    if (fat && venuesOf(w, fat).length > members(w, fat).length * 0.7) open.push(['greed', fat, 2]);
    if (fix && officeOf(w, fix).book > 8) open.push(['fixers', fix, 1.5]);
    if (hot) open.push(['border', hot, 2]);
    const fits = open.filter(([i]) => !ISSUES[i].who || ISSUES[i].who!.includes(k)); if (!fits.length) continue;
    const [i, a] = rng.weighted(fits, (x) => x[2])!; call(c, k, i, by, a);
  }
}

const mineT = (z: Z, t: number) => { const x = z.v.calls.find((q) => q.id === t); return x && z.o && voices(z.w, x.who).includes(z.o) && leads(z.w, z.o) ? x : undefined; };
acts('tb', {
  yes: { label: (z, t) => { const x = z.v.calls.find((q) => q.id === t); return x ? ISSUE(x).yes : ''; }, hint: 'Where your voice will go on the day.', can: (z, t) => { const x = mineT(z, t); return !x ? '' : x.said === 'yes' ? 'That is what you have said you\'ll say.' : undefined; }, run: (z, t) => { mineT(z, t)!.said = 'yes'; return 'You have let it be known.'; } },
  no: { label: (z, t) => { const x = z.v.calls.find((q) => q.id === t); return x ? ISSUE(x).no : ''; }, hint: 'Where your voice will go on the day.', can: (z, t) => { const x = mineT(z, t); return !x ? '' : x.said === 'no' ? 'That is what you have said you\'ll say.' : undefined; }, run: (z, t) => { mineT(z, t)!.said = 'no'; return 'You have let it be known.'; } },
  visit: { label: 'Go and see somebody about it', hint: 'An afternoon in his front room, and a bottle. It moves him towards your side of it.', hours: 3, price: (z) => era(z.w, 30), can: (z, t) => { const x = mineT(z, t); return !x ? '' : !x.said ? 'Decide what you think first.' : undefined; }, subs: (z, t) => { const x = mineT(z, t); return x ? voices(z.w, x.who).filter((o) => o !== z.o && !x.visited.includes(o.id) && o.id !== x.by && o.id !== x.against).sort((a, b) => voice(z.w, b) - voice(z.w, a)).slice(0, 10).map((o) => ({ key: String(o.id), label: cap(o.name), hint: `Weight ${voice(z.w, o)}. ${cap(opinion(z.w, o, x).why)}.` })) : []; }, run: (z, t, a) => {
    const x = mineT(z, t)!, o = z.w.outfits[Number(a)], b = boss(z.w, o)!; if (x.said === 'yes') x.visited.push(o.id); else { (x.votes ??= {})[o.id] = -1; } remember(z.w, b.id, z.me.id, { kind: 'bond', act: 'v2_visit', w: 5, stack: 200 }); return `${nm(b)} gave you the good chair. ${He(b)} said that ${he(b)} would think about it, and thought about it until the bottle was empty.`; } },
  call: { label: 'Call a table', hint: 'It takes a good deal of talking. Then everybody has to come, so it had better be worth it.', hours: 4, tip: 'A street outfit or a big one spends three favours to call one. A street gang needs a name, and somebody with a chair who\'ll speak for it, and it pays for the dinner.', price: (z) => (z.o && orgOf(z.w, z.o).tier === 3 ? era(z.w, 150) : 0), can: (z) => { if (!z.o || !leads(z.w, z.o)) return ''; const k = communityOf(z.o.heritage); const no = noChair(z.w, z.o, true); return no ? no : voices(z.w, k).length < 3 ? 'There are not enough of you to fill a table.' : z.v.calls.some((x) => x.who === k) ? 'One has been called already.' : orgOf(z.w, z.o).tier <= 2 && officeOf(z.w, z.o).book < 3 ? 'It takes three favours, and they are not in the book.' : undefined; }, subs: (z) => { const k = communityOf(z.o!.heritage), vs = voices(z.w, k).filter((o) => o !== z.o).sort((a, b) => voice(z.w, b) - voice(z.w, a)).slice(0, 6), out: { key: string; label: string; hint: string }[] = []; for (const i of Object.values(ISSUES)) { if (i.key === 'killing' || (i.who && !i.who.includes(k))) continue; if (i.against) for (const o of vs.slice(0, 4)) out.push({ key: `${i.key}/${o.id}`, label: `${i.label}: ${o.name}`, hint: cap(i.ask[0].replace(/\{a\}/g, o.name)) }); else out.push({ key: `${i.key}/`, label: i.key === 'chair' ? 'A proper chair for us' : i.label, hint: cap(i.ask[0].replace(/\{a\}/g, z.o!.name)) }); } return out.map((x) => { const [i, a] = x.key.split('/'), n = turnout(z.w, { issue: i as IssueKey, by: z.o!.id, against: a ? Number(a) : undefined, visited: [], who: k }); return { ...x, hint: `${x.hint} ${n > 0.8 ? 'They\'d all come.' : n > 0.6 ? 'Most of them would come.' : n > 0.42 ? 'Enough of them would come, or send somebody.' : 'Hardly any of them would come, as things are.'}` }; }); }, run: (z, _t, a) => { const [i, o] = a.split('/'); if (orgOf(z.w, z.o!).tier <= 2) officeOf(z.w, z.o!).book -= 3; const t = call(z.c, communityOf(z.o!.heritage), i as IssueKey, z.o!, o ? z.w.outfits[Number(o)] : undefined); if (t) t.said = 'yes'; return 'Eleven boys went out with eleven messages, and one of them got lost.'; } },
  back: { label: 'Ask for your chair back', hint: 'Money, an apology, and an old man to speak for you.', hours: 3, price: (z) => era(z.w, 600), can: (z) => (z.o && leads(z.w, z.o) && orgOf(z.w, z.o).outcast ? undefined : ''), run: (z) => { orgOf(z.w, z.o!).outcast = undefined; known(z.w, z.o, 0, -5); return 'They let you say it standing up. Then somebody\'s uncle moved along the bench.'; } },
});
export function tablesView(z: Z) {
  const { w, o } = z, k = o && communityOf(o.heritage);
  return {
    mine: k ? { ...COMMUNITIES[k], why: o ? noChair(w, o) : 'Nobody asks a man on his own.', in: !!o && voices(w, k).includes(o), out: !!o && orgOf(w, o).outcast === k, weight: o ? voice(w, o) : 0, seats: voices(w, k).map((q) => ({ id: q.id, name: q.name, boss: boss(w, q)!.id, weight: voice(w, q), tier: orgOf(w, q).tier, mine: q === o })).sort((a, b) => b.weight - a.weight) } : undefined,
    calls: z.v.calls.filter((t) => t.who === k || (o && t.against === o.id)).map((t) => ({ id: t.id, who: COMMUNITIES[t.who].label, where: COMMUNITIES[t.who].where, label: ISSUE(t).label, ask: asked(w, t), by: w.outfits[t.by]?.name, days: Math.max(0, t.day - w.day), said: t.said, tally: count(w, t), turnout: turnout(w, t), rows: voices(w, t.who).filter((q) => q !== o).map((q) => ({ comes: comes(w, q, t), id: q.id, name: q.name, weight: voice(w, q), ...opinion(w, q, t) })).sort((a, b) => b.weight - a.weight).slice(0, 12), acts: offers(z, t.id, 'tb.yes', 'tb.no', 'tb.visit') })),
    acts: offers(z, 0, 'tb.call', 'tb.back'), rulings: z.v.rulings.filter((r) => r.who === k).slice(-8).reverse(), others: z.v.calls.filter((t) => t.who !== k).map((t) => ({ who: COMMUNITIES[t.who].label, label: ISSUE(t).label, days: Math.max(0, t.day - w.day) })),
  };
}
export const tables: Part = { key: 'tables', week: (c) => { for (const t of v2(c.w).calls.slice()) if (t.day <= c.w.day) settle(c, t); }, month: reasons, pages: { tables: tablesView } };
