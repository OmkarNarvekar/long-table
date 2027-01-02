// The other side of the family. Children kept out of the life, careers paid for years before they pay, the seats those
// careers come to sit in, and the marriages that tie a crime house to a political one. None of it is crime; all of it
// is power, and some of it outlives the family's rackets by fifty years.
import { yearOf, YEAR } from './calendar';
import type { Person, Seat, World } from './types';
import type { BizView, PersonRef } from './viewtypes';
import { age, chron, houseMembers, isAlive, isInside, P, remember, type Ctx } from './world';
import { CAREER_LABEL, CAREER_STEPS, seatOfPerson, seatsOf, sponsor, WOMEN_FROM } from './seats';
import { grantFavour } from './favours';
import { makePerson, marry } from './gen';
import { ref, sources } from './view';
import { first, nm } from './text';
import { hireKind } from './talk/hire';

export type CareerPath = 'police' | 'law' | 'politics' | 'union' | 'press';
const CAREERS: CareerPath[] = ['law', 'politics', 'police', 'union', 'press'];
export const SPONSOR_COST = 1500;
export const MATCH_COST = 1000;

/** The year a woman can be put on each road. Politics and the papers were open to a woman with a family behind her
 *  from the first; the bar took longer; the precinct and the hiring hall longest of all. */
const CAREER_WORD: Record<CareerPath, string> = { law: 'Law school', politics: 'The ward club', police: 'The police academy', union: 'A union card', press: 'A job at the paper' };
const CAREER_HINT: Record<CareerPath, string> = {
  law: 'The bar in three years, a courtroom in nine, the bench in sixteen. A judge in the family is worth any number of envelopes.',
  politics: 'Licking stamps at the ward club, then a ward of their own, then the council. The votes are already in the family.',
  police: 'A patrolman next year, a detective in five, a precinct in eleven.',
  union: 'A card and a seat in the hiring hall. The docks and the building trades answer to the local.',
  press: 'A byline in five years, an editor\'s desk in eleven. The papers decide what the city knows.',
};
const STEP_WORD: Record<CareerPath, string[]> = {
  police: ['at the academy', 'a patrolman', 'a detective', 'ready for a precinct'],
  law: ['at law school', 'admitted to the bar', 'a lawyer with a courtroom', 'ready for the bench'],
  politics: ['licking stamps at the ward club', 'a ward man', 'a power in the ward', 'ready for the council'],
  union: ['carrying a card', 'a shop steward', 'on the local\'s board', 'ready to run the local'],
  press: ['a copy boy', 'a reporter', 'a byline', 'ready for an editor\'s desk'],
};

export interface OtherSideMember {
  ref: PersonRef; age: number; role: string; legit: boolean; inLife: boolean;
  career?: { path: string; label: string; where: string; since: number; next?: string };
  /** Could be asked to come into the outfit today, or after it, from his own page (talk/hire.ts). */
  back?: boolean;
  seat?: string; married?: string; actions: BizView[];
}
export interface OtherSideView {
  members: OtherSideMember[];
  /** Seats held by the house, by its in-laws, or by careers it paid for. */
  seats: { title: string; holder: PersonRef; how: string }[];
  purse: { wealth: number; clean?: number; outfit?: string };
}

const me = (w: World) => w.people[w.player.charId];

/** Who pays: the family's clean money when you are its boss, your own pocket otherwise. */
function purse(w: World, pl: Person, cost: number): { ok: boolean; from: string; pay: () => void } {
  const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  if (o && o.boss === pl.id && o.clean >= cost) return { ok: true, from: 'from the family\'s clean money', pay: () => { o.clean -= cost; } };
  return { ok: pl.wealth >= cost, from: 'from your own pocket', pay: () => { pl.wealth -= cost; (w.ledger ??= []).push({ day: w.day, line: 'the other side of the family', amount: -cost }); } };
}

export function careerOpenTo(w: World, p: Person, path: CareerPath): boolean { return p.sex === 'm' || yearOf(w.day) >= WOMEN_FROM[path]; }

