// A night. The clock stops at dusk, there are three leads, somebody has to say who is in, and then it is two to four quick
// choices, a split on the step and what the street says in the morning. A night is put together from the parts in
// data/nightparts.ts; this file only knows how to join them and what a good or a bad choice does.
import { HOODS } from '../data/places';
import { addHeat as streetHeat } from '../street';
import { jail } from '../prison';
import { remember } from '../world';
import { director } from '../director';
import { He, he, nm, his, His } from '../text';
import { SNAG_CAST, WAY_CAST } from './data/casting';
import { castOne, past } from './casting';
import { TIERS } from './data/tiers';
import { MORNING, PLACES, PRIZES, SNAGS, SPLITS, WAYS, type Choice, type Place, type Snag } from './data/nightparts';
import type { Lead, Night } from './types';
import { PLACE_WHOSE, type Whose } from './data/whose';
import { afterFind, loose } from './after';
import { knowOdds, work } from './heard';
import { gameOf, helpOut, storyLine, sick } from './small';
import { spendHours } from '../world';
import { acts, anew, cap, era, free, has, heeds, isAlive, known, lim, me, members, mine, nid, noise, orgOf, P, pay, skill, teach, v2, yearOf, type Ctx, type Part, type Person, type World, type Z, $ } from './kit';

const HOURS = 6, MIDNIGHT = 6;
const by = <T extends { key: string }>(xs: T[]) => Object.fromEntries(xs.map((x) => [x.key, x])) as Record<string, T>;
const PLACE = by(PLACES), PRIZE = by(PRIZES), WAY = by(WAYS), SNAG = by(SNAGS);
const inEra = (w: World, x: { from?: number; to?: number }) => { const y = yearOf(w.day); return (x.from ?? 0) <= y && (x.to ?? 9999) >= y; };
const tierOf = (w: World) => { const o = mine(w); return o ? orgOf(w, o).tier : 4; };
const streetName = (w: World, hood = me(w).hood) => { const xs = HOODS[hood]?.streets ?? ['the corner']; return xs[w.day % xs.length]; };
const say = (w: World, s: string, n?: Night, f?: Person) => { const l = n && n.pick !== undefined ? n.leads[n.pick] : undefined; return s.replace(/\{s\}/g, streetName(w, l?.hood)).replace(/\{f\}/g, f?.first ?? 'Somebody').replace(/\{p\}/g, l ? PRIZE[l.prize].name : 'it').replace(/\{w\}/g, l ? (P(w, l.who) ? nm(P(w, l.who)!) : cap(WAY[l.way].name)) : 'Somebody').replace(/\{m\}/g, P(w, me(w).mother)?.first ?? 'Maria'); };

/** Whoever is in the way, if it is a person: one who lives there. */
const guardOf = (c: Ctx, way: string, hood: number) => (WAY_CAST[way] ? castOne(c, WAY_CAST[way], hood, company(c.w).map((p) => p.id))?.id : undefined);
const wayName = (w: World, l: Lead) => { const p = P(w, l.who); return p && isAlive(p) ? `${nm(p)}, ${WAY[l.way].name}` : WAY[l.way].name; };
/** Who could come: his own few, and the men of a gang who are about. */
export function company(w: World): Person[] {
  const o = mine(w), g = v2(w).small, ids = new Set([...(g?.friends.map((f) => f.id) ?? [])]);
  if (o && orgOf(w, o).tier >= 2) for (const p of members(w, o)) if (orgOf(w, o).tier >= 3 || p.capo === w.player.charId || p.rank === 'underboss') ids.add(p.id);
  ids.delete(w.player.charId);
  return [...ids].map((id) => w.people[id]).filter((p) => free(w, p) && !sick(p)).slice(0, 9);
}

