// The Office: a consigliere with a book of favours, a Pencil who runs the Upstairs, and the men at the desks. It is where a
// family's money is made safe and made to grow. A good one lifts every racket the outfit has; a bad one sounds just as sure of
// himself. The men elect the Pencil. The Bag Men are a different road and belong to the consigliere.
import { lawIncome } from './firm/vote';
import { isPicked, crewMen } from '../crews';
import { evOpt as opt } from '../events';
import { director } from '../director';
import { Caller } from '../directors/caller';
import { Live } from '../cards/live';
import type { Stage } from '../cards/stage';
import { He, he, him, his, nm } from '../text';
import { age, bumpGen, remember } from '../world';
import { DESKS, DESK_KEYS, type DeskKey } from './data/desks';
import { SCHEMES } from './data/schemes';
import { onProbation } from './affiliates';
import { deskMonthly, deskOf, deskView, holder } from './desks';
import { acts, anew, another, era, free, hands, has, isAlive, lean, leads, lim, loyalty, me, members, mine, note, offers, officeOf, orgOf, orgs, P, raise, skill, teach, tell, v2, venuesOf, yearOf, $, type Ctx, type Outfit, type Part, type Person, type World, type Z } from './kit';

export const consOf = (w: World, o: Outfit): Person | undefined => members(w, o).find((p) => p.rank === 'consigliere');
export const underOf = (w: World, o: Outfit): Person | undefined => members(w, o).find((p) => p.rank === 'underboss');
/** The Pencil is a soldier of the house. A man who has gone up to underboss, capo or consigliere has left the pencil behind. */
export const pencilOf = (w: World, o: Outfit): Person | undefined => { const p = P(w, officeOf(w, o).pencil); return isAlive(p) && p.outfitId === o.id && (p.rank === 'soldier' || p.rank === 'associate') ? p : undefined; };
export const upstairs = (w: World, o: Outfit): Person[] => Object.keys(officeOf(w, o).up).map((id) => w.people[Number(id)]).filter((p) => isAlive(p) && p.outfitId === o.id);
export const isUp = (w: World, p: Person): boolean => { const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined; if (!o || !w.v2) return false; const f = w.v2.offices[o.id]; return !!f && (f.up[p.id] !== undefined || f.pencil === p.id); };
export const isStandup = (w: World, p: Person) => v2(w).standup?.[p.id] !== undefined;
/** One man upstairs for about eight on the street, and a gang makes do with less. */
export const roomUp = (w: World, o: Outfit) => { const t = orgOf(w, o).tier, n = members(w, o).length; return t === 1 ? Math.max(4, Math.round(n / 8)) : t === 2 ? lim(Math.round(n / 8), 2, 4) : 0; };
export const deskRoom = (w: World, o: Outfit) => ({ 1: 6, 2: 2, 3: 1, 4: 0 })[orgOf(w, o).tier];
/** How good the Office is, 0 to 100: the head of it, the one who runs it, and who is at the desks. */
export function grade(w: World, o: Outfit): number {
  const c = consOf(w, o), p = pencilOf(w, o), ds = DESK_KEYS.map((k) => holder(w, o, k)).filter(isAlive);
  const head = c ? skill(c, 'cunning') * 1.6 + skill(c, 'acumen') * 1.4 : 8, run = p ? skill(p, 'acumen') + skill(p, 'discretion') * 0.6 : 0;
  return Math.round(lim(head * 0.95 + run * 0.8 + ds.reduce((s, x) => s + skill(x, DESKS[deskOf(w, o, x)!].skill) * 0.25, 0) - (c && has(c, 'greedy') ? 6 : 0) - (c && has(c, 'drinker') ? 8 : 0)));
}
/** What the Office does to every racket the outfit has, and what a season's arrangement does to one. */
export function income(w: World, oid: number, racket: string, hood: number): number {
  if (!w.v2) return 1;
  const o = w.outfits[oid]; if (!o || o.dissolved) return 1;
  const g = orgOf(w, o), scale = { 1: 1, 2: 0.7, 3: 0.35, 4: 0 }[g.tier], f = v2(w).offices[oid];
  let m = 1 + scale * (((f?.counts.grade ?? 45) - 45) / 55) * 0.2;
  for (const r of Object.values(w.v2.offices)) for (const s of r.schemes) if (s.hood === hood && s.until > w.day) { const d = SCHEMES.find((x) => x.key === s.key)!; if (r === f && (d.racket === 'all' || d.racket.includes(racket as never))) m += s.gain; else if (r !== f && d.hurts?.includes(racket as never)) m -= s.gain * 0.6; }
  return Math.max(0.35, m + lawIncome(w, racket));
}
const steady = (p: Person) => (has(p, 'coward') ? 14 : 0) + (has(p, 'content') ? 8 : 0) + (has(p, 'patient') ? 4 : 0) + (has(p, 'shy') ? 4 : 0) - (has(p, 'ambitious') ? 12 : 0) - (has(p, 'hothead') ? 8 : 0);
/** Who would take the quieter road: careful men, men who have been frightened, and old ones without the juice for a crew. */
export const upWish = (w: World, p: Person) => 20 + steady(p) + (skill(p, 'acumen') + skill(p, 'cunning') - skill(p, 'nerve') * 1.3) * 1.6 + Math.max(0, age(w, p) - 42) * 0.8 + (p.heat ?? 0) * 0.35 + (p.health < 55 ? 16 : 0);
export function goUp(w: World, o: Outfit, p: Person, against = false) {
  const f = officeOf(w, o), was = p.capo; f.up[p.id] = { since: w.day, capo: was, against: against || undefined }; p.capo = undefined; p.pledge = undefined;
  for (const v of venuesOf(w, o).filter((x) => x.manager === p.id).slice(1)) v.manager = undefined;
  const k = P(w, was), c = consOf(w, o); if (against && k && c) { remember(w, k.id, c.id, { kind: 'slight', act: 'took_my_men', w: 13 }); remember(w, k.id, p.id, { kind: 'slight', act: 'walked_away', w: 7 }); }
  if (v2(w).standup) delete v2(w).standup![p.id];
  bumpGen(w);
}
/** Down again. The ones who do it have something to prove first, and keep a name for it until they lose it in a day. */
export function comeDown(w: World, o: Outfit, p: Person, proved: boolean) {
  const f = officeOf(w, o), had = f.up[p.id]; delete f.up[p.id]; if (f.pencil === p.id) f.pencil = undefined;
  const k = P(w, had?.capo); p.capo = isAlive(k) && k.rank === 'capo' && k.outfitId === o.id ? k.id : members(w, o).find((x) => x.rank === 'capo')?.id;
  if (proved) { (v2(w).standup ??= {})[p.id] = w.day; p.standing = Math.min(100, p.standing + 9); }
  bumpGen(w);
}

