// The Threads layer, end to end. A robot plays a few manual games (answering every letter at random, using the Threads
// page, starting schemes from dossiers) and, once a year, stands every live story up against each person who might be
// in it, building every turn and running every option and every page act on a copy of the world. Then the stories that
// seldom begin on their own are begun on copies and played out by random choices. It looks for errors thrown, writing
// slips (the same ones the story and playtest checks look for), state gone wrong (a story with no stage, a day that is
// not a number, a person who is not there), memories with no line of their own, and stages nobody ever reached.
// Usage: npx tsx src/headless/threads.ts [seeds=3] [years=6]
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SimHost } from '../sim/host';
import { ARCS, live, threadsOf } from '../sim/threads/kit';
import { circleOf, performThreadAct, threadsMonthly } from '../sim/threads';
import { openOwnVendetta } from '../sim/threads/vendetta';
import { startPlan } from '../sim/threads/plan';
import { courtViaThread } from '../sim/threads/courting';
import { holdsSeat } from '../sim/threads/ladder';
import { threadsView, type ThreadsView } from '../sim/threads/view';
import { startFaction } from '../sim/family';
import { definingMemory, swearVendetta } from '../sim/hostility';
import { capoWant, members } from '../sim/outfits';
import { resolveDecision } from '../sim/events';
import { tidy } from '../sim/prose';
import { ctxOf, ensureIndex, isAlive } from '../sim/world';
import { yearOf } from '../sim/calendar';
import type { Dossier } from '../sim/viewtypes';
import type { Decision, Outfit, Person, Thread, ThreadKind, World } from '../sim/types';
import { lint, report, type Slips } from './slips';

const seeds = Number(process.argv[2] ?? 3);
const years = Number(process.argv[3] ?? 6);
const START_PATHS = ['street', 'soldier', 'born', 'married', 'godson'] as const;
const KINDS: ThreadKind[] = ['oath', 'race', 'place', 'rivalry', 'skirmish', 'bond', 'vendetta', 'plan', 'courting'];

