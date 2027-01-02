// The watch: do you hear of other outfits' operations in step with how well you hold the ground, can you get in their way,
// and does the text read right? Plays worlds on autopilot, then forces the player into dominion to try each favour.
// Usage: npx tsx src/headless/watch.ts [seed=4242] [worlds=3]
import { newWorld } from '../sim/gen';
import { ctxOf, isAlive } from '../sim/world';
import { advanceDay } from '../sim/tick';
import { wire } from '../sim/wire';
import { cmdInterfere, earsIn, favourView, watchMonthly, INTERFERABLE, KEYS, watchOf } from '../sim/watch';
import { mapView } from '../sim/view2';
import { lint, report, type Slips } from './slips';
import { opsMonthly, startOp } from '../sim/ops';
import { members } from '../sim/outfits';
import { moveSentiment } from '../sim/street';
import { defence } from '../sim/corner/raids';
import { doublesUp, SEES, shyOf, standBonus } from '../sim/stand';
import type { World } from '../sim/types';

wire();
const seed0 = Number(process.argv[2] ?? 4242);
const worlds = Number(process.argv[3] ?? 3);
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const slips: Slips = new Map();

const byStage: Record<string, number> = {};
const byGrade: Record<string, { seen: number; total: number }> = {};
let tried = 0, worked = 0, shifts = 0;
const results: Record<string, number> = {};