/** A match for a young man or woman of the house in a political family: a seat holder's child, the best seat first. */
function matchFor(w: World, m: Person): { spouse?: Person; holder: Person; seat: Seat } | undefined {
  let best: { spouse?: Person; holder: Person; seat: Seat; v: number } | undefined;
  for (const s of seatsOf(w)) {
    if (s.holder === undefined || s.weight < 3 || s.kind === 'bishop' || s.kind === 'priest' || s.kind === 'guards') continue;
    const h = w.people[s.holder];
    if (!isAlive(h) || h.houseId === m.houseId) continue;
    const kids = h.children.map((id) => w.people[id]).filter((k) => k && isAlive(k) && k.sex !== m.sex && k.spouse === undefined && age(w, k) >= 18 && age(w, k) <= 34 && k.outfitId === null && !isInside(w, k));
    const k = kids.sort((a, b) => Math.abs(age(w, a) - age(w, m)) - Math.abs(age(w, b) - age(w, m)))[0];
    // a holder past forty-five has a child of marrying age somewhere, even if the city has not met them yet
    if (!k && (age(w, h) < 45 || age(w, h) > 75)) continue;
    const v = s.weight + (k ? 1 : 0);
    if (!best || v > best.v) best = { spouse: k, holder: h, seat: s, v };
  }
  return best;
}

function memberActions(w: World, pl: Person, m: Person): BizView[] {
  const out: BizView[] = [];
  const a = age(w, m);
  const inLife = m.outfitId !== null && m.rank !== 'none';
  const inside = isInside(w, m);
  if (!inLife && !m.career && !seatOfPerson(w, m.id) && a >= 16 && a <= 30) {
    const pay = purse(w, pl, SPONSOR_COST);
    for (const path of CAREERS) {
      const open = careerOpenTo(w, m, path);
      out.push({
        key: `lg_sponsor_${path}`, label: `${CAREER_WORD[path]} ($${SPONSOR_COST.toLocaleString()})`, hint: `${CAREER_HINT[path]} Paid ${pay.from}.`, target: m.id,
        enabled: open && pay.ok && !inside, reason: !open ? 'Not for a woman, not yet.' : inside ? `${first(m)} is not free to go anywhere.` : `It costs $${SPONSOR_COST.toLocaleString()} ${pay.from}, and the money is not there.`,
      });
    }
  }
  if (!inLife && !m.legit && a < 16) out.push({ key: 'lg_keep_out', label: 'Keep out of the life', hint: `No running numbers, no favours for the men at the club. School, and a different life. ${first(m)} will not be asked in.`, target: m.id, enabled: true });
  if (m.spouse === undefined && a >= 18 && a <= 32 && !inside) {
    const mt = matchFor(w, m);
    const pay = purse(w, pl, MATCH_COST);
    const who = mt ? (mt.spouse ? `${nm(mt.spouse)}, ${age(w, mt.spouse)}, whose ${mt.holder.sex === 'm' ? 'father' : 'mother'} is ${mt.seat.title}` : `a ${m.sex === 'm' ? 'daughter' : 'son'} of ${nm(mt.holder)}, ${mt.seat.title}`) : '';
    out.push({
      key: 'lg_match', label: `A match in politics ($${MATCH_COST.toLocaleString()})`, target: m.id,
      hint: mt ? `A wedding with ${who}. The two houses will be one family at every christening for fifty years, and the seat will owe yours.` : '',
      enabled: !!mt && pay.ok, reason: !mt ? 'There is nobody suitable in the seats of power this year.' : `A wedding costs $${MATCH_COST.toLocaleString()} ${pay.from}, and the money is not there.`,
    });
  }
  return out;
}