export function openNight(c: Ctx) {
  const { w, rng } = c, g = gameOf(w), t = tierOf(w), ok = <T extends { tier?: number; from?: number; to?: number }>(x: T) => (x.tier ?? 4) >= t && inEra(w, x);
  const leads: Night['leads'] = [], seen = new Set<string>(), places = PLACES.filter(ok), men = company(w);
  for (let i = 0; i < 12 && leads.length < 3; i++) {
    // the smaller the outfit, the nearer home its leads; a gang hears of bigger things, and still hears of hams
    const pool = t < 4 && rng.chance(0.6) ? places.filter((p) => p.tier) : places, at: Place = anew(c, `v2:place${t < 4 ? pool.length : ''}`, pool.length ? pool : places);
    if (seen.has(at.key)) continue;
    const things = PRIZES.filter((p) => ok(p) && at.holds.includes(p.kind));
    if (!things.length) continue;
    const prize = anew(c, `v2:prize:${at.key}`, things), way = anew(c, 'v2:way', WAYS.filter((x) => x.key !== 'nobody' || rng.chance(0.4)));
    seen.add(at.key);
    leads.push({ place: at.key, prize: prize.key, way: way.key, who: guardOf(c, way.key, me(w).hood), hood: me(w).hood, tip: rng.pick(men.length ? men.map((m) => m.first) : ['A man at the baths', 'The boy who sells papers', 'Somebody\'s cousin']), risk: at.risk + (t < 4 && at.tier ? 0.03 : 0), pay: Math.round(era(w, prize.pay * PAYS * (0.8 + rng.next() * 0.5) * (t === 4 ? 1 : 1.5))) });
  }
  if (!leads.length) return;
  g.night = { day: w.day, hour: 0, stage: 'dusk', leads, crew: [], beats: [], at: 0, take: 1, trouble: 0, log: [], bold: 0 };
}

/** One small lead in one neighbourhood, for the list on The Work page (heard.ts). A night out pays what there really is to take. */
export function newFind(c: Ctx, hood: number, not: string[]): { lead: Lead; whose: Whose } | undefined {
  const { w, rng } = c, t = tierOf(w), ok = <T extends { tier?: number; from?: number; to?: number }>(x: T) => (x.tier ?? 4) >= t && inEra(w, x), all = PLACES.filter((p) => ok(p) && !not.includes(p.key)), grown = all.filter((p) => p.tier);
  const pool = t < 4 && grown.length && rng.chance(0.6) ? grown : all; if (!pool.length) return undefined;
  const at: Place = anew(c, `v2:place${t < 4 ? pool.length : ''}`, pool), things = PRIZES.filter((p) => ok(p) && at.holds.includes(p.kind)); if (!things.length) return undefined;
  const prize = anew(c, `v2:prize:${at.key}`, things), way = anew(c, 'v2:way', WAYS.filter((x) => x.key !== 'nobody' || rng.chance(0.4)));
  return { whose: PLACE_WHOSE[at.key] ?? 'firm', lead: { place: at.key, prize: prize.key, way: way.key, who: guardOf(c, way.key, hood), tip: 'Somebody', risk: at.risk + (t < 4 && at.tier ? 0.03 : 0), pay: Math.round(era(w, prize.pay * PAYS * (0.8 + rng.next() * 0.5) * (t === 4 ? 1 : 1.5))), hood } };
}
/** A third of what it would fetch was never enough to get four men out of bed. */
const PAYS = 3;
const onStreet = (w: World, s: string, l: Lead) => s.replace(/\{s\}/g, streetName(w, l.hood));
const show = (w: World, l: Lead) => ({ place: cap(onStreet(w, PLACE[l.place].name, l)), line: PLACE[l.place].line, prize: PRIZE[l.prize].name, about: PRIZE[l.prize].line, way: wayName(w, l), wayLine: WAY[l.way].line, tip: l.tip, pay: Math.round(l.pay / 10) * 10, risk: l.risk <= 0.02 ? 'easy' : l.risk < 0.07 ? 'fair' : l.risk < 0.12 ? 'risky' : 'very risky' });
newFind.show = show;
newFind.place = (w: World, l: Lead) => onStreet(w, PLACE[l.place].name, l);

