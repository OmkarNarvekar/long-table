// The last chapter, and the Chronicle bound as a book. Both are written from the world as it stands: the same pages say
// how the century closes, how it closed early, or (read at any time) how it would read today. Nothing here changes an
// outcome, and the same world always reads the same.
import { dateOf, fmtDate, fmtMonth, MONTHS, yearOf, ageAt, YEAR } from './calendar';
import { ERAS, stanceOf } from './data/eras';
import { HERITAGE_LABEL } from './data/names';
import { ROLES } from './data/places';
import { PRISONS } from './data/seats';
import { Rng, seedRng } from './rng';
import { gran, sunday } from './flavor';
import { mainStreet } from './flavor';
import type { ChronicleEntry, Outfit, Person, Seat, World } from './types';
import type { ChronicleView } from './viewtypes';
import { age, isAlive, P } from './world';
import { an, Cap, he, He, him, his, hoodName, nm, numberWord, obituary, roleLabel } from './text';
import { entryVisible } from './view';
import { houseMembers } from './world';

// ---------------------------------------------------------------- what the page is made of

export interface LineRow { id: number; name: string; years: string; chair: string; role: string; fate: string; alive: boolean }
export interface FeudRow { other: string; years: string; dead: number; how: string; open: boolean }
export interface CityRow { name: string; heritage: string; places: number; hoods: number; since: number; mine: boolean; once: boolean }
export interface Verdict { key: 'table' | 'crew' | 'soldier' | 'inside' | 'quiet' | 'scattered' | 'extinct' | 'begun'; label: string; line: string }

export interface EpilogueView {
  mode: 'century' | 'house' | 'sofar';
  house: string; heritage: string; motto?: string;
  when: string;                 // "the first of January, 2020"
  span: string;                 // "1920 to 2019"
  verdict: Verdict;
  prose: string[];
  line: LineRow[];
  figures: { label: string; value: string; note?: string }[];
  feuds: FeudRow[];
  city: { year: number; standing: CityRow[]; fallen: number; total: number };
  clipping: { date: string; paper: string; head: string; text: string };
}

export interface MemoriamRow { id: number; name: string; years: string; age: number; what: string; how: string; mine: boolean }
export interface BookChapter { n: number; key: string; name: string; years: string; head: string; opening: string; stance?: string; entries: ChronicleView[]; left: number }
export interface BookView {
  house: string; heritage: string; motto?: string; from: number; to: number;
  chapters: BookChapter[];
  line: LineRow[];
  memoriam: MemoriamRow[];
  counts: { shown: number; mine: number; front: number; all: number };
}

// ---------------------------------------------------------------- small words

