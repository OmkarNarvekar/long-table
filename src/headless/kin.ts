// Marriages between houses and the choosing of an heir. Part A sets each thing up by hand and checks it does what it says; part B
// answers every letter every way it can be answered; part C plays years as the boss, using the House page as a player would.
// All the text that comes out is linted.
// Usage: npx tsx src/headless/kin.ts [seed=4242] [years=25] [show]
import { SimHost } from '../sim/host';
import { murder } from '../sim/acts';
import { SPEC_KINDS_KIN, wouldBe } from './kinhelp';
import { enlist, familyQuarterly, startFaction } from '../sim/family';
import { fillSeat, members } from '../sim/outfits';
import { afterSuccession, namedHeir, readiness, stances } from '../sim/heirs';
import { agree, candidatesFor, hold, matchable, NO_TERMS, weigh } from '../sim/matches';
import type { KinView, MatchView } from '../sim/kinview';
import { declareWar } from '../sim/ops';
import { die } from '../sim/life';
import { makePerson } from '../sim/gen';
import { raise, resolveDecision } from '../sim/events';
import { atWar } from '../sim/ops';
import { liveUnions, mySide, myUnions, outfitHold, outfitOfHouse, theirHouse, unionBetween, unionsMonthly } from '../sim/unions';
import { getRel, isAlive, P, remember } from '../sim/world';
import { memoryLine } from '../sim/text';
import { lint, report, type Slips } from './slips';
import type { Person } from '../sim/types';

const seed = Number(process.argv[2] ?? 4242);
const years = Number(process.argv[3] ?? 25);
const show = process.argv[4] === 'show';
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const read = (where: string, s: string | undefined | void) => { if (s) { lint(slips, where, s); if (show) console.log(`      [${where}] ${s.replace(/\n/g, ' ')}`); } return s ?? ''; };

/** The player at the head of an outfit, with grown children, in a city that has been going for a while. */
function game(s = seed, sexes: ('m' | 'f')[] = ['m', 'm', 'f']) {
  const host = new SimHost();
  host.command({ c: 'new', opts: { seed: s } as never });
  const w = host.w!, c = host.c!;
  w.player.auto = true;
  for (let i = 0; i < 12; i++) host.step(60);
  w.player.auto = false; w.pending = [];
  const pl = w.people[w.player.charId], o = w.outfits[pl.outfitId!];
  const old = P(w, o.boss)!;
  if (old.id !== pl.id) { old.rank = 'capo'; o.boss = pl.id; pl.rank = 'boss'; }
  pl.capo = undefined; pl.sponsor = undefined; pl.standing = 80; pl.wealth = 60000; pl.born = w.day - 55 * 365;
  if (!pl.traits.includes('made')) pl.traits.push('made');
  pl.spouse = undefined;
  const kids: Person[] = sexes.map((sex, i) => {
    const k = makePerson(c, { sex, age: 27 - i * 2, heritage: pl.heritage, houseId: pl.houseId, last: pl.last, hood: pl.hood, tier: 'full', father: pl.sex === 'm' ? pl.id : undefined, mother: pl.sex === 'f' ? pl.id : undefined, role: 'clerk' });
    if (!pl.children.includes(k.id)) pl.children.push(k.id);
    return k;
  });
  for (const k of kids) if (k.sex === 'm') { enlist(c, o, k); k.rank = 'soldier'; k.standing = 25; if (!k.traits.includes('made')) k.traits.push('made'); }
  w.player.ap = 6;
  return { host, w, c, pl, o, kids };
}

