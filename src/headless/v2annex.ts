// The long game with the Annex (sim/v2/annex/long). First each of its stories, many times over, in one city: every chapter, every answer and
// every way that an answer can go has to turn up, and everything that's said is linted. Then forty years of three people: one who does whatever
// they ask, one who keeps a book, and one who says no. The buttons on the page are pressed, and what the page says is read each year.
//   npx tsx src/headless/v2annex.ts [seed=4242] [lives of each story=24] [years=40]
//   CITY=0..3   which city      YEAR=1948   its year      STORY=hook,new   only those      READ=2   prints the first two lives of each
//   WHO=helps,book,no   which of the three (WHO= for none)      ALL=1   how often each thing was said
import { installV2 } from '../sim/v2';
import { cityIn } from './aged';
import { isAlive } from '../sim/world';
import { director } from '../sim/director';
import { free, me, mine, offer, P, perform, yearOf, zOf, type Ctx } from '../sim/v2/kit';
import { LONG_STORIES } from '../sim/v2/annex/long';
import { annexView } from '../sim/v2/annex/annex';
import { annexOf } from '../sim/v2/annex/state';
import { begin, scenesNow } from '../sim/v2/scenes/kit';
import type { SimHost } from '../sim/host';
import type { World } from '../sim/types';
import { lint, report, type Slips } from './slips';

