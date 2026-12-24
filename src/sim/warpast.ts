// Past wars, as a man in New Harrow could tell them afterwards: what it was over, who died on each side and who is said to have
// done it, who made his name, how it stopped, and what came of it. Written from the war's own book (warbook.ts), the ledger of the
// dead and the clippings. Nothing here is guessed: where an old war left no record, the page says so (`gaps`).
import { fmtMonth, yearOf, YEAR } from './calendar';
import type { ChronicleEntry, Killing, Person, Rank, War, World } from './types';
import type { PersonRef } from './viewtypes';
import { isAlive } from './world';
import { entryVisible, ref, sources } from './view';
import { Cap, He, he, him, his, nm, numberWord } from './text';
import { sceneLabel, warKillings } from './deaths';
import { isTop } from './warbook';

/** A sentence, and the people in it, so that the page can make their names into links. */
export interface WarLine { text: string; who: PersonRef[]; date?: string }
export interface PastWarRow { id: number; name: string; a: string; b: string; years: string; months: number; dead: number; leaders: number; ours: boolean; cause: string; result: string }
export interface PastWarsView { outfit?: string; rows: PastWarRow[] }
export interface PastDead { ref: PersonRef; rank: string; top: boolean; date: string; how: string; by?: WarLine }
export interface PastSide {
  name: string; now?: string; ours: boolean; won: boolean; dead: number; leaders: number;
  men?: [number, number]; places?: [number, number]; cash?: [number, number];
  fallen: PastDead[]; unnamed: number;
}
export interface PastWarView {
  id: number; name: string; when: string; length: string; ours: boolean;
  sides: [PastSide, PastSide];
  cause: WarLine[]; opening?: string;
  end: WarLine[]; closing?: string;
  players: { ref: PersonRef; side: string; what: WarLine }[];
  seats: WarLine[]; feuds: WarLine[]; ground: WarLine[]; after: WarLine[];
  diary: WarLine[];
  gaps: string[];
}