/** What each friend says when he is asked, before anybody has decided. */
function mood(w: World, n: Night, p: Person) {
  const at = PLACE[n.leads[n.pick!].place], f = v2(w).small?.friends.find((x) => x.id === p.id), scared = !!f && at.tags.includes(f.fear), r = (p.id * 7 + n.day) % 11;
  if (r === 0 && p.mother !== undefined && isAlive(w.people[p.mother])) return { word: 'locked in by his mother', no: true, line: `His mother has the key in her apron. ${He(p)} is at the window, making signs.` };
  if (scared) return { word: 'scared', scared, line: f!.known.includes('fear') ? 'You know what it is about. He will come if you ask him.' : `${He(p)} keeps asking whether it has to be there.` };
  if (has(p, 'hotblooded') || skill(p, 'nerve') >= 12) return { word: 'daring you', line: `${He(p)} has got ${he(p) === 'he' ? 'his' : 'her'} coat on already.` };
  return { word: 'in', line: r < 4 ? `${He(p)} shrugs. That is a yes.` : `${He(p)} wants to know how much, then says yes before you have answered.` };
}

const best = (w: World, n: Night, k: Choice['stat']) => [me(w), ...n.crew.map((id) => w.people[id])].filter((p) => free(w, p)).sort((a, b) => skill(b, k) - skill(a, k))[0] ?? me(w);
const TRAIT_NIGHT: Record<string, number> = { patient: 0.03, sharp: 0.03, plain: 0.02, hotblooded: -0.03, slow: -0.03, drinker: -0.04 };
/** The odds of a choice, and why, so that the page can say it. */
function oddsOf(w: World, n: Night, o: Choice, man?: number) {
  const at = PLACE[n.leads[n.pick!].place], who = best(w, n, o.stat), g = gameOf(w), why: string[] = [];
  let p = o.base + (skill(who, o.stat) - 8) * 0.028 - at.risk;
  if (skill(who, o.stat) >= 11) why.push(`${who.id === w.player.charId ? 'you are' : `${who.first} is`} good at this`);
  const hood = n.leads[n.pick!].hood ?? me(w).hood, block = hood === me(w).hood ? Math.min(5, g.block?.doors ?? 0) * 0.02 : 0; if (block) { p += block; why.push('you know the block'); }
  const near = hood === me(w).hood ? 0 : knowOdds(w, hood); p += near; if (near < -0.02) why.push('you don\'t know these streets'); else if (near > 0.03) why.push('you know these streets');
  const tr = n.crew.reduce((s, id) => s + w.people[id].traits.reduce((a, t) => a + (TRAIT_NIGHT[t] ?? 0), 0), 0); p += lim(tr, -0.08, 0.06);
  if (tr < -0.03) why.push('one of them can\'t keep still');
  if (n.hour > MIDNIGHT) { p -= 0.14; why.push('it is past midnight, and you are tired'); }
  if (n.crew.length > 4) { p -= (n.crew.length - 4) * 0.04; why.push('there are too many of you'); }
  if (n.crew.length < 2) { p -= 0.06; why.push('there are not enough of you'); }
  if (man !== undefined && gameOf(w).friends.some((f) => f.id === man && f.known.length)) p += 0.04;
  if (n.trouble) p -= 0.05 * n.trouble;
  return { p: lim(p, 0.08, 0.95), why };
}

function snag(c: Ctx, n: Night): Night['beats'][number] {
  const { w, rng } = c, used = new Set(n.beats.map((b) => b.snag)), at = PLACE[n.leads[n.pick!].place];
  const own = gameOf(w).friends.filter((f) => n.crew.includes(f.id)).flatMap((f) => SNAGS.filter((s) => !used.has(s.key) && inEra(w, s) && ((s.fear === f.fear && at.tags.includes(s.fear)) || s.want === f.want)).map((s) => ({ snag: s.key, man: f.id })));
  if (own.length && n.beats.every((b) => !SNAG[b.snag].fear && !SNAG[b.snag].want) && rng.chance(0.6)) return rng.pick(own);
  const any = SNAGS.filter((s) => !s.fear && !s.want && !used.has(s.key) && inEra(w, s) && (!s.push || n.beats.length > 0) && (s.key !== 'deal' || (P(w, n.leads[n.pick!].who)?.sex === 'm' && free(w, P(w, n.leads[n.pick!].who)))));
  const s: Snag = anew(c, 'v2:snag', any.length > 3 ? any : SNAGS.filter((x) => !x.fear && !x.want && x.key !== 'deal'));
  const l = n.leads[n.pick!], who = s.key === 'deal' ? l.who : SNAG_CAST[s.key] ? castOne(c, SNAG_CAST[s.key].as, l.hood ?? me(w).hood, [...n.crew, l.who])?.id : undefined;
  return { snag: s.key, who, man: n.crew.length ? rng.pick(n.crew) : undefined };
}