// ---------------------------------------------------------------- A. by hand
{
  console.log('A1. a match');
  const { host, w, c, pl, o, kids } = game();
  say(kids.every((k) => matchable(w).includes(k)), 'the children can be matched');
  const cand = candidatesFor(w, kids[0], 40).find((x) => outfitOfHouse(w, x.houseId) && outfitOfHouse(w, x.houseId) !== o)!;
  say(!!cand, 'there is somebody in another outfit\'s house to match him with');
  const plain = weigh(w, kids[0], cand, NO_TERMS).score, paid = weigh(w, kids[0], cand, { cash: 4000 }).score, greedy = weigh(w, kids[0], cand, { cash: -4000 }).score;
  say(paid > plain && plain > greedy, 'money moves them', `${greedy.toFixed(0)} ${plain.toFixed(0)} ${paid.toFixed(0)}`);
  const them = outfitOfHouse(w, cand.houseId)!, house = cand.houseId;
  (them.grudges ??= {})[o.id] = 60; (o.grudges ??= {})[them.id] = 60;
  read('agree', agree(c, kids[0], cand, { cash: 500, bury: true }));
  const before = pl.wealth;
  read('hold', hold(c, w.matches![0], 8));
  const u = unionBetween(w, pl.houseId, house)!;
  say(!!u && w.matches!.length === 0 && pl.wealth === before - 500, 'the wedding makes a union and the money crosses');
  say((them.grudges[o.id] ?? 0) < 15, 'burying the quarrel cools the grudge', `${Math.round(them.grudges[o.id])}`);
  say(outfitHold(w, o.id, them.id) > 0.1, 'the two outfits are held together', outfitHold(w, o.id, them.id).toFixed(2));
  const v = host.query({ q: 'kin' }) as KinView;
  say(v.unions.some((x) => x.id === u.id), 'and the House page shows it');
  for (const x of v.unions) for (const l of x.log) read('log', l.text);
  const was = u.hold;
  const dead = members(w, them).find((x) => x.houseId === house && x.id !== cand.id && x.rank !== 'boss') ?? members(w, them).find((x) => x.rank === 'soldier')!;
  murder(c, members(w, o).find((x) => x.rank === 'soldier' && x.houseId !== pl.houseId)!, dead, { reason: 'check' });
  say(u.hold < was, 'a killing across it wears it down', `${Math.round(was)} to ${Math.round(u.hold)}`);
  u.hold = 80; u.wars = undefined; w.pending = [];
  declareWar(c, o, them, 'a check'); unionsMonthly(c);
  say(u.hold < 80 && w.pending.some((d) => d.kind === 'kin_war'), 'a war is a shock to it, and the player hears from his in-laws');

  console.log('A2. an heir');
  const [elder, younger] = kids;
  const first = readiness(w, younger);
  const c1 = members(w, o).filter((x) => x.rank === 'soldier' && x.houseId !== pl.houseId)[0]; fillSeat(c, o, 'capo', c1, true);
  read('name', host.command({ c: 'heir', key: 'name', target: younger.id }) as string);
  say(namedHeir(w) === younger, 'the younger son is named');
  say(getRel(w, elder.id, pl.id)!.mems.some((m) => m.act === 'passed_over_heir') && w.pending.some((d) => d.kind === 'heir_passed'), 'the elder is hurt, and the player hears of it');
  w.player.ap = 6;
  read('send', host.command({ c: 'heir', key: 'send', target: c1.id }) as string);
  say(w.player.heir!.with === c1.id && younger.capo === c1.id, 'he is sent to learn from a capo');
  read('round', host.command({ c: 'heir', key: 'round', target: c1.id }) as string);
  w.pending = [];
  pl.cheat = { immortal: true }; younger.cheat = { immortal: true }; c1.cheat = { immortal: true };
  for (let i = 0; i < 14; i++) { w.pending = []; host.step(31); w.pending = []; }
  say(readiness(w, younger) > first, 'he learns', `${first} to ${readiness(w, younger)}`);
  const st = stances(w, o, younger);
  for (const s of st) read('stance', `${s.who.first} is ${s.for}: ${s.why}.`);
  say(st.length > 0, 'the table has opinions', st.map((s) => s.for).join(', '));
  pl.cheat = undefined; younger.cheat = undefined;
  die(c, pl, 'illness');
  say(w.player.charId === younger.id, 'the player goes on as the one he named');
  console.log(`      the chair went to ${o.boss === younger.id ? 'the heir' : 'somebody else'}`);
  for (const d of w.pending) read(d.kind, d.text);

  // a grown heir the table knows and likes gets the chair; a stranger to it does not
  const won = (ready: boolean) => { let n = 0; for (let i = 0; i < 5; i++) { const h = game(seed + 20 + i, ['m']); h.host.command({ c: 'heir', key: 'name', target: h.kids[0].id }); if (ready) { h.kids[0].standing = 45; h.w.player.heir!.served = 14; for (const m of members(h.w, h.o)) if (m.rank !== 'soldier' && m.rank !== 'associate' && m.id !== h.kids[0].id) remember(h.w, m.id, h.kids[0].id, { kind: 'bond', act: 'brought_round', w: 40 }); } else { h.kids[0].standing = 6; h.kids[0].born = h.w.day - 22 * 365; } die(h.c, h.pl, 'illness'); if (h.o.boss === h.kids[0].id) n++; } return n; };
  const good = won(true), raw = won(false);
  say(good >= 4 && raw < good, 'a man the table has come to know is seated, and a boy mostly is not', `${good} of 5 against ${raw} of 5`);

  console.log('A3. a passed-over son');
  const g = game(seed + 1, ['m', 'm']);
  g.host.command({ c: 'heir', key: 'name', target: g.kids[1].id });
  for (const m of members(g.w, g.o)) if (m.id !== g.pl.id && m.houseId !== g.pl.houseId) remember(g.w, m.id, g.kids[0].id, { kind: 'bond', act: 'worked_together', w: 60 });
  g.w.pending = [];
  const f = startFaction(g.c, g.o, 'blood', g.kids[0]);
  familyQuarterly(g.c); familyQuarterly(g.c);
  say(f.members.length > 3, 'his friends gather', `${f.members.length} men`);
  const d = g.w.pending.find((x) => x.kind === 'faction_demand');
  say(!!d && f.demand === 'name_heir', 'and they ask for him to be named');
  if (d) { read('demand', d.text); read('answer', resolveDecision(g.c, d.id, 'concede')); say(namedHeir(g.w)?.id === g.kids[0].id, 'giving way names him'); }
  void afterSuccession;
}

