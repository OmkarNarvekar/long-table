// A crew can live by what it's known for. Wars and accidents make work: somebody needs a room, or men, or crates, or a man found. It goes to
// whoever is known for it, and that may be the player or one of the small crews that do nothing else. Work that he's hired for is a job
// like any other, on the same list. A trade is earned by doing it, and one bad night can lose it.
import { evOpt as opt, registerSpecs } from '../../events';
import { JOB, JOBS, type JobDef } from '../../data/jobs';
import { labelOf, liveDef, makeJob, placeFit } from '../../jobs';
import { atWar, sitDown } from '../../ops';
import { He, he, nm } from '../../text';
import type { Job, Outfit, World } from '../../types';
import { remember } from '../../world';
import { grudge, hurt, powers } from '../chairs/kit';
import { hardness, kindOf } from '../craft';
import { GONE_BADLY, GONE_WELL, RANKS, TRADE } from '../data/trades';
import { rate, regardOf } from '../regard';
import type { Need, TradeKey } from '../types';
import { acts, anew, big, boss, cap, cred, era, free, isAlive, known, leads, lim, loyalty, me, members, mine, nid, offers, orgOf, orgs, P, raise, skill, teach, v2, type Ctx, type Z } from '../kit';
import { jobMade } from '../heard';
import { jotTown, near, outfitAt, say, town, usId, work } from './kit';
import { push } from './questions';
import { standing, standingOfPlayer, tell as story } from './tales';