/** What was not chosen tonight is still there tomorrow, on the list. */
function keepRest(c: Ctx, n: Night, pick: number) {
  const { w, rng } = c; if (n.find) return;
  n.leads.forEach((l, i) => { if (i !== pick) work(w).finds.push({ id: nid(w), lead: l, hood: l.hood ?? me(w).hood, whose: (PLACE_WHOSE[l.place] ?? 'firm') === 'small' ? 'own' : PLACE_WHOSE[l.place] ?? 'firm', since: w.day, until: w.day + rng.int(18, 40) }); });
  if (pick >= 0) { const k = PLACE_WHOSE[n.leads[pick].place] ?? 'firm'; n.find = { whose: k === 'small' ? 'own' : k, hood: n.leads[pick].hood ?? me(w).hood }; n.leads = [n.leads[pick]]; }
}

/** Whoever turned up remembers it, and one who saw it go wrong may say so. */
function met(c: Ctx, n: Night, p: Person | undefined, won: boolean) {
  const { w, rng } = c, g = gameOf(w), l = n.leads[n.pick!]; if (!p || !isAlive(p)) return;
  if (p.id === g.cop) g.copLike = Math.max(-100, Math.min(100, g.copLike + (won ? 4 : -8)));
  if (won) { remember(w, p.id, w.player.charId, { kind: 'esteem', act: 'v2_civil', w: 5 }); return; }
  if (rng.chance(0.3)) { loose(c, 'face', p.id, newFind.place(w, l), l.hood ?? me(w).hood, 0); n.log.push(`${nm(p)} knows your face now.`); }
}
/** The scene, with the name of whoever is in it. */
const scene = (w: World, n: Night, b: Night['beats'][number], man?: Person) => { const s = say(w, SNAG[b.snag].x, n, man), k = SNAG_CAST[b.snag], p = P(w, b.who); return k && p ? s.replace(k.from, k.to.replace(/\{n\}/g, nm(p))) : s; };