// ---------------------------------------------------------------- B. every letter, every answer
console.log('B. every letter, answered every way');
{
  let n = 0;
  for (const kind of SPEC_KINDS_KIN) {
    for (let v = 0; v < 6; v++) {
      let keys: string[] = ['?'];
      for (let i = 0; i < keys.length; i++) {
        const g = game(seed + v, v % 2 ? ['f', 'm', 'm'] : ['m', 'f', 'm']);
        const ctx = wouldBe(kind, g, v);
        if (!ctx) { keys = []; break; }
        g.w.pending = [];
        raise(g.c, kind, ctx, true);
        const d = g.w.pending.find((x) => x.kind === kind);
        if (!d) { say(false, `${kind} was raised`); keys = []; break; }
        if (keys[0] === '?') { keys = d.options.map((o) => o.key); read(`${kind} title`, d.title); read(kind, d.text); for (const o of d.options) { read(`${kind} option`, o.label); read(`${kind} hint`, o.hint); } }
        read(`${kind}/${keys[i]}`, resolveDecision(g.c, d.id, keys[i])); n++;
      }
    }
  }
  say(n > 80, 'letters answered', String(n));
}

// ---------------------------------------------------------------- C. years of it
console.log(`C. ${years} years as the boss`);
{
  const g = game(seed + 2, ['m', 'm', 'f']);
  const { host, w, c } = g;
  const seen: Record<string, number> = {}, tally = { asked: 0, agreed: 0, kin: 0 };
  let mark = 0;
  for (let m = 0; m < years * 12 && !w.ended; m++) {
    const pl = w.people[w.player.charId];
    for (let k = 0; k < 6; k++) {
      host.step(5);
      for (const d of w.pending.slice()) {
        if (/^(match_|kin_|heir_)/.test(d.kind) || d.kind === 'succession') { seen[d.kind] = (seen[d.kind] ?? 0) + 1; read(d.kind, d.title); read(d.kind, d.text); }
        const open = d.options.filter((x) => !x.off);
        const key = open[(m + k) % open.length]?.key ?? d.options[0].key;
        read(d.kind, host.command({ c: 'decide', id: d.id, key: d.kind === 'succession' ? 'ok' : key }) as string);
      }
    }
    if (!isAlive(pl) || w.player.auto) { w.player.auto = false; continue; }
    if (pl.wealth < 5000) pl.wealth += 5000;
    w.player.ap = 6;
    const v = host.query({ q: 'kin' }) as KinView;
    for (const u of v.unions) for (const l of u.log) read('log', l.text);
    for (const t of v.heir.table) read('stance', `${t.ref.first}: ${t.why}.`);
    if (!v.heir.named && v.heir.open.length) read('name', host.command({ c: 'heir', key: 'name', target: v.heir.open[m % v.heir.open.length].ref.id }) as string);
    else if (v.heir.named && !v.heir.learning && !v.heir.teachBar && v.heir.teachers.length) read('send', host.command({ c: 'heir', key: 'send', target: v.heir.teachers[0].ref.id }) as string);
    const kid = v.matchable[m % Math.max(1, v.matchable.length)];
    if (kid && m % 3 === 0) {
      const mv = host.query({ q: 'match', mine: kid.ref.id, terms: { cash: (m % 5) * 200, pact: m % 2 === 0 } }) as MatchView | null;
      if (mv?.other && !mv.bar) { for (const x of mv.notes) read('note', `${x.text}.`); for (const x of mv.others) read('candidate', `${x.ref.first}, ${x.line}.`); w.player.ap = 6; const had = w.matches?.length ?? 0; tally.asked++; read('ask', host.command({ c: 'match', mine: kid.ref.id, other: mv.other.id, terms: { cash: (m % 5) * 200, pact: m % 2 === 0 } }) as string); if ((w.matches?.length ?? 0) > had) tally.agreed++; }
    }
    for (const u of v.unions) for (const a of u.asks) { read('ask hint', a.hint); read('ask reason', a.reason); if (a.enabled && m % 4 === 0) { read(`kin ${a.key}`, host.command({ c: 'kin', key: a.key, target: u.id }) as string); tally.kin++; break; } }
    for (const e of w.chronicle.slice(mark)) if (['match', 'marriage_end', 'kin_blood', 'heir', 'wedding', 'faction', 'war_end'].includes(e.kind)) read(`paper ${e.kind}`, e.text);
    mark = w.chronicle.length;
  }
  for (const k in w.rels) { const [a, b] = k.split('>').map(Number); for (const mm of w.rels[k].mems) if (/kin_|match|heir|married_off|brought_|promised_crew|set_up|told_why|learned_from/.test(mm.act) && w.people[a] && w.people[b]) read('memory', memoryLine(w, w.people[a], mm, a === w.player.charId)); }
  say(tally.agreed > 0, 'matches were asked for and some were made', `${tally.asked} asked, ${tally.agreed} agreed at once, ${tally.kin} things asked of in-laws`);
  console.log('      letters:', Object.entries(seen).map(([k, x]) => `${k} ${x}`).join(', '));
  const all = liveUnions(w);
  console.log(`      ${all.length} unions in the city, ${all.filter((u) => mySide(w, u)).length} the player's; mean hold ${Math.round(all.reduce((s, u) => s + u.hold, 0) / Math.max(1, all.length))}`);
  void theirHouse; void myUnions; void atWar;
}

failures += report(slips) ? 1 : 0;
console.log(failures ? `${failures} failed` : 'all good');
process.exit(failures ? 1 : 0);
