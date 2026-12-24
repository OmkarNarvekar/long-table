// The offices (sim/office): presses everything on the Seats of Power page as an associate, a soldier and a boss, answers every letter
// every way, shows that an envelope is worth having, and plays some years to see how often each thing comes.
// Usage: npx tsx src/headless/offices.ts [seed=4242] [years=3] [show]
import { SimHost } from '../sim/host';
import { isAlive, type Ctx } from '../sim/world';
import { fillSeat } from '../sim/outfits';
import { assignCrews } from '../sim/family';
import { payFor, touchHolds } from '../sim/seats';
import { shutShare } from '../sim/force/kit';
import { BREATH, holderOf, offices, offOf, seeOff, stateOf } from '../sim/office/kit';
import { mine } from '../sim/force/kit';
import { officeView } from '../sim/office/view';
import { officeAct } from '../sim/office/cmds';
import { WANTS, wantsMonthly, waysFor } from '../sim/office/wants';
import { worthMonthly } from '../sim/office/worth';
import { blowOf, waysOut } from '../sim/office/blows';
import { tellBlow, tellLost, tellWant } from '../sim/office/letters';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242), years = Number(process.argv[3] ?? 3), show = process.argv.includes('show');
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const read = (where: string, s: string | undefined) => { if (s) { lint(slips, where, s); if (show) console.log(`        [${where}] ${s}`); if (/[{}[\]]/.test(s)) say(false, `an unfilled blank in ${where}`, s); } return s ?? ''; };