type Step = (c: Ctx, n: Night, k: string) => string | void;
const STEP: Record<Night['stage'], Step> = {
  dusk: (c, n, k) => {
    const { w, rng } = c;
    if (k === 'home') { const g = gameOf(w), men = company(w); keepRest(c, n, -1); closeNight(w); g.nerve = lim(g.nerve + 6); if (men.length > 1 && rng.chance(0.35)) return helpOut(c, men); return 'You stayed in. Your mother won at cards.'; }
    const i = Number(k); if (!n.leads[i]) return;
    keepRest(c, n, i); n.pick = 0; n.stage = 'who'; n.crew = company(w).filter((p) => !mood(w, n, p).no).slice(0, 4).map((p) => p.id);
  },
  who: (c, n, k) => {
    if (k === 'back') { closeNight(c.w); return; }
    if (k === 'go') { if (n.find) { const x = work(c.w); if (n.find.id !== undefined) { spendHours(c.w, 2); x.finds = x.finds.filter((f) => f.id !== n.find!.id); } x.out = c.w.day; } n.stage = 'beat'; n.hour = 1; n.beats = [snag(c, n)]; n.at = 0; return; }
    const id = Number(k), p = c.w.people[id]; if (!p || !company(c.w).some((x) => x.id === id) || mood(c.w, n, p).no) return;
    n.crew = n.crew.includes(id) ? n.crew.filter((x) => x !== id) : [...n.crew, id].slice(0, 6);
  },
  beat: (c, n, k) => {
    const { w, rng } = c, b = n.beats[n.at], S = SNAG[b.snag], man = P(w, b.man), lead = n.leads[n.pick!];
    if (k === 'home' && n.at > 0) { n.stage = 'split'; n.log.push('You looked at each other, and that was that. You went home with what you had.'); if (n.take <= 0) endNight(c, n); return; }
    const o = S.opts.find((x) => x.key === k); if (!o) return;
    const won = rng.chance(oddsOf(w, n, o, b.man).p);
    n.log.push(say(w, won ? o.ok : o.bad, n, man)); met(c, n, P(w, b.who), won);
    if (won) { n.take += o.take ?? 0; if (man && (S.fear || S.want)) { remember(w, man.id, w.player.charId, { kind: 'esteem', act: 'stood_up', w: 6, stack: 200 }); const f = gameOf(w).friends.find((x) => x.id === man.id), tag = S.fear ? 'fear' : 'want'; if (f && !f.known.includes(tag)) f.known.push(tag); } }
    else { n.trouble++; n.take += Math.min(0, o.take ?? 0) - 0.12; noise(w, mine(w), 'jobs', 3 + (o.noise ?? 0) * 3); }
    n.bold += o.key === 'more' ? 1 : 0; n.hour += won ? 1 : 2; n.at++;
    const worst = n.trouble >= 3 || (n.trouble === 2 && !won && rng.chance(0.3));
    if (worst) { n.take = Math.min(n.take, 0.15); n.log.push(say(w, anew(c, 'v2:worst', ['That was enough. Everybody ran, and most of it is still there.', 'Somebody was shouting numbers down a telephone. You left what you could not put in a pocket.', 'You heard the van before you saw it. {f} went over a wall that none of you could climb the next day.']), n, man)); n.end = 'bad'; }
    if (worst || o.out || n.at >= 4 || (n.at >= 2 && n.hour >= MIDNIGHT + 2)) { n.stage = 'split'; if (n.take <= 0.05) endNight(c, n); return; }
    void lead; n.beats.push(snag(c, n));
  },
  split: (c, n, k) => { const key = k.split(':')[0]; if (!SPLITS[key]) return; n.split = k; endNight(c, n); },
  morning: (c) => {
    closeNight(c.w);
    teach(c, 'work', 'There\'s always work', 'You go out when you like. What people have heard about is on The Work page: small things for one night, and jobs that want a plan. Each one says who told you and whose money it is. That second part is worth reading. A bank won\'t cry about it, and your neighbour will. You can go and look for work anywhere in the city, too. You don\'t need to hold a street to know somebody on it.');
  },
};

