// The long run: a vote, going straight, and the book at the end.   npx tsx src/headless/v2firm.ts   PART=vote|straight|book for one of them
import { firm } from '../sim/v2/firm/state';
import { firmView } from '../sim/v2/firm/firm';
import { LAWS } from '../sim/v2/firm/data/laws';
import type { CareKey } from '../sim/v2/firm/types';
import { council, openVote, pressVote, voteView } from '../sim/v2/firm/vote';
import { chiefs, dirty, folk, going, straight } from '../sim/v2/firm/straight';
import { isAlive, leads, me, mine, P, raise, zOf } from '../sim/v2/kit';
import { die } from '../sim/life';
import { bumpGen } from '../sim/world';
import { rig } from './rig';

/** Somebody who has just been given the chair. */
function chief(year: number, seed: number, mine_: string) { const r = rig(year, seed, 'soldier', mine_), p = me(r.w), o = mine(r.w) ?? Object.values(r.w.outfits).find((x) => !x.dissolved && !x.small)!; for (const q of Object.values(r.w.people)) if (q.outfitId === o.id && q.rank === 'boss') q.rank = 'soldier'; p.outfitId = o.id; p.rank = 'boss'; p.capo = undefined; o.boss = p.id; bumpGen(r.w); return r; }
const want = (k: string) => !process.env.PART || process.env.PART === k; let bad = 0;
if (want('vote')) {
  const r = chief(1931, 61, 'v2_v_'), f = firm(r.w), go = (x: object) => { const q = pressVote(r.c, x); r.words('vote', q); return q; }; r.words('page', firmView(zOf(r.c)));
  // what each kind of evening is worth. `reads` guesses from what they're like, and spends its hours on whoever is in the middle.
  const read = (id: number): CareKey => f.nine.find((n) => n.id === id)!.cares[0], how: Record<string, () => void> = {
    home: () => undefined,
    pays: () => { for (const n of voteView(r.w)!.nine.slice(0, 9)) if (f.vote!.left) go({ do: 'pay', id: n.id }); },
    guesses: () => { for (const n of voteView(r.w)!.nine) if (f.vote!.left) go({ do: 'argue', id: n.id, key: 'purse' }); },
    leans: () => { for (const n of voteView(r.w)!.nine) if (f.vote!.left) go({ do: 'lean', id: n.id }); },
    reads: () => { for (const n of voteView(r.w)!.nine) if (f.vote!.left > 3) go({ do: 'argue', id: n.id, key: read(n.id) }); while (f.vote!.left > 0) { const x = voteView(r.w)!, n = x.nine.find((q) => q.id === x.news?.id && !q.did.includes('promise')) ?? x.nine.filter((q) => !q.did.includes('promise'))[f.vote!.left % 5]; go({ do: 'promise', id: n.id }); } },
  }, won: Record<string, number> = {};
  for (const [k, play] of Object.entries(how)) { let n = 0; const N = 33; for (let i = 0; i < N; i++) { r.fresh(20000); f.laws = []; f.promises = []; f.nine = i % 6 ? f.nine : []; for (const q of council(r.c)) { q.off = false; q.known = false; } openVote(r.c, Object.keys(LAWS)[i % Object.keys(LAWS).length], { side: i % 4 === 3 ? 'no' : 'aye' }); if (f.nine.length !== 9) r.no(`${f.nine.length} of them`); r.words('view', voteView(r.w)); play(); go({ do: 'roll' }); for (let g = 0; g < 12 && f.vote?.phase === 'roll'; g++) { r.words('roll', voteView(r.w)); if (g === 5) go({ do: 'eye' }); go({ do: 'next' }); } const e = f.vote?.end; if (!e) { r.no('it never ended'); break; } r.words('end', e); if (e.won) n++; go({ do: 'home' }); } won[k] = n; console.log(`  the vote, ${k}: ${n} of ${N}`); }
  if (won.home > 8) r.no('staying at home ought to lose'); if (won.reads <= Math.max(won.pays, won.guesses, won.home)) r.no('knowing them ought to be worth more than anything');
  f.laws = Object.keys(LAWS).map((key) => ({ key, since: r.w.day - 900, by: me(r.w).id })); for (const l of f.laws) { for (let i = 0; i < 2; i++) { const p = folk(r.w)[i] ?? me(r.w); raise(r.c, 'v2_v_after', { who: p.id, key: l.key } as never, true); r.answer(); if (f.vote) { for (let g = 0; g < 14 && f.vote.phase !== 'end'; g++) go({ do: f.vote.phase === 'before' ? 'roll' : 'next' }); go({ do: 'home' }); } } }
  r.words('page', firmView(zOf(r.c))); f.laws = []; for (const n of council(r.c)) f.promises.push({ id: n.id, want: ['lamp', 'nephew', 'clock', 'band', 'photo'][n.id % 5], d: r.w.day - 80 }); for (const q of [...f.promises]) { raise(r.c, 'v2_v_owed', { who: q.id } as never, true); r.answer(); } if (!r.well('the vote')) bad++;
}
if (want('straight')) {
  const r = chief(1948, 19, 'v2_s_'), z = () => zOf(r.c), at = r.w.day; if (!leads(r.w, mine(r.w))) r.no('not a boss'); r.words('page', firmView(z())); r.act('sr.say'); if (!going(r.w)) r.no('it never began'); let m = 0;
  m = r.months(60, () => { if (!going(r.w)) return; r.words('page', firmView(z())); const g = going(r.w)!, p = chiefs(r.w).filter((q) => !g.placed.some((x) => x.id === q.id)); for (const q of p.slice(0, 2)) r.act('sr.place', q.id, ['van', 'gate', 'shop', 'books', 'buy', 'fore', 'sell', 'chair'][q.id % 8]); const d = dirty(r.w)[0]; if (d) { const o = r.act('sr.drop', d.id, ['give', 'shut'][r.w.day % 2]); if (o === undefined) r.act('sr.drop', d.id, 'shut'); } });
  const s = straight(r.w); console.log(`  going straight: ${s?.done === undefined ? `not done, ${dirty(r.w).length} places left` : `done in ${Math.round((s.done - at) / 30)} months, called ${s.name}, ${s.placed.length} people`}; pocket ${me(r.w).wealth.toFixed(0)}, in an outfit ${me(r.w).outfitId !== null}`); if (s?.done === undefined) r.no('it never finished'); r.words('page', firmView(z())); void m; if (!r.well('going straight')) bad++;
}
if (want('book')) {
  const r = chief(1925, 88, 'v2_z_'); let n = 0; for (let i = 0; i < 4; i++) { r.months(40, () => undefined); const p = me(r.w); if (isAlive(p)) die(r.c, p, 'a cold'); r.months(3, () => undefined); r.words('page', firmView(zOf(r.c))); if (me(r.w).id !== p.id) n++; }
  const t = firmView(zOf(r.c)).total; console.log(`  the book: ${n} heads died, ${t.ends.length} written down, ${t.share ?? '?'}% honest, ${t.deadAll} dead, ${t.glad.length} glad, ${t.sore.length} sore. ${t.line}`); if (r.read) console.log(t.ends.map((e) => e.line).join('\n')); if (n && !t.ends.length) r.no('nobody wrote anything down'); if (!r.well('the book')) bad++; void P;
}
console.log(bad ? 'NOT RIGHT' : 'the long run: all right'); process.exit(bad ? 1 : 0);