const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth', 'twenty-first', 'twenty-second', 'twenty-third', 'twenty-fourth', 'twenty-fifth', 'twenty-sixth', 'twenty-seventh', 'twenty-eighth', 'twenty-ninth', 'thirtieth', 'thirty-first'];
const dateWords = (day: number) => { const t = dateOf(day); return `the ${ORD[t.d]} of ${MONTHS[t.m]}, ${t.y}`; };
const plural = (n: number, one: string, many = one + 's') => `${numberWord(n)} ${n === 1 ? one : many}`;
const usd = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(1).replace(/\.0$/, '')} million` : n >= 1e4 ? `$${(Math.round(n / 1000) * 1000).toLocaleString('en-US')}` : `$${Math.round(n / 100) * 100}`.replace(/(\d)(\d{3})$/, '$1,$2'));
const pct = (x: number) => `${Math.round(x * 100)}%`;
const list = (xs: string[]) => {
  if (xs.length <= 1) return xs[0] ?? '';
  const sep = xs.some((x) => x.includes(',')) ? '; ' : ', ';
  if (xs.length === 2 && sep === ', ') return `${xs[0]} and ${xs[1]}`;
  return `${xs.slice(0, -1).join(sep)}${sep}and ${xs[xs.length - 1]}`;
};
/** Numbers in prose are words while they are small. */
const num = (n: number) => numberWord(n);

const VIOLENT = new Set(['murder', 'beating', 'shot by the police', 'killed in a robbery']);
const violent = (p: Person) => p.died !== undefined && !!p.cause && VIOLENT.has(p.cause);
const prisonName = (k: string) => PRISONS.find((p) => p.key === k)?.name.replace(/^the /i, '') ?? 'prison';

// ---------------------------------------------------------------- the line of the chair

interface Head { p: Person; from: number; to?: number }
function heads(w: World): Head[] {
  const raw = w.player.line ?? [{ id: w.player.charId, from: w.day }];
  const out: Head[] = [];
  for (const e of raw) {
    const p = w.people[e.id];
    if (!p) continue;
    const prev = out[out.length - 1];
    if (prev && prev.p.id === p.id) { prev.to = e.to; continue; }
    out.push({ p, from: e.from, to: e.to });
  }
  if (!out.length && w.people[w.player.charId]) out.push({ p: w.people[w.player.charId], from: w.day });
  return out;
}

export interface TollRow { id: number; day: number; /** the head of the house who did it with his own hands */ by?: number }
/** Everybody who was killed on the house's account while somebody of the line had the chair: by the head himself, or by the outfit he belonged to.
 *  The last chapter, the Chronicle and the letters all count from this one list. */
export function toll(w: World): TollRow[] {
  const hs = heads(w), kept = w.v2?.firm?.total.outfits ?? [], out: TollRow[] = [];
  for (const k of w.killings ?? []) {
    if (!w.people[k.victim]) continue;
    const by = k.killer !== undefined && hs.some((h) => h.p.id === k.killer) ? k.killer : undefined;
    if (by === undefined) {
      const o = k.killerOutfit;
      if (o === null || o === undefined || k.day < (hs[0]?.from ?? 0)) continue;
      if (!kept.includes(o) && !hs.some((h) => h.p.outfitId === o && k.day >= h.from && (h.to === undefined || k.day <= h.to))) continue;
    }
    out.push({ id: k.victim, day: k.day, by });
  }
  return out;
}

/** What became of a person, as a phrase that stands after their name. */
function fate(w: World, p: Person, reveal: boolean): string {
  if (p.died === undefined) return p.inside ? `now at ${prisonName(p.inside.prison)}, until ${yearOf(p.inside.until)}` : `living, aged ${age(w, p)}`;
  const y = yearOf(p.died), a = ageAt(p.born, p.died);
  const k = reveal && p.killer !== undefined ? P(w, p.killer) : undefined;
  const by = k ? ` by ${nm(k)}${w.houses[k.houseId] && w.houses[k.houseId].name !== k.last ? `, of the ${w.houses[k.houseId].name}s` : ''}` : '';
  switch (p.cause) {
    case 'murder': return `killed in ${y}${by}`;
    case 'beating': return `beaten to death in ${y}${by}`;
    case 'shot by the police': return `shot by the police in ${y}`;
    case 'killed in a robbery': return `killed in a robbery in ${y}`;
    case 'war': return `killed in the war, ${y}`;
    case 'illness': return `dead of illness in ${y}, aged ${a}`;
    case 'accident': return `killed in an accident in ${y}, aged ${a}`;
    case 'age': return p.rank === 'boss' ? `dead in ${y}, aged ${a}, with the table behind ${him(p)}` : `dead in ${y}, aged ${a}`;
    default: return `dead in ${y}, aged ${a}`;
  }
}

function lineRows(w: World, hs: Head[], reveal: boolean): LineRow[] {
  return hs.map((h) => ({
    id: h.p.id, name: nm(h.p),
    years: h.p.died !== undefined ? `${yearOf(h.p.born)} to ${yearOf(h.p.died)}` : `born ${yearOf(h.p.born)}`,
    chair: `${yearOf(h.from)} to ${h.to !== undefined ? yearOf(h.to) : h.p.died !== undefined ? yearOf(h.p.died) : 'now'}`,
    role: roleLabel(h.p, w),
    fate: fate(w, h.p, reveal),
    alive: isAlive(h.p),
  }));
}

/** How each of them began, by the way in the player chose. */
function startLine(w: World, p: Person): string {
  const hood = hoodName(w, p.hood);
  switch (w.player.path) {
    case 'street': return `started out running numbers in ${hood} for men who did not know ${his(p)} name`;
    case 'born': return `was handed a soldier's chair by an uncle, and spent years proving it was not charity`;
    case 'married': return `married into a capo's family, and was never quite let to forget it`;
    case 'godson': return `was raised by a made man who stood godfather to ${him(p)}, and inherited the man's enemies along with the man's name`;
    case 'recognised': return `did the boss a service nobody else could, and was owed for it for the rest of ${his(p)} life`;
    case 'professional': return `knew where the bodies were filed, which is a kind of rank`;
    case 'boat': return `got off the boat with a cardboard suitcase and a letter to a man ${he(p)} had never met`;
    case 'inside': return `learned the life at Coldwater, where the yard knew ${his(p)} name`;
    case 'defector': return `walked out of another family with what ${he(p)} knew, and was hunted for it for years`;
    default: return `carried ${his(p)} father's numbers around ${hood}`;
  }
}

function livelihood(w: World, p: Person): string {
  if (p.role === 'retired') return `was retired, and lived on ${mainStreet(w, p)}`;
  if (p.role === 'homemaker') return `kept house on ${mainStreet(w, p)}`;
  if (p.role === 'child') return 'was still at school';
  if (p.role === 'idle') return 'was out of work that year, and looking';
  const r = ROLES[p.role]?.label ?? p.role;
  return `was ${an(r)} ${r}`;
}

// ---------------------------------------------------------------- the reckoning

