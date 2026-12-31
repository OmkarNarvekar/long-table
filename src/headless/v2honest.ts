// Honest lives, played by somebody sensible who never crosses the line: the shop, Sundays, the envelope, and whatever turns up. Everything
// said is linted, the shop has to be able to last, and a line that was crossed has to show on the page about his hands.
//   npx tsx src/headless/v2honest.ts [seed=4242] [lives=4] [years=12]
import { installV2 } from '../sim/v2';
import { SimHost } from '../sim/host';
import { SHOPS } from '../sim/data/shops';
import { yearOf } from '../sim/calendar';
import { ctxOf, isAlive, remember } from '../sim/world';
import { me, P, perform, zOf, offer } from '../sim/v2/kit';
import { honestOf, isHonest } from '../sim/v2/honest/state';
import { STAND } from '../sim/v2/honest/data/stand';
import { happen } from '../sim/v2/honest/happening';
import { arrive } from '../sim/v2/honest/envelope';
import { honestLevers } from '../sim/v2/honest/levers';
import { begin, tellNext } from '../sim/v2/scenes/kit';
import { director } from '../sim/director';
import { DECK } from '../sim/v2/honest/data/deck';
import { FEARS } from '../sim/v2/honest/data/fears';
import { hire, need, settled } from '../sim/v2/honest/shop';
import { makePerson } from '../sim/gen';
import { POSTS } from '../sim/v2/honest/data/posts';
import { posted } from '../sim/v2/honest/posts';
import { yearsLeft } from '../sim/v2/honest/turn';
import { byThemselves, close, dayOn } from '../sim/v2/bigday/day';
import { lint, report, type Slips } from './slips';