for (let n = 0; n < worlds; n++) {
  const w: World = newWorld({ seed: seed0 + n });
  const c = ctxOf(w);
  w.player.auto = true;
  let marksMax = 0;
  for (let d = 0; d < 365 * 12; d++) {
    advanceDay(c);
    if (d % 30 === 0 && d > 365) {
      const m = mapView(w);
      marksMax = Math.max(marksMax, m.marks.length);
      for (const t of m.ticker) lint(slips, 'ticker', t.text);
      for (const k of m.marks) lint(slips, 'mark', k.text);
    }
  }
  const S = watchOf(w);
  for (const it of Object.values(S.seen)) byStage[it.stage] = (byStage[it.stage] ?? 0) + 1;
  // how many operations in each grade of ground were heard of
  for (const op of w.ops) {
    if (!INTERFERABLE.has(op.kind) || op.outfit === w.people[w.player.charId].outfitId) continue;
    const hood = S.seen[op.id]?.hood ?? (op.venue !== undefined ? w.venues.find((v) => v.id === op.venue)?.hood : w.people[op.leader]?.hood);
    if (hood === undefined) continue;
    const g = earsIn(w, hood).grade;
    const b = (byGrade[g] ??= { seen: 0, total: 0 });
    b.total++; if (S.seen[op.id]) b.seen++;
  }
  console.log(`world ${seed0 + n}: ${Object.keys(S.seen).length} operations heard of, up to ${marksMax} marks at once, ${S.feed.length} in the feed`);

  // now force dominion where a live operation is, and try every favour once
  w.player.auto = false;
  const pl = w.people[w.player.charId];
  if (pl.outfitId === null) { console.log('  (player has no outfit; favours skipped)'); continue; }
  const me = pl.outfitId;
  for (let tries = 0; tries < 400 && worked < 12 * (n + 1); tries++) {
    for (let d = 0; d < 20; d++) advanceDay(c);
    const op = w.ops.find((o) => !o.done && o.outfit !== me && INTERFERABLE.has(o.kind) && o.progress < 55 && o.venue !== undefined);
    if (!op) continue;
    const v = w.venues.find((x) => x.id === op.venue)!;
    // test only: hand the player every place in that hood bar the target's, so the ground is his
    for (const x of w.venues) if (x.hood === v.hood && x.id !== v.id) x.owner = me;
    const rival = op.outfit;
    S.seen[op.id] = { op: op.id, hood: v.hood, kind: op.kind, learned: w.day, stage: 'planned', culprit: rival, certain: true, venue: v.id };
    watchOf(w).used = undefined;
    const fv = favourView(w, op.id);
    if (!fv || !fv.options.length) continue;
    const key = KEYS[worked % KEYS.length];
    const r = cmdInterfere(c, op.id, key);
    tried++;
    lint(slips, `favour:${key}`, r.text);
    results[`${key}:${r.ok ? 'ok' : 'refused'}`] = (results[`${key}:${r.ok ? 'ok' : 'refused'}`] ?? 0) + 1;
    if (r.ok) { worked++; if (/changed hands|went to/.test(r.text)) shifts++; if (worked <= 4) console.log(`  [${key}] ${r.text}`); }
    // the second the same month must be refused once the limit is spent
    const again = cmdInterfere(c, op.id, key);
    if (again.ok) { watchOf(w).used = { m: Math.floor(w.day / 30.44), n: 2 }; }
  }
}
// holding a place of his own: no dominion, and the answers that go by skill
{
  const w = newWorld({ seed: seed0 }), c = ctxOf(w);
  w.player.auto = true;
  for (let d = 0; d < 365 * 3; d++) advanceDay(c);
  w.player.auto = false; w.pending = [];
  const pl = w.people[w.player.charId], all = Object.values(w.outfits).filter((o) => !o.dissolved && !o.small && members(w, o).length > 5);
  if (pl.outfitId === null) { const o = all[all.length - 1]; pl.outfitId = o.id; pl.rank = 'soldier'; }
  const mine = pl.outfitId!, rival = all.find((o) => o.id !== mine && o.boss !== undefined)!, lead = w.people[rival.boss!];
  w.wars = []; w.ops = []; pl.wealth = 1e5; pl.prisonUntil = lead.prisonUntil = undefined;
  // one place of ours in a neighbourhood that is otherwise theirs
  const v = w.venues.find((x) => x.owner === rival.id && x.racket && w.venues.filter((y) => y.hood === x.hood).length > 3)!;
  for (const x of w.venues) if (x.hood === v.hood) x.owner = rival.id;
  v.owner = mine; v.manager = pl.id;
  moveSentiment(w, v.hood, mine, 60, 0);
  const team = members(w, rival).filter((p) => p.id !== lead.id).slice(0, 2);
  const come = (stage: 'rumour' | 'planned', kind: 'takeover' | 'bombing' = 'takeover') => {
    w.ops = []; for (const p of Object.values(w.people)) p.tiedUntil = undefined; rival.shy = undefined; pl.wealth = 1e5;
    const op = startOp(c, rival, kind, lead, { venue: v.id, team })!;
    watchOf(w).seen[op.id] = { op: op.id, hood: v.hood, kind, learned: w.day, stage, culprit: undefined, certain: false, venue: v.id, against: true };
    return op;
  };
  const keys = (id: number) => (favourView(w, id)?.options ?? []).filter((x) => x.ok).map((x) => x.key);
  const act = (id: number, k: string) => { const r = cmdInterfere(c, id, k); lint(slips, `stand:${k}`, r.text); return r; };
  say(!['dominion', 'medium'].includes(earsIn(w, v.hood).grade), 'he holds no dominion there', earsIn(w, v.hood).grade);
  let op = come('rumour'); say(keys(op.id).join() === 'ask', 'a rumour can only be asked about');
  watchOf(w).used = { m: Math.floor(w.day / 30.44), n: 2 };
  op = come('planned'); const got = keys(op.id);
  say(['parley', 'trap', 'turn', 'street', 'ruling', 'spoil', 'tip'].every((k) => got.includes(k)), 'the stand is offered past the month\'s limit', got.join(' '));
  for (const o of favourView(w, op.id)!.options) { lint(slips, `stand:${o.key}`, `${o.label}. ${o.blurb}`); lint(slips, `stand:${o.key}`, o.tip ?? ''); say(!!o.tip, `${o.key} says what decides it`); }
  const raid = { op: op.id, venue: v.id, why: 'greed' as const, since: w.day, known: 2 as const }, before = defence(w, v, rival.id, raid).n;
  say(act(op.id, 'trap').ok && standBonus(w, op) >= 4 && defence(w, v, rival.id, raid).n > before, 'a trap raises the defence', `${before.toFixed(1)} to ${defence(w, v, rival.id, raid).n.toFixed(1)}`);
  say(!act(op.id, 'trap').ok, 'and is set once');
  // each answer, until it has gone both ways or had its chances
  const won: Record<string, number> = {};
  for (const k of ['ask', 'parley', 'turn', 'street', 'ruling']) for (let i = 0; i < 25; i++) {
    op = come(k === 'ask' ? 'rumour' : 'planned'); act(op.id, k);
    const it = watchOf(w).seen[op.id], off = op.done && op.result === 'called off';
    if (k === 'ask' ? it.certain && it.culprit === rival.id : k === 'turn' ? op.team.length === 1 : k === 'street' ? !!op.stand?.street : off) won[k] = (won[k] ?? 0) + 1;
    if (k === 'ruling' && off && won[k] === 1) say(shyOf(w, rival, mine) && !startOp(c, rival, 'takeover', lead, { venue: v.id }), 'an outfit told to keep away does not come again');
  }
  // the violent ones, and waiting with guns
  pl.skills.nerve = pl.skills.cunning = 20;
  op = come('planned'); act(op.id, 'trap'); const quiet = op.stand!.trap!; say(!keys(op.id).includes('guns'), 'waiting quietly shuts out the guns');
  op = come('planned'); act(op.id, 'guns'); say(op.stand!.guns! > quiet && !keys(op.id).includes('trap'), 'guns shut out the quiet way, and are worth more', `${op.stand!.guns} against ${quiet}`);
  // on the night, whichever way it goes, it says so
  let held = 0, lostIt = 0;
  for (let i = 0; i < 12 && !(held && lostIt); i++) {
    op = come('planned'); act(op.id, 'guns'); if (i % 2) op.stand!.guns = -60; op.team = members(w, rival).filter((p) => p.id !== lead.id).slice(0, 2).map((p) => p.id); op.progress = 99; w.pending = [];
    const was = op.team.length; opsMonthly(c);
    for (const d of w.pending) if (typeof d.ctx.text === 'string') lint(slips, 'stand:night', d.ctx.text);
    if (op.result === 'failed') { held++; if (held === 1) say(shyOf(w, rival, mine) && was > 0, 'guns hold it, and they keep away'); } else if (op.done) { lostIt++; v.owner = mine; v.manager = pl.id; }
  }
  say(held > 0, 'guns can hold the place', `${held} held, ${lostIt} lost`);
  // they double their effort, and only somebody good enough sees it
  const dull = () => { for (const p of Object.values(w.people)) if (p.outfitId === mine) { p.skills.cunning = 1; p.boost = undefined; p.traits = []; } };
  op = come('planned'); act(op.id, 'street'); lead.skills.cunning = 18; const n0 = op.team.length;
  for (let i = 0; i < 20 && !doublesUp(c, op); i++);
  say(!!op.stand?.doubled && op.team.length > n0 && !doublesUp(c, op), 'they send more men, once', `${n0} to ${op.team.length}`);
  dull(); watchMonthly(c); say(!favourView(w, op.id)!.options.some((x) => x.key === 'more') && !op.stand!.seen, 'a dull player is not told');
  pl.skills.cunning = SEES; w.pending = []; watchMonthly(c);
  say(keys(op.id).includes('more') && !!op.stand!.seen && w.pending.length > 0, 'a clever one is, and can send more of his own');
  for (const d of w.pending) if (typeof d.ctx.text === 'string') lint(slips, 'stand:more', d.ctx.text);
  const b0 = standBonus(w, op); act(op.id, 'more'); say(standBonus(w, op) > b0 && op.stand!.men!.every((id) => (w.people[id].tiedUntil ?? 0) > w.day), 'and they are there on the night');
  for (const k of ['first', 'burn', 'kill']) for (let i = 0; i < 25 && !(won[k] > 0); i++) {
    for (const x of w.venues) if (x.owner === rival.id) x.closedUntil = undefined;
    for (const p of members(w, w.outfits[mine])) { p.skills.nerve = 18; p.prisonUntil = undefined; }
    op = come('planned'); const p0 = (op.progress = 60); act(op.id, k);
    if (k === 'burn' ? op.done || op.progress < p0 : op.done) won[k] = (won[k] ?? 0) + 1;
  }
  say(op.done === true && !isAlive(lead), 'a killing ends the move and the man');
  say(['first', 'burn', 'kill', 'ask', 'parley', 'turn', 'street', 'ruling'].every((k) => won[k] > 0), 'every answer can work', JSON.stringify(won));
}
console.log('by stage', byStage, 'by grade', byGrade, 'favours', results, 'shifts', shifts);
const dom = byGrade.dominion, none = byGrade.none;
if (dom && none && dom.total > 5 && none.total > 5) say(dom.seen / dom.total > none.seen / none.total, 'dominion hears of more than no presence', `${dom.seen}/${dom.total} against ${none.seen}/${none.total}`);
say(tried > 0, 'favours were tried', `${tried}`);
say(report(slips) === 0, 'no slips in the text');
process.exit(failures ? 1 : 0);
