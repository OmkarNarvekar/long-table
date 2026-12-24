// Dealing with one person at a time: sit-downs, what people are after, asking for things, promises, and plots with other
// people in them. Part A looks at the words (every memory it writes has a line, every line key is spoken). Part B plays: a
// player who sits down with everybody, says anything, asks for anything and answers every letter, with all the text linted.
// Part C sets the main things up by hand and checks they do what they say. Part D is a new associate with a new associate's
// hours and money, who tries to do what he is asked for: a husband for a daughter, and a place another man keeps. Part E gives
// his word on the smaller things, does them, and looks whether his word was kept.
// Usage: npx tsx src/headless/talk.ts [seed=4242] [years=3] [show]
import { readFileSync, readdirSync } from 'node:fs';
import { SimHost } from '../sim/host';
import type { AskView, Dossier, PlotView, SeeRow, SitPlace, TalkView } from '../sim/viewtypes';
import type { Person, TalkMove } from '../sim/types';
import { getRel, hatred, isAlive, loyalty, remember } from '../sim/world';
import { memoryLine } from '../sim/text';
import { members } from '../sim/outfits';
import { circleOf, giversOf, learnWant, waysFor } from '../sim/talk/wants';
import { roadTo, towards, wouldAsk } from '../sim/talk/roads';
import { giveWord, openWords, promiseWant } from '../sim/talk/word';
import { WANTS } from '../sim/talk/kit';
import { countVoices, myPlot } from '../sim/talk/plots';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242);
const years = Number(process.argv[3] ?? 3);
const show = process.argv.includes('show');
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const read = (where: string, s: string | undefined | void | null) => { if (s) { lint(slips, where, s); if (/[\u2014\u2013]/.test(s)) lint(slips, `${where} dash`, ' ,'); } return s ?? ''; };
// its own dice, so that watching the game does not change it
let r = seed * 7919 + 13;
const roll = () => { r = (Math.imul(r ^ (r >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0; r ^= r >>> 13; return (r >>> 0) / 4294967296; };
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(roll() * xs.length)];

function life(path: string, s = seed, heritage = 'italian') {
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed: s, path, heritage } as never });
  return { host, w: host.w!, c: host.c! };
}
type Game = ReturnType<typeof life>;

// ---------------------------------------------------------------- A. the words
{
  console.log('A. the words');
  const dir = new URL('../sim/talk/', import.meta.url), acts = new Set<string>();
  for (const f of readdirSync(dir)) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/act: '([a-z_]+)'(?: : '([a-z_]+)')?|act: \w+ \? '([a-z_]+)' : '([a-z_]+)'|act: how === 'badly' \? '([a-z_]+)' : '([a-z_]+)'/g)) for (const a of m.slice(1)) if (a) acts.add(a);
  const { w, c } = life('soldier');
  const me = w.people[w.player.charId], x = members(w, w.outfits[me.outfitId ?? 0] ?? Object.values(w.outfits)[0]).find((q) => q.id !== me.id)!;
  const plain = memoryLine(w, x, { id: -1, act: 'no_such_act_at_all', kind: 'slight', w: 5, day: w.day, subject: me.id, told: 0 } as never, false);
  const dull = plain.replace(/no such act at all/g, '');
  const bare: string[] = [];
  for (const a of acts) {
    remember(w, x.id, me.id, { kind: 'slight', act: a, w: 5, victim: members(w, w.outfits[x.outfitId!]).find((q) => q.id !== x.id && q.id !== me.id)!.id });
    const m = getRel(w, x.id, me.id)!.mems.find((q) => q.act === a);
    if (!m) { bare.push(`${a} (not kept)`); continue; }
    for (const you of [false, true]) {
      const line = memoryLine(w, x, m, you);
      read(`memory ${a}`, line);
      if (line.replace(new RegExp(a.replace(/_/g, ' '), 'g'), '') === dull || line.includes(a.replace(/_/g, ' ')) && !line.replace(a.replace(/_/g, ' '), '').trim()) bare.push(a);
    }
    getRel(w, x.id, me.id)!.mems = [];
  }
  void c;
  say(bare.length === 0, `all ${acts.size} things people remember have a line`, bare.slice(0, 60).join(' '));
}