interface X {
  w: World; rng: Rng; mode: EpilogueView['mode']; day: number; reveal: boolean;
  hid: number; H: string; heritage: Person['heritage']; motto?: string;
  hs: Head[]; cur: Person; first: Person;
  verdict: Verdict; O?: Outfit; lost?: Outfit;
  all: Person[]; blood: Person[]; dead: Person[]; viol: Person[]; war: Person[]; kills: number; own: number; served: number;
  wealth: number; seats: Seat[]; careers: number;
  peak: number; peakYear: number; final: number; places: number; hoods: number;
  feuds: FeudRow[];
}

function gather(w: World): X {
  const mode: EpilogueView['mode'] = w.ended && (w.ended.kind === 'house' || w.day - w.ended.day < 400) ? w.ended.kind : 'sofar';
  const day = mode === 'sofar' ? w.day : w.ended!.day;
  const reveal = mode !== 'sofar' || !w.player.fog;
  const hid = w.player.houseId;
  const house = w.houses[hid];
  const hs = heads(w);
  const cur = hs[hs.length - 1]?.p ?? w.people[w.player.charId];
  const first = hs[0]?.p ?? cur;
  const rng = new Rng(seedRng((w.seed ^ Math.imul(hid + 1, 2654435761) ^ 0x9e3779b9) >>> 0));
  const opened = hs[0]?.from ?? 0;
  const all = Object.values(w.people).filter((p) => (p.houseId === hid || p.birthHouse === hid) && (p.died === undefined || p.died >= opened));
  const blood = all.filter((p) => p.birthHouse === hid);
  const dead = all.filter((p) => p.died !== undefined);
  const outfitIds = new Set<number>();
  for (const h of hs) if (h.p.outfitId !== null) outfitIds.add(h.p.outfitId);
  const O = cur.outfitId !== null && w.outfits[cur.outfitId] && !w.outfits[cur.outfitId].dissolved ? w.outfits[cur.outfitId] : undefined;
  const lost = [...outfitIds].map((id) => w.outfits[id]).filter((o): o is Outfit => !!o && o.dissolved !== undefined).sort((a, b) => b.dissolved! - a.dissolved!)[0];
  // how much of the city the outfits of the line held, at the top and now
  let peak = 0, peakYear = 0, final = 0;
  const hist = w.history ?? [];
  for (const e of hist) {
    const s = Math.max(0, ...[...outfitIds].map((id) => e.shares[id] ?? 0));
    if (s > peak) { peak = s; peakYear = e.year; }
  }
  if (hist.length && O) final = hist[hist.length - 1].shares[O.id] ?? 0;
  const places = O ? w.venues.filter((v) => v.owner === O.id).length : 0;
  const wealth = all.filter(isAlive).reduce((n, p) => n + Math.max(0, p.wealth), 0);
  const seats = (w.seats ?? []).filter((s) => s.holder !== undefined && w.people[s.holder]?.houseId === hid);
  const careers = all.filter((p) => isAlive(p) && p.career).length;
  const served = new Set(w.chronicle.filter((e) => ['release', 'prison', 'escape'].includes(e.kind) && e.houses.includes(hid)).flatMap((e) => e.people.filter((id) => w.people[id]?.houseId === hid))).size;
  const feuds: FeudRow[] = w.feuds.filter((f) => (f.a === hid || f.b === hid) && (f.ended === undefined || f.ended >= opened)).sort((a, b) => a.started - b.started).map((f) => {
    const other = w.houses[f.a === hid ? f.b : f.a]?.name ?? 'another house';
    const open = f.ended === undefined;
    const how = open ? (mode === 'sofar' ? 'is not over' : 'was not over') : { sitdown: 'ended at a table, with money changing hands and nobody pleased', marriage: 'ended with a wedding, which is the only way these things are ever properly ended', extinction: 'ended when the last of them was in the ground', forgiveness: 'ended at a deathbed, when an old man made his sons say the words', faded: 'faded, because the men who cared were tired' }[f.endReason ?? 'faded'];
    return { other, years: `${yearOf(f.started)} to ${open ? (mode === 'sofar' ? 'now' : yearOf(day)) : yearOf(f.ended!)}`, dead: f.deaths.a + f.deaths.b, how, open };
  });
  const killed = toll(w);
  const base = { w, rng, mode, day, reveal, hid, H: house?.name ?? cur.last, heritage: house?.heritage ?? cur.heritage, motto: house?.motto, hs, cur, first, O, lost, all, blood, dead, viol: blood.filter(violent), war: blood.filter((p) => p.cause === 'war'), kills: killed.length, own: killed.filter((k) => k.by !== undefined).length, served, wealth, seats, careers, peak, peakYear, final, places, hoods: O?.turf.length ?? 0, feuds };
  return { ...base, verdict: verdictOf(base) };
}

