// The honest trades, one after another: does playing well beat playing badly, does playing badly hurt, and is every word that goes past fit
// to be read? LIFE=bank does only one of them. READ=1 prints it. Run: npm run check:lives
import { rig } from './rig';
import { me, P } from '../sim/v2/kit';
import { BANK, openMorning, owedTo } from '../sim/v2/lives/bank/bank';
import { alone, odds, openRun } from '../sim/v2/lives/bank/run';
import { SHOWS } from '../sim/v2/lives/bank/data/topics';
import { FIRM, left, canSpend, hardPrice, newSite, priceOf } from '../sim/v2/lives/build/build';
import { HALL, soup, works } from '../sim/v2/lives/hall/hall';
import { openStrike } from '../sim/v2/lives/hall/strike';
import { REASONS } from '../sim/v2/lives/build/data/reasons';
import type { BankV2, RunV2 } from '../sim/v2/lives/bank/types';

const only = process.env.LIFE, want = (k: string) => !only || only === k; let bad = 0;
type Rig = ReturnType<typeof rig>;

if (want('bank')) {
  const how: Record<string, (r: Rig, b: BankV2, x: RunV2) => string> = { pay: () => 'pay', small: () => 'small', talk: () => 'talk', well: (r, b, x) => { const h = x.line[0], o = odds(r.w, b, h, x); return o > 0.6 || h.sum > x.cash ? 'talk' : odds(r.w, b, h, x, true) > 0.62 ? 'half' : h.sum < x.cash * 0.1 && h.loud > 4 ? 'pay' : 'small'; } };
  const r = rig(1931, 77, 'bank', 'v2_l_'), b = BANK.of(r.w)!; r.page('living');
  for (const [k, f] of Object.entries(how)) {
    let open = 0; const N = 12, left_: number[] = []; for (let i = 0; i < N; i++) {
      r.fresh(); const keep = structuredClone({ ...b, run: undefined, morning: undefined }); openRun(r.c, b, 'road'); r.words('run', BANK.now({ c: r.c, w: r.w } as never, b)); const x = b.run!; if (k === 'well') for (const t of ['window', 'friend', 'phone']) BANK.press(r.c, b, { do: 'trick', key: t });
      for (let g = 0; g < 90 && !x.end; g++) { const d = f(r, b, x); const was = x.minute; BANK.press(r.c, b, { do: d }); if (!x.end && x.minute === was) BANK.press(r.c, b, { do: 'half' }); if (k === 'well' && x.calm < 40 && !x.tricks.includes('coffee')) BANK.press(r.c, b, { do: 'trick', key: 'coffee' }); if (!x.end && x.minute === was) break; r.words('said', x.said.filter((t) => !t.startsWith('#'))); }
      if (x.end?.k === 'open') open++; left_.push(x.minute); r.words('end', x.end); Object.assign(b, keep); b.run = undefined; }
    console.log(`  the run, ${k}: still open ${open} of ${N}, minutes ${left_.join(' ')}`); if (k === 'well' && open < 7) r.no('playing the run well ought to work more often than not'); if (k !== 'well' && open > 6) r.no(`${k} by itself ought not to be enough`);
  }
  // reading people: somebody who asks, against somebody who doesn't
  const tally = (read: boolean) => { let lent = 0, bent = 0, sound = 0; for (let i = 0; i < 40; i++) { b.asks = []; b.loans = []; b.vault = owedTo(b); if (!openMorning(r.c, b)) continue; const m = b.morning!; r.words('morning', BANK.now({ c: r.c, w: r.w } as never, b)); for (const a of m.asks) { let no = false; if (read && m.left) { const t = BANK.press(r.c, b, { do: 'ask', n: a.n, topic: 'hands' }) as string; r.words('ask', t); no = !!SHOWS[a.truth].hands; } if (!no) { const t = BANK.press(r.c, b, { do: i % 5 ? 'lend' : 'sign', n: a.n }); if (t) { r.words('lend', t); lent++; if (a.truth === 'bent') bent++; if (a.truth === 'sound') sound++; } } } BANK.press(r.c, b, { do: 'home' }); } return { lent, bent: bent / Math.max(1, lent), sound: sound / Math.max(1, lent) }; };
  const blind = tally(false), eyes = tally(true); console.log(`  Tuesdays: lending blind, ${(blind.bent * 100).toFixed(0)}% never come back; looking first, ${(eyes.bent * 100).toFixed(0)}%`); if (eyes.bent >= blind.bent) r.no('looking at them ought to help');
  void alone; if (!r.well('the bank')) bad++;
}
if (want('bankyears')) {
  for (const good of [true, false]) { const q = rig(1920, 31, 'bank', 'v2_l_'), k = BANK.of(q.w)!; q.months(84, () => { if (BANK.of(q.w)?.who !== me(q.w).id) return; q.act('bk.sit'); if (k.morning) { for (const a of k.morning.asks) { const smooth = good && (a.truth === 'bent' || a.truth === 'thin'); BANK.press(q.c, k, { do: smooth ? 'no' : 'lend', n: a.n }); } BANK.press(q.c, k, { do: 'home' }); } if (good) { q.act('bk.walk'); q.act('bk.open'); } if (k.run) BANK.alone(q.c, k); }); console.log(`  seven years, ${good ? 'careful' : 'to anybody'}: name ${k.name.toFixed(0)}, safe ${k.vault.toFixed(0)} of ${owedTo(k).toFixed(0)}, lost ${k.lost.toFixed(0)}, in his pocket ${me(q.w).wealth.toFixed(0)}, bust ${k.had.bust ? 'yes' : 'no'}`); q.page('living'); bad += q.well('years of it') ? 0 : 1; }
}

