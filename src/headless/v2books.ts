// Lives spent with other people's books. First every kind of trouble is dealt many times and read by somebody careful, who has to be able to
// work out who it was; then made-up months are written until they pass; then a few whole lives are played, and everything said is linted.
//   npx tsx src/headless/v2books.ts [seed=4242] [lives=3] [years=8] [deals=30]
import { installV2 } from '../sim/v2';
import { SimHost } from '../sim/host';
import { yearOf } from '../sim/calendar';
import { ctxOf, isAlive, type Ctx } from '../sim/world';
import type { World } from '../sim/types';
import { director } from '../sim/director';
import { me, P, perform, zOf } from '../sim/v2/kit';
import { bookLevers } from '../sim/v2/books/levers';
import { VISITS, openDesk } from '../sim/v2/books/books';
import { booksOf, clientOf, held, keepsBooks, talk } from '../sim/v2/books/state';
import { chainOf, press, sit } from '../sim/v2/books/evening';
import { asked, begin, canLie, pressForge, looksLeft, steps } from '../sim/v2/books/forge';
import { CHAINS } from '../sim/v2/books/data/chains';
import { SCHEMES } from '../sim/v2/books/data/schemes';
import { SENT, wants } from '../sim/v2/books/data/deck';
import { USES, usesFor } from '../sim/v2/books/data/uses';
import { found } from '../sim/v2/books/evening';
import { prospect, staffed, take } from '../sim/v2/books/firms';
import { booksView, eveningView } from '../sim/v2/books/view';
import { raise } from '../sim/events';
import { lint, report, type Slips } from './slips';