const RANK: Record<string, string> = { boss: 'boss', underboss: 'underboss', consigliere: 'consigliere', capo: 'capo', soldier: 'soldier', associate: 'associate', none: 'nobody in particular' };
const WEIGHT: Record<string, number> = { boss: 7, underboss: 4.5, consigliere: 4.5, capo: 3.5, soldier: 1, associate: 0.7, none: 0.4 };
const ORDER = ['', '', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
/** "the underboss", because there is one; "a capo", because there are several. */
const office = (r: Rank) => (r === 'boss' || r === 'underboss' || r === 'consigliere' ? `the ${RANK[r]}` : `${r === 'associate' ? 'an' : 'a'} ${RANK[r]}`);
const plural = (n: number, one: string, many = `${one}s`) => `${n <= 12 ? numberWord(n) : n} ${n === 1 ? one : many}`;
const list = (xs: string[]) => (xs.length < 2 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const span = (from: number, to: number) => { const a = yearOf(from), b = yearOf(to); return a === b ? `${a}` : `${a} to ${b}`; };
const monthsOf = (war: War) => Math.max(1, Math.round(((war.ended ?? war.started) - war.started) / 30.44));
const lengthOf = (m: number) => (m < 12 ? plural(m, 'month') : m % 12 === 0 ? plural(m / 12, 'year') : `${plural(Math.floor(m / 12), 'year')} and ${plural(m % 12, 'month')}`);

// ---------------------------------------------------------------- what can be found out about it

function openingOf(w: World, war: War): ChronicleEntry | undefined {
  return w.chronicle.find((e) => e.kind === 'war' && e.day === war.started && !!e.head?.endsWith(' at war') && e.text.includes(`at war over ${war.cause}`));
}
function closingOf(w: World, war: War): ChronicleEntry | undefined {
  return w.chronicle.find((e) => e.day === war.ended && (e.kind === 'sitdown' ? !!war.terms && e.text.includes(war.terms) : e.kind === 'outfit_end' && [war.a, war.b].some((id) => { const n = w.outfits[id]?.name; return !!n && `${e.head ?? ''} ${e.text}`.includes(n); })));
}

/** What the two sides were called when it began. An outfit takes a new name with a new boss, so today's name can be wrong. */
function namesOf(w: World, war: War, opening?: ChronicleEntry): { a: string; b: string } {
  if (war.book?.names) return war.book.names;
  const m = opening?.head?.match(/^(.+?) and (.+) at war$/);
  if (m) return { a: m[1].replace(/^The /, 'the '), b: m[2] };
  return { a: w.outfits[war.a]?.name ?? 'one side', b: w.outfits[war.b]?.name ?? 'the other' };
}

/** "The Rookery War" in the middle of a sentence. */
const inText = (s: string | undefined) => (s ?? 'an older war').replace(/^The /, 'the ');
const bare = (s: string) => s.replace(/^the /i, '');
/** What the street calls it. */
function baseName(w: World, war: War): string {
  const y = yearOf(war.started);
  if (war.cause === 'the split') return `The Split of ${y}`;
  const over = w.hoods.find((h) => h.name === war.cause);
  if (over) return `The ${bare(over.name)} War`;
  if (war.losses.a + war.losses.b === 0) return `The Quiet War of ${y}`;
  if (monthsOf(war) <= 3) return `The Short War of ${y}`;
  const at = war.fronts?.[0] ? w.hoods[war.fronts[0].hood]?.name : undefined;
  return at ? `The ${bare(at)} War` : `The War of ${y}`;
}
/** Names for all the finished wars at once, so that the second one over the same ground is called the second. */
export function warNames(w: World): Map<number, string> {
  const seen = new Map<string, number>(), out = new Map<number, string>();
  for (const war of w.wars.filter((x) => x.ended !== undefined).sort((x, y) => x.ended! - y.ended! || x.id - y.id)) {
    const base = baseName(w, war), n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    out.set(war.id, n === 1 ? base : ORDER[n] ? base.replace(/^The /, `The ${ORDER[n]} `) : `${base}, ${yearOf(war.started)}`);
  }
  return out;
}

/** The side that was the player's: the one he fought on, or failing that the one he sits with today. */
const mySide = (w: World, war: War): number | undefined => {
  const oid = w.people[w.player.charId]?.outfitId;
  return war.book?.yours ? war[war.book.yours] : oid === war.a || oid === war.b ? oid ?? undefined : undefined;
};

const survivor = (w: World, war: War): number | undefined => {
  if (war.winner !== undefined) return war.winner;
  const goneBy = (id: number) => { const d = w.outfits[id]?.dissolved; return !w.outfits[id] || (d !== undefined && d <= (war.ended ?? 0)); };
  const a = goneBy(war.a), b = goneBy(war.b);
  return a === b ? undefined : a ? war.b : war.a;
};
const settled = (war: War) => war.terms !== undefined && !['absorbed', 'there was nobody left to fight', 'one side was gone'].includes(war.terms);

function resultLine(w: World, war: War, n: { a: string; b: string }): string {
  const win = survivor(w, war), W = win === war.a ? n.a : win === war.b ? n.b : undefined, L = win === war.a ? n.b : n.a;
  if (settled(war)) return W ? `Settled at a table. ${Cap(W)} got the better of it.` : 'Settled at a table.';
  if (!W) return 'It stopped. Neither side was left to say who had won.';
  return war.terms === 'absorbed' ? `${Cap(L)} was taken in by somebody else before it was over.` : `${Cap(L)} came apart, and ${W} was the one left.`;
}

/** Who killed him, as far as you could know. Your own people's work you know; the rest is what the street says, right or wrong. */
function killerOf(w: World, k: Killing): { p: Person; sure: boolean } | undefined {
  if (k.killer === undefined) return undefined;
  const truth = w.people[k.killer], pl = w.people[w.player.charId];
  if (!truth) return undefined;
  const known = { p: truth, sure: true };
  if (!w.player.fog || k.kind !== 'murder' || k.scene === 'defence') return known;
  if (pl && (truth.id === pl.id || truth.houseId === pl.houseId || k.accomplices?.includes(pl.id) || (k.killerOutfit !== null && k.killerOutfit === pl.outfitId))) return known;
  const deed = w.deeds.find((d) => d.act === 'murder' && d.target === k.victim);
  if (deed?.public) return known;
  const mine = deed && pl ? deed.known[pl.id] : undefined;
  const said = mine ?? k.said ?? w.chronicle.find((e) => e.kind === 'murder' && e.day === k.day && e.people[0] === k.victim)?.people[2];
  const p = said !== undefined ? w.people[said] : undefined;
  return p ? { p, sure: false } : undefined;
}

// ---------------------------------------------------------------- the list

export function pastWarsView(w: World): PastWarsView {
  const o = w.outfits[w.people[w.player.charId]?.outfitId ?? -1];
  const names = warNames(w);
  const openings = new Map<number, ChronicleEntry[]>();
  for (const e of w.chronicle) if (e.kind === 'war' && e.head?.endsWith(' at war')) openings.set(e.day, [...(openings.get(e.day) ?? []), e]);
  const rows = w.wars.filter((x) => x.ended !== undefined).sort((x, y) => y.ended! - x.ended! || y.id - x.id).map((war) => {
    const n = namesOf(w, war, openings.get(war.started)?.find((e) => e.text.includes(`at war over ${war.cause}`)));
    return {
      id: war.id, name: names.get(war.id)!, a: n.a, b: n.b, years: span(war.started, war.ended!), months: monthsOf(war), dead: war.losses.a + war.losses.b,
      leaders: war.leaders.a + war.leaders.b, ours: mySide(w, war) !== undefined, cause: war.cause, result: resultLine(w, war, n),
    };
  });
  return { outfit: o?.name, rows };
}

// ---------------------------------------------------------------- one war

export function pastWarView(w: World, id: number): PastWarView | undefined {
  const war = w.wars.find((x) => x.id === id);
  if (!war || war.ended === undefined) return undefined;
  const end = war.ended, book = war.book, src = sources(w);
  const names = warNames(w), opening = openingOf(w, war), closing = closingOf(w, war), n = namesOf(w, war, opening);
  const mine = mySide(w, war);
  const called = (oid: number) => (oid === war.a ? n.a : oid === war.b ? n.b : w.outfits[oid]?.name ?? 'somebody else');
  const line = (text: string, people: (Person | undefined)[] = [], day?: number): WarLine => ({
    text, who: [...new Set(people.filter((p): p is Person => !!p))].map((p) => ref(w, p, src)), ...(day !== undefined ? { date: fmtMonth(day) } : {}),
  });

  // the dead, each with the entry in the ledger if there is one
  const ks = new Map<number, Killing>();
  for (const k of warKillings(w, war)) ks.set(k.victim, k);
  const deadIds = [...new Set([...(war.dead ?? []), ...ks.keys()])].filter((x) => w.people[x]);
  const deaths = deadIds.map((x) => {
    const p = w.people[x], k = ks.get(x), rank: Rank = k?.rank ?? p.rank, oid = k?.victimOutfit ?? p.outfitId;
    return { p, k, rank, side: oid === war.a ? 'a' as const : oid === war.b ? 'b' as const : undefined, day: k?.day ?? p.died ?? end, by: k ? killerOf(w, k) : undefined };
  }).sort((x, y) => x.day - y.day);

  const sideView = (s: 'a' | 'b'): PastSide => {
    const oid = war[s], o = w.outfits[oid], name = n[s], mineDead = deaths.filter((d) => d.side === s);
    const pair = (f: 'men' | 'places' | 'cash'): [number, number] | undefined => (book?.open && book.close ? [book.open[s][f], book.close[s][f]] : undefined);
    const now = !o || (o.dissolved !== undefined) ? (o ? `gone since ${yearOf(o.dissolved!)}` : undefined) : o.name !== name ? `now ${o.name}` : undefined;
    return {
      name, now, ours: oid === mine, won: survivor(w, war) === oid, dead: war.losses[s], leaders: war.leaders[s], men: pair('men'), places: pair('places'),
      cash: oid === mine ? pair('cash') : undefined,   // nobody shows the other side his books
      unnamed: Math.max(0, war.losses[s] - mineDead.length),
      fallen: mineDead.map((d) => ({
        ref: ref(w, d.p, src), rank: RANK[d.rank], top: isTop(d.rank), date: fmtMonth(d.day), how: `${d.k ? sceneLabel(w, d.k) : 'killed in it'}${d.day > end ? ', after the peace' : ''}`,
        by: d.by ? line(d.by.sure ? `By ${nm(d.by.p)}.` : `The street says ${nm(d.by.p)}.`, [d.by.p]) : d.k?.killer !== undefined ? line('Nobody has said who.') : undefined,
      })),
    };
  };
  const sides: [PastSide, PastSide] = war.b === mine ? [sideView('b'), sideView('a')] : [sideView('a'), sideView('b')];

  // ---- what it was over
  const cause: WarLine[] = [];
  const child = w.outfits[war.b], parent = w.outfits[war.a];
  const hood = w.hoods.find((h) => h.name === war.cause);
  if (war.cause === 'the split' && child?.parent === parent?.id) {
    const walked = w.chronicle.find((e) => e.kind === 'split' && e.day === war.started && e.text.includes(bare(n.a)));
    const who = walked ? w.people[walked.people[0]] : book?.open?.b.boss !== undefined ? w.people[book.open.b.boss] : undefined;
    const over = walked?.text.match(/ over (.+?), and took /)?.[1];
    cause.push(line(`${who ? nm(who) : 'One of their own'} walked out of ${n.a}${over ? ` over ${over}` : ''} and set up as ${n.b}. ${Cap(n.a)} went after ${who ? him(who) : 'them'} the same month.`, [who]));
  } else if (hood) cause.push(line(`Both of them wanted ${hood.name}. ${Cap(n.a)} moved first.`));
  else if (war.cause === 'your word') cause.push(line(`The word was given at the table of ${n.a}. That was all it took.`));
  else cause.push(line(`It was over ${war.cause}. ${Cap(n.a)} moved first.`, opening?.people.map((x) => w.people[x])));
  const between = (from: number, to: number) => (w.killings ?? []).filter((k) => k.day >= from && k.day < to && k.war !== war.id && ((k.victimOutfit === war.a && k.killerOutfit === war.b) || (k.victimOutfit === war.b && k.killerOutfit === war.a)));
  for (const [i, k] of between(war.started - 3 * YEAR, war.started).filter((x) => x.war === undefined).slice(-3).entries()) {
    const v = w.people[k.victim], by = killerOf(w, k);
    cause.push(line(`${i ? 'Then' : 'Before it,'} ${nm(v)} of ${called(k.victimOutfit!)} was killed.${by ? (by.sure ? ` ${nm(by.p)} did it.` : ` The street put it on ${nm(by.p)}.`) : ''}`, [v, by?.p], k.day));
  }
  const same = w.wars.filter((x) => x !== war && ((x.a === war.a && x.b === war.b) || (x.a === war.b && x.b === war.a))).sort((x, y) => x.started - y.started);
  const last = same.filter((x) => x.ended !== undefined && x.ended <= war.started).pop();
  if (last) cause.push(line(`They'd fought before, in ${inText(names.get(last.id))}. ${last.truce !== undefined && last.truce > war.started ? `The peace from that one was supposed to run to ${yearOf(last.truce)}.` : 'That peace had run out.'}`, [], last.ended));
  const paired = (f: { a: number; b: number }, x: number, y: number) => (f.a === x && f.b === y) || (f.a === y && f.b === x);
  const heads = (opening?.people ?? [book?.open?.a.boss, book?.open?.b.boss]).map((x) => (x !== undefined ? w.people[x] : undefined)).filter((p): p is Person => !!p);
  const old = heads.length === 2 ? w.feuds.find((f) => paired(f, heads[0].houseId, heads[1].houseId) && f.started < war.started && (f.ended === undefined || f.ended > war.started)) : undefined;
  if (old) cause.push(line(`The two bosses' families already had blood between them, from ${old.cause}.`, [], old.started));

  // ---- the men who made it what it was
  interface Part { p: Person; score: number; kills: typeof deaths; sure: boolean; took: number; ran?: string }
  const parts = new Map<number, Part>();
  const part = (p: Person) => { let x = parts.get(p.id); if (!x) parts.set(p.id, x = { p, score: 0, kills: [], sure: false, took: 0 }); return x; };
  for (const d of deaths) if (d.by) { const x = part(d.by.p); x.kills.push(d); x.score += WEIGHT[d.rank] ?? 0.5; x.sure ||= d.by.sure; }
  for (const x of book?.places ?? []) if (x.how === 'taken' && x.by !== undefined && w.people[x.by]) { const y = part(w.people[x.by]); y.took++; y.score += 0.8; }
  for (const h of heads) { const side = h.outfitId === war.a ? n.a : h.outfitId === war.b ? n.b : undefined; if (side) { const x = part(h); x.ran = side; x.score += 3; } }
  const sideOfMan = (p: Person): string => {
    const k = ks.get(p.id) ?? [...ks.values()].find((x) => x.killer === p.id);
    const oid = k ? (k.victim === p.id ? k.victimOutfit : k.killerOutfit) : p.outfitId;
    return oid === war.a || oid === war.b ? called(oid) : '';
  };
  const players = [...parts.values()].filter((x) => x.score >= 1.5 || (x.p.id === w.player.charId && x.score > 0)).sort((x, y) => y.score - x.score).slice(0, 8).map((x) => {
    const says: string[] = [], people: Person[] = [x.p];
    if (x.ran) says.push(`Was boss of ${x.ran} when it began.`);
    if (x.kills.length) {
      const top = x.kills.filter((d) => isTop(d.rank)), rest = x.kills.length - top.length;
      people.push(...top.map((d) => d.p));
      const named = top.map((d) => `${nm(d.p)}, ${office(d.rank)}${d.side ? ` of ${n[d.side]}` : ''}`);
      if (rest || !named.length) named.push(named.length ? plural(rest, 'other man', 'other men') : plural(rest, 'man', 'men'));
      const what = named.length === 1 ? named[0] : `${named.slice(0, -1).join('; ')}; and ${named[named.length - 1]}`;
      says.push(x.sure ? `Killed ${what}.` : `The street says ${he(x.p)} killed ${what}.`);
    }
    if (x.took) says.push(`Took ${plural(x.took, 'place')} off them.`);
    const seat = book?.chairs.find((ch) => ch.next === x.p.id);
    if (seat) says.push(`Came out of it ${seat.rank === 'boss' || seat.rank === 'underboss' || seat.rank === 'consigliere' ? 'as ' : 'a '}${RANK[seat.rank]}.`);
    if (deadIds.includes(x.p.id)) says.push(`${He(x.p)} didn't live to see the end of it.`);
    return { ref: ref(w, x.p, src), side: x.ran ?? sideOfMan(x.p), what: line(says.join(' '), people) };
  });
  const crews = new Map<number, number>();
  for (const k of ks.values()) { if (k.crew === undefined) continue; const by = killerOf(w, k); if (by && by.p.id === k.killer) crews.set(k.crew, (crews.get(k.crew) ?? 0) + 1); }
  for (const [cid, num] of [...crews].sort((x, y) => y[1] - x[1]).slice(0, 2)) {
    const boss = w.people[cid];
    if (!boss || num < 2 || parts.get(cid)?.kills.length === num) continue;
    const name = [...ks.values()].filter((k) => k.crew === cid && k.crewName).pop()?.crewName;
    players.push({ ref: ref(w, boss, src), side: called([...ks.values()].find((k) => k.crew === cid)?.killerOutfit ?? -1), what: line(`${name ? `${Cap(name)}, ${his(boss)} crew,` : `${Cap(his(boss))} crew`} did ${plural(num, 'killing')} of it between them.`, [boss]) });
  }

  // ---- how it stopped
  const over: WarLine[] = [line(resultLine(w, war, n))];
  if (settled(war) && !closing) over.push(line(`The terms: ${war.terms}.`));

  // ---- the seats it emptied
  const seats: WarLine[] = [];
  for (const d of deaths) {
    if (!isTop(d.rank) || !d.side) continue;
    const ch = book?.chairs.find((x) => x.dead === d.p.id);
    const crowned = d.rank === 'boss' && !ch?.next ? w.chronicle.find((e) => e.kind === 'succession' && e.people[1] === d.p.id) : undefined;
    const next = ch?.next !== undefined ? w.people[ch.next] : crowned ? w.people[crowned.people[0]] : undefined;
    const on = ch?.on ?? crowned?.day;
    const lead = `${nm(d.p)} was ${office(d.rank)} of ${n[d.side]}.`;
    if (next) seats.push(line(`${lead} ${nm(next)}${ch?.was && ch.was !== 'none' ? `, ${office(ch.was)} until then,` : ''} ${d.rank === 'capo' ? 'was made capo after' : 'took over from'} ${him(d.p)}.`, [d.p, next], on));
    else if (ch) seats.push(line(`${lead} ${w.day - ch.day > 3 * YEAR || w.outfits[war[d.side]]?.dissolved !== undefined ? `Nobody was given ${his(d.p)} place.` : `${Cap(his(d.p))} place is still empty.`}`, [d.p]));
    else seats.push(line(`${lead} Who came after ${him(d.p)} wasn't written down.`, [d.p]));
  }

  // ---- the feuds and the oaths
  const feuds: WarLine[] = [];
  const pairs = deaths.flatMap((d) => [d.k?.killer, d.k?.said].filter((x): x is number => x !== undefined).map((x) => ({ v: d.p, h: w.people[x]?.houseId })));
  for (const f of w.feuds) {
    if (f.started > end || (f.ended !== undefined && f.ended < war.started) || !pairs.some((x) => x.h !== undefined && x.h !== x.v.houseId && paired(f, x.v.houseId, x.h))) continue;
    const A = w.houses[f.a]?.name, B = w.houses[f.b]?.name, total = f.deaths.a + f.deaths.b;
    if (!A || !B) continue;
    const how: Record<string, string> = { sitdown: 'It was settled at a table', marriage: 'A wedding ended it', extinction: 'It ended when one of the families did', forgiveness: 'Somebody forgave it on a deathbed', faded: 'It wore out' };
    const fate = f.ended !== undefined ? `${how[f.endReason ?? 'faded']} in ${yearOf(f.ended)}, with ${total ? `${plural(total, 'man', 'people')} dead` : 'nobody dead'}.`.replace('one man dead', 'one dead') : `It's still going${total ? `, ${numberWord(total)} dead so far` : ''}.`;
    feuds.push(line(f.started >= war.started ? `The war left blood between the ${A} family and the ${B} family, over ${f.cause}. ${fate}` : `The ${A} family and the ${B} family had an old feud, and the war fed it. ${fate}`, [], f.started >= war.started ? f.started : undefined));
  }
  const mourned = (p: Person, t: Person) => deaths.some((d) => d.p.houseId === p.houseId && (d.k?.killer === t.id || d.k?.said === t.id));
  for (const e of w.chronicle) {
    if (e.kind !== 'nemesis' || e.day < war.started || e.day > end + 5 * YEAR || !entryVisible(w, e)) continue;
    const p = w.people[e.people[0]], t = w.people[e.people[1]];
    if (!p || !t || !mourned(p, t)) continue;
    const fate = t.died === undefined ? (isAlive(p) && p.vendetta?.target === t.id ? `${He(p)} hasn't let it go.` : `${nm(t)} is still walking around.`) : t.killer === p.id ? `${He(p)} got ${him(t)} in ${yearOf(t.died)}.` : `${nm(t)} died in ${yearOf(t.died)}, and not by ${his(p)} hand.`;
    feuds.push(line(`${nm(p)} swore ${nm(t)} would answer for what was done in it. ${fate}`, [p, t], e.day));
  }

  // ---- the ground
  const ground: WarLine[] = [];
  for (const f of [...(war.fronts ?? [])].sort((x, y) => (x.ended ?? 0) - (y.ended ?? 0))) if (f.won !== undefined) ground.push(line(`${w.hoods[f.hood]?.name ?? 'The neighbourhood'} went to ${called(f.won)}.`, [], f.ended));
  const where = (h: number) => w.hoods[h]?.name ?? 'the neighbourhood';
  const moved = (xs: NonNullable<typeof book>['places']) => list(xs.slice(0, 4).map((x) => `${x.name} in ${where(x.hood)}`).concat(xs.length > 4 ? [`${plural(xs.length - 4, 'more', 'more')}`] : []));
  for (const s of ['a', 'b'] as const) {
    const took = (book?.places ?? []).filter((x) => x.to === war[s] && x.how === 'taken'), given = (book?.places ?? []).filter((x) => x.to === war[s] && x.how === 'terms');
    if (took.length) ground.push(line(`${Cap(n[s])} took ${moved(took)} by force.`));
    if (given.length) ground.push(line(`${Cap(n[s])} got ${moved(given)} at the table.`));
  }
  const others = new Map<number, NonNullable<typeof book>['places']>();
  for (const x of book?.places ?? []) if (x.how === 'third') others.set(x.to, [...(others.get(x.to) ?? []), x]);
  for (const [oid, xs] of others) {
    const during = xs.filter((x) => x.day <= end), later = xs.filter((x) => x.day > end), N = Cap(w.outfits[oid]?.name ?? 'somebody else');
    if (during.length) ground.push(line(`${N} helped themselves while the two of them were busy: ${moved(during)}.`));
    if (later.length) ground.push(line(`${N} picked up ${moved(later)} after it was over.`, [], later[0].day));
  }

  // ---- and what came later
  const later: { day: number; l: WarLine }[] = [];
  const add = (day: number, text: string, people: (Person | undefined)[] = []) => later.push({ day, l: line(text, people, day) });
  for (const s of ['a', 'b'] as const) {
    const o = w.outfits[war[s]];
    if (!o) continue;
    for (const x of Object.values(w.outfits)) if (x.parent === o.id && x.id !== war.a && x.id !== war.b && x.founded > war.started && x.founded <= end + 3 * YEAR) {
      const left = w.chronicle.find((e) => e.kind === 'split' && e.day === x.founded), who = left ? w.people[left.people[0]] : undefined;
      add(x.founded, `${who ? nm(who) : 'Some of the men'} walked out of ${n[s]} and set up as ${left?.text.match(/calling themselves (.+?) now\./)?.[1] ?? x.name}.`, [who]);
    }
    const fell = w.chronicle.find((e) => e.kind === 'succession' && e.day > end && e.day <= end + 2 * YEAR && w.people[e.people[0]]?.outfitId === o.id && !deadIds.includes(e.people[1]));
    if (fell) { const p = w.people[fell.people[0]]; add(fell.day, `${Cap(n[s])} had a new boss before two years were out: ${nm(p)}.`, [p]); }
    if (o.dissolved !== undefined && o.dissolved > end && o.dissolved <= end + 5 * YEAR) add(o.dissolved, `${Cap(n[s])} didn't last. It was finished inside ${plural(Math.max(1, Math.ceil((o.dissolved - end) / YEAR)), 'year')}.`);
  }
  for (const k of between(end + 1, end + 5 * YEAR).filter((x) => x.war === undefined).slice(0, 3)) {
    const v = w.people[k.victim], by = killerOf(w, k);
    add(k.day, `Peace or no peace, ${nm(v)} of ${called(k.victimOutfit!)} was killed.${by ? (by.sure ? ` ${nm(by.p)} did it.` : ` The street says ${nm(by.p)}.`) : ''}`, [v, by?.p]);
  }
  const again = same.find((x) => x.started >= end);
  if (again) add(again.started, `The two of them went back to war${again.ended !== undefined ? `. That one is called ${inText(names.get(again.id))}` : ', and that one is still being fought'}.`);
  else if (w.day - end > 5 * YEAR && [war.a, war.b].every((x) => w.outfits[x] && w.outfits[x].dissolved === undefined)) later.push({ day: w.day + 1, l: line(`They haven't fought each other since. That's ${plural(Math.floor((w.day - end) / YEAR), 'year')}.`) });
  const after = later.sort((x, y) => x.day - y.day).map((x) => x.l);

  // ---- what nobody wrote down
  const gaps: string[] = [];
  if (!book) gaps.push('This war was over before the game kept a full record. How many men and places each side had, which places changed hands and who took the seats of the dead were not written down, except where an old clipping says so.');
  else if (book.late !== undefined) gaps.push(`The full record of this war starts in ${fmtMonth(book.late)}, when it was already being fought. Seats and places that changed hands before that are missing, and so is what each side had at the start.`);
  const unnamed = sides[0].unnamed + sides[1].unnamed;
  if (unnamed) gaps.push(`${Cap(plural(unnamed, 'of the dead was', 'of the dead were'))} counted at the time, but no name was kept.`);
  if ((war.diary?.length ?? 0) >= 30) gaps.push('The month by month account only goes back over the last thirty things that happened in it.');

  return {
    id: war.id, name: names.get(war.id)!, when: `${fmtMonth(war.started)} to ${fmtMonth(end)}`, length: lengthOf(monthsOf(war)), ours: mine !== undefined,
    sides, cause, opening: opening?.text, end: over, closing: closing?.text, players, seats, feuds, ground, after,
    diary: (war.diary ?? []).map((d) => line(d.text, [], d.day)), gaps,
  };
}