function verdictOf(x: Omit<X, 'verdict'>): Verdict {
  const { cur, O, w } = x;
  const living = x.all.filter(isAlive).length;
  if (!living || !isAlive(cur)) return { key: 'extinct', label: 'The name ends.', line: `Nobody of the ${x.H} house is left to carry it.` };
  if (cur.inside) return { key: 'inside', label: `The chair is at ${prisonName(cur.inside.prison)}.`, line: 'The house goes on without its head, and waits.' };
  // read in the first years of a book, there is nothing yet to say
  if (x.mode === 'sofar' && x.day - (x.hs[0]?.from ?? x.day) < 8 * YEAR) return { key: 'begun', label: 'The book has only begun.', line: 'Too early to say what the house will be. Come back in a few years.' };
  const inLife = !!O && cur.rank !== 'none';
  if (inLife && ['boss', 'underboss', 'consigliere'].includes(cur.rank)) return { key: 'table', label: 'The table still stands.', line: `There is a chair at the head of it, and a ${x.H} in the chair.` };
  if (inLife && cur.rank === 'capo') return { key: 'crew', label: 'Smaller, and still standing.', line: 'The house has a crew, a corner and a name.' };
  if (inLife) return { key: 'soldier', label: `${cur.rank === 'associate' ? 'An associate' : 'A soldier'} of a smaller family.`, line: 'Still in the life, further from the table than it began.' };
  if (x.wealth >= 60000 || x.seats.length || x.careers) return { key: 'quiet', label: 'The money went quiet.', line: 'The house outlived the life, and kept what the life paid for.' };
  void w;
  return { key: 'scattered', label: 'Scattered.', line: 'The name is still in the directory. The table is not.' };
}

// ---------------------------------------------------------------- the writing

const CAUSE_PHRASE = (x: X, p: Person) => {
  const k = x.reveal && p.killer !== undefined ? P(x.w, p.killer) : undefined;
  const by = k ? `, by ${nm(k)}${x.w.houses[k.houseId] && x.w.houses[k.houseId].name !== k.last ? ` of the ${x.w.houses[k.houseId].name}s` : ''}` : '';
  switch (p.cause) {
    case 'age': return `died in ${his(p)} sleep`;
    case 'illness': return 'died after a long illness';
    case 'accident': return 'died in an accident';
    case 'murder': return `was murdered${by}`;
    case 'beating': return `was beaten to death${by}`;
    case 'shot by the police': return 'was shot by the police';
    case 'killed in a robbery': return 'was killed in a robbery';
    case 'war': return 'was killed in the war';
    default: return 'died';
  }
};

const shareLine = (x: X): string => {
  if (!x.O) return '';
  const place = `${Cap(x.O.name)} held ${plural(x.places, 'place')} of business in ${plural(x.hoods, 'neighbourhood')}`;
  if (!x.peak) return `${place}.`;
  if (x.final >= x.peak * 0.9) return `${place}: ${pct(x.final)} of the city, the most it had ever held.`;
  if (x.final >= x.peak * 0.5) return `${place}: ${pct(x.final)} of the city, down from ${pct(x.peak)} at its height in ${x.peakYear}.`;
  return `${place}: ${pct(x.final)} of the city, a fraction of the ${pct(x.peak)} it held in ${x.peakYear}.`;
};

function pOpening(x: X): string {
  const { cur, H, rng, O, lost } = x;
  const W = `On ${dateWords(x.day)},`;
  const a = x.mode === 'house' || !isAlive(cur) ? ageAt(cur.born, cur.died ?? x.day) : age(x.w, cur);
  const afterLoss = lost ? ` The ${lost.name.replace(/^the /i, '')} had come apart in ${yearOf(lost.dissolved!)}, and the family had been careful ever since to look as though it had never been near it.` : '';
  const seat = x.seats[0];
  switch (x.verdict.key) {
    case 'table':
      return rng.pick([
        `${W} ${nm(cur)}, ${a}, sat at the head of the table of ${O!.name}. ${He(cur)} had not asked for the chair, or said ${he(cur)} had not, which is what everybody says. ${shareLine(x)}`,
        `${W} the ${H}s still had a chair at the head of the table, and ${nm(cur)}, ${a}, was in it. ${shareLine(x)}`,
      ]);
    case 'crew':
      return `${W} ${nm(cur)}, ${a}, ran a crew for ${O!.name}. It was a smaller thing than the ${H}s had once meant to be, and a larger thing than most families manage to hold on to. ${shareLine(x)}`;
    case 'soldier':
      return `${W} ${nm(cur)}, ${a}, was ${cur.rank === 'associate' ? 'an associate' : 'a soldier'} of ${O!.name}, and went where ${he(cur)} was sent. Nobody called it a career. It paid the rent on ${mainStreet(x.w, cur)}.`;
    case 'inside': {
      const ins = cur.inside!;
      return `${W} ${nm(cur)}, ${a}, was in ${prisonName(ins.prison)}, ${ins.pretrial ? 'waiting for a trial date' : `with ${plural(Math.max(1, Math.round((ins.until - x.day) / YEAR)), 'year')} still to serve`}. The family did what families do: the Sunday visits, a lawyer on retainer, an envelope for the commissary, a place at the table that nobody sat in.`;
    }
    case 'quiet':
      return `${W} the ${H}s were still at the Sunday table, but the table was in a house with a lawn, and the men who sat at it sold buildings and insurance. ${nm(cur)}, ${a}, ${livelihood(x.w, cur)}.${seat ? ` ${nm(P(x.w, seat.holder))} sat as ${seat.title}, and nobody at the table said how.` : ''} The house was worth about ${usd(x.wealth)} on paper.${afterLoss}`;
    case 'begun':
      return `${W} ${nm(cur)}, ${a}, ${O && cur.rank !== 'none' ? `was ${cur.rank === 'associate' ? 'an associate' : `a ${cur.rank}`} of ${O.name}` : livelihood(x.w, cur)}. The book had only just opened. Nobody had written yet what the ${H}s would be, least of all the ${H}s.`;
    case 'scattered':
      return `${W} the ${H}s were still in New Harrow, most of them. ${nm(cur)}, ${a}, ${livelihood(x.w, cur)}. There was no table. There were telephone calls at Christmas, and a cousin or two who did not return them.${afterLoss}`;
    default:
      return `${W} ${nm(cur)} ${CAUSE_PHRASE(x, cur)}, aged ${a}, and there was nobody of the house left to carry the name. There was a Mass, and fewer cars behind the hearse than there would have been once.`;
  }
}