/** The other side of the family: everyone of the house outside the life, and what they could be. */
export function otherSideView(w: World): OtherSideView | undefined {
  const pl = me(w);
  if (!pl || !isAlive(pl)) return undefined;
  const src = sources(w);
  const members: OtherSideMember[] = [];
  for (const m of houseMembers(w, pl.houseId, false)) {
    if (!isAlive(m) || m.id === pl.id) continue;
    const a = age(w, m);
    const inLife = m.outfitId !== null && m.rank !== 'none';
    if (inLife && !(m.spouse === undefined && a >= 18 && a <= 32)) continue;   // the men in the life are on the Family page
    if (a < 6) continue;
    const st = seatOfPerson(w, m.id);
    const car = m.career;
    const steps = car ? CAREER_STEPS[car.path] : undefined;
    const nextAt = car && steps && car.step + 1 < steps.length ? yearOf(car.since + Math.round(steps[car.step + 1] * YEAR)) : undefined;
    members.push({
      ref: ref(w, m, src), age: a, role: ref(w, m, src).role, legit: !!m.legit, inLife, back: (!!m.legit || !!car) && hireKind(w, pl, m) === 'street' || undefined,
      career: car ? { path: car.path, label: CAREER_LABEL[car.path], where: STEP_WORD[car.path as CareerPath]?.[car.step] ?? '', since: yearOf(car.since), next: nextAt ? `${STEP_WORD[car.path as CareerPath]?.[car.step + 1] ?? 'the next step'} by about ${nextAt}` : undefined } : undefined,
      seat: st?.title, married: isAlive(P(w, m.spouse)) ? nm(P(w, m.spouse)!) : undefined,
      actions: memberActions(w, pl, m),
    });
  }
  members.sort((a, b) => Number(!!b.seat) - Number(!!a.seat) || Number(!!b.career) - Number(!!a.career) || b.age - a.age);
  // the seats the house can count on: its own, its in-laws', and the careers it paid for
  const seats: OtherSideView['seats'] = [];
  for (const s of seatsOf(w)) {
    const h = P(w, s.holder);
    if (!h || !isAlive(h)) continue;
    let how = '';
    if (h.houseId === pl.houseId) how = 'one of the house';
    else if (h.career?.by !== undefined && h.career.by === pl.outfitId && h.birthHouse === pl.houseId) how = 'born in the house';
    else if (inLawOf(w, h, pl.houseId)) how = 'family by marriage';
    if (how) seats.push({ title: s.title, holder: ref(w, h, src), how });
  }
  const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  return { members, seats, purse: { wealth: Math.round(pl.wealth), clean: o && o.boss === pl.id ? Math.round(o.clean) : undefined, outfit: o?.name } };
}

/** True when a child, sibling or parent of this person married into (or out of) the given house. */
export function inLawOf(w: World, p: Person, houseId: number): boolean {
  const near = [...p.children, p.father, p.mother, p.spouse].map((id) => (id === undefined ? undefined : w.people[id])).filter(Boolean) as Person[];
  for (const par of [P(w, p.father), P(w, p.mother)]) if (par) for (const sib of par.children) if (sib !== p.id && w.people[sib]) near.push(w.people[sib]);
  for (const k of near) {
    if (!isAlive(k)) continue;
    const sp = P(w, k.spouse);
    if (k.birthHouse === houseId && k.houseId !== houseId) return true;    // a daughter of that house married into this one
    if (sp && isAlive(sp) && (sp.birthHouse === houseId || sp.houseId === houseId)) return true;
  }
  return false;
}

