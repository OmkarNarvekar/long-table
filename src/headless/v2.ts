// The second edition, played by somebody with no taste: builds a city from each start, answers every letter, goes out every
// night, presses whatever the pages offer, and lints all that it is told. Prints how many outfits of each size are alive.
//   npx tsx src/headless/v2.ts [seed=4242] [years=6] [path=street,boat,inside,soldier,war]  (with DIE=300 the player dies every 300 days; war: a soldier made boss on the first day, with a war on)
import { installV2 } from '../sim/v2';
import { SimHost } from '../sim/host';
import { boss, cred, me, members, mine, orgOf, orgs, v2 } from '../sim/v2/kit';
import { patronOf } from '../sim/v2/affiliates';
import { PARTS } from '../sim/v2/parts';
import { die } from '../sim/life';
import { KINDS } from '../sim/v2/data/kinds';
import { declareWar } from '../sim/ops';
import { ctxOf } from '../sim/world';
import { Rng, seedRng } from '../sim/rng';
import { lint, report, type Slips } from './slips';

installV2();
const seed = Number(process.argv[2] ?? 4242), years = Number(process.argv[3] ?? 6), paths = (process.argv[4] ?? 'street,boat,inside,soldier').split(',');
const slips: Slips = new Map(), rng = new Rng(seedRng(seed));
let failures = 0;
const fail = (what: string, e: unknown) => { failures++; if (failures < 25) console.log(`  FAIL ${what}: ${e instanceof Error ? `${e.message}\n${e.stack?.split('\n').slice(1, 4).join('\n')}` : String(e)}`); };
interface NightPage { stage: string; leads: unknown[]; men: { id: number; no?: string }[]; beat?: { opts: { key: string }[]; home: boolean }; splits: { key: string }[] }
const nightKeys = (n: NightPage) => (n.stage === 'dusk' ? n.leads.map((_, i) => String(i)) : n.stage === 'who' ? ['go'] : n.stage === 'beat' ? [...n.beat!.opts.map((o) => o.key), ...(n.beat!.home ? ['home'] : [])] : n.stage === 'split' ? n.splits.map((x) => x.key) : ['ok']);
interface OutPage { stage: string; doing?: { opts: { key: string; block?: string }[] }; goods?: { rows: { who: number; block?: string }[] } }
const outKeys = (n: OutPage) => (n.doing ? n.doing.opts.filter((o) => !o.block).map((o) => o.key) : n.goods ? ['sit', ...n.goods.rows.filter((r) => !r.block).map((r) => `buyer:${r.who}`)] : n.stage === 'who' ? ['go'] : n.stage === 'split' ? ['even', 'big', 'small'] : ['done']);
type Any = Record<string, unknown>;
/** Reads every string on a page, and collects everything on it that can be pressed. */
function comb(where: string, x: unknown, out: { key: string; subs?: { key: string }[]; block?: string }[], at = '') {
  if (typeof x === 'string') { if (/undefined|NaN|\{\w*\}/.test(x)) lint(slips, `${where}.${at}`, x); return; }
  if (!x || typeof x !== 'object') return;
  if (Array.isArray(x)) { for (const y of x) comb(where, y, out, at); return; }
  const o = x as Any;
  if (typeof o.key === 'string' && typeof o.label === 'string' && /^\w+\.\w+:/.test(o.key)) out.push(o as never);
  for (const [k, y] of Object.entries(o)) comb(where, y, out, k);
}
for (const path of paths) {
  const host = new SimHost(), t0 = Date.now();
  host.command({ c: 'new', opts: { seed, path: path === 'war' ? 'soldier' : path, heritage: 'italian' } as never });
  const w = () => host.w!, seen: Record<string, number> = {}, pressed: Record<string, number> = {};
  const count = () => ([1, 2, 3, 4] as const).map((t) => orgs(w(), t).length).join('/');
  if (path === 'war') { const p = me(w()), o = mine(w())!, was = boss(w(), o)!; was.rank = 'capo'; o.boss = p.id; p.rank = 'boss'; p.capo = undefined; p.traits.push('made'); p.wealth = 30000; declareWar(ctxOf(w()), o, orgs(w(), 1).find((x) => x !== o)!, 'a hat'); }
  console.log(`${path}: ${me(w()).first} ${me(w()).last}, ${Object.keys(w().people).length} people, outfits ${count()}`);
  const end = w().day + years * 365, start = w().day; let nights = 0, deaths = 0, mark = w().day;
  const letters = () => { for (let i = 0; i < 12 && w().pending.length; i++) { const d = w().pending[0]; seen[d.kind] = (seen[d.kind] ?? 0) + 1; const os = d.options.filter((o) => !o.off); if (d.kind.startsWith('v2')) { lint(slips, d.kind, d.title); lint(slips, d.kind, d.text); for (const o of d.options) { lint(slips, d.kind, o.label); if (o.hint) lint(slips, d.kind, o.hint); } } try { const r = host.command({ c: 'decide', id: d.id, key: rng.pick(os.length ? os : d.options).key }); if (typeof r === 'string' && r && d.kind.startsWith('v2')) lint(slips, `${d.kind} answer`, r); } catch (e) { fail(`letter ${d.kind}`, e); w().pending.shift(); } if (w().pending[0] === d) w().pending.shift(); } };
  const page = (p: string, arg?: unknown) => { try { return host.query({ q: 'ext', page: p, arg } as never) as unknown; } catch (e) { fail(`page ${p}`, e); return undefined; } };
  while (w().day < end && !w().ended) {
    w().player.talk = undefined; w().player.room = undefined;
    try { host.step(5); } catch (e) { fail('step', e); break; }
    letters();
    for (let i = 0; i < 14; i++) { const n = page('night') as NightPage | null; if (!n) break; comb('night', n, []); if (i === 0) nights++; const ch = nightKeys(n); if (!ch.length) { fail('night', 'nothing to press'); break; } try { const r = host.command({ c: 'ext', act: 'night', arg: rng.pick(ch) } as never); if (typeof r === 'string' && r) lint(slips, 'night', r); } catch (e) { fail('night', e); break; } }
    for (let i = 0; i < 220; i++) { const n = page('outing') as OutPage | null; if (!n) break; comb('outing', n, []); if (i === 0) nights++; try { const r = host.command({ c: 'ext', act: 'outing', arg: n.stage === 'who' && i > 3 ? 'back' : rng.pick(outKeys(n)) } as never); if (typeof r === 'string' && r) lint(slips, 'outing', r); } catch (e) { fail('outing', e); break; } if (i === 219) fail('outing', `never ends, at ${n.stage}`); }
    // with DIE=days, the player keeps dying, and each outfit he leaves is of the next kind
    if (process.env.DIE && Math.floor((w().day - start) / Number(process.env.DIE)) > deaths) { deaths++; const o = mine(w()); if (o && orgOf(w(), o).tier <= 2) orgOf(w(), o).kind = (Object.keys(KINDS) as (keyof typeof KINDS)[])[deaths % 8]; die(ctxOf(w()), me(w()), 'illness'); letters(); }
    if (w().day - mark < 25) continue; mark = w().day;
    for (const part of PARTS) for (const p of Object.keys(part.pages ?? {})) { if (p === 'night' || p === 'outing' || p === 'backroom') continue; const out: { key: string; label?: string; subs?: { key: string }[]; block?: string }[] = []; comb(p, page(p), out); const can = out.filter((a) => a.block === undefined); if (!can.length) continue; const a = rng.pick(can), sub = a.subs?.length ? rng.pick(a.subs).key : undefined; pressed[a.key.split(':')[0]] = (pressed[a.key.split(':')[0]] ?? 0) + 1; w().player.ap = 60; me(w()).wealth += 300; try { const r = host.command({ c: 'ext', act: 'do', arg: { key: a.key, arg: sub } } as never); if (typeof r === 'string' && r) lint(slips, a.key, r); } catch (e) { fail(`act ${a.key}`, e); } }
    letters();
  }
  const o = mine(w()), W = w();
  console.log(`  after ${((W.day - start) / 365).toFixed(1)} years: outfits ${count()}, ${Object.values(W.people).filter((p) => p.died === undefined).length} people, cycle ${v2(W).cycle.phase}, deals ${v2(W).deals.length}, ${nights} nights, ${((Date.now() - t0) / Math.max(1, (W.day - start) / 30.44)).toFixed(0)} ms a month`);
  if (o) console.log(`  ${o.name}: tier ${orgOf(W, o).tier}, ${members(W, o).length} men, cred ${Math.round(cred(orgOf(W, o)))}, boss ${boss(W, o)?.last}, ${patronOf(W, o)?.name ?? 'nobody behind them'}; money ${Math.round(me(W).wealth)}`); else console.log(`  on his own; money ${Math.round(me(W).wealth)}`);
  console.log(`  letters ${Object.entries(seen).filter(([k]) => k.startsWith('v2')).map(([k, n]) => `${k.slice(3)} ${n}`).join(', ')}`);
  console.log(`  pressed ${Object.entries(pressed).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  const size = JSON.stringify({ ...W, idx: undefined }).length / 1e6; console.log(`  save ${size.toFixed(1)} MB`);
}
report(slips);
console.log(failures ? `${failures} failures` : 'v2: nothing broke');
process.exit(failures ? 1 : 0);
