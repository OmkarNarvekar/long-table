// Who lives where (sim/v2/homes). Lets a city run by itself, and looks at who moved and why, and at where the outfits have grown; then plays a few
// lives that move house, ask people along and fill a bunk room, with every page, button and answer read for slips. npm run check:homes [seed cities years]
// `LOOSE=1` leaves the outfits' sense of ground out, to compare; `READ=1` prints what's said.
import { SimHost } from '../sim/host';
import { rules } from '../sim/ext';
import { installV2 } from '../sim/v2';
import { bumpGen, ctxOf, isAlive } from '../sim/world';
import { members, me, mine, offer, orgs, perform, zOf } from '../sim/v2/kit';
import { beside } from '../sim/v2/homes/ground';
import { circle, sleeps } from '../sim/v2/homes/mind';
import { both } from '../sim/v2/homes/move';
import { addressOf, homesOf, under } from '../sim/v2/homes/where';
import { ownOf } from '../sim/v2/own/state';
import { lint, report, type Slips } from './slips';

installV2();
if (process.env.LOOSE) { rules.ground = () => 0; rules.local = () => 0; }
const [seed, cities, years] = [4242, 2, 15].map((d, i) => Number(process.argv[2 + i] ?? d));
const slips: Slips = new Map(), seen: Record<string, number> = {}; let bad = 0;
const no = (t: string) => { bad++; if (bad < 25) console.log(`  NO  ${t}`); }, tick = (k: string) => { seen[k] = (seen[k] ?? 0) + 1; };
function comb(where: string, x: unknown): void {
  if (typeof x === 'string') { if (x.includes(' ') && (where !== 'page' || /^[A-Z"]/.test(x))) lint(slips, where, x); }
  else if (Array.isArray(x)) x.forEach((y) => comb(where, y)); else if (x && typeof x === 'object') Object.values(x).forEach((y) => comb(where, y));
}
/** `PART=city` or `PART=lives` does one half, so that they can be run side by side. */
const PART = process.env.PART;
const pct = (a: number, b: number) => `${Math.round((a / Math.max(1, b)) * 100)}%`;

for (let n = 0; PART !== 'lives' && n < cities; n++) {
  const h = new SimHost(); h.command({ c: 'new', opts: { seed: seed + n, heritage: 'italian', path: 'street' } } as never); const w = h.w!; w.player.auto = true;
  let month = -1, home = 0, next = 0, far = 0, given = 0, moved = 0, last = 0; const from = w.day, why: Record<string, number> = {}; let owned = new Map<number, number | undefined>();
  while (w.day - from < years * 365.25 && !w.ended) {
    const m = Math.floor(w.day / 30.44);
    if (m !== month) {
      month = m; const held = new Map<number, Set<number>>(); for (const v of w.venues) { const o = owned.get(v.id); if (o !== undefined) held.set(o, (held.get(o) ?? new Set()).add(v.hood)); }
      if (owned.size) for (const v of w.venues) if (v.owner !== undefined && v.owner !== owned.get(v.id) && held.has(v.owner)) { const s = held.get(v.owner)!; if (s.has(v.hood)) home++; else if ([...s].some((q) => beside(w, v.hood).has(q) || beside(w, q).has(v.hood))) next++; else if (w.outfits[owned.get(v.id) ?? -1]?.dissolved) given++; else { far++; if (process.env.FAR) console.log(`   far: ${w.day} ${w.outfits[v.owner].name} (${orgs(w, 1).some((o) => o.id === v.owner) ? 'big' : 'small'}, ${s.size} hoods) ${v.name} in ${w.hoods[v.hood].name}, from ${owned.get(v.id) === undefined ? 'nobody' : w.outfits[owned.get(v.id)!].name}; op ${[...w.ops].reverse().find((x) => x.venue === v.id && x.outfit === v.owner)?.kind}`); } }
      owned = new Map(w.venues.map((v) => [v.id, v.owner]));
      for (const x of homesOf(w).moves) if (x.d > last) { moved++; const k = x.why.startsWith('to be near') ? 'near his captain or his place' : x.why; why[k] = (why[k] ?? 0) + 1; } last = w.day;
      for (const x of homesOf(w).moves) if (x.d === w.day && w.venues.some((v) => v.manager === x.id && v.hood === x.from)) no(`${w.people[x.id].last} left the street that he runs a place on`);
    }
    h.step(5);
  }
  const all = orgs(w, 1, 2).flatMap((o) => members(w, o)), run = new Map<number, number[]>(); for (const v of w.venues) if (v.manager !== undefined) run.set(v.manager, [...(run.get(v.manager) ?? []), v.hood]);
  const minders = all.filter((p) => run.has(p.id)), close = minders.filter((p) => run.get(p.id)!.includes(p.hood)), men = all.filter((p) => p.capo !== undefined && isAlive(w.people[p.capo])), ground = all.filter((p) => w.venues.some((v) => v.owner === p.outfitId && v.hood === p.hood));
  const spread = orgs(w, 1, 2).map((o) => new Set(w.venues.filter((v) => v.owner === o.id).map((v) => v.hood)).size);
  console.log(`city ${n}: ${moved} removals in ${years} years (${JSON.stringify(why)})`);
  console.log(`   new places: ${home} on their own streets, ${next} on the next, ${far} across the city (${pct(far, home + next + far)}), ${given} came with an outfit that broke up. An outfit is in ${(spread.reduce((a, b) => a + b, 0) / Math.max(1, spread.length)).toFixed(1)} neighbourhoods`);
  console.log(`   ${pct(close.length, minders.length)} of whoever runs a place lives by it, ${pct(ground.length, all.length)} of all men live on their own ground, ${men.length} men in crews`);
  if (!process.env.LOOSE && far > (home + next + far) * 0.12) no('outfits are growing across the city');
}

for (const path of PART === 'city' ? [] : ['street', 'inside', 'boat', 'quiet']) {
  const quiet = path === 'quiet', h = new SimHost(); h.command({ c: 'new', opts: { seed: seed + 7, heritage: 'italian', path: quiet ? 'street' : path } } as never); const w = h.w!, z = () => zOf(ctxOf(w)), from = w.day; let last = -1, k = 0;
  const act = (key: string, t = 0, arg?: string): string | undefined => {
    const o = offer(z(), key, t); if (o.block !== undefined) { if (o.block) comb(`${key} no`, o.block); return undefined; } if (o.subs && !o.subs.length) return undefined;
    const s = arg ?? (o.subs ? o.subs[k++ % o.subs.length].key : ''); comb(key, [o.label, o.hint, o.subs]); const was = me(w).wealth, r = perform(ctxOf(w), `${key}:${t}`, s); comb(`${key} after`, r); if (process.env.READ) console.log(`  > ${o.label} ${s}: ${r}\n`); if (me(w).wealth < -1 && was >= 0) no(`${key} left him with ${me(w).wealth}`); tick(key); return r;
  };
  while (w.day - from < 3 * 365 && !w.ended) {
    for (const d of [...w.pending]) { const ours = d.kind.startsWith('v2_hm_'), o = d.options.filter((q) => !q.off)[k++ % Math.max(1, d.options.filter((q) => !q.off).length)] ?? d.options[0]; if (ours && ['v2_hm_bed', 'v2_hm_going'].includes(d.kind)) { tick(d.kind); comb(d.kind, [d.title, d.text, d.options]); if (process.env.READ) console.log(`${d.title}\n${d.text}\n > ${o.label}`); } const r = h.command({ c: 'decide', id: d.id, key: o.key } as never); if (ours) comb(d.kind, r); w.pending = w.pending.filter((q) => q.id !== d.id); }
    w.player.talk = undefined; const m = Math.floor((w.day - from) / 30);
    if (m !== last && isAlive(me(w))) {
      last = m; me(w).wealth += 900; w.player.ap = 6; const to = (m * 11 + 4) % w.hoods.length;
      for (const a of [undefined, to]) { const page = h.query({ q: 'ext', page: 'homes', arg: a } as never); if (!page) no('no page'); comb('page', page); if (/undefined|NaN/.test(JSON.stringify(page))) no('the page has a hole in it'); }
      if (m === 0 && sleeps(w)) no('there was a bunk room from the start');
      if (m === 2 && offer(z(), 'oh.room', 2).subs?.some((s) => s.key === 'bunk') && !w.player.spend?.home?.length) no('a bunk room in two rooms over a shop');
      if (m > 3) { act('oh.move'); if (!sleeps(w)) { const o = offer(z(), 'oh.room', 2); if (o.block === undefined && o.subs?.some((s) => s.key === 'bunk')) act('oh.room', 2, 'bunk'); } w.player.ap = 6; act('hb.in'); }
      // (the quiet one never moves, and asks nobody: his men are the ones with somewhere to go)
      if (!quiet) for (const p of circle(w).slice(0, 5)) { w.player.ap = 6; act('hm.ask', both(p.id, m % 3 ? to : me(w).hood)); }
      if (m % 5 === 2) act('hm.stay', Number(Object.keys(homesOf(w).coming)[0] ?? -1));
      if (!quiet && m % 3 === 1) { w.player.ap = 6; const was = [...homesOf(w).bunk], come = Object.entries(homesOf(w).coming).filter(([, x]) => x === to).map(([i]) => Number(i)); if (act('hm.go', to)) { if (me(w).hood !== to) no('he didn\'t get there'); for (const i of [...was, ...come]) if (isAlive(w.people[i]) && !w.people[i].inside && w.people[i].hood !== to) no(`${w.people[i].last} was left behind`); } }
      // somebody of his is given a place across the city to mind, and has a reason to go
      if (quiet && m % 6 === 3) { const p = under(w).find((x) => x.outfitId === mine(w)?.id && !homesOf(w).bunk.includes(x.id)), v = p && w.venues.find((x) => x.owner === undefined && x.hood !== p.hood); if (p && v) { v.owner = p.outfitId!; v.manager = p.id; v.since = w.day; if (process.env.READ) console.log(`${p.last} minds ${v.name}`); } }
      if (m % 7 === 6) act('hb.out', homesOf(w).bunk[0] ?? -1);
      if (homesOf(w).bunk.length > Math.max(sleeps(w), 4)) no('more men than beds'); for (const p of under(w)) comb('address', addressOf(w, p));
      const q = h.query({ q: 'ext', page: 'own' } as never); if (!q) no('no page of his own'); ownOf(w); bumpGen(w);
    }
    h.step(3);
  }
  if (JSON.stringify(homesOf(w)).includes('null')) no('the save isn\'t plain');
  console.log(`life ${path}: ${mine(w)?.name ?? 'nobody\'s'}, in ${w.hoods[me(w).hood].name}, ${homesOf(w).bunk.length} in ${sleeps(w)} beds, ${homesOf(w).moves.length} removals`);
}
console.log(Object.entries(seen).sort().map(([k, v]) => `${k} ${v}`).join(', ')); report(slips);
if (bad || slips.size) { console.log(`${bad} wrong, ${slips.size} slips`); process.exit(1); }
console.log('Who lives where: all right.');