function game(rank: 'associate' | 'soldier' | 'boss') {
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed } as never });
  const w = host.w!, c: Ctx = host.c!;
  w.player.auto = true;
  // the clock stops for a letter, so clear them until a year has really gone by
  for (let i = 0; i < 2000 && w.day < 365; i++) { host.step(10); for (const d of [...w.pending]) host.command({ c: 'decide', id: d.id, key: (d.options.find((x) => !x.off) ?? d.options[0]).key }); w.pending = []; }
  w.player.auto = false; w.pending = [];
  const pl = w.people[w.player.charId], o = w.outfits[pl.outfitId!];
  if (rank === 'boss') fillSeat(c, o, 'boss', pl, true); else { pl.rank = rank; pl.capo ??= o.boss; }
  assignCrews(c, o);
  pl.wealth = 30000; o.cash = Math.max(o.cash, 60000); w.player.ap = 8; pl.cheat = { immortal: true };
  return { host, w, c, pl, o };
}
type G = ReturnType<typeof game>;
function answer(g: G, kind: string, key: string): string {
  const d = g.w.pending.find((x) => x.kind === kind);
  if (!d) return '';
  read(`${kind}: title`, d.title); read(kind, d.text);
  for (const x of d.options) { read(`${kind} option`, x.label.replace(/^\([A-Z][a-z]+\) /, '').replace(/^[“"]/, '')); read(`${kind} hint`, x.hint); }
  const out = g.host.command({ c: 'decide', id: d.id, key });
  return read(`${kind} > ${key}`, typeof out === 'string' ? out : (out as { text?: string } | undefined)?.text);
}

console.log('A. the page');
for (const rank of ['associate', 'soldier', 'boss'] as const) {
  const g = game(rank), { w, c } = g;
  if (rank === 'boss') for (const s of offices(w)) if (s.holder !== undefined && s.id % 2) { s.payroll = { [g.o.id]: payFor(w, s) }; offOf(w, s).trust = 40; }
  touchHolds();
  for (let i = 0; i < 8; i++) wantsMonthly(c, () => {}, () => {});
  worthMonthly(c);
  const v = officeView(w); let n = 0, open = 0, bad = '';
  for (const i of v.insts) for (const d of i.desks) {
    for (const t of [d.quirk, d.trust?.word, ...d.notes, ...d.rows.map((r) => r.v)]) read('desk', t);
    for (const q of d.groups) for (const x of q.choices) {
      n++; read('choice', x.label); read('hint', x.hint); read('block', x.block); x.subs?.forEach((y) => read('sub', y.label));
      if (x.block) continue;
      const p = x.pays?.find((y) => !y.block); if (x.pays?.length && !p) continue;
      w.player.ap = 8;
      const out = read(`did ${x.key}`, officeAct(c, { key: x.key, seat: d.id, arg: x.subs?.[0]?.key, pay: p?.key }));
      open++; if (!out) bad = x.key;
      w.pending = [];
    }
  }
  say(!bad && open > 0, `the page, as ${rank}: ${n} things listed, ${open} pressed, ${v.wants.length} wants`, bad);
}

console.log('B. what an envelope buys');
{
  const g = game('boss'), { w, c, o } = g;
  for (const s of offices(w)) if (s.holder !== undefined) s.payroll = { [o.id]: payFor(w, s) };
  touchHolds();
  const cash = o.cash; worthMonthly(c); o.cash = cash;
  for (const s of offices(w)) { const x = seeOff(w, s); console.log(`       ${s.title.padEnd(52)} costs ${String(payFor(w, s)).padStart(5)}  brings ${String(x.gain ?? 0).padStart(5)}  ${(x.lines ?? []).map((l) => read('line', l)).join('; ')}`); }
}

console.log('C. the letters');
{
  const g = game('boss'), { w, c, o } = g, rival = Object.values(w.outfits).find((x) => !x.dissolved && x.id !== o.id)!;
  const done = new Set<string>();
  for (let i = 0; i < 80; i++) {
    for (const [j, s] of offices(w).entries()) if (s.holder !== undefined) { offOf(w, s).need = j % 7 === i % 7 ? 90 : 0; s.payroll = { [o.id]: payFor(w, s) }; }
    touchHolds(); w.player.cool = {}; stateOf(w).asked = undefined;
    for (const s of offices(w)) offOf(w, s).want = undefined;
    wantsMonthly(c, () => {}, () => {});
    for (const s of offices(w)) {
      const k = seeOff(w, s).want?.k; if (!k) continue;
      for (const y of [...waysFor(w, s).map((q) => q.key), 'later']) {
        if (done.has(`${k}:${y}`)) continue;
        const keep = { ...seeOff(w, s).want! }; g.pl.wealth = 90000; o.cash = 90000; w.pending = []; w.director = undefined; for (const q of Object.values(w.people)) if (q.away?.why === 'a job for you') q.away = undefined;
        if (waysFor(w, s).find((q) => q.key === y)?.block) continue;
        tellWant(c, s); if (!answer(g, 'of_want', y)) say(false, `no answer to ${k}, ${y}`);
        done.add(`${k}:${y}`); offOf(w, s).want = keep;
      }
    }
  }
  say(new Set([...done].map((x) => x.split(':')[0])).size === WANTS.length, `wants answered every way: ${new Set([...done].map((x) => x.split(':')[0])).size} wants, ${done.size} answers`, [...new Set(WANTS.map((x) => x.key))].filter((k) => ![...done].some((x) => x.startsWith(`${k}:`))).join(', '));
  const seen = new Set<string>();
  for (const s of offices(w)) for (const by of [rival, undefined]) {
    for (const v of w.venues) if (v.owner === o.id) v.closedUntil = undefined;
    s.payroll = by ? { [by.id]: 100 } : {}; touchHolds();
    const h = holderOf(w, s), b = h && blowOf(w, s, o); if (!h || !b) continue;
    for (const y of waysOut(w, s, by).map((q) => q.key)) {
      if (seen.has(`${b.k}:${y}:${!!by}`) || waysOut(w, s, by).find((q) => q.key === y)?.block) continue;
      w.pending = []; w.director = undefined; tellBlow(c, { s, h, by, ...b });
      if (!answer(g, 'of_blow', y)) say(false, `no answer to ${b.k}, ${y}`);
      seen.add(`${b.k}:${y}:${!!by}`); for (const v of w.venues) if (v.owner === o.id) v.closedUntil = undefined;
    }
    for (const y of ['go', 'see']) { w.pending = []; w.director = undefined; tellLost(c, s, h, by); answer(g, 'of_lost', y); }
  }
  say(seen.size >= 20, `blows answered every way: ${seen.size}`);
}

console.log(`D. ${years} years`);
for (const rank of ['soldier', 'boss'] as const) {
  const g = game(rank), { host, w, pl, o } = g, seen: Record<string, number> = {}; let last = -999, tight = 9999, worst = 0;
  if (rank === 'boss') for (const s of offices(w).slice(0, 14)) if (s.holder !== undefined) s.payroll = { [o.id]: payFor(w, s) };
  touchHolds();
  const from = w.day;
  for (let turn = 0; turn < 5000 && w.day < from + years * 365 && isAlive(pl) && pl.outfitId === o.id && !o.dissolved; turn++) {
    host.step(10);
    for (let k = 0; k < 60 && w.pending.length; k++) {
      const d = w.pending[0], ours = d.kind.startsWith('of_');
      if (ours) seen[d.kind] = (seen[d.kind] ?? 0) + 1;
      if (d.kind === 'of_blow') { tight = Math.min(tight, d.day - last); last = d.day; }
      const op = d.options.filter((x) => !x.off), key = (op[(w.day + k) % op.length] ?? d.options[0]).key;
      if (ours) answer(g, d.kind, key); else host.command({ c: 'decide', id: d.id, key });
      if (w.pending[0]?.id === d.id) w.pending.shift();
    }
    pl.wealth = Math.max(pl.wealth, 4000); w.player.ap = 8; worst = Math.max(worst, shutShare(w, o));
  }
  for (const l of w.office?.log ?? []) read('log', l.text);
  const m = mine(w);
  console.log(`       ${rank}, ${w.day - from} days: ${Object.entries(seen).map(([k, x]) => `${k.slice(3)} ${x}`).join(', ') || 'no letters'}; ${m ? offices(w).filter((s) => s.payroll[o.id]).length : 0} on the envelope at the end; at the worst ${Math.round(worst * 100)}% shut`);
  say(tight >= BREATH - 15, 'a breath between one blow and the next');
}
report(slips);
console.log(failures ? `offices: ${failures} problems` : 'offices: all well');
process.exit(failures ? 1 : 0);