function endNight(c: Ctx, n: Night) {
  const { w, rng } = c, g = gameOf(w), o = mine(w), lead = n.leads[n.pick!], won = Math.max(0, Math.round(lead.pay * Math.min(1.9, n.take))), men = n.crew.map((id) => w.people[id]).filter(isAlive);
  const [k, who] = (n.split ?? 'even').split(':'), heads = men.length + 1;
  const mineShare = { even: won / heads, work: won / heads * 1.1, big: won * (1.6 / (heads + 0.6)), pot: 0, need: won / heads * 0.7 }[k] ?? won / heads;
  if (won > 0) {
    if (k === 'pot' && o) o.cash += won; else pay(w, k === 'pot' ? won : mineShare, 'a night\'s work');
    for (const p of men) {
      if (k !== 'pot') p.wealth += (won - mineShare) / Math.max(1, men.length);
      const w8 = k === 'big' ? -1 : k === 'need' ? (String(p.id) === who ? 14 : -0.5) : k === 'pot' ? (heeds(w, p, me(w)) > 52 ? 1 : -1) : k === 'work' ? (skill(p, 'nerve') + skill(p, 'discretion') >= 17 ? 6 : -0.5) : 4;
      if (w8 >= 3) remember(w, p.id, w.player.charId, { kind: w8 > 10 ? 'debt' : 'bond', act: 'friends', w: w8, stack: 120 }); else if (w8 <= -1) remember(w, p.id, w.player.charId, { kind: 'slight', act: 'short_split', w: 4, stack: 120 });
    }
    n.log.push(say(w, SPLITS[k].line, n, P(w, Number(who)) ?? men[0]));
  }
  const how = n.end === 'bad' || n.trouble >= 2 ? 'bad' : won > lead.pay * 0.85 ? 'good' : 'poor';
  n.end = how; n.stage = 'morning';
  n.log.push(say(w, anew(c, `v2:morn:${how}`, MORNING[how]), n, men.length ? rng.pick(men) : undefined));
  g.nights++; g.nerve = lim(g.nerve + (how === 'good' ? 5 : how === 'bad' ? -14 : -3));
  known(w, o, how === 'good' ? 2.5 : how === 'bad' ? 1.5 : 0.7, how === 'good' ? 1.2 : how === 'bad' ? -1.5 : 0);
  noise(w, o, 'jobs', how === 'bad' ? 12 : n.trouble * 4);
  streetHeat(w, lead.hood ?? me(w).hood, how === 'bad' ? 4 : 1);
  if (o) { const org = orgOf(w, o); org.hot = how === 'good' ? Math.min(3, Math.max(0, org.hot ?? 0) + 1) : how === 'bad' ? -2 : org.hot ?? 0; if (org.hot === 3) n.log.push('That is three good ones running. There were boys on your step this morning who don\'t live on your street.'); }
  for (const p of men) { p.trades = { ...p.trades, eyes: Math.min(100, (p.trades?.eyes ?? 0) + 0.5) }; for (const q of men) if (p !== q && rng.chance(0.3)) remember(w, p.id, q.id, { kind: 'bond', act: 'friends', w: 3, stack: 300 }); }
  n.log.push(...afterFind(c, n, how, won));
  // a bad night costs somebody something. In the first years it is never everything, and never two things at once
  if (how === 'bad') {
    const soft = g.chances > 0, x = men.length ? rng.pick([...men, me(w)]) : me(w);
    if (soft) g.chances--;
    if (rng.chance(0.5)) { x.health = Math.max(35, x.health - rng.int(8, 22)); n.hurt = x.id; n.log.push(x.id === w.player.charId ? 'You will be sitting down carefully for a week.' : `${x.first} is in bed with ${his(x)} ribs strapped. ${His(x)} mother opened the door and shut it again.`); }
    else if (!soft && rng.chance(0.4)) { jail(c, x, rng.pick([0.1, 0.2, 0.35]), 'breaking and entering'); n.pinched = x.id; n.log.push(x.id === w.player.charId ? 'They came for you at breakfast.' : `They picked ${x.first} up at breakfast. ${He(x)} has not said a word so far.`); }
    else { n.pinched = x.id; const fine = era(w, 25); pay(w, -Math.min(me(w).wealth, fine), 'a fine, and a word with the sergeant'); n.log.push(`A night in the cells for ${x.id === w.player.charId ? 'you' : x.first}, a clip round the ear and ${$(fine)}. The sergeant says there will not be a second time. There might be.`); }
  }
  storyLine(w, `${cap(say(w, PLACE[lead.place].name))}: ${how === 'good' ? `${PRIZE[lead.prize].name}, ${$(won)}` : how === 'poor' ? `it made ${$(won)}` : 'it went wrong'}.`);
}
export function closeNight(w: World) { const g = gameOf(w); g.night = undefined; if (g.next <= w.day) g.next = w.day + 2; }