export const KEYS = Object.keys(TRADE) as TradeKey[];
const JOB_OF: Partial<Record<TradeKey, string>> = { peace: 'h_peace', men: 'h_men', guns: 'h_guns', find: 'h_find' };
export const score = (w: World, o: number, k: TradeKey) => Math.round(v2(w).town?.trades[o]?.[k] ?? 0);
export const myScore = (w: World, k: TradeKey) => Math.max(score(w, usId(w), k), usId(w) >= 0 && leads(w, mine(w)) ? score(w, -1, k) : 0);
export const best = (w: World, o: number): { k: TradeKey; n: number } | undefined => KEYS.map((k) => ({ k, n: score(w, o, k) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n)[0];
export const rank = (n: number) => RANKS.find(([k]) => n >= k)![1];
function bump(w: World, o: number, k: TradeKey, n: number) { const t = (town(w).trades[o] ??= {}), was = t[k] ?? 0; t[k] = lim(was + (n > 0 ? n * (1 - was / 125) : n)); }
/** The player has done something that counts. Some trades spoil each other. Returns what people make of it. */
export function did(w: World, k: TradeKey, n: number): string {
  if (n > 0) known(w, mine(w), 0.6, k === 'peace' ? 2 : 0.6); bump(w, usId(w), k, n); const p = score(w, usId(w), 'peace'); if (n > 0 && (k === 'men' || k === 'guns') && p >= 10) { bump(w, usId(w), 'peace', -8); return k === 'men' ? 'Somebody who was going to use your room for talks has asked who else hires you.' : 'Somebody who was going to use your room for talks has seen the crates.'; } return '';
}

// ------------------------------------------------------------------ who needs what

const small = (w: World) => orgs(w, 3, 4).filter((o) => o !== mine(w) && isAlive(boss(w, o)));
function settleIn(c: Ctx) { const { w, rng } = c, t = town(w); if (Object.keys(t.trades).some((k) => Number(k) >= 0 && Number(k) !== mine(w)?.id)) return; for (const [i, o] of rng.shuffle(small(w)).slice(0, 9).entries()) bump(w, o.id, KEYS[i % KEYS.length], rng.int(30, 75)); }
const things = (w: World, hood: number): JobDef[] => JOBS.filter((d) => !d.war && !d.months && !d.narcotics && d.pay[1] >= 900 && kindOf(d) === 'in' && hardness(d) >= 30 && liveDef(w, d, mine(w)) && placeFit(w, d, hood, mine(w)) > 0);
export function need(c: Ctx, k?: TradeKey): Need | undefined {
  const { w, rng } = c, t = town(w), wars = w.wars.filter((x) => !x.ended && outfitAt(w, x.a) && outfitAt(w, x.b)), pool: { k: TradeKey; o: Outfit; against?: Outfit; war?: number; n: number }[] = [];
  for (const x of wars) for (const [o, e, side] of [[w.outfits[x.a], w.outfits[x.b], 'a'], [w.outfits[x.b], w.outfits[x.a], 'b']] as const) { if (w.day - x.started > 45) pool.push({ k: 'peace', o, against: e, war: x.id, n: 1 + x.losses[side] }); pool.push({ k: 'men', o, against: e, war: x.id, n: 1.5 }, { k: 'guns', o, against: e, war: x.id, n: 1.2 }); }
  for (const o of powers(w)) pool.push({ k: 'find', o, n: 0.35 }, { k: 'thing', o, n: 0.4 });
  const it = rng.weighted(pool.filter((x) => (!k || x.k === k) && x.o !== mine(w) && isAlive(boss(w, x.o)) && !t.needs.some((n) => n.o === x.o.id && n.k === x.k)), (x) => x.n); if (!it) return undefined;
  const hood = it.k === 'thing' ? rng.pick(w.hoods.filter((h) => things(w, h.id).length))?.id : it.k === 'find' ? rng.pick(w.hoods).id : it.o.turf[0] ?? boss(w, it.o)!.hood; if (hood === undefined) return undefined;
  const n: Need = { id: nid(w), k: it.k, who: it.o.boss!, o: it.o.id, against: it.against?.id, war: it.war, hood, day: w.day, due: w.day + rng.int(28, 50), pay: Math.round(era(w, rng.int(24, 60) * 10) / 5) * 5 }; t.needs.push(n); return n;
}
const wantLine = (w: World, n: Need) => say(TRADE[n.k].need[0], w, { a: outfitAt(w, n.o), b: outfitAt(w, n.against), n: P(w, n.who), h: n.hood });
/** Would they use the player at all? */
const welcome = (w: World, n: Need) => { const u = mine(w), o = outfitAt(w, n.o), b = P(w, n.who); return !!o && isAlive(b) && u !== o && !(u && atWar(w, u.id, o.id)) && !(u && grudge(o, u) > 40) && loyalty(w, b.id, me(w).id) > -25; };
function choose(c: Ctx, n: Need) {
  const { w, rng } = c, o = outfitAt(w, n.o), rivals = small(w).filter((q) => score(w, q.id, n.k) >= 12 && grudge(o!, q) < 40), mineN = !w.player.auto && free(w, me(w)) && welcome(w, n) && n.k !== 'word' ? myScore(w, n.k) : 0;
  const pool: { o?: Outfit; n: number }[] = [...rivals.map((q) => ({ o: q, n: score(w, q.id, n.k) ** 1.6 * (1 + standing(w, q.id, 'trade') / 150) }))]; if (mineN >= 12) pool.push({ n: mineN ** 1.6 * 1.5 * (1 + standingOfPlayer(w, 'trade') / 130 + regardOf(w) / 200) });
  const it = rng.weighted(pool, (x) => x.n); if (!it) return; if (it.o) { n.to = it.o.id; return; } if (w.pending.length || !big(w, 3)) return; n.mine = true; raise(c, 'v2_wanted', { need: n.id });
}
/** It goes on his list, with whoever wants it on the card. */
export function take(c: Ctx, n: Need, mult = 1): Job | undefined {
  const { w } = c, def = n.k === 'thing' ? c.rng.pick(things(w, n.hood)) : JOB[JOB_OF[n.k]!]; if (!def) return undefined;
  const j = makeJob(c, def, me(w), n.hood, 'tip', n.who, false, true); jobMade(c, j); if (!(w.jobs ??= []).includes(j)) w.jobs.push(j); j.payMod = (j.payMod ?? 1) * mult; j.expires = n.due + 1; n.mine = true; n.to = undefined;
  const f = work(w).faces[j.id]; if (f) { f.hire = { k: n.k, need: n.id, for: n.who, o: n.o, against: n.against, war: n.war }; f.by = n.who; f.want = undefined; f.q = undefined; if (n.k !== 'thing') { f.whose = 'nobody'; f.loser = undefined; j.venue = undefined; } } return j;
}
export function monthly(c: Ctx) {
  const { w, rng } = c, t = town(w); settleIn(c); const got = (v2(w).city?.carried ?? 0) - t.carried; if (got > 0) { did(w, 'word', got * 11); t.carried += got; }
  for (const k of Object.keys(t.trades)) if (Number(k) >= 0 && !outfitAt(w, Number(k))) { const gone = t.trades[Number(k)]; delete t.trades[Number(k)]; const heir = rng.pick(small(w).filter((o) => !best(w, o.id))), b = gone && (Object.keys(gone) as TradeKey[])[0]; if (heir && b) bump(w, heir.id, b, rng.int(18, 40)); }
  for (const n of [...t.needs]) {
    if (!outfitAt(w, n.o) || P(w, n.who) === undefined || !isAlive(P(w, n.who)) || (n.war !== undefined && w.wars.find((x) => x.id === n.war)?.ended)) { t.needs = t.needs.filter((x) => x !== n); continue; }
    if (n.due <= w.day) { t.needs = t.needs.filter((x) => x !== n); if (n.to !== undefined) theirs(c, n); continue; }
    if (n.to === undefined && !n.mine && w.day - n.day > 12) choose(c, n);
  }
  if (rng.chance(0.75)) need(c); if (rng.chance(0.35)) need(c);
}
/** Somebody else had it, and this is how it went. */
function theirs(c: Ctx, n: Need) {
  const { w, rng } = c, o = outfitAt(w, n.to), a = outfitAt(w, n.o)!; if (!o) return; const ok = rng.chance(0.45 + score(w, o.id, n.k) / 220), names = (s: string) => cap(s.replace(/\{o\}/g, o.name).replace(/\{a\}/g, a.name)); bump(w, o.id, n.k, ok ? 6 : -11);
  if (near(w, n.hood) || KEYS.some((k) => myScore(w, k) >= 10)) jotTown(w, `${names(ok ? GONE_WELL[n.k] : GONE_BADLY)}.`); if (ok) { o.cash += n.pay; known(w, o, 1, 1.5); } story(c, { k: ok ? n.k === 'peace' ? 'peace' : 'hired' : n.k === 'peace' ? 'spoiled' : 'lost', of: o.id, what: ok ? `something for ${a.name}` : 'a job that they\'d been paid for', hood: n.hood }); works(c, n, ok);
}
/** What it does to the city, whoever did it. */
function works(c: Ctx, n: Pick<Need, 'k' | 'o' | 'against' | 'war'>, ok: boolean, by?: Outfit): string {
  const { w, rng } = c, war = w.wars.find((x) => x.id === n.war && !x.ended), o = outfitAt(w, n.o), e = outfitAt(w, n.against), q = town(w).questions.find((x) => x.war === n.war && x.war !== undefined); if (!ok || !o) return '';
  if (n.k === 'peace' && war) { if (q) { push(w, q, 27, 'They\'ve sat in the same room, and nobody died of it.'); return 'They\'ve sat in the same room. It\'s on The Talk page, and it\'s a good deal nearer to stopping.'; } if (rng.chance(0.5)) { const t = sitDown(c, war); if (war.ended) return cap(t); } return 'They\'re going to talk again. Last week they weren\'t going to talk at all.'; }
  if ((n.k === 'men' || n.k === 'guns') && war) { const s = war.a === n.o ? 1 : -1, f = rng.pick((war.fronts ?? []).filter((x) => x.ended === undefined)); if (f) f.p = lim(f.p + s * (n.k === 'men' ? 12 : 8), -100, 100); if (q) push(w, q, -7, n.k === 'men' ? 'One side has hired some men, so it can wait.' : 'Some crates have come, and they\'d like to open them.'); if (by && e) hurt(e, by, n.k === 'men' ? 10 : rng.chance(0.4) ? 12 : 0); return ''; } return '';
}
/** One of the player's own, done or not. */
export function hired(c: Ctx, job: Job, came: boolean, loud: boolean): string[] {
  const { w } = c, h = work(w).faces[job.id]?.hire; if (!h) return []; const t = town(w), who = P(w, h.for), o = outfitAt(w, h.o), out: string[] = [], line = kindOf(JOB[job.def]); t.needs = t.needs.filter((n) => n.id !== h.need);
  out.push(came ? TRADE[h.k].done[0] : TRADE[h.k].bad[0]); const more = did(w, h.k, came ? (loud ? 9 : 17) : h.k === 'peace' ? -24 : -13); if (more) out.push(more);
  if (line !== 'quick') { rate(w, who, came ? (loud ? 8 : 15) : -12, line, 'paid for something to be done, and it was done, and that was the end of it.'); const e = P(w, outfitAt(w, h.against)?.boss); if (came && h.k === 'peace') rate(w, e, 11, line, 'sat in your room for five hours, and got home.'); }
  if (h.o !== undefined) { const m = works(c, { k: h.k, o: h.o, against: h.against, war: h.war }, came, mine(w)); if (m) out.push(m); } if (h.k === 'peace') story(c, { k: came ? 'peace' : 'spoiled', what: `the talks with ${o?.name ?? 'somebody'}`, hood: job.hood, saw: h.for });
  if (came) teach(c, 'trades', 'You\'re known for something', `People who need this done have begun to say your name. There are six trades that a crew can live by, and you don't need a street for any of them. You get better known for one by doing it, and you can lose it in a night. It's all on The Talk page, under Trades.`); return out;
}

// ------------------------------------------------------------------ what can be pressed

const N = (z: Z, id: number) => town(z.w).needs.find((n) => n.id === id);
const askOdds = (z: Z, id: number, cheap = false) => { const n = N(z, id); if (!n) return 0; const them = n.to !== undefined ? score(z.w, n.to, n.k) : 20, us = myScore(z.w, n.k); return lim(0.38 + (us - them) / 130 + standingOfPlayer(z.w, 'trade') / 300 + regardOf(z.w) / 260 + (skill(z.me, 'presence') - 8) * 0.02 + (cheap ? 0.2 : 0), 0.05, 0.93); };
const start = (z: Z, k: TradeKey) => 13 * (1 - myScore(z.w, k) / 34);
acts('tr', {
  open: { label: 'Let it be known that you do this', hint: 'A word in the right three places.', hours: 2, tip: 'It gets you as far as being asked. After that, only doing it helps.', subs: (z) => KEYS.filter((k) => start(z, k) > 2).map((k) => ({ key: k, label: TRADE[k].label, hint: TRADE[k].line })), run: (z, _t, a) => { const k = a as TradeKey; bump(z.w, usId(z.w), k, start(z, k)); return TRADE[k].start; } },
  ask: { label: 'Go and ask for it', hint: 'Before they give it to somebody.', hours: 1, can: (z, t) => { const n = N(z, t); return !n || n.mine || n.to !== undefined || n.k === 'word' ? '' : welcome(z.w, n) ? undefined : 'They wouldn\'t let you in.'; }, odds: (z, t) => askOdds(z, t), run: (z, t) => { const n = N(z, t)!, b = P(z.w, n.who)!; if (!z.rng.chance(askOdds(z, t))) { n.to = small(z.w).filter((o) => score(z.w, o.id, n.k) >= 12).sort((x, y) => score(z.w, y.id, n.k) - score(z.w, x.id, n.k))[0]?.id; return `${nm(b)} said that ${he(b)} had somebody in mind. ${He(b)} hadn't, until you walked in.`; } const j = take(z.c, n); return j ? `${nm(b)} looked at you, and at the clock, and said yes. “${labelOf(j)}” is on The Work page.` : 'It turned out that there was nothing to do.'; } },
  under: { label: 'Offer to do it for less', hint: 'Two thirds of the price. The other lot won\'t thank you.', hours: 1, hard: true, tip: 'You take it from the crew that had it. They\'ll remember that, and it pays you less.', can: (z, t) => { const n = N(z, t); return !n || n.mine || n.to === undefined ? '' : welcome(z.w, n) ? undefined : 'They wouldn\'t let you in.'; }, odds: (z, t) => askOdds(z, t, true), run: (z, t) => { const n = N(z, t)!, o = outfitAt(z.w, n.to), b = P(z.w, n.who)!; if (o && z.o) hurt(o, z.o, 9); if (!z.rng.chance(askOdds(z, t, true))) return `${nm(b)} said that ${he(b)}'d always found that cheap was dear. ${o ? `${cap(o.name)} have heard that you were in there.` : ''}`; const j = take(z.c, n, 0.66); return j ? `${nm(b)} did a sum on the tablecloth, and it came out as you.${o ? ` ${cap(o.name)} have been told.` : ''} “${labelOf(j)}” is on The Work page.` : 'It turned out that there was nothing to do.'; } },
  poach: { label: 'Hire away their best man', hint: 'He knows how it\'s done, and who asks for it.', hours: 2, hard: true, price: (z) => era(z.w, 380), tip: 'Some of what they\'re known for comes with him. They\'ll be very sore about it.', can: (z, t) => (!outfitAt(z.w, t) || !z.o || !leads(z.w, z.o) || !best(z.w, t) ? '' : members(z.w, z.w.outfits[t]).filter((p) => p.id !== z.w.outfits[t].boss && free(z.w, p)).length ? undefined : 'There\'s nobody left there to hire.'), odds: (z, t) => lim(0.35 + cred(orgOf(z.w, z.o!)) / 200 + regardOf(z.w) / 200, 0.1, 0.9), run: (z, t) => {
    const { w } = z, o = w.outfits[t], b = best(w, t)!, p = members(w, o).filter((x) => x.id !== o.boss && free(w, x)).sort((x, y) => skill(y, 'cunning') - skill(x, 'cunning'))[0]; hurt(o, z.o!, 18); if (!z.rng.chance(lim(0.35 + cred(orgOf(w, z.o!)) / 200 + regardOf(w) / 200, 0.1, 0.9))) return `${nm(p)} took the money, and bought ${p.sex === 'f' ? 'her' : 'his'} own boss a coat with it.`;
    p.outfitId = z.o!.id; p.capo = undefined; const n = b.n * 0.3; bump(w, t, b.k, -n); bump(w, usId(w), b.k, n); return `${nm(p)} came over on a Monday, with a notebook. ${cap(o.name)} have ${p.sex === 'f' ? 'her' : 'his'} hat, and they're keeping it.`; } },
});
export function wire() {
  registerSpecs({
    v2_wanted: {
      title: (c, x) => { const n = town(c.w).needs.find((y) => y.id === Number(x.need)), p = n && P(c.w, n.who); return p ? `${p.last} has asked for ${n!.k === 'peace' ? 'your room' : n!.k === 'men' ? 'your men' : 'you'}` : 'You\'ve been asked for'; },
      text: (c, x) => { const { w } = c, n = town(w).needs.find((y) => y.id === Number(x.need)); if (!n) return 'By the time that you got there, the table was empty.'; const top = small(w).filter((o) => score(w, o.id, n.k) >= 12).sort((a, b) => score(w, b.id, n.k) - score(w, a.id, n.k))[0]; return `${say(anew(c, `v2:wanted:${n.k}`, TRADE[n.k].ask), w, { n: P(w, n.who), a: outfitAt(w, n.o), b: outfitAt(w, n.against), h: n.hood }, undefined)}\n\nIt's you because of what you're known for.${top ? ` The other ones that they thought of were ${top.name}.` : ''}`; },
      options: (c, x) => { const n = town(c.w).needs.find((y) => y.id === Number(x.need)); return [opt('yes', '"When do you want it?"', 'It goes on your list.'), opt('dear', '"It\'ll cost you half as much again."', n && myScore(c.w, n.k) > 50 ? 'There\'s nobody better, and they know.' : 'They might ask somebody else.'), opt('no', '"Not for them."', n?.against !== undefined ? 'The other side will hear that you said so.' : 'They\'ll find somebody.')]; }, auto: () => 'yes',
      resolve: (c, x, k) => {
        const { w, rng } = c, n = town(w).needs.find((y) => y.id === Number(x.need)), b = n && P(w, n.who); if (!n || !isAlive(b)) return 'By the time that you had an answer, there was nobody to give it to.';
        if (k === 'no') { n.mine = undefined; const e = outfitAt(w, n.against), u = mine(w); if (e && u) hurt(e, u, -8); if (e?.boss !== undefined && isAlive(P(w, e.boss))) remember(w, e.boss, me(w).id, { kind: 'debt', act: 'v2_turned_down', w: 9 }); return `${nm(b)} said that ${he(b)} understood. ${He(b)} left a tip for the waiter that was bigger than the bill.`; }
        if (k === 'dear' && !rng.chance(lim(0.15 + myScore(w, n.k) / 115, 0.1, 0.92))) { n.mine = undefined; n.day = w.day - 20; return `${nm(b)} laughed until ${he(b)} had to be given some water. They've asked somebody else.`; } const j = take(c, n, k === 'dear' ? 1.5 : 1); return j ? `"Good," said ${nm(b)}. “${labelOf(j)}” is on The Work page${k === 'dear' ? ', and it pays half as much again' : ''}.` : 'It turned out that there was nothing to do.';
      },
    },
  });
}
export function tradesView(z: Z) {
  const { w } = z, t = town(w), hears = KEYS.some((k) => myScore(w, k) >= 8);
  return {
    mine: KEYS.map((k) => ({ k, label: TRADE[k].label, line: TRADE[k].line, tip: TRADE[k].tip, n: myScore(w, k), rank: rank(myScore(w, k)) })), acts: offers(z, 0, 'tr.open'),
    needs: t.needs.filter((n) => n.mine || hears || near(w, n.hood)).map((n) => ({ id: n.id, k: n.k, label: TRADE[n.k].label, who: n.who, text: wantLine(w, n), days: Math.max(0, n.due - w.day), pay: n.pay, to: n.mine ? 'you' : outfitAt(w, n.to)?.name, acts: offers(z, n.id, 'tr.ask', 'tr.under') })),
    crews: small(w).map((o) => ({ o, b: best(w, o.id) })).filter((x) => x.b && x.b.n >= 10).sort((x, y) => y.b!.n - x.b!.n).slice(0, 10).map(({ o, b }) => ({ id: o.id, name: o.name, boss: o.boss!, k: b!.k, label: TRADE[b!.k].label, n: b!.n, rank: rank(b!.n), hood: w.hoods[orgOf(w, o).hood]?.name, acts: offers(z, o.id, 'tr.poach') })), gone: [...t.gone].slice(-8).reverse(),
  };
}