installV2();
const [seed, lives, years] = [4242, 24, 40].map((d, i) => Number(process.argv[2 + i] ?? d)), n = Number(process.env.CITY ?? 0), year = Number(process.env.YEAR ?? 1948), read = Number(process.env.READ ?? 0);
const slips: Slips = new Map(), seen: Record<string, number> = {}; let bad = 0;
const no = (t: string) => { bad++; if (bad < 40) console.log(`  NO  ${t}`); }, count = (k: string, by = 1) => { seen[k] = (seen[k] ?? 0) + by; };
const city = () => cityIn(year, seed + n, ['soldier', 'married', 'born', 'godson'][n % 4], ['italian', 'irish', 'jewish'][n % 3]);
const ctx = (h: SimHost) => (h as unknown as { c: Ctx }).c;
/** Each way that an answer can go is counted, when it goes that way. */
const ways: string[] = [];
for (const s of LONG_STORIES) for (const ch of Object.values(s.chapters)) for (const [k, a] of Object.entries(ch.own.answers)) for (const [i, o] of [a, ...(a.goes ?? [])].entries()) { if (a.goes && !i) continue; const id = `${ch.id}:${k}${a.goes ? `#${i}` : ''}`; ways.push(id); (o as { does?: unknown[] }).does = [...(o.does ?? []), () => count(id)]; }
type Letter = World['pending'][number];
const ours = (d: Letter) => d.kind.startsWith('v2_al_');
function reads(d: Letter): string { lint(slips, d.kind, d.title); lint(slips, d.kind, d.text); for (const o of d.options) { lint(slips, `${d.kind}:${o.key}`, o.label); if (o.hint) lint(slips, `${d.kind}:${o.key}`, o.hint); } return `[${String(d.ctx.stamp ?? '')}] ${d.title}\n${d.text}\n${d.options.map((o) => `   - ${o.label}  (${o.off ? `CAN'T: ${o.off}` : o.hint ?? ''})`).join('\n')}`; }
function decide(h: SimHost, d: Letter, key: string): string { const out = h.command({ c: 'decide', id: d.id, key } as never) as { text?: string } | string | undefined, t = (typeof out === 'string' ? out : out?.text) ?? ''; if (t) lint(slips, `${d.kind}:${key} after`, t); h.w!.pending = h.w!.pending.filter((q) => q.id !== d.id); return t; }
function page(h: SimHost) { const v = annexView(zOf(ctx(h))); if (!v) return v; for (const l of [...v.file, ...v.on, ...(v.mine ?? [])]) lint(slips, 'the page', l.t); lint(slips, 'whose', v.whose); for (const a of v.acts) for (const t of [a.label, a.hint, a.tip, a.block, ...(a.subs ?? []).flatMap((s) => [s.label, s.hint])]) if (t) lint(slips, `button ${a.key}`, t); return v; }

// ---------------------------------------------------------------- each story

const which = process.env.STORY?.split(',').map((k) => `v2_al_${k}`), list = LONG_STORIES.filter((s) => !which || which.includes(s.id)), ends: Record<string, Record<string, number>> = {};
if (lives) {
  const h = city(), start = h.w!, fresh = JSON.stringify({ ...start, idx: undefined }), was = me(start), before = [was.id, was.rank, was.outfitId].join(), had = JSON.stringify(start.v2?.scenes ?? null), wasOn = JSON.stringify(start.director ?? null), born = new Map(Object.values(start.people).map((p) => [p.id, p.born])); let used = 0;
  for (const s of list) for (let life = 0; life < lives; life++) {
    const now = me(h.w!);
    if (used++ % 10 === 0 || !isAlive(now) || !free(h.w!, now) || [now.id, now.rank, now.outfitId].join() !== before) h.load(JSON.parse(fresh) as World);
    else Object.assign(h.w!.v2!, { scenes: JSON.parse(had) ?? undefined, annex: undefined, vigil: undefined, tape: undefined, dinner: undefined });
    const w = h.w!, c = ctx(h), rng = c.rng; for (let i = 0; i < life * 3 + n; i++) rng.next();
    w.director = JSON.parse(wasOn) ?? undefined;   // nobody is still busy with the life before this one
    // the city's own business is put aside: a night on the roofs that's half over would keep every story waiting. And whoever a story made older is young again
    if (w.v2!.small) w.v2!.small.night = undefined; for (const [id, day] of born) if (w.people[id]) w.people[id].born = day;
    w.player.talk = undefined; w.pending = []; me(w).wealth = 50000; me(w).skills.cunning = [4, 8, 12, 16][life % 4];
    s.def.arranges?.(c); if (!begin(c, s)) { count(`${s.id} had nobody`); continue; }
    const text: string[] = [], path: string[] = [], wild = life % 2 === 0;
    for (let day = 0; day < 500 && scenesNow(w).open.length; day++) {
      w.pending = w.pending.filter(ours); w.player.talk = undefined;
      for (const d of [...w.pending]) {
        text.push(reads(d)); count(d.kind); const open = d.options.filter((o) => !o.off), times = (k: string) => seen[`did ${d.kind}:${k}`] ?? 0, least = Math.min(...open.map((o) => times(o.key))), o = rng.pick(wild ? open : open.filter((q) => times(q.key) <= least));
        count(`did ${d.kind}:${o.key}`); path.push(`${d.kind.slice(s.id.length + 1)}:${o.key}`); text.push(` > ${o.label}\n${decide(h, d, o.key)}`);
      }
      if (!isAlive(me(w))) { path.push('DEAD'); break; }
      const r = scenesNow(w).open[0]; if (r?.next !== undefined && r.day > w.day + 1) { const skip = r.day - w.day - 1; r.day -= skip; for (const d of r.due) d.day -= skip; } if (w.pending.length) continue;
      h.step(1);
    }
    for (const r of scenesNow(w).open) if (isAlive(me(w)) && free(w, me(w))) no(`${r.story} never ended (at ${r.at}, next ${r.next}, ${r.day - w.day} days, desk ${w.pending.map((d) => d.kind)}, outing ${!!w.v2?.work?.outing}, night ${!!w.v2?.small?.night}, court ${!!w.v2?.court?.open})`);
    if (/null|undefined/.test(JSON.stringify([w.v2!.annex ?? 0])) || JSON.stringify(w.v2) !== JSON.stringify(JSON.parse(JSON.stringify(w.v2)))) no(`${s.id}: the save isn't plain`);
    page(h); if (wild) { const e = path.slice(-1)[0] ?? 'nothing'; (ends[s.id] ??= {})[e] = (ends[s.id][e] ?? 0) + 1; }
    if (life < read) console.log(`\n######## ${s.id}, ${year}, city ${n} life ${life} (${me(w).first} ${me(w).sex}, ${me(w).rank}, ${mine(w)?.name ?? 'no outfit'})\n${text.join('\n')}`);
  }
  for (const s of list) { const e = ends[s.id] ?? {}; console.log(`${s.id.slice(6)}${seen[`${s.id} had nobody`] ? ` (nobody ${seen[`${s.id} had nobody`]})` : ''}: ${Object.entries(e).sort(([, a], [, b]) => b - a).map(([k, v]) => `${k} ${v}`).join(', ')}`); }
  const never = ways.filter((k) => list.some((s) => k.startsWith(`${s.id}_`)) && !seen[k]); if (never.length) console.log(`  never here: ${never.map((k) => k.slice(6)).join(' ')}`);
}

// ---------------------------------------------------------------- forty years

type Who = 'helps' | 'book' | 'no';
/** What each of them would answer, of what they're asked by the Annex and in the long game. Anything else is whatever comes first. */
const TASTE: Record<Who, readonly string[]> = {
  helps: ['yes', 'keep', 'home_', 'clever', 'truth', 'label', 'day', 'ham', 'back', 'mine', 'soup', 'both', 'sit', 'bench', 'cup', 'cloth', 'sixty', 'go', 'ask', 'line', 'open', 'kin'],
  book: ['yes', 'keep', 'lie', 'mind', 'all', 'in', 'book', 'post', 'page', 'open', 'true', 'neither', 'menu', 'who', 'price', 'yes'], no: ['no', 'read', 'keep', 'what', 'out', 'what'],
};
for (const who of (process.env.WHO ?? 'helps,book,no').split(',').filter(Boolean) as Who[]) {
  const h = city(), c0 = ctx(h), out: string[] = []; director.callOut(c0, { what: 'noticed', about: { how: who === 'no' ? 'asked' : 'knew', sure: 'yes' } }); if (!annexOf(h.w!)) { no('nobody came'); continue; }
  const from = h.w!.day; let year_ = yearOf(from), told = 0, last = -1, you = me(h.w!).id; const say = (t: string) => out.push(`${yearOf(h.w!.day)}  ${t}`);
  const press = (key: string, pick = 0) => { const z = zOf(ctx(h)), o = offer(z, key); if (o.block !== undefined) return; const sub = o.subs?.[Math.min(pick, o.subs.length - 1)]?.key ?? '', t = perform(ctx(h), `${key}:0`, sub); lint(slips, `button ${key}`, t); count(`pressed ${key}`); say(`[${o.label}] ${o.subs?.find((s) => s.key === sub)?.label ?? ''} ${t}`); };
  while (h.w!.day - from < years * 365.25) {
    const w = h.w!; w.player.talk = undefined; if (w.player.auto) w.player.auto = false;
    for (const d of [...w.pending]) {
      const open = d.options.filter((o) => !o.off), them = ours(d) || d.kind.startsWith('v2_annex') || d.kind.startsWith('v2_a_'), key = (them ? TASTE[who].map((k) => open.find((o) => o.key === k)).find(Boolean) : undefined)?.key ?? open[0]?.key ?? d.options[0]?.key ?? '';
      if (them) { reads(d); told++; if (last >= 0) count(`${who}: ${w.day - last < 60 ? 'soon' : w.day - last < 400 ? 'within the year' : 'after a year'}`); last = w.day; const t = decide(h, d, key); say(`${d.title} > ${d.options.find((o) => o.key === key)?.label}\n        ${t}`); } else h.command({ c: 'decide', id: d.id, key } as never);
      w.pending = w.pending.filter((q) => q.id !== d.id);
    }
    if (me(w).id !== you) { say(`--- ${P(w, you)?.first} is ${isAlive(P(w, you)) ? 'out of it' : 'dead'}. ${me(w).first} now.`); you = me(w).id; }
    if (yearOf(w.day) !== year_) {
      year_ = yearOf(w.day); const v = page(h); h.query({ q: 'ext', page: 'law' } as never); if (v && process.env.PAGES) say(`the page: ${v.stands}. ${v.whose} ${JSON.stringify(v.rooms)}`);
      const p = me(w); p.wealth = Math.max(p.wealth, 20000);
      if (who === 'helps') { press('an.door', year_ % 3); press('an.send', year_ % 2); if (year_ % 6 === 0) press('an.tell'); if (year_ % 9 === 0) press('an.two'); }
      if (who === 'book') { press('an.book', year_ % 3); press('an.look'); press('an.feed', year_ % 3); if (year_ % 5 === 0) press('an.page'); if (year_ % 11 === 0) press('an.move'); press('an.door'); if (year_ % 12 === 0) press('an.tell', 1); }
    }
    h.step(2);
  }
  const a = annexOf(h.w!); console.log(`\n######## ${who}: ${told} letters in ${yearOf(h.w!.day) - yearOf(from)} years`);
  if (read) console.log(`${out.join('\n')}\n-- their file\n${(a?.file ?? []).map((l) => `${yearOf(l.d)}. ${l.t}`).join('\n')}\n-- his book\n${(a?.long?.book?.lines ?? []).map((l) => `${yearOf(l.d)}. ${l.t}`).join('\n')}\n-- on them\n${(a?.on ?? []).map((l) => `${yearOf(l.d)}. ${l.t}`).join('\n')}`);
}
if (process.env.ALL) console.log(Object.entries(seen).filter(([k]) => !k.startsWith('did ')).map(([k, v]) => `${k} ${v}`).join('\n'));
bad += report(slips); process.exit(bad ? 1 : 0);