export function nightView(z: Z) {
  const { w } = z, g = z.v.small, n = g?.night;
  if (!n) return null;
  const lead = n.pick !== undefined ? n.leads[n.pick] : undefined, b = n.beats[n.at], S = b && SNAG[b.snag], man = P(w, b?.man), clock = Math.min(HOURS + 2, n.hour);
  return {
    stage: n.stage, day: n.day, clock: ['six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'midnight', 'one', 'two'][clock], hour: clock, late: n.hour > MIDNIGHT,
    leads: n.leads.map((l, i) => ({ i, ...show(w, l) })), lead: lead ? { i: n.pick!, ...show(w, lead) } : undefined, find: !!n.find, log: n.log, trouble: n.trouble, take: lead ? Math.round(Math.max(0, lead.pay * n.take)) : 0,
    men: lead ? company(w).map((p) => ({ id: p.id, name: p.first, in: n.crew.includes(p.id), ...mood(w, n, p) })) : [], crew: n.crew.map((id) => ({ id, name: w.people[id].first })),
    beat: n.stage === 'beat' && S ? { who: P(w, b.who) && isAlive(P(w, b.who)) ? b.who : undefined, past: P(w, b.who) ? past(w, P(w, b.who)!) ?? (b.snag === 'known' ? 'It was a long time ago.' : undefined) : undefined, text: scene(w, n, b, man), opts: S.opts.map((o) => { const q = oddsOf(w, n, o, b.man), who = best(w, n, o.stat); return { key: o.key, label: say(w, o.label, n, man), p: q.p, why: q.why, who: who.id === w.player.charId ? 'you' : who.first, stat: o.stat }; }), home: n.at > 0 } : undefined,
    splits: n.stage === 'split' ? Object.entries(SPLITS).flatMap(([k, s]) => (k === 'need' ? g!.friends.filter((f) => n.crew.includes(f.id) && f.known.includes('want')).map((f) => ({ key: `need:${f.id}`, label: s.label.replace('{f}', w.people[f.id].first), hint: s.hint })) : k === 'pot' && !z.o ? [] : [{ key: k, label: s.label, hint: s.hint }])) : [],
    end: n.end, place: lead ? cap(say(w, PLACE[lead.place].name)) : undefined, tier: tierOf(w),
  };
}

/** Why he can't go out tonight, if he can't. The only limits are the ones a man has. */
export const tired = (z: Z): string | undefined => (z.v.work?.out === z.w.day ? 'You\'ve been out all night. It\'s light, and the milk is on the step.' : z.me.health < 40 ? 'You can hardly stand up.' : z.v.small?.night || z.v.work?.outing ? 'You\'re already out.' : undefined);
acts('fd', {
  go: { label: 'Go out for it tonight', hint: 'See who\'s about, and go.', tip: 'A small night: a few quick choices, a split on the step, and you\'re home by two.',
    can: (z, t) => (!z.v.work?.finds.some((f) => f.id === t) ? '' : tired(z) ?? ((z.w.player.ap ?? 0) < 2 ? 'It takes two hours, and you haven\'t got them today.' : undefined)),
    run: (z, t) => { const f = work(z.w).finds.find((q) => q.id === t)!, g = gameOf(z.w); g.night = { day: z.w.day, hour: 0, stage: 'who', leads: [f.lead], pick: 0, crew: [], beats: [], at: 0, take: 1, trouble: 0, log: [], bold: 0, find: { id: f.id, by: f.by, whose: f.whose, hood: f.hood } }; g.night.crew = company(z.w).filter((p) => !mood(z.w, g.night!, p).no).slice(0, 4).map((p) => p.id); return ''; } },
});

export const night: Part = {
  key: 'night',
  holding: (w) => !!v2(w).small?.night,
  day: (c) => {
    const { w } = c, g = v2(w).small, p = me(w);
    // the first one comes to him. After that he goes out when he likes, from The Work page
    if (!g || g.quiet || g.night || g.nights > 0 || work(w).finds.length || g.next > w.day || w.player.auto || !free(w, p) || !director.clear(w) || w.player.talk || w.player.room) return;
    const o = mine(w); if ((o && orgOf(w, o).tier === 1) || p.health < 40) return;
    openNight(c);
  },
  pages: { night: nightView },
  commands: {
    night: (c, k) => { const n = v2(c.w).small?.night; if (!n) return ''; return STEP[n.stage](c, n, String(k)) ?? ''; },
    /** Leave me alone for a season: fewer nights, and only when he asks. */
    quiet: (c) => { const g = gameOf(c.w); g.quiet = g.quiet ? undefined : c.w.day + 180; if (g.quiet) g.next = Math.max(g.next, c.w.day + 40); return g.quiet ? 'You have told them that you want to sleep. There\'ll be a night a month, no more, until the half year is out.' : 'You have told them that you are awake again.'; },
  },
};