if (want('build')) {
  const run = (mode: 'kitchen' | 'money' | 'quiet', cheap: boolean) => {
    const r = rig(1922, 41, 'build', 'v2_l_'), b = FIRM.of(r.w)!; me(r.w).wealth = 9000; let streets = 0, paid = 0, worth = 0; r.page('living');
    r.months(144, () => {
      const z = r.z(), s = b.site; if (!s) { r.act('bd.look', 0, '0'); return; } if (s.stage === 'building') { if (s.ask) r.act('bd.corner', 0, cheap ? 'cheap' : 'proper'); return; }
      const l = left(s); if (l.length <= (mode === 'money' ? 1 : 0) || (l.length <= 2 && r.w.day - s.since > 700)) { worth += s.plots.reduce((a, p) => a + (p.sold ? p.worth : 0), 0); paid += s.plots.reduce((a, p) => a + (p.sold?.price ?? 0), 0); streets++; r.act('bd.build', 0, 'flats'); return; }
      for (const p of l.slice(0, 2)) { const i = s.plots.indexOf(p); r.w.player.ap = 6; if (mode === 'money') { const m = ['fair', 'more', 'half', 'twice', 'mad'][Math.min(4, Math.floor((r.w.day - s.since) / 60))]; r.act('bd.offer', i, m); } else if (mode === 'quiet') r.act('bd.send', i, ['fair', 'more', 'half', 'twice', 'mad'][Math.min(4, Math.floor((r.w.day - s.since) / 60))]); else if (p.knows < 2) r.act('bd.sit', i); else { p.last = -99; r.act('bd.promise', i, REASONS[p.reason].needs); if (!p.sold) { p.last = -99; r.act('bd.offer', i, 'half'); } } } void z; void canSpend; void hardPrice; void priceOf; void newSite;
    });
    console.log(`  twelve years, ${mode}, ${cheap ? 'cheap' : 'proper'}: ${streets} streets, paid ${(paid / Math.max(1, worth)).toFixed(2)} of worth, ${b.stands.filter((x) => !x.gone).length} standing, ${b.stands.filter((x) => x.gone).length} gone, name ${b.name.toFixed(0)}, rents ${b.stands.reduce((a, x) => a + (x.gone ? 0 : x.rent), 0).toFixed(1)}, owes ${b.owes.toFixed(0)}, pocket ${me(r.w).wealth.toFixed(0)}`);
    r.page('living'); if (!r.well('the yard office')) bad++; return b;
  };
  run('kitchen', false); run('money', false); run('quiet', true); void P;
}
if (want('hall')) {
  const how: Record<string, (v: NonNullable<ReturnType<typeof HALL.now>>, r: Rig) => string> = { first: (v) => (v.offer ? 'take' : 'friday'), stubborn: () => 'friday', reads: (v) => (!v.offer ? 'friday' : v.nature === 'As poor as you are' ? 'take' : v.offer.pay >= 80 && (v.weeks < 2 || v.share < 75) ? 'take' : v.weeks < 1 || v.share < 62 ? 'take' : 'friday') };
  const r = rig(1924, 55, 'hall', 'v2_l_'), b = HALL.of(r.w)!; r.page('living');
  for (const [k, f] of Object.entries(how)) {
    const ends: Record<string, number> = {}; let got = 0, weeks = 0; const N = 24; for (let i = 0; i < N; i++) {
      r.fresh(); b.works = []; b.name = 25; let x = works(r.c, b); for (let g = 0; g < 9 && !x; g++) x = works(r.c, b); if (!x) continue; x.nature = ['proud', 'careful', 'poor', 'backed'][i % 4]; x.strikes = 1; b.tin = soup(r.w, x) * 5; openStrike(r.c, b, x, ['pay', 'hours', 'safe', 'name'][(i >> 2) % 4]); const s = b.now!;
      for (let g = 0; g < 16 && !s.end; g++) { const v = HALL.now({ c: r.c, w: r.w } as never, b)!; r.words('strike', v); if (v.blow) { const o = v.blow.opts.filter((q) => !q.off); r.words('blow', HALL.press(r.c, b, { do: 'blow', key: o[(i + g) % o.length].key })); if (s.end) break; }
        if (k !== 'first') { const v2 = HALL.now({ c: r.c, w: r.w } as never, b)!; for (const l of v2.leads.filter((q) => q.out).sort((a, z) => a.nerve - z.nerve).slice(0, 3)) r.words('visit', HALL.press(r.c, b, { do: 'visit', id: l.id })); r.words('meet', HALL.press(r.c, b, { do: 'meet', key: k === 'stubborn' ? ['why', 'lie', 'soon'][g % 3] : g === 0 ? 'why' : v2.weeks > 2.5 ? 'tin' : 'why' })); if (v2.weeks < 3) HALL.press(r.c, b, { do: 'soup', key: 'half' }); }
        HALL.press(r.c, b, { do: s.end ? 'home' : f(HALL.now({ c: r.c, w: r.w } as never, b)!, r) }); if (s.end) break; }
      if (s.end) { ends[s.end.k] = (ends[s.end.k] ?? 0) + 1; got += s.end.k === 'won' ? 1 : s.end.k === 'met' ? (s.offer?.pay ?? 0) : 0; weeks += s.week; r.words('end', s.end); } b.now = undefined; }
    console.log(`  strikes, ${k}: ${Object.entries(ends).map(([q, n]) => `${q} ${n}`).join(', ')}; got ${(got / N).toFixed(2)}, ${(weeks / N).toFixed(1)} weeks`); (r as unknown as Record<string, number>)[k] = got / N; }
  const g = r as unknown as Record<string, number>; if (g.reads <= g.first || g.reads <= g.stubborn) r.no('reading him ought to be worth more than taking the first offer, or never taking one'); if (!r.well('the hall')) bad++;
}
if (want('hallyears')) { const r = rig(1920, 12, 'hall', 'v2_l_'), b = HALL.of(r.w)!; r.months(96, () => { if (b.who !== me(r.w).id) return; r.act('ha.stamps'); r.act('ha.sing'); for (const x of b.works.filter((q) => !q.shut)) { r.act('ha.talk', x.n); r.act('ha.look', x.n); if (b.tin > soup(r.w, x) * 5) r.act('ha.strike', x.n, ['pay', 'hours', 'safe', 'name'].find((k) => !x.terms.includes(k))); if (b.now) HALL.alone(r.c, b); } }); console.log(`  eight years: name ${b.name.toFixed(0)}, tin ${b.tin.toFixed(0)}, won ${b.won}, lost ${b.lost}, pocket ${me(r.w).wealth.toFixed(0)}`); r.page('living'); if (!r.well('years of the hall')) bad++; }
console.log(bad ? 'NOT RIGHT' : 'the honest trades: all right'); process.exit(bad ? 1 : 0);