// a small private dice, so the robot's choices do not disturb the city's own
let rs = 20261216;
const rnd = () => { rs = (rs + 0x6d2b79f5) | 0; let t = Math.imul(rs ^ (rs >>> 15), 1 | rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = <T>(xs: T[]): T | undefined => (xs.length ? xs[Math.floor(rnd() * xs.length)] : undefined);

const slips: Slips = new Map();
let errors = 0;
const counts = new Map<string, number>();
const bump = (k: string, n = 1) => counts.set(k, (counts.get(k) ?? 0) + n);
const reached = new Set<string>();
const fail = (what: string, e: unknown) => {
  errors++;
  if (errors <= 30) console.log(`  FAIL ${what}: ${(e as Error)?.stack?.split('\n').slice(0, 4).join(' | ') ?? String(e)}`);
};
const clone = (w: World): World => {
  const idx = w.idx;
  delete (w as Partial<World>).idx;
  const w2 = structuredClone(w);
  w.idx = idx;
  return w2;
};
const text = (where: string, s: unknown) => { if (typeof s === 'string' && s) lint(slips, where, tidy(s)); };

// ---------------------------------------------------------------- the static look: every memory has its own line, every stage is named
{
  const here = dirname(fileURLToPath(import.meta.url));
  const textSrc = readFileSync(join(here, '../sim/text.ts'), 'utf8');
  const known = new Set([...textSrc.matchAll(/^\s{4}([a-z_]+): /gm)].map((m) => m[1]));
  const dir = join(here, '../sim/threads');
  const missing: string[] = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts'))) {
    const src = readFileSync(join(dir, f), 'utf8');
    const acts = [...src.matchAll(/\b(?:bond|esteem|slight|wound|owes|dread)\([^)]*?'([a-z_]+)'/g), ...src.matchAll(/act: '([a-z_]+)'/g)].map((m) => m[1]);
    for (const a of acts) if (!known.has(a)) missing.push(`${f}: ${a}`);
  }
  if (missing.length) { errors++; console.log(`memories with no line of their own: ${[...new Set(missing)].join(', ')}`); }
}
const declared = new Map<string, Set<string>>();
{
  const here = dirname(fileURLToPath(import.meta.url));
  const dir = join(here, '../sim/threads');
  const FILES: Record<string, ThreadKind[]> = { 'ladder.ts': ['oath', 'race'], 'place.ts': ['place'], 'rivalry.ts': ['rivalry'], 'skirmish.ts': ['skirmish'], 'bond.ts': ['bond'], 'vendetta.ts': ['vendetta'], 'plan.ts': ['plan'], 'courting.ts': ['courting'] };
  for (const [f, kinds] of Object.entries(FILES)) {
    const src = readFileSync(join(dir, f), 'utf8');
    const names = new Set<string>();
    for (const m of src.matchAll(/\bgo\(\s*\w+\s*,\s*\w+\s*,\s*'([a-z_]+)'/g)) names.add(m[1]);
    for (const m of src.matchAll(/\bstage: (?:[^'\n]*\? )?'([a-z_]+)'(?: : '([a-z_]+)')?/g)) { names.add(m[1]); if (m[2]) names.add(m[2]); }
    declared.set(f, names);
    void kinds;
  }
}

// ---------------------------------------------------------------- what a story's state must always look like
function sane(w: World, where: string) {
  for (const t of threadsOf(w)) {
    const bad: string[] = [];
    if (!ARCS[t.kind]) bad.push('no such kind of story');
    if (!t.stage) bad.push('no stage');
    if (!Number.isFinite(t.next) || !Number.isFinite(t.since) || !Number.isFinite(t.heat)) bad.push('a day or heat that is not a number');
    if (t.heat < 0 || t.heat > 100) bad.push(`heat ${t.heat}`);
    if (!w.people[t.a]) bad.push('principal missing');
    if (t.b !== undefined && t.b >= 0 && !w.people[t.b]) bad.push('second person missing');
    if (t.log.length > 30) bad.push('log too long');
    for (const [k, v] of Object.entries(t.vars)) if (typeof v === 'number' && !Number.isFinite(v)) bad.push(`var ${k} is ${v}`);
    if (bad.length) { errors++; if (errors <= 30) console.log(`  FAIL ${where}: ${t.kind}#${t.id} at ${t.stage}: ${bad.join(', ')}`); }
  }
}

/** The page's own view of the world: every number finite, every sentence clean. */
function checkView(v: ThreadsView, where: string) {
  const walk = (x: unknown, path: string) => {
    if (typeof x === 'number') { if (!Number.isFinite(x)) fail(`${where} view`, new Error(`${path} is ${x}`)); return; }
    if (typeof x === 'string') { text(`view:${path.replace(/\[\d+\]/g, '')}`, x); return; }
    if (Array.isArray(x)) { x.forEach((y, i) => walk(y, `${path}[${i}]`)); return; }
    if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) { if (k === 'people' || k === 'target' || k === 'accomplices') continue; walk(y, `${path}.${k}`); }
  };
  walk(v, 'v');
}

function lintLetter(d: Decision, where: string) {
  text(`${where}/title`, d.title);
  text(`${where}/text`, d.text);
  for (const o of d.options) { text(`${where}/option`, o.label); if (o.hint) text(`${where}/hint`, o.hint); if (o.req) text(`${where}/req`, o.req); }
}

// ---------------------------------------------------------------- one year's audit: every turn of every story, every option, on copies
function audit(w: World, tag: string, budget: number) {
  const byKind = new Map<string, Thread[]>();
  for (const t of live(w)) { const l = byKind.get(t.kind) ?? []; l.push(t); byKind.set(t.kind, l); }
  const order: Thread[] = [];
  for (let i = 0; ; i++) { let any = false; for (const l of byKind.values()) if (l[i]) { order.push(l[i]); any = true; } if (!any) break; }
  let used = 0;
  for (const t of order) {
    if (used >= budget) break;
    const arc = ARCS[t.kind];
    if (!arc) continue;
    const roles = [...new Set([w.player.charId, t.a, t.b, t.c].filter((x): x is number => x !== undefined && x >= 0 && !!w.people[x] && isAlive(w.people[x])))];
    for (const role of roles.slice(0, 3)) {
      if (used >= budget) break;
      const w2 = clone(w); used++;
      const p2 = w2.people[role];
      w2.player.charId = role; w2.player.houseId = p2.houseId; w2.player.auto = false; w2.pending = []; w2.player.ap = 8;
      const c2 = ctxOf(w2);
      const t2 = threadsOf(w2).find((x) => x.id === t.id)!;
      const at = `${tag} ${t.kind}:${t.stage}${role === w.player.charId ? '' : '/as-other'}`;
      try {
        text(`name:${t.kind}`, arc.name(c2, t2));
        text(`line:${t.kind}`, arc.line(c2, t2));
        const b = arc.beat(c2, t2);
        reached.add(`${t.kind}:${t.stage}`);
        if (b) {
          bump(`beat:${t.kind}`);
          text(`beat:${t.kind}/title`, b.title); text(`beat:${t.kind}/text`, b.text); text(`beat:${t.kind}/stamp`, b.stamp);
          for (const o of b.opts) { text(`beat:${t.kind}/option`, o.label); if (o.hint) text(`beat:${t.kind}/hint`, o.hint); if (o.req) text(`beat:${t.kind}/req`, o.req); }
          const open = b.opts.filter((o) => !o.off).sort(() => rnd() - 0.5).slice(0, 3);
          for (const o of open) {
            const w3 = clone(w2); used++;
            const c3 = ctxOf(w3);
            const t3 = threadsOf(w3).find((x) => x.id === t.id)!;
            const b3 = arc.beat(c3, t3);
            const o3 = b3?.opts.find((x) => x.key === o.key);
            if (!o3) { fail(`${at} option ${o.key}`, new Error('the turn could not be rebuilt on a copy')); continue; }
            const out = o3.run(c3);
            bump(`option:${t.kind}`);
            if (typeof out === 'string') text(`result:${t.kind}`, out);
            sane(w3, `${at} after ${o.key}`);
          }
        }
        for (const a of arc.acts?.(c2, t2) ?? []) {
          text(`act:${t.kind}/label`, a.label); text(`act:${t.kind}/hint`, a.hint);
          if (a.off) continue;
          const w3 = clone(w2); used++;
          const c3 = ctxOf(w3);
          const out = performThreadAct(c3, t.id, a.key);
          bump(`pageact:${t.kind}`);
          text(`pageact:${t.kind}/result`, out);
          sane(w3, `${at} after page act ${a.key}`);
        }
      } catch (e) { fail(at, e); }
    }
  }
}

// ---------------------------------------------------------------- the stories that seldom begin on their own
function noDirector(w: World) { if (w.director) { w.director.held = []; w.director.lastCrisis = -999; w.director.lastFlavour = -999; } }

function begin(kind: ThreadKind, w0: World, run: number): { w?: World; why?: string } {
  const w = clone(w0);
  const c = ctxOf(w);
  const p = w.people[w.player.charId];
  if (!p || !isAlive(p)) return { why: 'the player is dead' };
  if (p.outfitId === null || !w.outfits[p.outfitId]) return { why: `the player has no outfit (${p.rank})` };
  const o: Outfit = w.outfits[p.outfitId];
  w.player.auto = false; w.pending = []; w.player.ap = 8;
  const others = Object.values(w.outfits).filter((x) => !x.dissolved && x.id !== o.id);
  w.threads = threadsOf(w).filter((t) => t.kind !== kind);   // a fresh one, not the old one that has already run its course
  if (kind === 'race') { for (let k = 0; k < 4 && members(w, o).filter((m) => m.rank === 'capo').length >= capoWant(members(w, o)); k++) { const cp = members(w, o).find((m) => m.rank === 'capo' && m.id !== p.id); if (!cp) break; cp.rank = 'soldier'; } }   // a chair to fight for: one fewer capo than the outfit wants
  switch (kind) {
    case 'oath': p.rank = 'associate'; p.traits = p.traits.filter((x) => x !== 'made'); ARCS.oath!.seed!(c, circleOf(c)); break;
    case 'race': {
      p.rank = 'soldier'; if (!p.traits.includes('made')) p.traits.push('made');
      p.standing = Math.max(p.standing, 70); p.joined = w.day - 6 * 365; p.born = Math.min(p.born, w.day - Math.round(28 * 365.25));
      if (w.player.marks) delete w.player.marks['race:last'];
      holdsSeat(c, o, 0, 1);
      break;
    }
    case 'place': {
      // room in both crews; every third run the player is the one who chooses, and otherwise he could have the place himself
      const own = run % 3 === 2, ms = members(w, o).filter((m) => m.id !== p.id);
      for (const seat of ['underboss', 'consigliere'] as const) if (!ms.some((m) => m.rank === seat)) { const q = ms.find((m) => m.rank === 'capo' || m.rank === 'soldier'); if (q) q.rank = seat; }
      if (own) { for (const m of ms) if (m.rank === 'underboss') m.rank = 'capo'; }
      p.rank = own ? 'underboss' : 'soldier'; if (!p.traits.includes('made')) p.traits.push('made');
      p.standing = Math.max(p.standing, 45); p.born = Math.min(p.born, w.day - Math.round(28 * 365.25)); w.player.cool = {};
      const ks = new Set(members(w, o).filter((m) => m.rank === 'underboss' || m.rank === 'consigliere').map((m) => m.id));
      for (const m of members(w, o)) if (m.capo !== undefined && ks.has(m.capo)) m.capo = undefined;
      ARCS.place!.seed!(c, circleOf(c));
      break;
    }
    case 'vendetta': {
      const foe = pick(members(w, o).filter((m) => m.id !== p.id && isAlive(m)).concat(others.flatMap((x) => members(w, x).slice(0, 4))));
      if (foe) { swearVendetta(c, p, foe, definingMemory(w, p.id, foe.id)); openOwnVendetta(c, p, foe); }
      for (let i = 0; i < 6; i++) ARCS.vendetta!.seed!(c, circleOf(c));
      break;
    }
    case 'plan': {
      p.rank = 'capo';
      for (const x of others.slice(0, 4)) { o.grudges = o.grudges ?? {}; o.grudges[x.id] = 60; }
      const x = pick(others);
      if (x) startPlan(c, x);
      for (let i = 0; i < 8; i++) ARCS.plan!.seed!(c, circleOf(c));
      break;
    }
    case 'courting': {
      // the odd runs are the boss hearing of a faction in his own house; the even runs are a man courted to join one
      const boss = run % 2 === 1;
      const leader = pick(members(w, o).filter((m) => m.id !== p.id && m.rank !== 'boss' && isAlive(m)));
      if (boss) { p.rank = 'boss'; o.boss = p.id; }
      if (leader) { const f = startFaction(c, o, 'young', leader); if (!boss) { p.faction = undefined; courtViaThread(c, f); } }
      break;
    }
    default: for (let i = 0; i < 8; i++) ARCS[kind]?.seed?.(c, circleOf(c));
  }
  return live(w, kind).length ? { w } : { why: `nothing opened (${p.rank}, age ${Math.floor((w.day - p.born) / 365.25)}, standing ${Math.round(p.standing)})` };
}

/** Plays every story of one kind to its end (or forty turns) by choosing at random from what a person could choose. */
function playOut(w: World, kind: ThreadKind, tag: string) {
  const c = ctxOf(w);
  const mine = live(w, kind).slice(0, 3).map((t) => t.id);
  for (let i = 0; i < 40; i++) {
    const open = mine.map((id) => threadsOf(w).find((x) => x.id === id)).filter((t): t is Thread => !!t && !t.done);
    if (!open.length) break;
    for (const t of open) { t.next = w.day; reached.add(`${t.kind}:${t.stage}`); }
    w.player.ap = 8;
    noDirector(w);
    try { threadsMonthly(c); } catch (e) { fail(`${tag} monthly pass`, e); return; }
    let guard = 0;
    while (w.pending.length && guard++ < 12) {
      const d = w.pending[0];
      lintLetter(d, `letter:${d.kind}`);
      const os = d.options.filter((x) => !x.off);
      const o = pick(os.length ? os : d.options);
      bump(`letter:${d.kind}`);
      if (d.kind === 'thread_beat') { const th = threadsOf(w).find((x) => x.id === Number(d.ctx.th)); if (th) reached.add(`${th.kind}:${th.stage}`); }
      try { if (o) { const out = resolveDecision(c, d.id, o.key); if (typeof out === 'string') text(`answer:${d.kind}`, out); } else w.pending = w.pending.filter((x) => x !== d); } catch (e) { fail(`${tag} answering ${d.kind}`, e); w.pending = []; return; }
    }
    // and now and then, something from the page
    const t = pick(open.filter((x) => !x.done));
    if (t && rnd() < 0.4) {
      const a = pick((ARCS[t.kind]?.acts?.(c, t) ?? []).filter((x) => !x.off && (x.key !== 'drop' || rnd() < 0.08)));
      if (a) { try { text(`pageact:${t.kind}/result`, performThreadAct(c, t.id, a.key)); bump(`pageact:${t.kind}`); } catch (e) { fail(`${tag} page act ${a.key}`, e); return; } }
    }
    w.day += 10 + Math.floor(rnd() * 25);
    sane(w, `${tag} turn ${i}`);
  }
  for (const t of threadsOf(w).filter((x) => mine.includes(x.id))) {
    bump(t.done ? `ended:${t.kind}:${t.outcome ?? '?'}` : `unfinished:${t.kind}`);
    for (const l of t.log) text(`log:${t.kind}`, l.text);
  }
}

// ---------------------------------------------------------------- the robot
for (let s = 0; s < seeds; s++) {
  const seed = 7000 + s * 31;
  const path = START_PATHS[s % START_PATHS.length];
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed, path } as never });
  const w = host.w!;
  const start = w.day;
  const end = w.day + Math.round(years * 365.25);
  const t0 = Date.now();
  let audits = 0;
  try {
    while (w.day < end) {
      // answer every letter, at random, the way a person who reads them might
      let guard = 0;
      while (w.pending.length && guard++ < 20) {
        const d = w.pending[0];
        lintLetter(d, `letter:${d.kind}`);
        const os = d.options.filter((o) => !o.off);
        const o = pick(os.length ? os : d.options)!;
        bump(`letter:${d.kind}`);
        if (d.kind === 'thread_beat') { const th = threadsOf(w).find((x) => x.id === Number(d.ctx.th)); if (th) { reached.add(`${th.kind}:${th.stage}`); bump(`letter:thread_beat:${th.kind}`); } }
        host.command({ c: 'decide', id: d.id, key: o.key });
      }
      const pl = w.people[w.player.charId];
      if (!pl || !isAlive(pl)) { bump('player_dead'); break; }
      // somebody to do something to, every few days, so that schemes and grudges start
      if (w.day % 5 === 0) {
        const idx = ensureIndex(w);
        const rels = [...(idx.relsBy.get(pl.id) ?? [])];
        const t = pick(rels.length ? rels : [...idx.full].slice(0, 50));
        if (t !== undefined && t !== pl.id) {
          const d = host.query({ q: 'dossier', id: t }) as Dossier | undefined;
          for (const x of d?.stories ?? []) { text('dossier:story', x.name); text('dossier:story/line', x.line); bump('dossier_with_a_story'); }
          if (d?.scheme) { text('dossier:scheme', `${d.scheme.label}. ${d.scheme.word.charAt(0).toUpperCase()}${d.scheme.word.slice(1)}. ${d.scheme.risk.charAt(0).toUpperCase()}${d.scheme.risk.slice(1)}.`); bump('dossier_with_a_scheme'); }
          const a = pick((d?.actions ?? []).filter((x) => x.enabled));
          if (a) { const opt = a.opts ? pick(a.opts.filter((o) => o.enabled))?.key : undefined; const r = host.command({ c: 'act', key: a.key, target: t, opt }); bump(`act:${a.key}`); if (typeof r === 'string') text('act result', r); }
        }
      }
      // a year in, the third robot is made a capo, so that the plans and the factions have somebody to ask
      if (s === 2 && w.day === start + 400) host.command({ c: 'cheat', cmd: { op: 'rank', rank: 'capo' } });
      // the Threads page, every nine days
      if (w.day % 9 === 0) {
        const v = host.query({ q: 'threads' }) as ThreadsView;
        checkView(v, `seed ${seed} ${yearOf(w.day)}`);
        bump('page_views');
        const a = pick(v.mine.flatMap((t) => t.acts.filter((x) => x.enabled && (x.key !== 'drop' || rnd() < 0.08)).map((x) => ({ id: t.id, key: x.key, kind: t.kind }))));
        if (a && rnd() < 0.5) { const r = host.command({ c: 'thread', id: a.id, key: a.key }); bump(`pageact:${a.kind}`); if (typeof r === 'string') text(`pageact:${a.kind}/result`, r); }
        if (w.day % 27 === 0) {
          if (v.plans.length && rnd() < 0.4) { const r = host.command({ c: 'plan', target: pick(v.plans)!.id }); bump('plan_started'); if (typeof r === 'string') text('plan result', r); }
          if (v.schemes.length && rnd() < 0.15) { host.command({ c: 'scheme_off', id: v.schemes[0].id }); bump('scheme_called_off'); }
        }
        if (v.schemes.length) bump('page_views_with_a_scheme');
        if (v.road) bump('page_views_with_a_road');
      }
      if (w.day % 4 === 0) for (const th of live(w)) reached.add(`${th.kind}:${th.stage}`);
      // once a year, look at every story from every side
      if (w.day - start > 330 && (w.day - start) % 365 === 330) { audit(w, `seed ${seed} ${yearOf(w.day)}`, 70); audits++; }
      host.step(1);
      if (w.day % 30 === 0) sane(w, `seed ${seed} ${yearOf(w.day)}`);
    }
    // the stories that seldom start on their own, begun on copies and played out, three ways each
    for (const kind of KINDS) {
      for (let run = 0; run < 6; run++) {
        const r = begin(kind, w, run);
        if (!r.w) { bump(`could_not_begin:${kind}: ${r.why}`); break; }
        bump(`begun:${kind}`);
        playOut(r.w, kind, `seed ${seed} forced ${kind} #${run}`);
        for (const e of r.w.chronicle.filter((x) => x.kind === 'thread')) text(`news:${kind}`, e.text);
      }
    }
  } catch (e) { fail(`seed ${seed} year ${yearOf(w.day)}`, e); }
  const all = threadsOf(w);
  const byKind: Record<string, number> = {};
  for (const t of all) byKind[t.kind] = (byKind[t.kind] ?? 0) + 1;
  for (const t of all) { if (t.done) bump(`natural_ended:${t.kind}:${t.outcome ?? '?'}`); for (const l of t.log) text(`log:${t.kind}`, l.text); }
  for (const e of w.chronicle.filter((x) => x.kind === 'thread')) text('news', e.text);
  const m = w.metrics;
  const pe = w.people[w.player.charId];
  console.log(`seed ${seed} (${path}): ${yearOf(w.day)}, ${pe && isAlive(pe) ? `${pe.rank} of outfit ${pe.outfitId}` : 'the player is dead'}, in ${((Date.now() - t0) / 1000).toFixed(1)}s; stories ${all.length} (${Object.entries(byKind).map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}); opened ${m.threadsOpened ?? 0} closed ${m.threadsClosed ?? 0} turns ${m.threadBeats ?? 0} scenes ${m.threadScenes ?? 0}; the monthly pass of the stories took ${((m.threadMs ?? 0) / Math.max(1, (w.day - start) / 30.4)).toFixed(2)} ms a month; ${audits} audits`);
  sane(w, `seed ${seed} end`);
}

// ---------------------------------------------------------------- the report
const top = [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
console.log(top.map(([k, v]) => `${k} ${v}`).join('\n'));
const unseen: string[] = [];
for (const [f, names] of declared) {
  const kindsOfFile = f === 'ladder.ts' ? ['oath', 'race'] : [f.replace('.ts', '')];
  const seen = new Set([...reached].filter((r) => kindsOfFile.includes(r.split(':')[0])).map((r) => r.split(':')[1]));
  const lost = [...names].filter((n) => !seen.has(n));
  if (lost.length) unseen.push(`${f.replace('.ts', '')}: ${lost.join(', ')}`);
}
console.log(unseen.length ? `stages never reached (named in the code, never met in play): ${unseen.join(' | ')}` : 'every named stage was reached');
errors += report(slips);
console.log(errors ? `ERRORS: ${errors}` : 'no errors');
process.exit(errors ? 1 : 0);