function pLine(x: X): string {
  const { hs, first } = x;
  const phrase = (h: Head) => `${nm(h.p)}, ${fate(x.w, h.p, x.reveal)}`;
  if (hs.length === 1) return `${nm(first)} was the whole of it, and ${startLine(x.w, first)}.${isAlive(first) ? ` ${He(first)} is ${fate(x.w, first, x.reveal)}.` : ''}`;
  const rest = hs.slice(1);
  const shown = rest.length > 5 ? [...rest.slice(0, 3), ...rest.slice(-1)] : rest;
  const skipped = rest.length - shown.length;
  const middle = skipped > 0 ? [...shown.slice(0, 3).map(phrase), `${numberWord(skipped)} more between them`, phrase(shown[3])] : shown.map(phrase);
  return `${Cap(num(hs.length))} people sat in the chair. ${nm(first)} came first, and ${startLine(x.w, first)}; ${he(first)} ${isAlive(first) ? 'is' : 'was'} ${fate(x.w, first, x.reveal)}. After ${him(first)} came ${list(middle)}.`;
}

function pCost(x: X): string {
  const { blood, dead, viol, war, kills, own, served, H } = x;
  const buried = dead.filter((p) => p.birthHouse === x.hid).length;
  const natural = buried - viol.length - war.length;
  const bits: string[] = [];
  if (!buried) return `The name had lost nobody yet, of the ${num(blood.length)} born to it.`;
  bits.push(`The ${x.mode === 'century' ? 'century' : 'years'} cost the name ${num(buried)} of the ${num(blood.length)} born to it.`);
  if (viol.length === 0) bits.push(`Nobody of the name was killed, which the ${H}s counted as the achievement it was.`);
  else {
    const named = viol.slice().sort((a, b) => a.died! - b.died!).slice(0, 3).map((p) => `${p.first} in ${yearOf(p.died!)}`);
    bits.push(viol.length === 1 ? `One was killed: ${named[0]}.` : `${Cap(numberWord(viol.length))} were killed: ${viol.length > 3 ? `${named.join(', ')}, and ${viol.length - 3 === 1 ? 'one more' : `${numberWord(viol.length - 3)} more`}` : list(named)}.`);
  }
  if (war.length) bits.push(`${Cap(numberWord(war.length))} went to the war and did not come back.`);
  if (served) bits.push(`${Cap(plural(served, 'person'))} of the name did time.`);
  if (kills) bits.push(`The family did its own share of the killing: by the city's count, ${numberWord(kills)} dead${!own ? '' : own === kills ? ', and all of them by whoever had the chair' : `, ${numberWord(own)} of them by whoever had the chair`}.`);
  if (natural > 0) bits.push('The rest went the way people go, of age and illness and a bad stair.');
  return bits.join(' ');
}

function pFeuds(x: X): string | undefined {
  const fs = x.feuds.filter((f) => f.dead > 0 || f.open).slice(0, 3);
  if (!fs.length) return undefined;
  const parts = fs.map((f) => `the ${f.other}s, ${f.years}: ${f.dead ? `${numberWord(f.dead)} dead, and it` : 'nobody dead yet, and it'} ${f.how}`);
  return `There were the feuds. ${Cap(list(parts))}.${fs.some((f) => f.open) ? ` The old blood was not settled, and nobody at either table was in a hurry to settle it.` : ''}`;
}