installV2();
const [seed, lives, years] = [4242, 4, 12].map((d, i) => Number(process.argv[2 + i] ?? d));
const slips: Slips = new Map(), seen: Record<string, number> = {}, titles: Record<string, string> = {}, ends: Record<string, number> = {};
let bad = 0;
const no = (t: string) => { bad++; if (bad < 25) console.log(`  NO  ${t}`); };
const tick = (k: string) => { seen[k] = (seen[k] ?? 0) + 1; };
function comb(where: string, x: unknown): void {
  if (typeof x === 'string') { if (x.includes(' ') && (where !== 'page' || /^[A-Z"]/.test(x))) lint(slips, where, x); }
  else if (Array.isArray(x)) x.forEach((y) => comb(where, y));
  else if (x && typeof x === 'object') Object.values(x).forEach((y) => comb(where, y));
}
const PLAN = ['together', 'alone', 'police', 'boss', 'pay', 'stand'], FROM = ['italian', 'irish', 'jewish', 'black', 'chinese'];
/** Answers that are over the line. */
const LINE = new Set(['v2_h_sacks:buy', 'v2_h_inspector:pay', 'v2_h_wages:two', 'v2_h_till:yes', 'v2_h_bid:fruit', 'v2_h_ration:buy', 'v2_h_fires:yes', 'v2_h_stand_visit:out', 'v2_h_stand_lamp:less', 'v2_h_stand_glasses:no', 'v2_h_stand_owe:no', 'v2_h_suits:sell']);
const ours = (kind: string) => ['v2_h_', 'v2_env', 'v2_h_stand'].some((k) => kind.startsWith(k));

for (let n = 0; n < lives; n++) {
  const h = new SimHost(), crook = n % 4 === 3, plan = PLAN[n % PLAN.length];
  h.command({ c: 'new', opts: { seed: seed + n, path: 'shop', heritage: FROM[n % FROM.length] } as never });
  if (me(h.w!).outfitId !== null || !isHonest(h.w!)) no('he belongs to somebody on the first day');
  const z = () => zOf(ctxOf(h.w!));
  const act = (key: string, t: number, arg = '') => {
    const o = offer(z(), key, t);
    if (o.block !== undefined || (o.subs && !o.subs.some((s) => s.key === arg))) return false;
    comb(key, [o.label, o.hint, o.subs]); comb(`${key} after`, perform(ctxOf(h.w!), `${key}:${t}`, arg)); tick(key); return true;
  };
  const rich = () => me(h.w!).wealth; let asked = 0, last = -1, grew = -1; const began = h.w!.day;
  for (let turn = 0; turn < 60000 && h.w!.day - began < years * 365.25; turn++) {
    const w = h.w!, day = w.day - began, month = Math.floor(day / 30), fresh = month !== last;
    for (const d of [...w.pending]) {
      const mine = ours(d.kind); tick(d.kind); titles[d.kind] ??= d.title;
      if (mine) { comb(d.kind, [d.title, d.text]); comb(`${d.kind} answers`, d.options.map((o) => [o.label, o.hint])); }
      const open = d.options.filter((o) => !o.off && (crook || !LINE.has(`${d.kind}:${o.key}`))), times = (k: string) => seen[`${d.kind}:${k}`] ?? 0;
      let o = [...open].sort((a, b) => times(a.key) - times(b.key))[0] ?? d.options[0];
      if (d.kind === 'v2_h_whisper' && me(w).wealth < 4000) o = open.find((q) => q.key === (times('ask') < 3 ? 'ask' : 'no')) ?? o;
      if (d.kind === 'v2_envelope') o = open.find((q) => q.key === (plan === 'pay' ? 'pay' : plan === 'alone' || plan === 'stand' ? 'no' : 'think')) ?? o;
      if (d.kind.startsWith('v2_env_') && plan !== 'pay') o = (plan === 'stand' ? open.find((q) => q.key === 'stand') : undefined) ?? open.find((q) => q.key !== 'pay') ?? o;
      tick(`${d.kind}:${o.key}`);
      const r = h.command({ c: 'decide', id: d.id, key: o.key } as never);
      if (mine) { comb(`${d.kind}:${o.key} after`, r); if (process.env.READ) console.log(`\n[${yearOf(w.day)}] ${d.title}\n${d.text}\n > ${o.label}\n${String(r)}`); }
      w.pending = w.pending.filter((q) => q.id !== d.id);
    }
    w.player.talk = undefined; if (w.ended) break; if (dayOn(w)) { byThemselves(ctxOf(w)); tick(`big day: ${dayOn(w)!.end!.k}`); close(ctxOf(w)); }
    const x = honestOf(w);
    if (x && isHonest(w) && isAlive(me(w)) && fresh) {
      last = month;
      const g = x.table.asked[asked++ % (x.table.asked.length || 1)], e = x.envelope; if (g) act('ht.sit', 0, String(g.id));
      if (e && e.stands !== 'free' && e.stands !== 'agreed') {
        if (plan === 'together') { const a = e.allies.find((q) => !q.with && (q.until ?? 0) <= w.day && q.fear !== 'tied'); if (a) act('hn.talk', a.id, FEARS[a.fear].right); else if (!act('hn.friday', 0)) act('hn.stop', 0); }
        if (plan === 'police') act('hn.police', 0, String(e.police.find((q) => q.straight)?.id));
        if (plan === 'boss') act('hn.boss', 0);
        if (plan !== 'pay' && plan !== 'boss' && plan !== 'together') act('hn.stop', 0);
      }
      for (const s of [...x.shops]) {
        if (s.hands.length < 2) act('hs.hire', s.id);
        if (s.keeper === undefined && s !== x.shops[0]) { const o = offer(z(), 'hs.keeper', s.id); if (o.subs?.length) act('hs.keeper', s.id, o.subs[0].key); }
        const here = settled(w, s);
        for (const k of ['price', 'goods'] as const) for (const v of [0, 1, 2] as const) if (day > 400 && s[k] !== v && settled(w, s, { [k]: v }) > here + 12) { act(`hs.${k}`, s.id, String(v)); break; }
        if (day > 700 && s.wage === 1) act('hs.wage', s.id, '2');
        if (me(w).wealth > 900) { act('hs.bigger', s.id); const o = offer(z(), 'hs.add', s.id); if (o.subs?.length) act('hs.add', s.id, o.subs[Math.floor(day / 30) % o.subs.length].key); }
      }
      for (const s of [...x.shops]) {
        const first_ = (k: string) => offer(z(), k, s.id).subs, buy = (k: string, by: number, arg = '') => { const o = offer(z(), k, s.id); return o.block === undefined && rich() > (o.price ?? 0) * by && act(k, s.id, arg || o.subs?.[(month + s.id) % o.subs.length]?.key); };
        buy('hg.grow', 2); if (month % 2) buy('hg.work', 1); if (day > 300) buy('hk.try', 5); if ((yearsLeft(w, s) ?? 9) < 3) buy('hs.turn', 1.5);
        if (month % 17 === 3) { buy('hm.stock', 1, first_('hm.stock')?.[0]?.key); buy('hm.from', 1); buy('hm.fix', 1); } if (month % 9 === 4 && s.hands[0]) { const o = offer(z(), 'hw.post', s.hands[0].id); if (o.subs) act('hw.post', s.hands[0].id, o.subs[month % 5].key); }
        if (x.shops.length < 6 && day > 1500) buy('hs.branch', 3);
      }
      if (x.shops[0]) { act('bd.ask', x.shops[0].id); act('hs.counter', x.shops[0].id); }
      if (x.shops[0]?.rival?.found) act('hh.rival', 0, 'tax');
      if (month % 11 === 0) comb('page', h.query({ q: 'ext', page: 'honest' } as never));
    }
    // another day of the month is for growing: a day has only so many hours in it
    if (x && isHonest(w) && isAlive(me(w)) && day % 30 > 12 && month !== grew) {
      grew = month; const o = offer(z(), 'hs.open', 0), rich = me(w).wealth;
      if (x.shops.length < 9 && o.block === undefined && o.subs?.length && rich > (o.price ?? 0) * 1.6) act('hs.open', 0, o.subs[month % o.subs.length].key);
      else if (x.shops.length < 9 && !x.loan && day > 900) { const b = offer(z(), 'hs.borrow', 0); if (b.subs?.length) act('hs.borrow', 0, b.subs[0].key); }
      else for (const s of x.shops) if (!s.owned && s.size === 3 && rich > 40 * (s.books.at(-1)?.net ?? 1e9)) { act('hs.buy', s.id); break; }
      if (process.env.YEARS && month % 48 < 1) console.log(`   ${n} ${yearOf(w.day)}: $${Math.round(rich - (x.loan?.owed ?? 0))}, ${x.shops.length} shops earning ${x.shops.reduce((a, s) => a + (s.books.at(-1)?.net ?? 0), 0)}, ${me(w).first}. Bosses ${Object.values(w.outfits).filter((o) => !o.dissolved && !o.small).map((o) => Math.round(P(w, o.boss)?.wealth ?? 0)).sort((a, b) => b - a).slice(0, 4).join(' ')}`);
    }
    h.step(3);
  }
  const w = h.w!, x = honestOf(w)!, p = me(w), bosses = Object.values(w.outfits).filter((o) => !o.dissolved && !o.small).map((o) => P(w, o.boss)?.wealth ?? 0).sort((a, b) => b - a);
  ends[x.envelope ? `${plan}: ${x.envelope.stands} (${x.envelope.how ?? ''})` : `${plan}: no envelope`] = 1;
  const over = x.hands.find((q) => q.crossed); if (!crook && over) no(`he never crossed the line, and the page says "${over.t}"`);
  const plain = JSON.stringify(x); if (plain.includes('null') || plain.includes('NaN')) no('the save isn\'t plain');
  console.log(`life ${n} (${plan}${crook ? ', takes everything' : ''}): ${yearOf(w.day)} ${p.first}, ${isHonest(w) ? 'honest' : 'not honest'}, $${Math.round(p.wealth)}, owes ${Math.round(x.loan?.owed ?? 0)}, credit ${Math.round(x.credit)}, sides ${Object.values(x.sides).map(Math.round).join(' ')}, ${x.hands.length} lines`);
  console.log(`   shops: ${x.shops.map((s) => `${s.trade}${s.size} name ${Math.round(s.name_)} homes ${Math.round(s.custom)} net ${s.books.at(-1)?.net}`).join('; ')}`);
  console.log(`   the richest bosses have ${bosses.slice(0, 5).map((b) => Math.round(b)).join(' ')}`);
}
console.log(Object.keys(ends).join('; '));
console.log(Object.entries(seen).filter(([k]) => !k.includes(':') && !k.includes('.')).sort((a, b) => b[1] - a[1]).map(([k, v]) => (ours(k) ? `${k} ${v}` : `${k} ${v} "${titles[k]}"`)).join(', '));

// every answer of every letter, and the witness chair told both ways, whether or not a life happened to bring them
{
  const h = new SimHost(); h.command({ c: 'new', opts: { seed, path: 'shop', heritage: 'irish' } } as never); h.step(400); const w = h.w!, c = ctxOf(w); h.w!.pending = []; if (!honestOf(w)!.envelope) arrive(c);
  const missing: string[] = [], e = honestOf(w)!.envelope!, ids = Object.keys(DECK).map((k) => `v2_h_${k}`);
  const tell = (id: string, given: Record<string, number | string>) => { w.pending = []; w.player.talk = undefined; if (!honestOf(w)!.shops[0].hands.length) hire(c, honestOf(w)!.shops[0]); if (/offered|sweet/.test(id)) for (const sex of ['m', 'f'] as const) { const p = me(w), q = makePerson(c, { sex, age: 21, heritage: p.heritage, houseId: p.houseId, last: p.last, hood: p.hood, tier: 'full', mother: p.mother }); const m = P(w, p.mother)!; if (!m.children.includes(q.id)) m.children.push(q.id); } if (DECK[id.slice(5)]) happen(c, id.slice(5)); else director.bring(c, id, given, true); return w.pending.find((d) => d.kind === id); };
  const all = (id: string, given: Record<string, number | string> = {}, run = false, before?: () => void) => {
    const keys = tell(id, given)?.options.map((o) => o.key); if (!keys) { missing.push(id); return; }
    for (const k of keys) for (let i = 0; i < 3; i++) { me(w).wealth = 60000; before?.(); const d = i || k !== keys[0] ? tell(id, given) : w.pending.find((q) => q.kind === id); if (!d) { missing.push(`${id}:${k}`); continue; } comb(id, [d.title, d.text, d.options.map((o) => [o.label, o.hint])]); comb(`${id}:${k} after`, h.command({ c: 'decide', id: d.id, key: k } as never)); if (run) break; }
  };
  for (const id of ids) all(id);
  { const s = honestOf(w)!.shops[0], by = s.hands[0].id, mark = SHOPS[s.trade].marks[0]; for (const id of ['v2_h_mark', 'v2_h_mark_offer', 'v2_h_mark_tins', 'v2_h_mark_copy']) for (const paper of [0, 1]) { const set = () => { if (!s.hands.some((q) => q.id === by)) s.hands.push({ id: by, craft: 60, glad: 50 }); s.known = { k: 0, by, fame: 60, since: w.day, ...(paper ? { paper: true } : {}) }; s.grown = 3; s.rival = undefined; }; set(); all(id, { who: by, shop: s.id, mark: mark[0], line: mark[1], place: s.name, paper }, false, set); } s.known = undefined; }
  const who = e.who, hurt = honestOf(w)!.shops[0].hands[0]?.id ?? e.allies[0].id;
  all('v2_envelope', { who, sum: 14 }); all('v2_env_window', { who }); all('v2_env_driver', { who, hurt }); all('v2_env_fire', { who }); all('v2_env_fire', { who, saved: 1 }); all('v2_env_mother', { who, mother: e.allies[1].id });
  for (const honest of [false, true]) { w.pending = []; delete w.v2!.scenes; begin(c, STAND, { who }, 1); for (let i = 0; i < 9; i++) { for (const r of w.v2!.scenes!.open) if (r.next) { r.day = w.day; tellNext(c, r); } const d = w.pending.find((q) => q.kind.startsWith('v2_h_stand')); if (!d) break; comb(d.kind, [d.title, d.text, d.options.map((o) => [o.label, o.hint])]); const k = d.options.find((o) => (honest ? ['go', 'true_', 'ok'] : ['go', 'less', 'no', 'ok']).includes(o.key))!; tick(`told ${d.kind}`); comb(`${d.kind} after`, h.command({ c: 'decide', id: d.id, key: k.key } as never)); w.pending = []; } }
  console.log(`every answer: ${missing.length ? `could not be cast here: ${missing.join(', ')}` : 'all of them told'}. The chair: ${Object.keys(seen).filter((k) => k.startsWith('told')).map((k) => k.slice(16)).join(', ')}`);
  comb('levers', Object.values(honestLevers.cheats).map((x) => [x.label, x.hint]));
}
// a shop that belongs to somebody in one of the families: nobody mistakes him for a baker, and somebody else runs it
{
  const h = new SimHost(); h.command({ c: 'new', opts: { seed, path: 'soldier' } } as never); const w = h.w!, z = () => zOf(ctxOf(w)); w.pending = []; me(w).wealth = 50000; w.player.ap = 6;
  comb('page', h.query({ q: 'ext', page: 'honest' } as never)); const o = offer(z(), 'ho.first', 0); if (!o.subs?.length || o.block) no(`a boss can't buy a shop: ${o.block}`); else {
    comb('ho.first', [o, perform(ctxOf(w), 'ho.first:0', o.subs[0].key)]); const x = honestOf(w)!; if (isHonest(w) || !x.owner) no('a boss with a shop counts as an honest man'); if (x.shops[0]?.keeper === undefined) no('nobody runs it for him');
    for (let i = 0; i < 260; i++) { for (const d of w.pending.filter((q) => q.kind.startsWith('v2_h'))) comb(d.kind, [d.title, d.text]); w.pending = []; w.player.talk = undefined; h.step(3); if (dayOn(w)) { byThemselves(ctxOf(w)); close(ctxOf(w)); } }
    comb('page', h.query({ q: 'ext', page: 'honest' } as never)); console.log(`a boss's shop: ${x.shops.map((s) => `${s.trade}, ${Math.round(s.custom)} homes, ${s.books.at(-1)?.net} a month`).join('; ')}`);
    x.shops[0].trade = 'ice'; w.day = Math.round((1953.5 - 1900) * 365.25); comb('page', h.query({ q: 'ext', page: 'honest' } as never)); w.player.ap = 9; const t = offer(z(), 'hs.turn', x.shops[0].id); comb('hs.turn', [t, perform(ctxOf(w), t.key, t.subs?.[0]?.key)]); if (x.shops[0].trade === 'ice') no(`it wouldn't turn: ${t.block}`);
  }
}
// the family, asked by name: an aunt who sews, for a tailor's; one with a grudge, one with a parish, and one in the other trade
{
  const h = new SimHost(); h.command({ c: 'new', opts: { seed: seed + 5, path: 'shop' } } as never); const w = h.w!, c = ctxOf(w), z = () => zOf(c), you = me(w), s = honestOf(w)!.shops[0]; w.pending = []; s.trade = 'tailor'; s.way = SHOPS.tailor.ways[0].key; you.wealth = 5000; w.player.ap = 12;
  const mum = P(w, you.mother)!, gran = makePerson(c, { sex: 'f', age: 84, heritage: you.heritage, houseId: mum.houseId, last: 'Granmere', hood: you.hood, tier: 'full' }); mum.mother = gran.id; gran.children.push(mum.id);
  // under another name and in another house, since she's married
  const aunt = (role: string, first: string) => { const p = makePerson(c, { sex: 'f', age: 50, heritage: you.heritage, houseId: mum.houseId, last: 'Sewell', hood: you.hood, tier: 'full', role }); p.first = first; p.mother = gran.id; p.traits = []; p.houseId = Object.values(w.houses).find((q) => q.id !== you.houseId)!.id; gran.children.push(p.id); return p; };
  const sews = aunt('seamstress', 'Ada'), sore = aunt('clerk', 'Bea'), judge = aunt('judge', 'Cora'), gun = aunt('clerk', 'Dot'); gun.outfitId = Number(Object.keys(w.outfits)[0]); remember(w, sore.id, you.id, { kind: 'wound', act: 'beating', w: 60 });
  const o = offer(z(), 'hf.ask', s.id), row = (id: number) => o.subs?.find((x) => x.key === String(id))?.hint ?? ''; comb('hf.ask', o); if (process.env.READ) console.log(o.subs);
  if (!/^Your aunt\. Knows the work already\..*Would come/.test(row(sews.id))) no(`the aunt who sews: "${row(sews.id)}"`); if (!/Would say no/.test(row(sore.id))) no(`the aunt with a grudge: "${row(sore.id)}"`); if (!/Would say no/.test(row(judge.id))) no(`the judge: "${row(judge.id)}"`); if (row(gun.id)) no('somebody in an outfit can be asked');
  const had = s.hands.length, free_ = POSTS.filter((d) => !posted(w, s).some((x) => x.d === d)); comb('hf.ask no', perform(c, o.key, String(sore.id))); if (s.hands.length !== had) no('she said no, and came'); comb('hf.ask yes', perform(c, o.key, String(sews.id)));
  const hand = s.hands.find((x) => x.id === sews.id); if (!hand || hand.craft < 55) no('the aunt who sews isn\'t at work, or can\'t sew'); { const best = POSTS.find((d) => row(sews.id).includes(`Best at ${d.label.toLowerCase()}`)); if (best && free_.includes(best) && posted(w, s).find((x) => x.h === hand)?.d !== best) no(`she is best at ${best.key}, nobody did it, and she was put somewhere else`); }
  if (offer(z(), 'hf.ask', s.id).subs?.some((x) => x.key === String(sews.id))) no('she can be asked twice');
  for (let i = 0; i < 4; i++) { const q = offer(z(), 'hf.ask', s.id), y = q.subs?.find((x) => /Would (come|want)/.test(x.hint ?? '')); if (y && q.block === undefined) comb('hf.ask yes', perform(c, q.key, y.key)); } if (s.hands.length > need(s) + 2) no('more of the family than there is room for');
  comb('page', h.query({ q: 'ext', page: 'honest' } as never)); const run = (n: number) => { for (let i = 0; i < n; i++) { w.pending = []; w.player.talk = undefined; h.step(3); if (dayOn(w)) { byThemselves(ctxOf(w)); close(ctxOf(w)); } } };
  s.wage = 0; run(500); console.log(`an aunt in the shop, on poor wages for ${Math.round(500 * 3 / 365)} years: ${s.hands.includes(hand!) ? `still there, glad ${Math.round(hand!.glad)}` : 'gone'}`);
  if (hand && isAlive(sews)) { if (!s.hands.includes(hand)) s.hands.push(hand); hand.glad = 0; run(14); if (s.hands.includes(hand)) no('she had had enough, and stayed'); if (!w.rels[`${sews.id}>${you.id}`]?.mems.some((m) => m.act === 'v2_h_kin_left')) no('she walked out, and thinks no worse of him'); }
}
// a shop that's left to somebody: it keeps its people, does something with the money, and doesn't ask him about every sack of flour
for (const k of ['build', 'earn', 'quiet']) {
  const h = new SimHost(); h.command({ c: 'new', opts: { seed: seed + 9, path: 'shop' } } as never); const w = h.w!, z = () => zOf(ctxOf(w)); w.player.ap = 6; w.pending = []; me(w).wealth += 1500;
  const o = offer(z(), 'ho.orders', honestOf(w)!.shops[0].id); comb('ho.orders', [o, perform(ctxOf(w), o.key, k)]); const s = honestOf(w)!.shops[0], asked: Record<string, number> = {}; if (s.keeper === undefined) no('nobody was found to run it');
  const all: string[] = [], began = w.day; for (let i = 0; i < 900 && w.day - began < 6 * 365; i++) { for (const d of w.pending) if (d.kind.startsWith('v2_h')) asked[d.kind] = (asked[d.kind] ?? 0) + 1; w.pending = []; w.player.talk = undefined; h.step(3); for (const x of s.done ?? []) if (!all.includes(x.t)) all.push(x.t); }
  comb('page', h.query({ q: 'ext', page: 'honest' } as never)); comb('what they did', all.map((t) => `${t}.`)); if (!honestOf(w)!.shops.includes(s)) no(`told to ${k}, they lost the shop`); else if (asked.v2_h_order) no('a big order still came to him'); if (s.hands.length < 1) no('it lost its people');
  console.log(`left to somebody (${k}): ${s.name}, a ${s.trade}, ${Math.round(s.custom)} homes, name ${Math.round(s.name_)}, grown ${s.grown ?? 0}, ${s.ups.length} added, ${s.books.at(-1)?.net} a month, ${s.till ?? 0} put by. ${all.slice(-6).join('; ')}`);
  if (!all.length) no('they never did anything'); const b = offer(z(), 'ho.orders', s.id); w.player.ap = 6; comb('ho.orders back', perform(ctxOf(w), b.key, 'back')); if (s.orders || s.keeper !== undefined) no('he can\'t have it back');
}
bad += report(slips); process.exit(bad ? 1 : 0);