// ---------------------------------------------------------------- B. play
const stat = { talks: 0, well: 0, cool: 0, badly: 0, moves: 0, stuck: 0, endless: 0, asked: 0, yes: 0, near: 0, no: 0, letters: 0, called: 0, words: 0, plots: 0, wants: new Map<string, number>(), places: new Map<string, number>(), topics: new Map<string, number>(), matters: new Map<string, number>(), kinds: new Map<string, number>(), missing: new Set<string>() };
const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1);

function lintMove(where: string, q: TalkMove) { read(`${where} label`, q.label); read(`${where} hint`, q.hint); read(`${where} req`, q.req); for (const z of q.subs ?? []) { read(`${where} sub`, z.label); read(`${where} sub hint`, z.hint); read(`${where} sub req`, z.req); } }

/** Play the sit-down that is open to its end. */
function playTalk(g: Game, bold = 0.5) {
  const { host, w } = g;
  let v = host.query({ q: 'talk' }) as TalkView | null, n = 0;
  if (!v) return;
  const who = w.people[v.who.id];
  stat.talks++;
  if (show) console.log(`\n--- ${v.who.name}, ${v.who.role}, at ${v.at}. ${v.stand}`);
  let shown = 0;
  const print = () => { if (show) for (const l of v!.lines.slice(shown)) console.log(l.by === 'him' ? `   “${l.text}”` : l.by === 'you' ? `  > ${l.text}` : `   [${l.text}]`); shown = v!.lines.length; };
  while (v && !v.done) {
    print();
    if (show) console.log(`      (${v.guardWord}, ${v.temperWord}, ${v.left} left${v.waiting ? ', waiting for an answer' : ''}) ${v.offer.map((q) => `${q.tone?.[0] ?? '-'}:${q.label}${q.hint ? ` {${q.hint}}` : ''}${q.off ? ' [off: ' + q.req + ']' : ''}`).join(' | ')}`);
    for (const q of v.offer) lintMove(`talk ${q.key}`, q);
    if (n++ > 40) { stat.endless++; host.command({ c: 'say', key: 'up' }); v = host.query({ q: 'talk' }) as TalkView; break; }
    const open = v.offer.filter((q) => !q.off && (!q.subs || q.subs.some((z) => !z.off)));
    if (!open.length) { stat.stuck++; stat.missing.add(`stuck with ${v.who.name} (${w.player.talk?.matter?.k ?? 'open'})`); host.command({ c: 'say', key: 'up' }); v = host.query({ q: 'talk' }) as TalkView; break; }
    if (roll() < 0.015) { host.command({ c: 'say', key: 'up' }); v = host.query({ q: 'talk' }) as TalkView; break; }
    const q = pick(open);
    stat.moves++;
    if (v.waiting) bump(stat.matters, `${w.player.talk?.matter?.k}:${q.key}`); else bump(stat.topics, q.key);
    if (q.key === 'ask' && !v.waiting) {
      const list = (host.query({ q: 'asks', id: v.who.id }) as TalkMove[]).filter((a) => !a.off);
      if (!list.length) { stat.missing.add('the ask is offered and there is nothing to ask'); host.command({ c: 'say', key: 'up' }); v = host.query({ q: 'talk' }) as TalkView; break; }
      askHim(g, who, list, bold);
    } else {
      const s = q.subs?.length ? pick(q.subs.filter((z) => !z.off)) : undefined;
      host.command({ c: 'say', key: q.key, sub: s?.key });
    }
    v = host.query({ q: 'talk' }) as TalkView | null;
  }
  if (v) {
    print();
    for (const l of v.lines) { read(`line ${l.by} at ${w.player.talk?.place}`, l.text); if (l.by === 'him' && /\{|\}|\[/.test(l.text)) stat.missing.add(l.text); }
    for (const q of v.got) read('came away with', q);
    if (show) console.log(`      ended ${v.how}: ${v.got.join(' / ')}`);
    if (v.how) stat[v.how]++;
  }
  host.command({ c: 'talk_close' });
}
/** Ask him for something, in a sit-down or straight out. */
function askHim(g: Game, x: Person, list: TalkMove[], bold: number) {
  const { host, w } = g;
  const a = pick(list), s = a.subs?.length ? pick(a.subs.filter((z) => !z.off)) : undefined;
  lintMove(`ask ${a.key}`, a);
  let on: string[] = [];
  let sh = host.query({ q: 'ask', id: x.id, key: a.key, sub: s?.key, on }) as AskView | null;
  if (!sh) { stat.missing.add(`no sheet for ${a.key} ${s?.key}`); return; }
  if (roll() < bold && sh.sweets.some((q) => !q.off)) { on = [pick(sh.sweets.filter((q) => !q.off)).key]; sh = host.query({ q: 'ask', id: x.id, key: a.key, sub: s?.key, on }) as AskView; }
  read(`sheet ${a.key}`, `Ask him to ${sh.label}.`); read('sheet what', sh.what); read('sheet block', sh.block);
  for (const q of sh.notes) read(`reason ${a.key}`, q.text);
  for (const q of sh.sweets) { read('sweet', q.label); read('sweet hint', q.hint); read('sweet req', q.req); }
  if (show) console.log(`      ASK ${sh.label}: ${sh.total} ${sh.verdict} :: ${sh.notes.map((q) => `${q.n} ${q.text}`).join('; ')} ++ ${on.join()}`);
  if (sh.block) return;
  stat.asked++; bump(stat.kinds, `${a.key}:${sh.verdict}`); stat[sh.verdict]++;
  const res = host.command({ c: 'ask', who: x.id, key: a.key, sub: s?.key, on }) as { ok: boolean; text: string; yes?: boolean };
  if (!res.ok) stat.missing.add(`ask ${a.key} refused to run: ${res.text}`);
  if (sh.known && res.yes !== undefined && res.yes !== (sh.verdict === 'yes')) stat.missing.add(`the sheet said ${sh.verdict} for ${a.key} and he said ${res.yes}`);
  read(`answer ${a.key}`, res.text);
  if (show && res.text) console.log(`      -> ${res.text}`);
  void w;
}
/** Answer whatever letters are waiting. */
function letters(g: Game, bold: number) {
  const { host, w } = g;
  let n = 0;
  while (w.pending.length && n++ < 60) {
    if (w.player.talk) { playTalk(g, bold); continue; }
    const d = w.pending[0], mine = /^(talk_|word_|chair_|plot_seen|asked_to_join)/.test(d.kind);
    if (mine) { stat.letters++; if (d.kind === 'talk_call') stat.called++; read(`letter ${d.kind} title`, d.title); read(`letter ${d.kind}`, d.text); for (const o of d.options) { read(`letter ${d.kind} option`, o.label); read(`letter ${d.kind} hint`, o.hint); } if (show) console.log(`\n=== ${d.title}\n${d.text}\n   ${d.options.map((o) => `${o.label}${o.hint ? ` {${o.hint}}` : ''}${o.off ? ' [off]' : ''}`).join(' | ')}`); }
    const o = pick(d.options.filter((q) => !q.off)) ?? d.options[0];
    const res = host.command({ c: 'decide', id: d.id, key: o.key }) as string | undefined;
    if (mine) { read(`letter ${d.kind} result ${o.key}`, res); if (show) console.log(`   chose ${o.label} -> ${res ?? ''}`); }
    if (w.pending[0]?.id === d.id) w.pending.shift();
  }
  if (w.player.talk) playTalk(g, bold);
}
function page(g: Game, x: Person) {
  const d = g.host.query({ q: 'dossier', id: x.id }) as Dossier, b = d.between;
  if (!b) return d;
  read('stand', b.stand); read('mem', b.mem?.text); read('no', b.no);
  if (b.want) { read(`want ${x.want?.kind}`, b.want.line); read('want bad', b.want.badWord); if (b.want.what) read('want what', `Wants ${b.want.what}.`); for (const y of b.want.ways) { read(`way ${y.key}`, y.label); read(`way ${y.key} hint`, y.hint); read(`way ${y.key} block`, y.block); for (const z of y.subs ?? []) { read(`way ${y.key} sub`, z.label); read(`way ${y.key} sub`, z.hint); } } for (const y of b.want.givers) read('bar', y.bar); }
  for (const q of b.words) read('word', q.line);
  if (b.plot) plotText(b.plot);
  return d;
}
function plotText(p: PlotView) {
  read('plot title', p.title); read('plot line', p.line); read('plot risk', p.risk); for (const q of p.basis) read('plot basis', q);
  for (const q of p.in) read('plot in', q.brings); for (const q of p.could) { read('plot could', q.brings); read('plot why', q.why); read('plot risk', q.risk); }
  for (const q of p.acts) { read('plot act', q.label); read('plot act', q.hint); read('plot act', q.off); }
}

const runs: { path: string; seed: number; heritage: string; years: number }[] = [
  { path: 'soldier', seed, heritage: 'italian', years }, { path: 'born', seed: seed + 1, heritage: 'irish', years }, { path: 'street', seed: seed + 2, heritage: 'jewish', years: Math.max(1, years - 1) },
  { path: 'inside', seed: seed + 3, heritage: 'italian', years: 1 },
];
console.log('B. play');
const t0 = Date.now();
for (const run of runs) {
  const g = life(run.path, run.seed, run.heritage), { host, w } = g, bold = 0.6;
  host.command({ c: 'pause', paused: false });
  for (let m = 0; m < run.years * 12 && !w.ended; m++) {
    letters(g, bold);
    const me = w.people[w.player.charId];
    if (!isAlive(me)) break;
    if (m % 6 === 2) { me.wealth = Math.max(me.wealth, 3000); }
    for (const x of circleOf(w, me)) if (x.want) { stat.wants.set(x.want.kind, (stat.wants.get(x.want.kind) ?? 0) + 1); if (m % 5 === 0) { read(`want ${x.want.kind}`, WANTS[x.want.kind].line(w, x, x.want)); } }
    for (const row of host.query({ q: 'tosee' }) as SeeRow[]) read(`to see ${row.tone}`, row.why);
    const people = circleOf(w, me).filter((x) => isAlive(x));
    for (let k = 0; k < 4 && people.length; k++) {
      w.player.ap = 6;
      const x = pick(people), d = page(g, x);
      // something about what he is after
      const ways = d.between?.want?.ways.filter((y) => !y.block) ?? [];
      if (ways.length && roll() < 0.4) {
        const y = pick(ways), s = y.subs?.length ? pick(y.subs.filter((z) => !z.off)) : undefined;
        const res = host.command({ c: 'way', who: x.id, key: y.key, sub: s?.key }) as { ok: boolean; text: string };
        read(`way ${x.want?.kind ?? ''} ${y.key}`, res.text);
        if (show) console.log(`\n*** ${x.first}: ${y.label} -> ${res.text}`);
        bump(stat.kinds, `way:${y.key}`);
        if (w.player.talk) playTalk(g, bold);
        continue;
      }
      if (roll() < 0.24) { const list = (host.query({ q: 'asks', id: x.id }) as TalkMove[]).filter((a) => !a.off); if (list.length) askHim(g, x, list, bold); continue; }
      const places = host.query({ q: 'places', id: x.id }) as SitPlace[];
      for (const p of places) { read(`place ${p.key}`, p.label); read(`place ${p.key} hint`, p.hint); read(`place ${p.key} why`, p.why); read(`place ${p.key} taste`, p.tasteWord); }
      const open = places.filter((p) => !p.why);
      if (!open.length) continue;
      const p = pick(open);
      bump(stat.places, p.key);
      const why = host.command({ c: 'sit', who: x.id, place: p.key }) as string;
      if (why) { stat.missing.add(`would not sit at ${p.key}: ${why}`); continue; }
      playTalk(g, bold);
    }
    // now and then a plot, and people asked into it
    if (m % 7 === 3 && !myPlot(w)) {
      const foe = people.find((x) => { const d = host.query({ q: 'dossier', id: x.id }) as Dossier; return d.actions.some((a) => a.key === 'plot_oust' && a.enabled); }) ?? pick(people);
      w.player.ap = 6;
      const d = host.query({ q: 'dossier', id: foe.id }) as Dossier, a = d.actions.find((q) => q.key === 'plot_oust' && q.enabled) ?? d.actions.find((q) => (q.key === 'plot_murder' || q.key === 'plot_beating') && q.enabled);
      if (a) { const o = a.opts?.find((q) => q.enabled && (q.key === 'crew' || q.key === 'me' || q.key.startsWith('man'))); if (o) { const res = host.command({ c: 'act', key: a.key, target: foe.id, opt: o.key }) as { text: string } | string; read(`plot ${a.key}`, typeof res === 'string' ? res : res.text); if (show) console.log(`\n### PLOT ${a.label}: ${typeof res === 'string' ? res : res.text}`); stat.plots++; } }
    }
    const s = myPlot(w);
    if (s) {
      const d = page(g, w.people[s.target]), v = d.between?.plot;
      if (!v) stat.missing.add('a plot with no view');
      else {
        if (show) console.log(`### ${v.title}: ${v.line} ${v.pct} ${v.pctWord}. ${v.basis.join(' ')} ${v.risk} could: ${v.could.map((q) => `${q.who.name} ${q.verdict} (${q.why}; ${q.brings} ${q.risk})`).join(' / ')}`);
        for (const q of v.could.filter((z) => z.verdict === 'yes' || roll() < 0.2).slice(0, 3)) { w.player.ap = 6; const x = w.people[q.who.id]; const sh = host.query({ q: 'ask', id: x.id, key: 'join', on: [] }) as AskView | null; if (sh && !sh.block) { const res = host.command({ c: 'ask', who: x.id, key: 'join', on: [] }) as { text: string }; read('answer join', res.text); stat.asked++; stat[sh.verdict]++; if (show) console.log(`###   ${x.first}: ${res.text}`); } }
        const now = myPlot(w), act = now ? (page(g, w.people[now.target]).between?.plot?.acts ?? []).find((q) => q.key !== 'off' && !q.off) : undefined;
        if (now && act && (v.pct > 40 || m % 7 === 2)) { w.player.ap = 6; const res = host.command({ c: 'plot', op: act.key, id: now.id }) as { text: string }; read(`plot ${act.key}`, res.text); if (show) console.log(`### ${act.label} -> ${res.text}`); }
      }
    }
    letters(g, bold);
    for (let d = 0; d < 31; d++) { host.step(1); if (w.pending.length || w.player.talk) letters(g, bold); }
  }
  stat.words += (w.words ?? []).length;
}
const top = (m: Map<string, number>, n = 60) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${v}`).join(', ');
console.log(`  ${stat.talks} sit-downs (${stat.well} well, ${stat.cool} civil, ${stat.badly} badly), ${stat.moves} things said; asked ${stat.asked} times: ${stat.yes} yes, ${stat.near} for a price, ${stat.no} no; ${stat.words} promises; ${stat.plots} plots; ${stat.letters} letters, ${stat.called} of them asking to see you; ${((Date.now() - t0) / 1000).toFixed(0)} s`);
console.log(`  wants: ${top(stat.wants)}\n  places: ${top(stat.places)}\n  said: ${top(stat.topics)}\n  he raised: ${top(stat.matters, 80)}\n  asked: ${top(stat.kinds, 80)}`);
say(stat.talks > 60, 'people sit down');
say(stat.stuck === 0, 'there is always something to say'); say(stat.endless === 0, 'every sit-down ends');
say(stat.missing.size === 0, 'nothing is missing', [...stat.missing].slice(0, 12).join(' | '));
say(stat.places.size >= 12, 'most places get used', `${stat.places.size}`); say(stat.wants.size >= 9, 'people want different things', `${stat.wants.size}`);
say(stat.well > stat.badly, 'more of them go well than badly'); say(stat.badly > 0, 'and some go badly');

// ---------------------------------------------------------------- C. by hand
{
  console.log('C. by hand');
  const g = life('soldier', seed + 9), { host, w, c } = g;
  for (let i = 0; i < 240; i++) { host.step(1); w.pending = []; w.player.talk = undefined; }
  const me = w.people[w.player.charId], o = w.outfits[me.outfitId!];
  me.wealth = 20000; me.standing = 60;
  // a soldier with something to be asked for: not every man has money to lend or a quarrel to leave alone
  const men = members(w, o).filter((q) => q.id !== me.id && q.rank === 'soldier' && q.houseId !== me.houseId), some = (q: Person) => (host.query({ q: 'asks', id: q.id }) as TalkMove[]).some((y) => y.key === 'loan' || y.key === 'back' || y.key === 'leave');
  const x = men.find(some) ?? men[0];
  // money and a promise move him
  const sheet = (key: string, sub?: string, on: string[] = []) => host.query({ q: 'ask', id: x.id, key, sub, on }) as AskView;
  const list = host.query({ q: 'asks', id: x.id }) as TalkMove[], a = list.find((q) => q.key === 'loan' || q.key === 'back' || q.key === 'leave');
  say(!!a, 'there is something to ask a man of your own outfit', list.map((q) => q.key).join(' '));
  if (a) { const s = a.subs?.[0]?.key, one = sheet(a.key, s), sw = one.sweets.find((q) => !q.off); if (sw) say(sheet(a.key, s, [sw.key]).total === one.total + sw.n, 'what is put on the table counts for what it says', `${one.total} and ${sw.n}`); }
  // your word: kept and broken
  x.want = { kind: 'crew', since: w.day, bad: 2 }; learnWant(w, x);
  const before = loyalty(w, x.id, me.id);
  giveWord(c, { by: me.id, to: x.id, what: 'want', want: 'crew', since: x.want.since, days: 30 });
  say(openWords(w).length > 0 && (host.query({ q: 'dossier', id: x.id }) as Dossier).between!.words.some((q) => q.mine), 'your word is on his page');
  for (let i = 0; i < 75; i++) { host.step(1); w.pending = []; w.player.talk = undefined; }
  const wd = w.words!.find((q) => q.to === x.id && q.by === me.id)!;
  say(wd.end === 'broken' && loyalty(w, x.id, me.id) < before, 'a promise not kept is broken, and he thinks less of you', `${wd.end}, ${Math.round(before)} to ${Math.round(loyalty(w, x.id, me.id))}`);
  // a seat: the more who stand with you, the better it looks
  me.rank = 'capo'; if (!me.traits.includes('made')) me.traits.push('made'); me.capo = undefined;
  const t = members(w, o).find((q) => q.rank === 'underboss');
  if (t && t.id !== me.id) {
    w.player.ap = 6;
    const d = host.query({ q: 'dossier', id: t.id }) as Dossier, v = d.actions.find((q) => q.key === 'plot_oust');
    say(!!v, 'the underboss can be put out of his seat');
    if (v) {
      read('plot', JSON.stringify(host.command({ c: 'act', key: 'plot_oust', target: t.id, opt: 'me' })));
      const s = myPlot(w)!, n0 = countVoices(w, s).for;
      for (const q of members(w, o).filter((z) => z.id !== t.id && z.id !== me.id && z.id !== o.boss && (z.rank === 'soldier' || z.rank === 'capo' || z.rank === 'consigliere')).slice(0, 6)) s.accomplices.push(q.id);
      const n1 = countVoices(w, s).for;
      say(n1 > n0, 'every man who is with you moves it', `${n0} to ${n1} voices, ${countVoices(w, s).pct} in 100`);
      w.player.ap = 6;
      const res = host.command({ c: 'plot', op: 'table', id: s.id }) as { text: string };
      read('table', res.text); if (show) console.log(res.text);
      say(!!s.done && (t.rank !== 'underboss' || hatred(w, t.id, me.id) > 10), 'and it is settled the same evening', `${t.rank}`);
    }
  }
}

// ---------------------------------------------------------------- D. what a new associate is asked for, he can do
{
  console.log('D. from the bottom');
  const tally: Record<string, { n: number; ok: number; days: number }> = {};
  let silly = 0, asked = 0;
  for (let i = 1; i <= 8; i++) {
    const g = life('soldier', seed + i * 53), { host, w } = g;
    const pass = (n: number) => { for (let k = 0; k < n; k++) { w.pending.length = 0; w.player.talk = undefined; w.player.room = undefined; host.step(1); } };
    pass(150);
    const me = w.people[w.player.charId];
    for (const x of circleOf(w, me)) {
      if (!x.want) continue;
      const r = roadTo(w, me, x);
      if (r && wouldAsk(w, me, x, x.want, true) > 0) { asked++; if (r.n < 2) silly++; }
    }
    for (const x of circleOf(w, me).filter((q) => q.want?.kind === 'match' || q.want?.kind === 'place').slice(0, 3)) {
      const q = x.want;
      if (!q) continue;
      learnWant(w, x);
      const days = roadTo(w, me, x)?.days;
      if (!days) continue;
      const t = (tally[q.kind] ??= { n: 0, ok: 0, days: 0 }), from = w.day, word = giveWord(g.c, { by: me.id, to: x.id, what: 'want', days, want: q.kind, since: q.since, who: q.who, ref: q.venue });
      const way = (key: string, sub?: string) => read(`way ${key}`, (host.command({ c: 'way', who: x.id, key, sub }) as { text: string }).text);
      t.n++;
      for (let k = 0; k < 24 && x.want === q && word.done === undefined && isAlive(x); k++) {
        const ws = waysFor(w, me, x).filter((y) => !y.block && (y.cost ?? 0) <= me.wealth), can = (key: string) => ws.find((y) => y.key === key);
        for (const y of giversOf(w, x, q)) if (y.id !== me.id) read('what it would take', towards(w, me, x, y).text);
        if (q.kind === 'match') {
          const men = can('intro')?.subs ?? [], best = Number(/(\d+) in 100/.exec(men[0]?.label ?? '')?.[1] ?? 0);
          if (can('her')) way('her'); else if (men.length && (best >= 45 || !can('look'))) way('intro', men[0].key); else if (can('look')) way('look');
        } else {
          const y = giversOf(w, x, q).map((z) => ({ z, sh: z.id === me.id ? undefined : host.query({ q: 'ask', id: z.id, key: 'for_him', sub: String(x.id) }) as AskView })).find(({ sh }) => sh && !sh.block && (sh.total >= 0 || sh.sweets.some((e) => e.key.startsWith('cash') && !e.off && sh.total + e.n >= 0)));
          if (y?.sh) read('ask for him', (host.command({ c: 'ask', who: y.z.id, key: 'for_him', sub: String(x.id), on: y.sh.total >= 0 ? [] : [y.sh.sweets.find((e) => e.key.startsWith('cash') && !e.off && y.sh!.total + e.n >= 0)!.key] }) as { text: string }).text);
          else if (can('till')) way('till'); else if (can('give')) way('give'); else if (can('buy')) way('buy'); else if (can('other')) { const subs = can('other')!.subs!; way('other', subs[k % subs.length].key); }
        }
        if (x.want === q) pass(25);
      }
      if (x.want !== q) { t.ok++; t.days += w.day - from; }
    }
  }
  say(asked > 0 && silly === 0, 'nobody asks a new associate for what he could not do', `${asked} would ask`);
  for (const [k, t] of Object.entries(tally)) say(t.ok >= t.n * 0.65, `${k === 'match' ? 'a daughter can be married' : 'a place can be had'} from the bottom, in the time given`, `${t.ok} of ${t.n}, ${Math.round(t.days / Math.max(1, t.ok))} days on average`);
}

// ---------------------------------------------------------------- E. a thing promised and done is a promise kept
{
  console.log('E. your word');
  const tally: Record<string, { n: number; ok: number; how: string[] }> = {};
  for (let i = 1; i <= 4; i++) {
    const g = life('soldier', seed + i * 71), { host, w } = g;
    const pass = (n: number) => { for (let k = 0; k < n; k++) { w.pending.length = 0; w.player.talk = undefined; w.player.room = undefined; host.step(1); } };
    pass(60);
    const me = w.people[w.player.charId], near = [...circleOf(w, me), ...(me.outfitId !== null ? members(w, w.outfits[me.outfitId]) : [])];
    for (const kind of ['learn', 'purse', 'boy_eye', 'company', 'ease']) {
      const x = near.find((y) => y.id !== me.id && isAlive(y) && !openWords(w).some((q) => q.to === y.id) && WANTS[kind].gen(w, y, me));
      if (!x) continue;
      me.wealth = Math.max(me.wealth, 3000);
      const q = (x.want = { kind, since: w.day, bad: 2, ...WANTS[kind].gen(w, x, me)! }), word = promiseWant(g.c, me, x, 300);
      if (!word) continue;
      learnWant(w, x);
      const t = (tally[kind] ??= { n: 0, ok: 0, how: [] });
      t.n++;
      for (let k = 0; k < 14 && word.done === undefined && x.want === q; k++) {
        const y = waysFor(w, me, x).filter((z) => !z.block && (z.cost ?? 0) <= me.wealth).sort((a, b) => (b.reach ?? 3) - (a.reach ?? 3))[0];
        if (y) read(`way ${kind}`, (host.command({ c: 'way', who: x.id, key: y.key, sub: y.subs?.[0]?.key }) as { text: string }).text);
        if (x.want === q && word.done === undefined) pass(20);
      }
      pass(35);
      if (word.end === 'kept') t.ok++; else t.how.push(`${kind} ${word.end ?? 'open'}`);
    }
  }
  const all = Object.values(tally), of = all.reduce((a, t) => a + t.n, 0), ok = all.reduce((a, t) => a + t.ok, 0), broke = all.flatMap((t) => t.how).filter((q) => q.endsWith('broken'));
  say(of >= 6 && broke.length === 0 && ok >= of * 0.7, 'what he said he would do, and did, is a promise kept', `${ok} of ${of}: ${Object.entries(tally).map(([k, t]) => `${k} ${t.ok}/${t.n}`).join(', ')}${broke.length ? `; ${broke.join(', ')}` : ''}`);
}

const n = report(slips);
say(n === 0, 'the text is clean');
console.log(failures ? `\ntalk: ${failures} FAILED` : '\ntalk: all well');
process.exit(failures ? 1 : 0);