const MODERN: Record<number, string[]> = {
  1: ['a laundromat', 'a check-cashing counter and a phone store', 'a barbershop that does not remember who owned it'],
  2: ['a bakery that does not know who used to meet in the back', 'a pharmacy', 'a bank branch with a cash machine in the wall'],
  3: ['a bank branch', 'condominiums with a doorman', 'a place that sells coffee for six dollars'],
  4: ['condominiums with a doorman', 'a gallery', 'a restaurant with a waiting list'],
  5: ['a private bank', 'a gallery', 'condominiums, and a doorman who has been told to say nothing'],
};
function pCity(x: X): string {
  const { w, rng } = x;
  const outs = Object.values(w.outfits);
  const live = outs.filter((o) => !o.dissolved);
  const fallen = outs.length - live.length;
  const owned = new Map<number, number>();
  for (const v of w.venues) if (v.owner !== undefined) owned.set(v.owner, (owned.get(v.owner) ?? 0) + 1);
  const total = w.venues.filter((v) => v.owner !== undefined).length || 1;
  const top = live.slice().sort((a, b) => (owned.get(b.id) ?? 0) - (owned.get(a.id) ?? 0))[0];
  const opener = x.mode === 'century' ? 'The city outlived all of it.' : x.mode === 'house' ? 'The city went on without them, as cities do.' : 'The city did not stop to read any of this.';
  const bits = [opener, `Of the ${num(outs.length)} outfits that held a corner of New Harrow, ${num(fallen)} ${fallen === 1 ? 'was' : 'were'} gone.`];
  if (top) bits.push(top.id === x.O?.id ? `Nobody held more of the five boroughs than ${top.name}, which would have surprised everyone in 1920.` : `${Cap(top.name)} held more of the five boroughs than anyone: ${pct((owned.get(top.id) ?? 0) / total)} of the places of business.`);
  const year = yearOf(x.day);
  if (year >= 1995) {
    const place = mainStreet(w, x.first);
    const hood = w.hoods[x.first.hood];
    bits.push(`The building on ${place}, where it began for the ${x.H}s, is ${rng.pick(MODERN[hood?.wealth ?? 2] ?? MODERN[2])} now.`);
  }
  return bits.join(' ');
}

function pClosing(x: X): string[] {
  const { H, cur } = x;
  const h = x.heritage;
  const dish = sunday(h);
  const out: string[] = [];
  switch (x.verdict.key) {
    case 'table': out.push(`On Sundays somebody still put on ${dish}, and set one place more than would be needed. The old men said it was over. They had said so before.`); break;
    case 'crew': case 'soldier': out.push(`On Sundays there was still ${dish}, and the same argument about who had let the gravy catch. Some things a family keeps without being asked.`); break;
    case 'inside': out.push(`On Sundays somebody carried ${dish} to the visiting room in a covered dish, and the guard, who had been bribed in a smaller way, let it through.`); break;
    case 'quiet': out.push(`On Sundays the family still sat down to ${dish}, in a kitchen with an island in the middle of it. Nobody talked about the old days. Everybody knew them.`); break;
    case 'begun': out.push(`On Sundays there was ${dish}, and nobody at the table yet knew which of them would be remembered for it.`); break;
    case 'scattered': out.push(`Somebody kept ${gran(h)}'s recipes in a drawer, the Sunday dinners written out in a hand nobody could read any more. Nobody had made them in years.`); break;
    default: out.push(`Nobody set the table now. ${gran(h)}'s recipes were in a drawer, and the drawer was in an apartment that somebody else would clear out in the spring.`);
  }
  if (x.motto) out.push(`“${x.motto}”`);
  void H;
  return out;
}

// ---------------------------------------------------------------- the last clipping