// ------------------------------------------------------------------ the Pencil

/** What one made man thinks of one name. Nothing here is a roll: the same people always vote the same way. */
export function leaning(w: World, o: Outfit, voter: Person, x: Person): { n: number; why: string[] } {
  const c = consOf(w, o), f = officeOf(w, o), why: string[] = []; let n = 0;
  const add = (k: number, line: string) => { n += k; if (Math.abs(k) >= 6) why.push(line); };
  add(loyalty(w, voter.id, x.id) * 0.5, loyalty(w, voter.id, x.id) > 0 ? 'likes the man' : 'can\'t stand him');
  add((skill(x, 'acumen') + skill(x, 'discretion') - 20) * 1.8, skill(x, 'acumen') + skill(x, 'discretion') > 20 ? 'he can count and keep quiet' : 'no head for it');
  add(x.standing * 0.12, 'his standing');
  if (isPicked(w, x) && x.capo === c?.id) add(voter.id === c?.id ? 12 : -30, voter.id === c?.id ? 'his own man' : 'he is the consigliere\'s man already');
  if (f.up[x.id] !== undefined) add(f.audit && f.audit > w.day - 400 ? -9 : 9, f.audit && f.audit > w.day - 400 ? 'the men want somebody from outside' : 'he knows the work');
  else if (f.audit && f.audit > w.day - 400) add(14, 'he comes from the street, and will look at everything');
  if (voter.capo !== undefined && voter.capo === x.capo) add(12, 'same crew');
  if (voter.houseId === x.houseId) add(18, 'blood');
  return { n, why };
}
export const mayVote = (w: World, o: Outfit, p: Person) => p.outfitId === o.id && isAlive(p) && p.id !== o.boss && (has(p, 'made') || orgOf(w, o).tier > 1 && p.rank !== 'associate') && !onProbation(w, p.id) && !p.inside;
export function tally(w: World, o: Outfit): { id: number; votes: number }[] {
  const f = officeOf(w, o), names = (f.vote?.names ?? []).filter((id) => isAlive(w.people[id]) && w.people[id].outfitId === o.id), t = new Map(names.map((id) => [id, 0])); if (!names.length) return [];
  for (const p of members(w, o)) { if (!mayVote(w, o, p) || p.id === w.player.charId) continue; const top = names.map((id) => ({ id, n: leaning(w, o, p, w.people[id]).n })).sort((a, b) => b.n - a.n)[0]; t.set(top.id, t.get(top.id)! + 1); }
  if (f.vote?.back !== undefined && t.has(f.vote.back) && mine(w) === o && mayVote(w, o, me(w))) t.set(f.vote.back, t.get(f.vote.back)! + 1);
  const c = consOf(w, o), pref = (id: number) => (c ? leaning(w, o, c, w.people[id]).n : 0);
  return [...t].map(([id, votes]) => ({ id, votes })).sort((a, b) => b.votes - a.votes || pref(b.id) - pref(a.id));
}
function callVote(c: Ctx, o: Outfit) {
  const { w } = c, f = officeOf(w, o), men = members(w, o).filter((p) => free(w, p) && (p.rank === 'soldier') && !onProbation(w, p.id) && p.id !== w.player.charId);
  const wants = (p: Person) => skill(p, 'acumen') * 2 + skill(p, 'discretion') + (f.up[p.id] ? 12 : 0) + (isPicked(w, p) ? 4 : 0) - (has(p, 'hothead') ? 8 : 0);
  const names = men.sort((a, b) => wants(b) - wants(a)).slice(0, 3).map((p) => p.id); if (!names.length) return;
  f.vote = { day: w.day + 7, names }; if (mine(w) === o && !w.player.auto) { teach(c, 'pencil', 'The Pencil', 'He runs the Upstairs from day to day, so that the consigliere doesn\'t have to. The made men vote for him, because he looks at the consigliere\'s arithmetic as well as at theirs. One of the consigliere\'s own Bag Men can stand, and will find that nobody trusts him in it. It\'s done in a week. You can see how each man leans in The Family, under The office.'); raise(c, 'v2_vote', { o: o.id }); }
}
function endVote(c: Ctx, o: Outfit) {
  const { w } = c, f = officeOf(w, o), t = tally(w, o), top = t[0], back = f.vote?.back; f.vote = undefined; if (!top) return;
  seat(w, o, w.people[top.id], 'vote');
  const p = w.people[top.id], less = t[1]?.votes ?? 0;
  if (mine(w) === o) tell(c, top.id === w.player.charId ? 'They picked you' : anew(c, 'v2:pencil:title', ['There is a new Pencil', 'They have had the vote']), top.id === w.player.charId ? `${top.votes} of them put their hands up. Somebody has given you a pencil with a ribbon on it. The Upstairs is yours: the desks, the matters, and the money that everybody is sure is short.` : `${another(c, 'v2:pencil', [`${nm(p)}, by ${top.votes} to ${less}. ${He(p)} has moved the desk nearer the window already.`, `It's ${nm(p)}, by ${top.votes} to ${less}. ${He(p)} asked for the keys and for a better lamp, in that order.`, `They counted twice, because ${nm(p)} asked them to. It was ${top.votes} to ${less} both times, and ${he(p)} has the desk.`, `${nm(p)} got it, ${top.votes} to ${less}. ${He(p)} has thrown out all the short pencils.`])}${back !== undefined && back !== top.id ? ` ${another(c, 'v2:pencil:back', ['You had put your hand up for the other one, and everybody saw.', `You had backed the other one, and ${nm(p)} has been very polite to you about it.`])}` : ''}`);
}
export function seat(w: World, o: Outfit, p: Person, how: 'vote' | 'named') { const f = officeOf(w, o); if (!f.up[p.id]) goUp(w, o, p); f.pencil = p.id; f.pencilHow = how; f.pencilSince = w.day; bumpGen(w); }

// ------------------------------------------------------------------ months

function monthly(c: Ctx) {
  const { w, rng } = c;
  for (const o of orgs(w, 1, 2, 3)) {
    const f = officeOf(w, o), g = orgOf(w, o), yours = hands(w, o), cons = consOf(w, o), ub = underOf(w, o);
    for (const id of Object.keys(f.up)) { const p = w.people[Number(id)]; if (!isAlive(p) || p.outfitId !== o.id || !['soldier', 'associate'].includes(p.rank)) delete f.up[Number(id)]; }
    if (f.pencil !== undefined && !pencilOf(w, o)) { f.pencil = undefined; f.pencilHow = undefined; }
    f.counts.grade = grade(w, o);
    f.book = lim(f.book + (cons ? skill(cons, 'cunning') / 26 : 0.1) * { 1: 1, 2: 0.6, 3: 0.3, 4: 0 }[g.tier] + (f.plays?.man ? 0.4 : 0), 0, g.tier === 1 ? 14 : 7);
    f.schemes = f.schemes.filter((s) => s.until > w.day);
    if (g.tier === 3) { f.up = {}; if (!pencilOf(w, o) && !f.vote && members(w, o).length >= 6) { const p = members(w, o).filter((x) => x.rank === 'soldier' || x.rank === 'associate').sort((a, b) => skill(b, 'acumen') - skill(a, 'acumen'))[0]; if (p && p.id !== w.player.charId) { f.pencil = p.id; f.pencilHow = 'named'; f.pencilSince = w.day; } } continue; }
    if (!pencilOf(w, o) && !f.vote) callVote(c, o);
    if (f.vote && f.vote.day <= w.day) endVote(c, o);
    traffic(c, o); fillDesks(c, o); deskMonthly(c, o);
    // the other families' own arrangements
    if (!yours && !(mine(w) === o && me(w).rank === 'consigliere' && !w.player.auto) && cons && f.book > 4 && f.schemes.length < (g.tier === 1 ? 2 : 1) && rng.chance(0.05 + skill(cons, 'cunning') / 260)) { const h = rng.pick(venuesOf(w, o))?.hood; if (h !== undefined) { const d = rng.pick(SCHEMES.filter((s) => fits(w, o, s.key, h))); if (d) arrange(w, o, d.key, h, cons.id); } }
    // a strong underboss against a strong consigliere: the outfit leans to whoever is better at it
    if (cons && ub) lean(w, o, (skill(cons, 'cunning') - skill(ub, 'nerve')) / 60 + (f.counts.grade - 50) / 300);
    // the men ask for the books to be looked at
    if (pencilOf(w, o) && w.day - (f.audit ?? -9999) > 1500 && rng.chance((f.pencilHow === 'named' ? 0.02 : 0.004) + (has(pencilOf(w, o)!, 'greedy') ? 0.01 : 0))) audit(c, o);
  }
}
function audit(c: Ctx, o: Outfit) {
  const { w, rng } = c, f = officeOf(w, o), p = pencilOf(w, o); if (!p) return; f.audit = w.day;
  const bad = has(p, 'greedy') || has(p, 'gambler') ? rng.chance(0.7) : rng.chance(0.15);
  const sum = $(era(w, 900));
  if (mine(w) === o) tell(c, anew(c, 'v2:audit:title', ['The men have asked to see the books', 'Somebody wanted the sums gone over']), bad ? another(c, 'v2:audit:bad', [`Four capos and a schoolteacher went through them, and the schoolteacher found it: ${sum} since the spring, a little at a time. ${nm(p)} said that ${he(p)} had meant to say. There will be a vote for a new Pencil, and this time they want somebody from the street.`, `They sat up two nights with the books and a pot of coffee, and at four in the morning somebody said, "Here." It was ${sum}, in small amounts. ${nm(p)} has gone home to look for it. There'll be another vote, and nobody from upstairs is to stand.`]) : another(c, 'v2:audit:good', [`Four capos and a schoolteacher went through them. It came out right to the dollar. ${nm(p)} did not say anything, and has been not saying anything ever since, quite loudly.`, `They went down every page with a ruler, and it turned out that the outfit owed ${nm(p)} two dollars. ${He(p)} has asked for it.`]));
  if (bad) { p.standing = Math.max(0, p.standing - 14); f.pencil = undefined; o.cash += era(w, 500); } else p.standing = Math.min(100, p.standing + 4);
}
/** Whoever wants a chair upstairs the most, while there is one, and how likely he is to do something about it in a month. */
function climber(w: World, o: Outfit): { p: Person; often: number } | undefined {
  const f = officeOf(w, o), n = upstairs(w, o).length; if (n >= roomUp(w, o)) return undefined;
  const x = members(w, o).filter((p) => p.rank === 'soldier' && free(w, p) && !f.up[p.id] && p.id !== w.player.charId && !isPicked(w, p) && !onProbation(w, p.id) && !v2(w).standup?.[p.id]).map((p) => ({ p, n: upWish(w, p) })).sort((a, b) => b.n - a.n)[0];
  return x && { p: x.p, often: n ? 0.12 + Math.max(0, x.n - 40) / 200 : 0.5 };
}
/** One of the player's own crew who would sooner have a desk. */
const CHAIR_CALLS = new Caller('the ones who want a desk', {
  offers: (c) => {
    const { w, rng } = c, o = mine(w); if (!w.v2 || !o || w.player.auto || orgOf(w, o).tier > 2) return [];
    const f = officeOf(w, o), x = climber(w, o); if (!x || x.p.capo !== w.player.charId || w.day - (f.counts.asked ?? -999) <= 200 || !rng.chance(x.often * 1.1)) return [];
    return [{ kind: 'v2_up', with: { who: x.p.id }, taken: () => { f.counts.asked = w.day; } }];
  },
});
/** Men go up and, now and then, one comes down. Roughly one in ten, and only one who wants the street badly enough. */
function traffic(c: Ctx, o: Outfit) {
  const { w, rng } = c, f = officeOf(w, o), men = upstairs(w, o), x = climber(w, o);
  if (x && rng.chance(x.often)) {
    const { p } = x, k = P(w, p.capo);
    // one of the player's own asks him first (CHAIR_CALLS)
    if (k?.id !== w.player.charId || w.player.auto) { const against = !!k && crewMen(w, k.id).length <= 5 && rng.chance(0.4); goUp(w, o, p, against); if (mine(w) === o && has(p, 'made')) note(w, `${nm(p)} has gone upstairs. ${against ? `${nm(k)} was told about it afterwards.` : `${He(p)} bought a pair of spectacles for it.`}`, [p], 1, false); }
  }
  for (const p of men) if (p.id !== f.pencil && p.id !== w.player.charId && has(p, 'ambitious') && w.day - f.up[p.id].since > 900 && age(w, p) < 45 && rng.chance(0.012)) { const ok = rng.chance(0.55 + (skill(p, 'nerve') - 9) * 0.04); comeDown(w, o, p, ok); if (!ok) { p.health = Math.max(20, p.health - 25); p.standing = Math.max(0, p.standing - 6); } if (mine(w) === o) note(w, ok ? `${nm(p)} came down from the desks, did one thing on the avenue with a crowbar, and is on the street again. People say "stand-up guy" when ${he(p)} goes by.` : `${nm(p)} came down from the desks to show that ${he(p)} still could. ${He(p)} couldn't.`, [p], 2, false); }
}
function fillDesks(c: Ctx, o: Outfit) {
  const { w } = c, f = officeOf(w, o), men = upstairs(w, o), taken = new Set(men.map((p) => f.up[p.id]?.desk).filter(Boolean));
  if (hands(w, o) || (mine(w) === o && !w.player.auto && (me(w).rank === 'consigliere' || f.pencil === w.player.charId))) return;
  if (taken.size >= deskRoom(w, o)) return;
  const idle = men.find((p) => !f.up[p.id].desk && p.id !== w.player.charId); if (!idle) return;
  const first: DeskKey[] = orgOf(w, o).lean > 55 ? ['books', 'fix', 'wards', 'ear', 'halls', 'widows', 'papers', 'road'] : ['fix', 'books', 'ear', 'road', 'halls', 'widows', 'wards', 'papers'];
  const k = first.filter((x) => !taken.has(x)).slice(0, 3).sort((a, b) => skill(idle, DESKS[b].skill) - skill(idle, DESKS[a].skill))[0]; if (k) f.up[idle.id].desk = k;
}

// ------------------------------------------------------------------ schemes

const fits = (w: World, o: Outfit, key: string, h: number) => { const d = SCHEMES.find((s) => s.key === key)!, y = yearOf(w.day); return y >= (d.from ?? 0) && y <= (d.to ?? 9999) && !officeOf(w, o).schemes.some((s) => s.hood === h) && venuesOf(w, o).some((v) => v.hood === h && v.racket && (d.racket === 'all' || d.racket.includes(v.racket))); };
/** About a third of what it is likely to bring in. */
const schemeCost = (w: World, o: Outfit, key: string, h: number) => { const d = SCHEMES.find((s) => s.key === key)!; return Math.max(era(w, 80), Math.round(venuesOf(w, o).filter((v) => v.hood === h && v.racket && (d.racket === 'all' || d.racket.includes(v.racket))).reduce((s, v) => s + (v.earned ?? 0), 0) * d.gain * d.months / 3)); };
function arrange(w: World, o: Outfit, key: string, h: number, by?: number) { const d = SCHEMES.find((s) => s.key === key)!, f = officeOf(w, o), good = ((f.counts.grade ?? 45) - 45) / 400; f.book = Math.max(0, f.book - d.book); o.cash -= schemeCost(w, o, key, h); f.schemes.push({ key, hood: h, racket: String(d.racket), since: w.day, until: w.day + d.months * 30, by, gain: lim(d.gain + good, 0.1, 0.25), made: 0 }); }

// ------------------------------------------------------------------ what can be pressed

/** Who may use the Office: the boss, the consigliere, the Pencil, and a man at the desk in question. */
export const mayOffice = (z: Z, desk?: DeskKey) => { const { o, w } = z; if (!o || orgOf(w, o).tier > 3) return false; const f = officeOf(w, o); return leads(w, o) || z.me.rank === 'consigliere' || f.pencil === z.me.id || (!!desk && f.up[z.me.id]?.desk === desk); };
const man = (z: Z, t: number) => { const p = z.w.people[t]; return z.o && isAlive(p) && p.outfitId === z.o.id ? p : undefined; };
acts('up', {
  go: { label: 'Ask to go upstairs', hint: 'A steady wage and less heat. You give up the big scores, all but one small racket, and any hope of a crew while you are there.', can: (z) => (!z.o || orgOf(z.w, z.o).tier > 2 || !['soldier', 'associate'].includes(z.me.rank) || isUp(z.w, z.me) ? '' : upstairs(z.w, z.o).length > roomUp(z.w, z.o) ? 'Every chair up there has somebody in it.' : undefined), run: (z) => { const k = P(z.w, z.me.capo), sore = !!k && loyalty(z.w, k.id, z.me.id) > 20; goUp(z.w, z.o!, z.me, false); if (k && sore) remember(z.w, k.id, z.me.id, { kind: 'slight', act: 'walked_away', w: 6 }); z.me.heat = Math.max(0, (z.me.heat ?? 0) - 10); return `They have given you a chair with one short leg.${k ? ` ${nm(k)} ${sore ? 'said that he was happy for you, and went out.' : 'said that it was probably for the best.'}` : ''} It is warm up here, and you can hear the street without being on it.`; } },
  down: { label: 'Go back down to the street', hint: 'One job to prove it, in front of people. If it goes well they will call you a stand-up guy, and you lose that in a day if you ever step back.', hours: 4, hard: true, can: (z) => (!isUp(z.w, z.me) ? '' : z.w.day - (officeOf(z.w, z.o!).up[z.me.id]?.since ?? 0) < 120 ? 'You have only just sat down.' : undefined), odds: (z) => lim(0.45 + (skill(z.me, 'nerve') - 9) * 0.045, 0.1, 0.92), run: (z) => { const ok = z.rng.chance(lim(0.45 + (skill(z.me, 'nerve') - 9) * 0.045, 0.1, 0.92)); comeDown(z.w, z.o!, z.me, ok); if (ok) return 'It was a truck, on the avenue, at noon, with a man on the running board. You rode it to the corner and stepped off outside the club. Nobody clapped. A chair was pulled out. "Stand-up guy," somebody said, to nobody.'; z.me.health = Math.max(25, z.me.health - 22); z.me.standing = Math.max(0, z.me.standing - 5); return 'You had forgotten how fast it goes. They were decent about it. That was worse.'; } },
  send: { label: 'Send him upstairs', hint: 'Away from the street, for his own good or for yours. His capo loses a man.', can: (z, t) => { const p = man(z, t); return !p || !z.o || orgOf(z.w, z.o).tier > 2 || isUp(z.w, p) || p.rank !== 'soldier' || !(leads(z.w, z.o) || z.me.rank === 'consigliere') ? '' : upstairs(z.w, z.o).length >= roomUp(z.w, z.o) + 1 ? 'There is no chair for him.' : undefined; }, run: (z, t) => { const p = man(z, t)!; goUp(z.w, z.o!, p, true); if (has(p, 'ambitious')) remember(z.w, t, z.me.id, { kind: 'slight', act: 'passed_over', w: 9 }); return `${nm(p)} took the stairs one at a time. ${has(p, 'ambitious') ? `${He(p)} is looking out of the window already.` : `${He(p)} asked if there was a cushion.`}`; } },
  bring: { label: 'Ask him down to the street', hint: 'It is one job to prove himself. Most of them say no.', hours: 1, can: (z, t) => { const p = man(z, t); return !p || !z.o || !officeOf(z.w, z.o).up[t] || t === z.me.id || !(leads(z.w, z.o) || z.me.rank === 'capo' || z.me.rank === 'underboss') ? '' : undefined; }, odds: (z, t) => lim(0.15 + (has(z.w.people[t], 'ambitious') ? 0.4 : 0) + loyalty(z.w, t, z.me.id) / 220, 0.03, 0.85), run: (z, t) => { const p = man(z, t)!; if (!z.rng.chance(lim(0.15 + (has(p, 'ambitious') ? 0.4 : 0) + loyalty(z.w, t, z.me.id) / 220, 0.03, 0.85))) return `${nm(p)} thanked you and showed you ${his(p)} slippers.`; const ok = z.rng.chance(0.5 + (skill(p, 'nerve') - 9) * 0.05); comeDown(z.w, z.o!, p, ok); if (z.me.rank === 'capo') p.capo = z.me.id; return ok ? `${He(p)} did it with ${his(p)} jacket on. There were a few people in the street who had forgotten what ${he(p)} was like.` : `It didn't go well. ${He(p)} is on the street again, all the same, and is being careful with ${his(p)} left arm.`; } },
  desk: { label: 'Give him a desk', hint: 'One man to a desk. What it does depends on who is sitting at it.', can: (z, t) => { const p = man(z, t); return !p || !mayOffice(z) || !officeOf(z.w, z.o!).up[t] || officeOf(z.w, z.o!).pencil === t ? '' : undefined; }, subs: (z, t) => { const f = officeOf(z.w, z.o!), n = new Set(Object.values(f.up).map((u) => u.desk).filter(Boolean)).size; return DESK_KEYS.filter((k) => !holder(z.w, z.o!, k) && (n < deskRoom(z.w, z.o!) || f.up[t]?.desk)).map((k) => ({ key: k, label: DESKS[k].label, hint: `${DESKS[k].line} He is ${skill(z.w.people[t], DESKS[k].skill) >= 13 ? 'very good' : skill(z.w.people[t], DESKS[k].skill) >= 9 ? 'all right' : 'poor'} at this.` })); }, run: (z, t, a) => { officeOf(z.w, z.o!).up[t].desk = a as DeskKey; teach(z.c, `desk`, 'A desk is a man', 'Each desk is one man and the people he knows. Every day it does something small. When you need it, it is a quiet weapon. Given a few months and some money it can do one big thing. The work comes to it as somebody with a problem and a date, and you\'ll see those in The Family, under The office. Some desks get in each other\'s way.'); return `${nm(z.w.people[t])} has ${DESKS[a as DeskKey].label}. ${DESKS[a as DeskKey].eras.filter(([y]) => y <= yearOf(z.w.day)).pop()?.[1] ?? ''}`; } },
});
acts('of', {
  back: { label: 'Put your hand up for him', hint: 'Everybody sees whose name you say.', can: (z, t) => { const f = z.o && officeOf(z.w, z.o); return !f?.vote?.names.includes(t) || !mayVote(z.w, z.o!, z.me) ? '' : f.vote.back === t ? 'You have said so.' : undefined; }, run: (z, t) => { officeOf(z.w, z.o!).vote!.back = t; remember(z.w, t, z.me.id, { kind: 'debt', act: 'backed_for_the_chair', w: 9 }); return `You said ${his(z.w.people[t])} name at the bar, in a carrying sort of voice.`; } },
  word: { label: 'Speak for him among the men', hint: 'A night of drinks. It moves the ones who like you.', hours: 3, price: (z) => era(z.w, 40), can: (z, t) => (z.o && officeOf(z.w, z.o).vote?.names.includes(t) ? undefined : ''), run: (z, t) => { let n = 0; for (const p of members(z.w, z.o!)) if (mayVote(z.w, z.o!, p) && loyalty(z.w, p.id, z.me.id) > 12) { remember(z.w, p.id, t, { kind: 'esteem', act: 'spoke_for', w: 10, stack: 200 }); n++; } return n ? `${n} of them listened, and two of them sang.` : 'They drank what you bought them.'; } },
  stand: { label: 'Put your own name in', hint: 'A free man, made, with nothing hanging over him. Upstairs is expected. The street is allowed.', can: (z) => { const f = z.o && officeOf(z.w, z.o); return !f?.vote || f.vote.names.includes(z.me.id) || z.me.rank !== 'soldier' ? '' : !has(z.me, 'made') ? 'They have to have made you first.' : onProbation(z.w, z.me.id) ? 'You are still on probation.' : undefined; }, run: (z) => { officeOf(z.w, z.o!).vote!.names.push(z.me.id); officeOf(z.w, z.o!).vote!.back = z.me.id; return 'You said it as if it had just come to you. Three people have already told you they thought that you would.'; } },
  name: { label: 'Name the Pencil yourself', hint: 'No vote. The underboss will be angry, the men will feel cheated, and they will ask to see the books sooner.', hard: true, can: (z) => (z.o && orgOf(z.w, z.o).tier <= 2 && (leads(z.w, z.o) || z.me.rank === 'consigliere') ? (z.w.day - (officeOf(z.w, z.o).pencilSince ?? -999) < 200 && pencilOf(z.w, z.o) ? 'You have only just got one.' : undefined) : ''), subs: (z) => members(z.w, z.o!).filter((p) => p.rank === 'soldier' && p.id !== officeOf(z.w, z.o!).pencil && free(z.w, p) && !onProbation(z.w, p.id)).sort((a, b) => skill(b, 'acumen') - skill(a, 'acumen')).slice(0, 10).map((p) => ({ key: String(p.id), label: nm(p), hint: `${isPicked(z.w, p) ? 'One of the few. ' : ''}${skill(p, 'acumen') >= 13 ? 'He can count in his sleep.' : skill(p, 'acumen') >= 9 ? 'He can count.' : 'He counts on his fingers.'}` })), run: (z, _t, a) => { const p = z.w.people[Number(a)], u = underOf(z.w, z.o!); officeOf(z.w, z.o!).vote = undefined; seat(z.w, z.o!, p, 'named'); if (u && u.id !== z.me.id) remember(z.w, u.id, z.me.id, { kind: 'slight', act: 'went_over_head', w: 12 }); for (const x of members(z.w, z.o!)) if (mayVote(z.w, z.o!, x) && x.id !== p.id) remember(z.w, x.id, z.me.id, { kind: 'slight', act: 'passed_over', w: 3, stack: 400 }); return `${nm(p)} has the pencil. It was announced after the soup, and people went on eating, quite slowly.`; } },
  audit: { label: 'Ask to see the books', hint: 'The Pencil has to show them. If they are right, you have insulted him.', hours: 2, can: (z) => { if (!z.o || orgOf(z.w, z.o).tier > 2 || !['boss', 'underboss', 'capo'].includes(z.me.rank)) return ''; return !pencilOf(z.w, z.o) ? '' : z.w.day - (officeOf(z.w, z.o).audit ?? -9999) < 500 ? 'They were looked at not long ago.' : undefined; }, run: (z) => { const p = pencilOf(z.w, z.o!)!; remember(z.w, p.id, z.me.id, { kind: 'slight', act: 'accused_me', w: 7 }); audit(z.c, z.o!); return 'You asked for them after lunch. He brought them himself, all nine, and put them down a little harder than he had to.'; } },
  scheme: { label: (z, t) => SCHEMES[t].label, hint: (z, t) => SCHEMES[t].hint, hours: 1, can: (z, t) => (!z.o || orgOf(z.w, z.o).tier > 2 || !(leads(z.w, z.o) || z.me.rank === 'consigliere') ? '' : yearOf(z.w.day) < (SCHEMES[t].from ?? 0) ? '' : officeOf(z.w, z.o).book < SCHEMES[t].book ? `It takes ${SCHEMES[t].book} favours, and there are ${Math.floor(officeOf(z.w, z.o).book)} in the book.` : officeOf(z.w, z.o).schemes.length >= (orgOf(z.w, z.o).tier === 1 ? 3 : 1) ? 'He can only keep so many plates in the air.' : undefined), subs: (z, t) => [...new Set(venuesOf(z.w, z.o!).map((v) => v.hood))].filter((h) => fits(z.w, z.o!, SCHEMES[t].key, h)).map((h) => ({ key: String(h), label: z.w.hoods[h].name, hint: `${$(schemeCost(z.w, z.o!, SCHEMES[t].key, h))} out of the outfit's money, for ${SCHEMES[t].months} months. It should bring in about three times that.` })), run: (z, t, a) => { const h = Number(a), n = schemeCost(z.w, z.o!, SCHEMES[t].key, h); if (z.o!.cash < n) return `There isn't ${$(n)} in the box.`; arrange(z.w, z.o!, SCHEMES[t].key, h, z.me.id); return SCHEMES[t].line.replace('{h}', z.w.hoods[h].name); } },
});

/** The vote for a Pencil: whoever has put his name in is an answer. */
class Ballot extends Live<Outfit> {
  protected matter(s: Stage) { return s.w.outfits[Number(s.x.o)]; }
}
const ballot = () => new Ballot('v2_vote', {
  stamp: 'THE FAMILY', art: 'paper', waits: null,
  title: 'A week to find a Pencil',
  words: (s, o) => { const f = officeOf(s.w, o), t = tally(s.w, o); return `There's nobody running the Upstairs, and the consigliere has started doing sums on tablecloths. ${f.vote?.names.map((id) => nm(s.w.people[id])).join(', ')} have put their names in. The men will vote in a week. From what you hear, ${t[0] ? `${nm(s.w.people[t[0].id])} has ${t[0].votes} of them already` : 'nobody has asked anybody yet'}.`; },
  choices: (s, o) => [...(officeOf(s.w, o).vote?.names ?? []).map((id) => { const p = s.w.people[id]; return opt(String(id), `Back ${nm(p)}`, `${isPicked(s.w, p) ? 'A Bag Man already, which the men won\'t like. ' : officeOf(s.w, o).up[id] ? 'From the desks. ' : 'From the street. '}${skill(p, 'acumen') >= 12 ? 'Counts well.' : 'Counts slowly.'}`); }), opt('none', 'Say nothing', 'Nobody can say that you backed the wrong man.')],
  auto: 'none',
  chosen: (s, o, k) => { const f = officeOf(s.w, o); if (k !== 'none' && f.vote) { f.vote.back = Number(k); remember(s.w, Number(k), me(s.w).id, { kind: 'debt', act: 'backed_for_the_chair', w: 8 }); return `Word got to ${him(s.w.people[Number(k)])} before you had finished your coffee.`; } return 'You said that they were all good men. Everybody nodded, and everybody noticed.'; },
});
function wire() { director.add(ballot()); director.hire(CHAIR_CALLS); }

export function officeView(z: Z) {
  const { w, o } = z; if (!o) return null;
  const g = orgOf(w, o); if (g.tier > 3) return null;
  const f = officeOf(w, o), c = consOf(w, o), p = pencilOf(w, o), u = underOf(w, o), inside = mayOffice(z), t = f.vote ? tally(w, o) : [], n = f.counts.grade ?? grade(w, o);
  return {
    tier: g.tier, lean: Math.round(g.lean), grade: inside || z.me.rank === 'underboss' ? n : undefined, gradeWord: n > 78 ? 'Other families send people to look at how it is done.' : n > 60 ? 'It runs. Money comes in dirtier than it goes out.' : n > 42 ? 'It holds together, most weeks.' : 'He says that it is all in hand. He says it very well.', gain: Math.round((income(w, o.id, '-', -1) - 1) * 100),
    cons: c?.id, under: u?.id, pencil: p ? { id: p.id, how: f.pencilHow, since: f.pencilSince } : undefined, book: Math.floor(f.book), inside,
    vote: f.vote ? { days: Math.max(0, f.vote.day - w.day), back: f.vote.back, names: t.map((x) => ({ id: x.id, votes: x.votes, bag: isPicked(w, w.people[x.id]), up: !!f.up[x.id], men: members(w, o).filter((m) => mayVote(w, o, m) && m.id !== z.me.id).map((m) => ({ m, l: leaning(w, o, m, w.people[x.id]) })).sort((a, b) => Math.abs(b.l.n) - Math.abs(a.l.n)).slice(0, 5).map(({ m, l }) => ({ id: m.id, name: nm(m), n: Math.round(l.n), why: l.why.slice(0, 2).join(', ') || 'no strong feelings' })), acts: offers(z, x.id, 'of.back', 'of.word') })), acts: offers(z, 0, 'of.stand') } : undefined,
    acts: offers(z, 0, 'of.name', 'of.audit', 'up.go', 'up.down'),
    up: upstairs(w, o).map((x) => ({ id: x.id, desk: f.up[x.id]?.desk && DESKS[f.up[x.id].desk!].label, pencil: f.pencil === x.id, from: P(w, f.up[x.id]?.capo)?.last, against: f.up[x.id]?.against, acts: offers(z, x.id, 'up.desk', 'up.bring') })), room: roomUp(w, o), deskRoom: deskRoom(w, o),
    bag: c ? crewMen(w, c.id).map((x) => x.id) : [], button: u ? crewMen(w, u.id).map((x) => x.id) : [],
    desks: deskView(z), schemes: f.schemes.map((s) => ({ label: SCHEMES.find((d) => d.key === s.key)!.label, hood: w.hoods[s.hood].name, gain: Math.round(s.gain * 100), days: s.until - w.day })), arrange: g.tier <= 2 ? offers(z, 0, 'of.scheme').concat(...SCHEMES.slice(1).map((_, i) => offers(z, i + 1, 'of.scheme'))) : [],
  };
}
export const office: Part = {
  key: 'office', wire,
  found: (c) => { const { w } = c; for (const o of orgs(w, 1, 2)) { for (const p of members(w, o).filter((x) => x.rank === 'soldier' && !isPicked(w, x)).sort((a, b) => upWish(w, b) - upWish(w, a)).slice(0, roomUp(w, o))) goUp(w, o, p); const best = upstairs(w, o).sort((a, b) => skill(b, 'acumen') - skill(a, 'acumen'))[0]; if (best) seat(w, o, best, 'vote'); for (let i = 0; i < 4; i++) fillDesks(c, o); officeOf(w, o).counts.grade = grade(w, o); } },
  month: monthly, pages: { office: officeView },
};