installV2();
const [seed, lives, years, deals] = [4242, 3, 8, 30].map((d, i) => Number(process.argv[2 + i] ?? d));
const slips: Slips = new Map(), seen: Record<string, number> = {}, READ = Number(process.env.READ ?? 0);
let bad = 0; const no = (t: string) => { bad++; if (bad < 25) console.log(`  NO  ${t}`); }, tick = (k: string) => { seen[k] = (seen[k] ?? 0) + 1; };
function comb(where: string, x: unknown): void { if (typeof x === 'string') { if (x.includes(' ')) { if (/^[A-Z"“]/.test(x)) lint(slips, where, x); if (/\{|\}|undefined|NaN|\[object/.test(x)) no(`${where}: ${x.slice(0, 140)}`); } } else if (Array.isArray(x)) x.forEach((y) => comb(where, y)); else if (x && typeof x === 'object') Object.values(x).forEach((y) => comb(where, y)); }
const life = (n: number, year?: number) => { const h = new SimHost(); h.command({ c: 'new', opts: { seed: n, path: 'books' as never, heritage: (['italian', 'irish', 'jewish', 'black', 'chinese'] as const)[n % 5], lightPopulation: 2200, startYear: year } } as never); if (year) while (!h.history()?.done); return h; };
const world = (h: SimHost) => h.w!;

/** Reads a box the way that a careful person would: the ends first, then inwards, and then whoever signed. */
function reads(c: Ctx, tell = false): number | undefined {
  const { w } = c, view = () => eveningView(zOf(c)) as Extract<NonNullable<ReturnType<typeof eveningView>>, { kind: 'evening' }>, v = view(), ch = chainOf(clientOf(w, booksOf(w)!.open!.client)!), noted = new Set(v.notes.filter((x) => !x.t.includes('fever')).map((x) => x.w)), ill = v.notes.find((x) => x.t.includes('fever'));
  type Hit = { w: number; r: number; over: boolean; by?: number; gap: number }; const hits: Hit[] = [], ask = (a: number, b: number, wk: number) => press(c, { k: 'look', a, b, w: wk }) as { how?: string; over?: boolean; out?: boolean; gap?: number };
  const signed = (r: number, wk: number) => view().rows[r].by[wk]?.id;
  for (let wk = 0; wk < v.weeks.length && hits.length < 2; wk++) {
    if (noted.has(wk)) continue; const l = ch.line; let q = ask(l[0], l[l.length - 1], wk); if (q.out) break; if (q.how === 'same') continue;
    let lo = 0, hi = l.length - 1; while (hi - lo > 1 && !q.out) { const mid = (lo + hi) >> 1; q = ask(l[lo], l[mid], wk); if (q.out) break; if (q.how === 'same') lo = mid; else hi = mid; }
    if (hi - lo === 1 && !view().rows[l[hi]].by[wk]) ask(l[lo], l[hi], wk); if (hi - lo === 1) hits.push({ w: wk, r: l[hi], over: !!q.over, by: signed(l[hi], wk), gap: q.gap ?? 0 });
  }
  if (!hits.length) for (let wk = 0; wk < v.weeks.length; wk++) { const q = ask(ch.row('card'), ch.row('paid'), wk); if (q.out) break; if (q.how === 'near') { hits.push({ w: wk, r: ch.row('paid'), over: true, by: signed(ch.row('paid'), wk), gap: q.gap ?? 0 }); } }
  if (tell) console.log(`   hits ${JSON.stringify(hits)} left ${view().left} notes ${JSON.stringify(v.notes)}`);
  if (!hits.length) return 0; const k = clientOf(w, booksOf(w)!.open!.client)!;
  if (hits.length > 1 && hits.every((x) => x.r === 1) && hits[0].by !== hits[1].by && !ill) return k.sender;
  return hits.find((x) => !ill || x.w !== ill.w)?.by;
}

// ---------------------------------------------------------------- every kind of trouble, read carefully
{
  const h = life(seed), w = world(h), c = ctxOf(w); w.pending = []; const right: Record<string, [number, number]> = {}, b = booksOf(w)!; for (const p of w.outfits ? CHAINS.all : []) { if (!p.open(w)) continue; const x = prospect(c, p.key); if (x) take(c, x, 10); }
  for (const s of SCHEMES.all) for (let i = 0; i < deals; i++) {
    b.nights = i % 3 === 0 ? 0 : i % 3 === 1 ? 6 : 14; const k = c.rng.pick(b.clients); k.caught = []; k.odd = { scheme: s.key, since: w.day, t: s.says[0] }; sit(c, k); const e = b.open!; if (e.scheme !== s.key) { b.open = undefined; continue; }
    comb(`says:${s.key}`, s.says); const who = reads(c); press(c, 'ready'); tick(`chain:${k.chain}`); const page = eveningView(zOf(c)); if (JSON.stringify(page).includes(`"${s.key}"`) && s.key.length > 6) no(`the page gives ${s.key} away`);
    const ok = (who ?? -1) === (e.culprit ?? 0); (right[s.key] ??= [0, 0])[1]++; if (ok) right[s.key][0]++; else if (READ) console.log(`   ${s.key} wrong: said ${who}, was ${e.culprit} at ${e.at} weeks ${e.bad} left ${e.left}`);
    press(c, { k: 'name', who: who ?? 0 }); if (b.open!.stage === 'use') { const us = usesFor(found(c, b.open!, k)), u = us[i % us.length]; tick(`use:${u.key}`); tick(`motive:${b.open!.motive?.key ?? 'none'}`); comb(`use:${s.key}:${u.key}`, eveningView(zOf(c))); press(c, { k: 'use', use: u.key } as never); } comb(`end:${s.key}`, eveningView(zOf(c)));
    if (READ && i < 2) console.log(`\n[${s.key}] ${k.name}\n  ${(b.open?.says ?? []).join('\n  ')}\n  > ${b.open?.ends}\n  + ${(b.open?.gains ?? []).join('; ')}`);
    press(c, 'home'); if (!b.clients.includes(k)) b.clients.push(k); while (k.staff.length < 4) { const p = Object.values(w.people).find((q) => isAlive(q) && q.outfitId === null && q.id !== me(w).id && !['child', 'agent'].includes(q.role) && !b.clients.some((z) => z.staff.some((y) => y.id === q.id)))!; k.staff.push({ id: p.id, job: chainOf(k).def.jobs.map((j) => chainOf(k).at(j.at)).find((j) => !k.staff.some((y) => y.job === j))! }); }
  }
  for (const [k, [a, n]] of Object.entries(right)) { console.log(`  ${k.padEnd(10)} read carefully, right ${a} of ${n}`); if (a / n < 0.75) no(`${k} can't be worked out often enough`); }
  for (const s of SCHEMES.all) if (!right[s.key]) no(`${s.key} never came up`); for (const u of USES.all) if (!seen[`use:${u.key}`]) no(`nobody could ${u.key}`);

  // ---- made-up months, by somebody who reads the hints
  let pass = 0, tries = 0; for (let i = 0; i < deals; i++) {
    const k = c.rng.pick(b.clients.filter(canLie)); b.eye.reads = i; for (const q of ['buy', 'big', 'ghosts']) b.eye.seen[q] = i < 6 ? 0 : 3; b.name = 60; const f = begin(c, k, asked(c, k, i % 2 === 1), i % 2 === 1); comb('forge', eveningView(zOf(c)));
    const ok = solve(c); if (!ok) no(`a month at ${k.name} (${k.chain}) couldn't be made up: want ${f.want}, ${JSON.stringify(f.base)}`); tries++; pressForge(c, 'sign'); const x = b.forge; if (x?.found?.every((q) => q.ok)) pass++; else if (READ) console.log('   failed', x?.found?.filter((q) => !q.ok)); comb('forged', eveningView(zOf(c))); if (READ && i < 2) console.log(x?.found, x?.ends); pressForge(c, 'home'); w.pending = [];
  } console.log(`  made up ${tries} months, ${pass} passed`); if (pass < tries) no('somebody careful was caught');
}
/** What a good liar would do: the big orders first, then more of the goods, and enough bought and enough hands to have made them. */
function solve(c: Ctx): boolean {
  const { w } = c, f = booksOf(w)!.forge!, ch = chainOf(clientOf(w, f.client)!), up = (key: string, until: () => boolean) => { for (let i = 0; i < 90 && !until(); i++) pressForge(c, { k: 'turn', key, n: 1 }); }, made = () => f.plan.units * f.base.price + f.plan.big * f.base.bigPrice;
  // as few of the big ones as will do, so long as the place could have made the rest and it isn't all in one line
  const st = steps(f).units; for (let g = 0; g <= f.base.big; g++) { const u = Math.max(0, Math.ceil((f.want - g * f.base.bigPrice) / f.base.price / st) * st), all = u * f.base.price + g * f.base.bigPrice, most = Math.max(u * f.base.price, g * f.base.bigPrice) / all; if (f.base.units + u <= f.base.cap && most <= 0.82) { up('big', () => f.plan.big >= g); up('units', () => f.plan.units >= u); break; } }
  up('buy', () => (f.base.units + f.plan.units) <= (f.base.goods + f.plan.buy) * ch.makes(0)); up('ghosts', () => (f.base.units + f.plan.units) / (f.base.hours + f.plan.ghosts) <= f.base.pace);
  for (const k of ['spare', 'man', 'guest']) pressForge(c, { k: 'cover', key: k }); if (looksLeft(w, f)) pressForge(c, 'try'); return made() >= f.want;
}

// ---------------------------------------------------------------- every letter, and every answer to it
function letters(h: SimHost, all: boolean) {
  const w = world(h);
  for (let i = 0; i < 30 && w.pending.length; i++) { const d = w.pending[0]; const o = d.options.filter((x) => !x.off); if (d.kind.startsWith('v2_b_')) { tick(d.kind); comb(d.kind, [d.title, d.text, d.options.map((x) => [x.label, x.hint])]); if (READ) console.log(`\n== ${d.title}\n${d.text}\n${d.options.map((x) => `  - ${x.label} (${x.hint ?? ''})`).join('\n')}`); } const k = (o.length ? o : d.options)[all ? (seen[`a:${d.kind}`] = (seen[`a:${d.kind}`] ?? -1) + 1) % Math.max(1, o.length) : 0]?.key; const r = h.command({ c: 'decide', id: d.id, key: k } as never) as string | undefined; if (d.kind.startsWith('v2_b_') && r) { comb(`${d.kind}:${k}`, r); if (READ) console.log(`  > ${k}: ${String(r)}`); } else if (d.kind.startsWith('v2_b_')) no(`${d.kind}: ${k} came to nothing`); if (w.pending[0] === d) w.pending.shift(); }
}
{
  const h = life(seed + 1), w = world(h); let c = ctxOf(w); letters(h, true); const b0 = booksOf(w)!; b0.name = 60; while (b0.clients.length < 6) { const p = prospect(c); if (!p) break; take(c, p, 12); }
  const send = (key: string, given: Record<string, unknown>) => { for (let i = 0; i < 5; i++) { if (!keepsBooks(w)) openDesk(c); const n = w.pending.length; raise(c, `v2_b_${key}`, given as never, true); if (w.pending.length === n) { no(`${key} wasn't told`); return; } letters(h, true); const b = booksOf(w); if (b) { b.open = undefined; b.forge = undefined; } delete me(w).inside; delete me(w).prisonUntil; me(w).health = 90; me(w).wealth = 9000; } };
  const b = () => booksOf(w)!, any = () => b().clients.find((k) => canLie(k) && k.id !== b().family?.client)!, top = P(w, wants(w)?.boss)!, eye = Object.values(w.people).find((p) => isAlive(p) && p.role === 'agent')!, one = Object.values(w.people).find((p) => isAlive(p) && p.outfitId === null && p.id !== me(w).id)!, late = Object.values(w.people).find((p) => p.died !== undefined)!;
  for (let i = 0; i < 3; i++) { const p = prospect(c)!; send('client', { ...p, who: p.owner, fee: 12 }); } send('odd', { who: any().owner, k: any().id }); send('false', { who: any().owner, k: any().id, more: 120 }); b().signed.push({ d: w.day - 900, client: 'The Regal', owner: one.id, n: 200, false: true }); b().known.push({ id: 9, who: one.id, t: 'x', client: 'y', d: w.day }); send('read', { who: eye.id, n: 200, name: 'The Regal', year: 1920 });
  for (let i = 0; i < 4; i++) { send('offer', { who: eye.id, owner: any().owner, k: any().id, n: 200, shop: any().name }); while (b().clients.length < 3) take(c, prospect(c)!, 12); }
  const f = () => { b().family = undefined; const n = w.pending.length; raise(c, 'v2_b_family', { who: top.id }, true); if (w.pending.length > n) { const d = w.pending[0]; h.command({ c: 'decide', id: d.id, key: 'yes' } as never); w.pending = []; tick('v2_b_family'); } b().family!.pots = [{ id: 5, who: one.id, what: 'house', n: 1200, d: w.day }]; };
  f(); f(); if (!b().family) no('nobody took on the family'); else { send('work', { who: top.id, k: b().family!.client, more: 200 }); const p5 = () => { if (!b().family) f(); }; for (const [k, g] of [['holder', { who: one.id, dead: late.id, pot: 5, n: 1200 }], ['taken', { who: one.id, pot: 5, n: 1200 }], ['count', { who: top.id, was: late.id, n: 3000 }], ['short', { who: top.id, n: 90 }]] as const) for (let i = 0; i < 4; i++) { p5(); b().family!.pots = [{ id: 5, who: one.id, what: 'house', n: 1200, d: w.day }]; const n = w.pending.length; raise(c, `v2_b_${k}`, g as never, true); if (w.pending.length > n) letters(h, true); else no(`${k} wasn't told`); me(w).health = 90; me(w).wealth = 9000; } }
  // the ones that wait, whatever the year
  f(); b().family!.trust = 90; b().family!.since = w.day - 2000; for (const x of VISITS) { for (let i = 0; i < 4; i++) { const g = b(); while (g.clients.length < 4) take(c, prospect(c)!, 12); for (const q of g.clients) staffed(c, q); g.had['mercy:' + g.clients[0].staff[0].id] = w.day - 500; g.had['wrong:' + g.clients[0].id] = g.clients[0].staff[1]?.id ?? g.clients[0].staff[0].id; if (!g.clerks.length) perform(c, 'bk.hire:0'); if (!held(w).length) g.known.push({ id: 11, who: one.id, t: 'Took money from a till, and signed for it.', client: 'The Regal', d: w.day }); w.pending = []; const cast = director.office.fill(c, x); if (!cast) { if (i === 0) no(`${x.key} couldn't be cast`); break; } director.bring(c, x.id, cast, true); letters(h, true); if (x.key === 'chair' && me(w).outfitId !== null) { me(w).outfitId = null; me(w).rank = 'none'; } if (!b().family) f(); me(w).wealth = 9000; } }
  comb('page', booksView(zOf(c))); c = ctxOf(w); for (const [k, d] of Object.entries(bookLevers.cheats)) { if (booksOf(w)) { booksOf(w)!.open = undefined; booksOf(w)!.forge = undefined; } w.pending = []; const z = zOf(c); if (d.can?.(z)) continue; comb(`lever:${k}`, d.run(z, d.subs ? d.subs(z)[0]?.key ?? '' : '')); }
  // whoever has the desk after somebody who has died
  for (let i = 0; i < 2; i++) { if (!keepsBooks(w)) openDesk(c); b().who = late.id; w.pending = []; raise(c, 'v2_b_heir', { dead: late.id }, true); letters(h, true); if (booksOf(w) && !keepsBooks(w)) no('the desk is still a dead man\'s'); }
  for (const k of Object.keys(SENT)) if (!seen[`v2_b_${k}`]) no(`${k} was never told`);
}

// ---------------------------------------------------------------- whole lives
for (let n = 0; n < lives; n++) {
  const h = life(seed + 10 + n, n % 3 === 2 ? 1970 : undefined), w = world(h), c = ctxOf(w), from = w.day; let evenings = 0; const first = me(w); if (READ) console.log(`\n#### ${first.first} ${first.last}, ${first.sex}`);
  for (let d = 0; d < years * 365; d++) {
    h.step(1); if (!keepsBooks(w) && booksOf(w)) { if (!w.pending.length && booksOf(w)!.who === me(w).id) no('lost the books'); } letters(h, true); const b = booksOf(w); if (!b || w.ended) break;
    if (b.open) { evenings++; press(c, 'ready'); if (d % 2) { b.open.stage = 'desk'; const who = reads(c); press(c, 'ready'); press(c, { k: 'name', who: who ?? 0 }); const us = (b.open.stage as string) === 'use' ? usesFor(found(c, b.open, clientOf(w, b.open.client)!)) : []; if (us.length) press(c, { k: 'use', use: us[d % us.length].key } as never); } else press(c, { k: 'name', who: 0 }); if ((b.open.stage as string) === 'use') press(c, { k: 'use', use: usesFor(found(c, b.open, clientOf(w, b.open.client)!))[0].key } as never); comb('evening', eveningView(zOf(c))); press(c, 'home'); if (b.open) no('the desk wouldn\'t close'); }
    if (b.forge) { solve(c); pressForge(c, 'sign'); comb('forged', eveningView(zOf(c))); pressForge(c, 'home'); if (b.forge) pressForge(c, 'no'); }
    if (d === 14 && w.v2!.days) no('somebody who had only just begun has inherited a family');
    if (d % 30 === 5) { const page = booksView(zOf(c)); if (page) { comb('page', page); for (const k of page.clients) if (k.odd) perform(c, `bk.sit:${k.k}`); for (const a of [...page.deskActs, ...(page.family?.acts ?? [])]) if (!a.block && !a.hard && a.key !== 'bk.part:0') comb(a.key, perform(c, a.key, a.subs?.[0]?.key)); } }
  }
  const b = booksOf(w); if (b && JSON.stringify(b).length > 60000) no('the books have grown too heavy for a save');
  console.log(`  life ${n + 1}: ${yearOf(from)} to ${yearOf(w.day)}, ${b ? `${b.clients.length} clients, name ${Math.round(b.name)}, ${evenings} evenings, ${b.signed.length} false pages, ${b.family ? `a family with ${b.family.pots.length} names` : 'no family'}, ${b.known.length} things known` : `gave up the books (${me(w).died !== undefined ? 'dead' : me(w).inside ? 'inside' : me(w).outfitId})`}, $${Math.round(me(w).wealth)}`);
}
console.log(`  seen: ${Object.entries(seen).filter(([k]) => !k.startsWith('a:')).map(([k, v]) => `${k} ${v}`).join(', ')}`);
if (report(slips)) bad++; if (bad) { console.log(`${bad} things wrong`); process.exit(1); } console.log('The books balance.');