function clipping(x: X): EpilogueView['clipping'] {
  const { w, rng, cur, H, O } = x;
  const street = mainStreet(w, x.first);
  const date = fmtDate(x.day + 1);
  const paper = 'The Morning Paper';
  const place = ['Harrow General', 'St. Brendan\'s', 'the public library'][x.hid % 3];
  switch (x.verdict.key) {
    case 'table': return { date, paper, ...rng.pick([
      { head: 'THE LAST OF THE LONG TABLES', text: `The ${O!.name.replace(/^the /i, '')} still meet on Sundays, according to people who would prefer not to be named. A man who has lived on ${street} for sixty years, and sells ice and talks about opera, said he had not seen the name ${H} in the paper in twenty. "Quiet," he said. "I should be so lucky with my wife."` },
      { head: 'OLD FAMILIES, QUIET STREETS', text: `Police went through the social club on ${street} on Tuesday and found a pinochle deck, a coffee machine and a photograph of the Pope. Nothing is ever found there. A spokesman for the family said that ${nm(cur)} was a private citizen with many friends, and several lawyers.` },
    ]) };
    case 'crew': case 'soldier': return { date, paper, head: 'NOTHING TO REPORT ON A QUIET CORNER', text: `Police said the corner by ${street} had been unusually quiet this year. Neighbours were not complaining. One of them, a barber, asked what had changed, looked at the street, looked at his scissors, and said that some people were still around, and that he preferred not to say which.` };
    case 'inside': return { date, paper, head: `A LETTER FROM ${prisonName(cur.inside!.prison).toUpperCase()}`, text: `${nm(cur)}, ${age(w, cur)}, wrote to this newspaper from prison to say that ${he(cur)} had been misunderstood by the courts, the press and a certain cousin. The letter ran to four pages in a careful hand and praised the prison's soup. It did not mention a single date.` };
    case 'quiet': return { date, paper, ...rng.pick([
      { head: 'FAMILY GIFT ENDOWS NEW WING', text: `The ${H} Family Foundation has given the money for a new wing at ${place}, officials announced. ${nm(cur)}, ${age(w, cur)}, declined to be interviewed about the family's history, and a spokesman said the family preferred to look forward. At the ribbon cutting ${he(cur)} wore a very good coat and cut the ribbon with a pair of scissors ${he(cur)} had brought from home.` },
      { head: 'SCHOLARSHIP IN THE FAMILY NAME', text: `A scholarship in the name of the ${H} family will send four students a year to college. The family said it had been a long time coming. It did not say what it had been waiting for, and the reporter, who has a mortgage, did not ask.` },
    ]) };
    case 'begun': return { date, paper, head: `A QUIET WEEK ON ${street.toUpperCase()}`, text: `Nothing was reported on ${street} this week. Police said they were pleased. Residents said they had not noticed, and went back to their stoops.` };
    case 'scattered': return { date, paper, head: `BUILDING ON ${street.toUpperCase()} SOLD`, text: `The three-storey building on ${street}, owned by the ${H} family since ${yearOf(x.first.born + 25 * YEAR)}, was sold last week to a developer for an undisclosed sum, said to be forty dollars a brick. Neighbours remembered a bakery on the ground floor, a club in the back, and a staircase nobody liked to use after dark.` };
    default: return { date, paper, head: `${nm(cur).toUpperCase()}, ${yearOf(cur.born)} TO ${yearOf(cur.died ?? x.day)}`, text: `${obituary(w, rng, cur, cur.cause ?? 'illness')} The ${H} name ends with ${him(cur)}. The neighbours will tell you the funeral was lovely, and that the sandwiches were dry.` };
  }
}

// ---------------------------------------------------------------- the page

export function epilogueView(w: World): EpilogueView {
  const x = gather(w);
  const { hs, verdict } = x;
  const from = yearOf(hs[0]?.from ?? w.day);
  const to = yearOf(x.mode === 'century' ? x.day - 1 : x.day);
  const prose = [pOpening(x), pLine(x), pCost(x), pFeuds(x), pCity(x), ...pClosing(x)].filter((s): s is string => !!s);
  const eras = (w.eras?.history ?? []).filter((e) => hs.some((h) => h.p.outfitId === e.outfit));
  const read = eras.filter((e) => !e.misread).length;
  const opened = hs[0]?.from ?? 0;
  const front = w.chronicle.filter((e) => e.day >= opened && e.houses.includes(x.hid) && e.weight >= 4).length;
  const inPaper = w.chronicle.filter((e) => e.day >= opened && e.houses.includes(x.hid)).length;
  const feudsEnded = x.feuds.filter((f) => !f.open).length;
  const figures: EpilogueView['figures'] = [
    { label: 'Years in the book', value: `${to - from + 1}`, note: `${from} to ${to}` },
    { label: 'In the chair', value: `${hs.length}`, note: hs.length > 1 ? `from ${x.first.first} to ${x.cur.first}` : x.first.first },
    { label: 'Born to the name', value: `${x.blood.length}`, note: `${x.blood.filter(isAlive).length} living` },
    { label: 'Killed', value: `${x.viol.length}`, note: x.kills ? `and ${x.kills} dead on its account` : 'and nobody on its account' },
    { label: 'In prison', value: x.served ? `${x.served}` : 'none', note: x.served ? 'of the name, at one time or another' : 'of the name, in all those years' },
    { label: 'Money in the house', value: usd(x.wealth) },
    ...(x.peak ? [{ label: 'At its height', value: pct(x.peak), note: `of the city, in ${x.peakYear}` }] : []),
    ...(x.O ? [{ label: 'At the close', value: pct(x.final), note: `${plural(x.places, 'place')} of business` }] : []),
    { label: 'Feuds', value: `${x.feuds.length}`, note: `${feudsEnded} ended, ${x.feuds.length - feudsEnded} open` },
    ...(eras.length ? [{ label: 'Eras read rightly', value: `${read} of ${eras.length}`, note: `${eras.length - read} the way the old men would have read them` }] : []),
    { label: 'In the paper', value: `${inPaper}`, note: `${front} on the front page` },
  ];
  const owned = new Map<number, number>();
  for (const v of w.venues) if (v.owner !== undefined) owned.set(v.owner, (owned.get(v.owner) ?? 0) + 1);
  const mine = new Set(hs.map((h) => h.p.outfitId).filter((id): id is number => id !== null));
  const outs = Object.values(w.outfits);
  const standing: CityRow[] = outs.filter((o) => !o.dissolved).sort((a, b) => (owned.get(b.id) ?? 0) - (owned.get(a.id) ?? 0)).slice(0, 7)
    .map((o) => ({ name: Cap(o.name), heritage: HERITAGE_LABEL[o.heritage] ?? o.heritage, places: owned.get(o.id) ?? 0, hoods: o.turf.length, since: yearOf(o.founded), mine: o.id === x.O?.id, once: o.id !== x.O?.id && mine.has(o.id) }));
  return {
    mode: x.mode, house: x.H, heritage: HERITAGE_LABEL[x.heritage] ?? x.heritage, motto: x.motto,
    when: dateWords(x.day), span: `${from} to ${to}`, verdict, prose, line: lineRows(w, hs, x.reveal), figures, feuds: x.feuds,
    city: { year: to, standing, fallen: outs.filter((o) => o.dissolved).length, total: outs.length },
    clipping: clipping(x),
  };
}