/** Do it. Returns what happened, in a sentence or two. */
export function cmdLegit(c: Ctx, key: string, target: number): string {
  const { w, rng } = c;
  const pl = me(w);
  const m = w.people[target];
  if (!pl || !isAlive(pl) || !m || !isAlive(m) || m.houseId !== pl.houseId) return 'Not possible.';
  const a = memberActions(w, pl, m).find((x) => x.key === key);
  if (!a || !a.enabled) return a?.reason ?? 'Not possible.';
  if (key.startsWith('lg_sponsor_')) {
    const path = key.slice('lg_sponsor_'.length) as CareerPath;
    const pay = purse(w, pl, SPONSOR_COST);
    pay.pay();
    sponsor(c, m, path, pl.outfitId ?? -1);
    m.legit = true;
    w.metrics.playerSponsored = (w.metrics.playerSponsored ?? 0) + 1;
    remember(w, m.id, pl.id, { kind: 'debt', act: 'paid_my_way', w: 14 });
    const line = path === 'law' ? `${first(m)} starts at law school in the autumn. ${m.sex === 'm' ? 'He' : 'She'} will be the first of the house to read anything longer than a racing form.`
      : path === 'politics' ? `${first(m)} has a desk at the ward club, licking stamps and learning names. The ward leader shook your hand at the door.`
      : path === 'police' ? `${first(m)} starts at the academy in the spring. The captain who signed the papers did not ask whose ${m.sex === 'm' ? 'son' : 'daughter'} ${m.sex === 'm' ? 'he' : 'she'} was. He knew.`
      : path === 'union' ? `${first(m)} has a union card and a place in the hiring hall. The business agent says ${m.sex === 'm' ? 'he' : 'she'} will go far, and looked at you when he said it.`
      : `${first(m)} starts at the paper on Monday, running copy. One day ${m.sex === 'm' ? 'he' : 'she'} will decide what the city reads about families like yours.`;
    chron(w, { kind: 'career', text: `${nm(pl)} paid for ${nm(m)} to go to ${CAREER_LABEL[path]}. ${line}`, people: [pl.id, m.id], houses: [pl.houseId], weight: 1, public: false });
    return line;
  }
  if (key === 'lg_keep_out') {
    m.legit = true;
    w.metrics.keptOut = (w.metrics.keptOut ?? 0) + 1;
    const line = `${first(m)} will not run numbers or carry envelopes. When the men at the club ask after ${m.sex === 'm' ? 'him' : 'her'}, the answer is school.`;
    chron(w, { kind: 'family', text: `${nm(pl)} decided that ${nm(m)} would be kept out of the life.`, people: [pl.id, m.id], houses: [pl.houseId], weight: 1, public: false });
    return line;
  }
  if (key === 'lg_match') {
    const mt = matchFor(w, m);
    if (!mt) return 'There is nobody suitable this year.';
    purse(w, pl, MATCH_COST).pay();
    const h = mt.holder;
    let sp = mt.spouse;
    if (!sp) {
      const sh = w.houses[h.houseId];
      sp = makePerson(c, { sex: m.sex === 'm' ? 'f' : 'm', age: Math.max(18, Math.min(age(w, h) - 22, age(w, m) + rng.int(-3, 3))), heritage: h.heritage, houseId: h.houseId, last: sh?.name ?? h.last, hood: h.hood, tier: 'full', role: m.sex === 'm' ? 'teacher' : 'lawyer', father: h.sex === 'm' ? h.id : undefined, mother: h.sex === 'f' ? h.id : undefined });
    }
    marry(c, m, sp);
    m.wedOn = sp.wedOn = w.day;
    remember(w, h.id, pl.id, { kind: 'bond', act: 'married_in', w: 16 });
    remember(w, pl.id, h.id, { kind: 'bond', act: 'married_in', w: 12 });
    remember(w, sp.id, pl.id, { kind: 'bond', act: 'married_in', w: 10 });
    grantFavour(c, pl, h, 'large', `gave ${nm(m)} to his family in marriage`);
    w.metrics.politicalMatches = (w.metrics.politicalMatches ?? 0) + 1;
    const church = rng.pick(['St. Anthony\'s', 'Our Lady of the Piers', 'St. Brendan\'s', 'the cathedral']);
    chron(w, { kind: 'wedding', head: 'A society wedding', text: `${nm(m)} married ${nm(sp)} at ${church}. The bride's people and the groom's sat on opposite sides of the aisle and looked at each other carefully. ${nm(h)}, ${mt.seat.title}, gave a toast about the old neighbourhood. Half the council came; the other half sent flowers.`, people: [m.id, sp.id, h.id, pl.id], houses: [pl.houseId, h.houseId], weight: 2, public: true });
    return `The wedding was at ${church}. ${nm(h)} embraced you on the steps, for the photographers and for the men watching from across the street. ${first(m)} is family to ${mt.seat.title} now, and so are you.`;
  }
  return 'Not possible.';
}