// ---------------------------------------------------------------- the Chronicle, bound

/** Each era's span in days, from the month it turns to the month the next one does. */
function eraSpans() {
  return ERAS.map((e, i) => {
    const next = ERAS[i + 1];
    const from = dayOfYM(e.start[0], e.start[1]);
    return { e, from, to: next ? dayOfYM(next.start[0], next.start[1]) : Infinity };
  });
}
const dayOfYM = (y: number, m: number) => Math.round((Date.UTC(y, m, 1) - Date.UTC(1920, 0, 1)) / 86400000);

/** The house's dead, in the order they went. */
function memoriam(w: World, reveal: boolean, opened: number): MemoriamRow[] {
  const hid = w.player.houseId;
  return Object.values(w.people).filter((p) => p.died !== undefined && p.died >= opened && (p.houseId === hid || p.birthHouse === hid)).sort((a, b) => a.died! - b.died!).map((p) => ({
    id: p.id, name: nm(p), years: `${yearOf(p.born)} to ${yearOf(p.died!)}`, age: ageAt(p.born, p.died!),
    // the row already says how old they were
    what: p.rank !== 'none' && p.outfitId !== null ? roleLabel(p, w) : (ROLES[p.role]?.label ?? p.role), how: fate(w, p, reveal).replace(/,? aged \d+(?=,|\.|$)/, ''), mine: p.birthHouse === hid,
  }));
}

/** The Chronicle as a book: the front pages and everything of the house, era by era, with the line and the dead. */
export function bookView(w: World, o: { level?: 'front' | 'news' | 'all'; noJobs?: boolean } = {}): BookView {
  const floor = o.level === 'all' ? 0 : o.level === 'news' ? 3 : 4;
  const hid = w.player.houseId;
  const house = w.houses[hid];
  const hs = heads(w);
  const reveal = !w.player.fog || !!w.ended;
  const memberIds = new Set(houseMembers(w, hid, false).map((m) => m.id));
  const spans = eraSpans();
  const first = hs[0]?.from ?? 0;
  const chapters: BookChapter[] = [];
  const bookTo = w.ended?.kind === 'century' && w.day - w.ended.day < 400 ? yearOf(w.ended.day - 1) : yearOf(w.day);
  let shown = 0, mineN = 0, frontN = 0, allN = 0;
  const outfitIds = new Set(hs.map((h) => h.p.outfitId).filter((id): id is number => id !== null));
  for (const s of spans) {
    if (s.to <= first || s.from > w.day) continue;
    const pool: ChronicleView[] = [];
    let left = 0;
    for (const e of w.chronicle) {
      if (e.day < s.from || e.day >= s.to || !entryVisible(w, e as ChronicleEntry, memberIds)) continue;
      if (e.kind === 'era' && e.head === s.e.head) continue; // the chapter opens with it already
      if (o.noJobs && e.kind === 'action') continue;
      const mine = e.houses.includes(hid) || e.people.some((id) => memberIds.has(id));
      allN++;
      if (!mine && e.weight < floor) continue;
      if (pool.length >= 700) { left++; continue; }
      pool.push({ ...e, date: fmtMonth(e.day), mine });
      if (mine) mineN++;
      if (e.weight >= 4) frontN++;
    }
    pool.sort((a, b) => a.day - b.day || a.id - b.id);
    shown += pool.length;
    const hist = (w.eras?.history ?? []).find((h) => h.era === s.e.key && outfitIds.has(h.outfit));
    const st = hist ? stanceOf(s.e.key, hist.stance) : undefined;
    chapters.push({
      n: chapters.length + 1, key: s.e.key, name: s.e.name, years: `${s.e.from} to ${Number.isFinite(s.to) ? s.e.to : Math.max(s.e.to, bookTo)}`, head: s.e.head, opening: s.e.chapter,
      stance: st ? `The family chose ${st.short}${hist!.misread ? ', the old men\'s answer, and the wrong one' : ''}.` : undefined,
      entries: pool, left,
    });
  }
  return {
    house: house?.name ?? '', heritage: HERITAGE_LABEL[house?.heritage ?? 'italian'] ?? '', motto: house?.motto,
    from: yearOf(first), to: bookTo,
    chapters, line: lineRows(w, hs, reveal), memoriam: memoriam(w, reveal, first),
    counts: { shown, mine: mineN, front: frontN, all: allN },
  };
}
