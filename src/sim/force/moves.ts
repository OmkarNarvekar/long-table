// What can be done to a man with a badge. Nobody beats the Department, but one man can be got out of one chair, or made to
// dislike sitting in it. From the quietest to the loudest: hold what you know over him, carry a tale about him to a colleague
// who would like his desk, have City Hall move him, put him in the papers, make the whole city laugh at him, have him hurt,
// have him killed. Each gets the player something for a while, and each is answered: the next man has heard, or the house has
// a long memory, or the whole city is turned over (hunt.ts). The other outfits do these things too, and sometimes to a captain
// the player was fond of.
import type { ForceSide, Person, Seat, Secret } from '../types';
import { yearOf } from '../calendar';
import { has, isAlive, P, remember, skill, type Ctx } from '../world';
import { He, he, him, his, nm, numberWord } from '../text';
import { PAPERS, SEAT_DEFS } from '../data/seats';
import { digInto, fillSeat, holdOf, HOLD_FACTOR, ownerOf, pressCover, startCrusade, touchHolds, vacate } from '../seats';
import { favoursOwedBy, settleFavour } from '../favours';
import { murder } from '../acts';
import { jail } from '../prison';
import { addHeat, addOutfitHeat, addOutrage } from '../law';
import { brew } from '../brew';
import { liveOutfits } from '../family';
import {
  addSore, bigMatter, callHim, cap, chairSide, cost, dealOf, desks, forceOf, holderOf, house9, lim, me, mine, note, oddsOf, owes, paper, placesOn, POLICE_SEATS, preOf, seatOpen,
  seatsOf, short, SIDE, sideOf, spend, trustIn, type Mine,
} from './kit';
import { comeToTerms, endTerms, felt, moveSentiment, termsFor } from './precinct';
import { volunteers, whisper, type Sub } from './collar';
import { lawmanHurt } from './response';
import { huntOn } from './hunt';

import { fedOn, handOverTheDepartment } from './feds';

export type MoveKey = 'dig' | 'squeeze' | 'tale' | 'moved' | 'ruin' | 'shame' | 'hurt' | 'kill' | 'sell';
export interface Move { key: MoveKey; label: string; hint: string; odds?: string; cost?: number; hours: number; block?: string; subs?: Sub[]; loud?: boolean }

const ready = (w: Ctx['w'], k: string) => (w.player.cool?.[k] ?? 0) <= w.day;
const rest = (w: Ctx['w'], k: string, days: number) => { (w.player.cool ??= {})[k] = w.day + days; };
/** What he is called: a captain by his rank, the men downtown by their offices. */
export const styled = (s: Seat, h: Person): string => (s.kind === 'captain' ? `Captain ${h.last}` : s.kind === 'commissioner' ? `Commissioner ${h.last}` : s.kind === 'vice' ? `Inspector ${h.last}` : `Chief ${h.last}`);
/** Where he works, after "the men at" or on its own. */
export const placeOf = (s: Seat): string => (s.kind === 'captain' ? house9(s) : s.kind === 'commissioner' ? 'headquarters' : s.kind === 'vice' ? 'the morals squad' : 'the Detective Bureau');

/** Something about him that a man of the player's could prove. */
export function heldOn(w: Ctx['w'], m: Mine, h: Person): Secret | undefined {
  return h.secrets.filter((x) => x.severity >= 2 && x.knownBy.some((k) => { const q = w.people[k]; return q && isAlive(q) && (q.id === m.p.id || (m.top && q.outfitId === m.o.id && q.rank !== 'none')); })).sort((a, b) => b.severity - a.severity)[0];
}
/** Some men go quiet when they are hurt and some do not. It can be read off him beforehand. */
export const bites = (h: Person): boolean => has(h, 'honest') || has(h, 'proud') || has(h, 'hotblooded') || has(h, 'vindictive') || has(h, 'veteran');
const temper = (h: Person): string => (has(h, 'proud') ? `${He(h)}'s proud. ${He(h)}'d be back at the desk in two months, with a stick, asking for you.` : has(h, 'hotblooded') ? `${He(h)} has a temper. ${He(h)}'d get out of the bed.`
  : has(h, 'vindictive') ? `${He(h)} keeps a list, and you'd go to the top of it.` : has(h, 'veteran') ? `${He(h)} was in the war, and has been hurt by professionals.` : has(h, 'honest') ? `${He(h)} irons ${his(h)} own shirts. That kind comes back.`
    : `${He(h)} likes ${his(h)} dinner and ${his(h)} life. ${He(h)} might take it as advice.`);

// ---------------------------------------------------------------- who can help

interface Ear { seat: Seat; q: Person }
/** Policemen on another side who would be glad to hear it, and would take it from the player. */
function ears(w: Ctx['w'], m: Mine, s: Seat, h: Person): Ear[] {
  const side = sideOf(h), out: Ear[] = [];
  for (const x of seatsOf(w)) {
    if (x.id === s.id || !POLICE_SEATS.has(x.kind) || !seatOpen(w, x) || x.crusade?.against === m.o.id) continue;
    const q = holderOf(w, x);
    if (!q || sideOf(q) === side || q.houseId === m.p.houseId) continue;
    if (sideOf(q) === 'school' || trustIn(w, q, x) >= 34 || dealOf(w, x) || owes(w, q) || HOLD_FACTOR[holdOf(w, x, m.o.id)] > 0) out.push({ seat: x, q });
  }
  return out.sort((a, b) => b.seat.weight - a.seat.weight || trustIn(w, b.q, b.seat) - trustIn(w, a.q, a.seat) || a.seat.id - b.seat.id).slice(0, 4);
}
/** Friends at City Hall with a hand on the list of postings. */
function hall(w: Ctx['w'], m: Mine, s: Seat): { seat: Seat; q: Person; f: number }[] {
  const out: { seat: Seat; q: Person; f: number }[] = [];
  for (const x of seatsOf(w)) {
    if (!(x.kind === 'mayor' || x.kind === 'council' || (x.kind === 'ward' && s.kind === 'captain' && x.hoods.some((i) => s.hoods.includes(i))))) continue;
    const q = holderOf(w, x), f = HOLD_FACTOR[holdOf(w, x, m.o.id)];
    if (q && f > 0) out.push({ seat: x, q, f: f * (x.kind === 'mayor' ? 1.25 : 1) });
  }
  return out.sort((a, b) => b.f - a.f || a.seat.id - b.seat.id).slice(0, 3);
}
/** Who would go and do it: the player's own men with the steadiest hands, and the player. */
function hands(w: Ctx['w'], m: Mine): Sub[] {
  const vs = volunteers(w, m, 12).sort((a, b) => skill(b, 'nerve') + skill(b, 'discretion') * 0.5 - skill(a, 'nerve') - skill(a, 'discretion') * 0.5 || a.id - b.id).slice(0, 3);
  return [...vs.map((q) => ({ key: String(q.id), label: nm(q), hint: skill(q, 'nerve') >= 13 ? 'steady' : skill(q, 'nerve') >= 9 ? 'willing' : 'nervous' })), { key: String(m.p.id), label: 'You', hint: 'nobody else has to know, and nobody else can be blamed' }];
}

// ---------------------------------------------------------------- the odds

const truth = (w: Ctx['w'], m: Mine, s: Seat, h: Person) => (heldOn(w, m, h) ? 0.32 : Object.keys(s.payroll).length ? 0.2 : { friday: 0.1, front: 0.12, school: -0.14 }[sideOf(h)]);
function taleOdds(w: Ctx['w'], m: Mine, s: Seat, h: Person, e: Ear): number {
  const top = chairSide(w);
  return lim(0.28 + truth(w, m, s, h) + (sideOf(e.q) === top ? 0.13 : 0) - (sideOf(h) === top ? 0.13 : 0) + (e.seat.weight - s.weight) * 0.035 + skill(m.p, 'cunning') * 0.011, 0.08, 0.92);
}
const ruinOdds = (w: Ctx['w'], m: Mine, s: Seat, h: Person) => lim(0.42 + (heldOn(w, m, h)?.severity ?? 1) * 0.09 + Math.max(0, pressCover(w, m.o.id)) * 0.3 + skill(m.p, 'cunning') * 0.008 - (s.weight - 3) * 0.03, 0.15, 0.94);
const shameOdds = (m: Mine, s: Seat) => lim(0.36 + skill(m.p, 'cunning') * 0.022 + skill(m.p, 'presence') * 0.006 - (s.weight - 3) * 0.02, 0.2, 0.88);
const hurtOdds = (by: Person, s: Seat) => lim(0.48 + skill(by, 'nerve') * 0.02 + skill(by, 'discretion') * 0.008 - (s.weight - 3) * 0.05, 0.15, 0.9);
const killOdds = (by: Person, s: Seat, h: Person) => lim(0.4 + skill(by, 'nerve') * 0.02 - skill(h, 'nerve') * 0.008 - (has(h, 'paranoid') ? 0.12 : 0) - (s.weight - 3) * 0.06, 0.12, 0.88);

// ---------------------------------------------------------------- the list

/** Everything the player could do to this man, from the quietest to the loudest. */
export function movesOn(w: Ctx['w'], s: Seat): Move[] {
  const m = mine(w), h = holderOf(w, s);
  if (!m || !h || !POLICE_SEATS.has(s.kind) || h.houseId === m.p.houseId) return [];
  const out: Move[] = [], small = m.p.rank === 'associate', sec = heldOn(w, m, h), d = dealOf(w, s), kin = s.kin === m.o.id;
  const n1 = cost(w, 60);
  if (!sec) out.push({ key: 'dig', hours: 2, cost: n1, label: `Find out what ${he(h)} hides`, hint: `A few weeks, a few drinks, and a man who sits in cars. What you find can be held over ${him(h)}, or sold to a paper. Not everybody has something, though most do.`, block: short(w, n1) ?? (ready(w, `fdig:${h.id}`) ? undefined : 'Your man is still sitting in the car.') });
  if (sec && s.kind === 'captain') out.push({ key: 'squeeze', hours: 2, label: `Show ${him(h)} what you know`, hint: `${He(h)} comes to terms at less than half the price, and hates you for it. A man in that position leans on whoever is nearest until he finds a way out.`, block: d ? `You have terms with ${him(h)}. Break them first, or keep it in the drawer.` : small ? 'It takes somebody with a name to say a thing like that.' : undefined });
  const es = ears(w, m, s, h);
  out.push({ key: 'tale', hours: 2, label: `Tell another policeman about ${him(h)}`, hint: `The other sides would like that desk for one of theirs. If it works, whoever you told picks the next man. If it doesn't, ${he(h)}'ll learn who talked.`, subs: es.map((e) => ({ key: String(e.seat.id), label: styled(e.seat, e.q), hint: `${SIDE[sideOf(e.q)].one}, ${oddsOf(taleOdds(w, m, s, h, e))}` })),
    block: !es.length ? 'There is no policeman on another side who would take it from you.' : ready(w, 'ftale') ? undefined : 'You have told one story this season. Two is a habit.' });
  const cs = hall(w, m, s), n2 = cost(w, 260 + s.weight * 40);
  out.push({ key: 'moved', hours: 2, cost: n2, label: s.kind === 'commissioner' ? `Have City Hall ask for ${his(h)} resignation` : `Have ${him(h)} moved`, hint: 'Slow, dear and polite. Whoever comes next will have heard why there was a vacancy.', odds: cs.length ? oddsOf(lim(0.35 + cs[0].f * 0.5, 0, 0.92)) : undefined, subs: cs.map((x) => ({ key: String(x.seat.id), label: nm(x.q), hint: x.seat.kind === 'ward' ? `ward boss of ${x.seat.area}` : SEAT_DEFS[x.seat.kind].label.toLowerCase() })),
    block: small ? 'City Hall has not heard of you.' : !cs.length ? `Nobody at City Hall would pick up the telephone for ${m.top ? 'your family' : 'you'}. A ward boss would do.` : short(w, n2) ?? (ready(w, `fmoved:${s.id}`) ? undefined : 'You have asked once this year. They remember being asked.') });
  const own = ownerOf(w, s), n3 = pressCover(w, m.o.id) > 0.25 ? 0 : cost(w, 220);
  out.push({ key: 'ruin', hours: 3, cost: n3 || undefined, label: `Put ${him(h)} in the papers`, odds: oddsOf(ruinOdds(w, m, s, h)), hint: `${He(h)} resigns, if it's good enough. Every other captain goes home and looks in his own drawers, and they leave you alone for a season.${sec ? '' : ' You have only the envelope, and it would do.'}`,
    block: !sec && !(own !== undefined && own !== m.o.id) ? `You've nothing to print. Find out what ${he(h)} hides, or who pays ${him(h)}.` : (n3 ? short(w, n3) : undefined) ?? (ready(w, `fruin:${h.id}`) ? undefined : 'It has been in the paper once. Nobody reads a thing twice.') });
  const n4 = cost(w, 70);
  out.push({ key: 'shame', hours: 2, cost: n4, label: `Make a fool of ${him(h)}`, odds: oddsOf(shameOdds(m, s)), hint: s.kind === 'captain' ? `If the city laughs, ${he(h)} won't go near a door of yours for the better part of a year. ${He(h)} won't forget it either.` : `The city laughs, and ${his(h)} own men laugh loudest. It does ${him(h)} no good downtown, and it does your name no harm on the street.`, block: short(w, n4) ?? (ready(w, 'fshame') ? undefined : 'Not twice in one year. It would stop being funny.') });
  if (s.kind === 'commissioner' && fedOn(w, m.o)) out.push({ key: 'sell', hours: 4, loud: true, label: 'Give the federal men the Friday list', odds: oddsOf(1), hint: `Whatever they have on you is finished tonight. Every captain in the city is on that list, with the amounts, and every other family's captains too. ${He(h)} goes, and all your terms go, and they'll know whose handwriting it is.`, block: m.top ? undefined : 'Only the head of a family has a list like that.' });
  const hs = hands(w, m), crew = hs[0]?.key === String(m.p.id) ? m.p : P(w, Number(hs[0]?.key)) ?? m.p, sour = m.top ? '' : ' Your boss hasn\'t been asked, and will hear.';
  const loud = small ? 'An associate who hurts a policeman is found by his own side first.' : kin ? 'He is one of ours.' : h.health < 35 ? `${He(h)} is in the hospital already.` : huntOn(w) ? 'They are burying one now. Not this month, for the love of God.' : undefined;
  out.push({ key: 'hurt', hours: 3, loud: true, label: `Have ${him(h)} hurt`, odds: oddsOf(hurtOdds(crew, s)), hint: `Two months in a bed, and nobody comes from ${his(h)} house while ${he(h)}'s in it. ${temper(h)} The whole Department holds it against you for years.${sour}`, subs: hs, block: loud });
  out.push({ key: 'kill', hours: 3, loud: true, label: `Have ${him(h)} killed`, odds: oddsOf(killOdds(crew, s, h)), hint: `Somebody else gets the desk by Friday. Every outfit in the city is raided until a man answers for it, and the others will want to know whose man it was.${sour}`, subs: hs, block: loud });
  return out;
}

// ---------------------------------------------------------------- a different man behind the desk

/** Shape a new man to a side, when he is nobody's nephew. */
function lean(h: Person, side: ForceSide) {
  if (h.career || h.outfitId !== null) return;
  h.traits = h.traits.filter((t) => t !== 'honest' && t !== 'crooked' && t !== 'climber');
  h.traits.push(side === 'school' ? 'honest' : side === 'front' ? 'climber' : 'crooked');
}
/** Somebody goes, and somebody comes. The next captain is told how the last one left (precinct.ts reads `gone`). */
export function reseat(c: Ctx, s: Seat, left: 'papers' | 'tale' | 'moved', by: number | undefined, side?: ForceSide, quiet = true): Person | undefined {
  const { w } = c, f = forceOf(w), old = holderOf(w, s);
  if (!old) return undefined;
  (f.gone ??= {})[s.id] = { how: left, by, day: w.day };
  vacate(c, s, left === 'papers' ? 'resigned' : left === 'tale' ? 'removed' : 'rotated');
  if (left === 'papers') old.role = 'retired';
  fillSeat(c, s, 'appointed', quiet && s.kind !== 'commissioner');
  const now = holderOf(w, s);
  if (now && side && s.kind !== 'commissioner') lean(now, side);
  touchHolds();
  return now;
}
const POSTINGS = ['the mounted squad, and is afraid of horses', 'the harbour launch, which leaks', 'the property room, where there are eleven thousand umbrellas', 'the traffic school, which is for children', 'the pistol range in Tottenville, and there is no bus'];

/** A man who is not the boss did this without asking. The boss hears. */
function unasked(c: Ctx, m: Mine, n: number): string {
  const { w } = c, b = P(w, m.o.boss);
  if (m.top || !b || !isAlive(b) || b.id === m.p.id) return '';
  m.p.standing = Math.max(0, m.p.standing - n * 0.6);
  remember(w, b.id, m.p.id, { kind: 'slight', act: 'cost_the_table', w: n });
  return c.rng.pick([` ${nm(b)} read about it in the newspaper, which isn't how ${he(b)} likes to hear things.`, ` ${nm(b)} sent for you, and let you stand there while ${he(b)} finished ${his(b)} coffee. Then ${he(b)} asked who'd told you that you could.`]);
}

// ---------------------------------------------------------------- doing it

export function moveOn(c: Ctx, s: Seat, key: string, sub?: string): string {
  const { w, rng } = c, m = mine(w), h = holderOf(w, s);
  if (!m || !h) return 'There is nobody in that chair to do anything to.';
  const mv = movesOn(w, s).find((x) => x.key === key);
  if (!mv || mv.block) return mv?.block ?? 'Not now.';
  const arg = mv.subs?.find((x) => x.key === sub)?.key ?? mv.subs?.[0]?.key, who = styled(s, h), x = preOf(w, s), hoods = s.hoods.length ? s.hoods : [m.p.hood];
  if (mv.cost) spend(w, mv.cost, `${key === 'dig' ? 'a man to sit in a car' : key === 'ruin' ? 'a reporter with a mortgage' : key === 'moved' ? 'City Hall' : 'an entertainment'}, over ${who}`);

  if (key === 'sell') return handOverTheDepartment(c, m);
  if (key === 'dig') { rest(w, `fdig:${h.id}`, 60); return digInto(c, m.p, s); }

  if (key === 'squeeze') {
    const t = termsFor(w, s, m.o), sec = heldOn(w, m, h)!;
    comeToTerms(c, s, m.o, Math.max(10, Math.round((t.pay * 0.4) / 5) * 5) * (sideOf(h) === 'school' ? 0 : 1), ['badge'], 24);
    remember(w, h.id, m.p.id, { kind: 'dread', act: 'threatened', w: 16 });
    const thing = { vice: 'a photograph of a card table', debt: 'a sheet of figures, added up', affair: 'a rent receipt', romance: 'a letter', second_family: 'two birth certificates', record: 'a photograph of a boy of nineteen holding a number', skim: 'a page out of a ledger', body: 'an address by the river', informant: 'a name' }[sec.kind] ?? 'a piece of paper';
    return rng.pick([
      `You put ${thing} on ${his(h)} blotter and asked after ${his(h)} family. ${He(h)} looked at it for as long as it takes to smoke a cigarette, and ${he(h)} wasn't smoking. Then ${he(h)} asked what day suited you.`,
      `${who} read it standing up. ${He(h)} said ${he(h)}'d been waiting nine years for somebody to walk in with ${thing}, and that ${he(h)}'d thought it would be somebody better dressed.`,
    ]);
  }

  if (key === 'tale') {
    rest(w, 'ftale', 150);
    const e = ears(w, m, s, h).find((y) => String(y.seat.id) === arg);
    if (!e) return 'He had been transferred by the time you got there.';
    whisper(w, 9);
    const to = styled(e.seat, e.q), side = sideOf(e.q);
    if (rng.chance(taleOdds(w, m, s, h, e))) {
      const now = reseat(c, s, 'tale', undefined, side);
      remember(w, h.id, e.q.id, { kind: 'slight', act: 'brought_down', w: 20 });
      const d = dealOf(w, e.seat); if (d) d.trust = lim(d.trust + 8); else remember(w, e.q.id, m.p.id, { kind: 'esteem', act: 'brought_word', w: 9 });
      const next = s.kind === 'commissioner' ? 'The chair is empty, and half the building is measuring it.' : now ? `${cap(placeOf(s))} has ${s.kind === 'captain' ? 'a ' : ''}${styled(s, now)} now. ${He(now)} came up under ${e.q.last}, and sends ${him(e.q)} a card at Christmas.` : '';
      note(w, `${who} was brought up on charges by ${to}. Nobody has asked where ${to} heard about it.`, s.id);
      return rng.pick([
        `You told ${to} what ${h.last} makes on a Friday, to the dollar, and which drawer. ${He(e.q)} wrote none of it down. Nine days later ${h.last} was called in to explain a boat, and ${he(h)}'s been explaining it since. ${next}`,
        `It was done over a plate of liver. ${to} asked you twice if you were sure, and both times ${he(e.q)} was trying not to smile. ${h.last} has been charged with eleven counts of a thing they only charge a man with when somebody wants ${his(h)} desk. ${next}`,
        `${to} said ${he(e.q)} was very sorry to hear it, and had you say it again slowly. There was a hearing. Two sergeants remembered things. ${who} is a private citizen, with a carton of ${his(h)} belongings and a plant. ${next}`,
      ]);
    }
    x.aim = { at: m.o.id, until: w.day + 170 };
    if (dealOf(w, s)) endTerms(c, s, 'broken');
    remember(w, h.id, m.p.id, { kind: 'slight', act: 'carried_a_tale', w: 18 });
    addSore(w, m.o.id, 5);
    return rng.pick([
      `${to} heard you out, and thanked you, and put it in a drawer. Somebody else has a key to that drawer. ${who} walked past your door on Monday, slowly, with ${his(h)} hands behind ${him(h)}. ${He(h)}'s never done that before.`,
      `${to} took it upstairs, and upstairs plays cards with ${h.last}. It came back down the same afternoon, with your name on it.`,
    ]);
  }

  if (key === 'moved') {
    rest(w, `fmoved:${s.id}`, 330);
    const ch = hall(w, m, s).find((y) => String(y.seat.id) === arg)!;
    if (holdOf(w, ch.seat, m.o.id) === 'indebted') { const f = favoursOwedBy(w, ch.q.houseId).find((y) => P(w, y.creditor)?.outfitId === m.o.id); if (f) settleFavour(c, f, true, ch.q, P(w, f.creditor) ?? m.p); }
    if (rng.chance(lim(0.35 + ch.f * 0.5, 0, 0.92))) {
      const now = reseat(c, s, 'moved', m.o.id);
      if (now && s.kind === 'captain') { const y = preOf(w, s); y.need = lim(y.need + 8); }
      const post = rng.pick(POSTINGS);
      return s.kind === 'commissioner' ? rng.pick([`${nm(ch.q)} went in to see ${him(h)} with ${his(ch.q)} hat on, and came out with a letter. The commissioner is stepping down to spend more time with ${his(h)} family. ${His0(h)} family was as surprised as anybody. The chair's empty, and half the building is measuring it.`])
        : rng.pick([
          `${nm(ch.q)} made one telephone call, standing up, with ${his(ch.q)} napkin still in. ${who} has been given ${post}. ${now ? `${cap(placeOf(s))} has ${styled(s, now)}, who's asked the sergeant why there was a vacancy, and been told.` : ''}`,
          `It took five weeks and a christening. ${who} got a letter thanking ${him(h)} for ${numberWord(rng.int(11, 26))} years, and then a second letter, and it was ${post}. ${now ? `${styled(s, now)} has the desk. ${He(now)}'s had the lock changed.` : ''}`,
        ]);
    }
    return rng.pick([`${nm(ch.q)} says it can't be done this year. ${who}'s wife's brother prints the ballots. ${He(ch.q)}'s kept the money, for the trouble.`.replace("'s wife's", h.sex === 'f' ? "'s husband's" : "'s wife's"), `${nm(ch.q)} asked, and was asked who was asking, and stopped. You've had a ham from ${him(ch.q)}, by way of apology.`]);
  }

  if (key === 'ruin') {
    rest(w, `fruin:${h.id}`, 900);
    const sec = heldOn(w, m, h), own = ownerOf(w, s), payer = own !== undefined ? w.outfits[own] : undefined, pr = rng.pick(PAPERS).name;
    const front = { vice: `a photograph of ${him(h)} at a card table at four in the morning, in uniform, winning`, debt: `everything ${he(h)} owed, and to whom, in a column, added up`, affair: `the apartment on the West Side, with the rent receipts, and the piano`, romance: 'the letters, which were not well written', second_family: `both of ${his(h)} families, on facing pages`, record: `a photograph of ${him(h)} at nineteen, holding a number`, skim: `a page out of a ledger with ${his(h)} initials against every Friday`, body: 'a question about a man who was last seen getting into a police car', informant: 'a list' }[sec?.kind ?? 'skim'] ?? `a page out of a ledger with ${his(h)} initials against every Friday`;
    if (rng.chance(ruinOdds(w, m, s, h))) {
      if (sec) sec.knownBy = [...new Set([...sec.knownBy, ...(m.o.boss !== undefined ? [m.o.boss] : [])])];
      const f = forceOf(w);
      f.careful = w.day + 190;
      f.ruined = [{ who: h.id, day: w.day, was: s.id }, ...(f.ruined ?? [])].slice(0, 6);
      w.metrics.scandals++;
      if (w.law) { w.law.scandals.push({ day: w.day, text: `${who}, in ${pr}`, seat: s.id }); if (w.law.scandals.length > 30) w.law.scandals.shift(); w.law.outrage = lim(w.law.outrage + 4); }
      if (payer && payer.id !== m.o.id && !sec) { payer.heat = lim((payer.heat ?? 0) + 8); if (rng.chance(0.3)) (payer.grudges ??= {})[m.o.id] = (payer.grudges?.[m.o.id] ?? 0) + 14; }
      const now = reseat(c, s, 'papers', undefined, rng.chance(0.45) ? 'school' : undefined);
      remember(w, h.id, m.p.id, { kind: 'slight', act: 'printed_about_him', w: 26 });
      addSore(w, m.o.id, 4);
      paper(w, `${cap(pr)} printed ${front}. ${who} said it was a smear on Monday, a misunderstanding on Wednesday, and nothing at all on Friday, when ${he(h)} handed in ${his(h)} badge. Captains all over the city stayed late that week, burning things.`, [h], 4, true, rng.pick([`${cap(s.kind === 'captain' ? 'precinct captain' : SEAT_DEFS[s.kind].label.toLowerCase())} resigns`, 'Ledger found in a policeman\'s hat', 'A captain and his boat'.replace('A captain', s.kind === 'captain' ? 'A captain' : 'An official')]), 'scandal');
      return rng.pick([
        `${cap(pr)} ran it over four days. On Monday it was an officer who wasn't named. On Tuesday it was ${front}. By Thursday there were men with cameras on ${his(h)} lawn, and ${he(h)}'d resigned for ${his(h)} health, which had always been excellent.`,
        `It was on the front page, next to the weather: ${front}. ${who} went out by the coal door. There isn't a captain in New Harrow tonight who hasn't sent ${his(h)} wife to her sister's with a suitcase, and it wasn't clothes.`.replace(`sent ${his(h)} wife`, 'sent his wife'),
      ]) + (s.kind === 'commissioner' ? ' The chair\'s empty, and half the building is measuring it.' : now ? ` ${styled(s, now)} has the desk. ${sideOf(now) === 'school' ? `${He(now)} brought ${his(now)} own lamp.` : `${He(now)}'s been told to smile.`}` : '');
    }
    x.aim = { at: m.o.id, until: w.day + 220 };
    addSore(w, m.o.id, 9);
    remember(w, h.id, m.p.id, { kind: 'slight', act: 'printed_about_him', w: 18 });
    if (dealOf(w, s)) endTerms(c, s, 'broken');
    if (has(h, 'honest') && rng.chance(0.35)) startCrusade(c, s, m.o, `something ${m.p.last} tried to put in a newspaper in ${yearOf(w.day)}`);
    return rng.pick([
      `The editor had it read by a lawyer, and the lawyer plays cards with ${h.last}. It ran on page nineteen, under a recipe, with the name spelled wrong. ${who} has the page framed. ${He(h)} knows who sent it in.`,
      `They printed it, and nobody minded. There were eleven letters, and nine of them were about the grammar. ${who} kept the desk, and has written your name on a card and propped it against the inkwell.`,
    ]);
  }

  if (key === 'shame') {
    rest(w, 'fshame', 300);
    const late = yearOf(w.day) >= 1965, man = volunteers(w, m, 6).sort((a, b) => a.standing - b.standing)[0], station = s.kind === 'captain' ? 'the station house' : 'headquarters', sign = s.kind === 'captain' ? 'STATION HOUSE, three floors' : 'POLICE HEADQUARTERS, six floors';
    if (rng.chance(shameOdds(m, s))) {
      x.shy = Math.max(x.shy ?? 0, w.day + 210); x.need = lim(x.need + 12);
      const d = dealOf(w, s); if (d) d.trust = lim(d.trust - 22);
      remember(w, h.id, m.p.id, { kind: 'slight', act: 'made_a_fool_of', w: 15 });
      for (const i of hoods) moveSentiment(w, i, m.o.id, 2, 0);
      m.p.rep.cunning = Math.min(100, m.p.rep.cunning + 4);
      m.p.standing = Math.min(100, m.p.standing + 2);
      // the others enjoyed it very much
      for (const y of desks(w)) { const q = dealOf(w, y), z = holderOf(w, y); if (q && z && y.id !== s.id && sideOf(z) !== sideOf(h)) q.trust = lim(q.trust + 3); }
      const t = rng.pick(late ? [
        `Somebody painted the wagon in the night. It's pink, with a cone on the roof and a price list down the side. The lock on ${station}'s garage is a good one, and they'd locked it again afterwards. The day shift had to go to a robbery in it. Children ran behind.`,
        `${who}'s voice came out of every patrol car in the borough on Thursday, singing. It was from the party for the deputy inspector. Nobody can say how it got onto the radio. ${He(h)}'d changed the words, and the words were about the commissioner.`,
        `There was a notice in the Clarion on Saturday. ${sign}, period cells, would suit nightclub, apply within. Ninety people applied within. One of them had brought an architect. ${who} got as far as "city property", and then the television came in.`,
      ] : [
        `A horse will walk up a staircase if there's an apple at the top. It won't walk down for anything. ${who} had a milkman's horse in ${his(h)} office from Sunday night until Tuesday, while they sent for a man from the zoo, and it ate the duty roster. The Clarion had an artist draw it.`,
        `${who}'s motor car was outside ${station} at midnight. At six it was on the roof of ${station}, facing the right way, with the lamps lit. It took four mechanics a day to get it down. They had to take it to pieces, which is how it went up.`,
        `There was a notice in the Clarion on Saturday. ${sign}, sound roof, would suit dance hall, apply within. Forty people applied within, and one had brought his mother to look at the kitchen. ${who} got as far as "city property", and then the photographer came in.`,
        `At six on Sunday morning eleven men with brass instruments began to play outside ${who}'s house, in honour of a hundred days without an arrest. They had a banner. They'd been paid until noon, and they were conscientious about it. ${He(h)} came out in ${his(h)} nightshirt to explain, and that's the photograph.`,
      ]);
      note(w, `The whole city has heard about ${who}. ${s.kind === 'captain' ? `${His0(h)} men won't go near a door of yours until it dies down.` : `${His0(h)} own men tell it best.`}`, s.id);
      paper(w, t, [h], 3, true, rng.pick(['Police decline to comment', 'An incident at a station house', 'It was the talk of the town']), 'law');
      return `${t} They're telling it in every other precinct in the city, and it gets better.`;
    }
    x.aim = { at: m.o.id, until: w.day + 140 };
    remember(w, h.id, m.p.id, { kind: 'slight', act: 'made_a_fool_of', w: 8 });
    if (man) { man.prisonUntil = w.day + rng.int(22, 40); w.metrics.arrests++; }
    const got = man ? nm(man) : 'The boy you paid';
    return late ? `${got} was still on the ladder with the paint when the day shift came on early. ${man ? He(man) : 'He'}'d done as far as the P. ${who} came down to look, and asked whose idea it was, and ${man ? he(man) : 'he'} was so proud of it that ${man ? he(man) : 'he'} said.`
      : `The horse got as far as the second landing and sat down. Horses don't sit down. ${got} was found beside it, holding an apple, and has been charged with bringing a horse. ${who} knows whose man ${man ? he(man) : 'he'} is. ${He(h)} isn't laughing.`;
  }

  const by = P(w, Number(arg)) ?? m.p, you = by.id === m.p.id, name = you ? 'You' : nm(by);
  if (key === 'hurt') {
    const tail = unasked(c, m, 14);
    if (rng.chance(hurtOdds(by, s))) {
      const weeks = rng.int(7, 10), soft = !bites(h);
      h.health = Math.max(20, h.health - rng.int(28, 42));
      lawmanHurt(c, { hood: hoods[0], outfit: m.o.id, by, cop: h, dead: false, told: true });
      note(w, `${who} is in St. Vincent's with a knee. ${soft ? `${He(h)} says ${he(h)} fell.` : `${He(h)} has asked for a pencil.`}`, s.id);
      addSore(w, m.o.id, 10);
      remember(w, h.id, m.p.id, { kind: 'dread', act: 'had_me_beaten', w: soft ? 34 : 14 });
      x.shy = Math.max(x.shy ?? 0, w.day + weeks * 7 + (soft ? 300 : 0));
      x.aim = soft ? undefined : { at: m.o.id, until: w.day + weeks * 7 + 260 };
      if (soft) x.scared = true; else x.need = lim(x.need + 20);
      if (dealOf(w, s) && !soft) endTerms(c, s, 'broken');
      if (!soft && has(h, 'honest') && rng.chance(0.4)) startCrusade(c, s, m.o, 'a night outside a garage');
      m.p.rep.menace = Math.min(100, m.p.rep.menace + 5);
      paper(w, `${who} was beaten outside ${his(h)} own garage while ${he(h)} was looking for ${his(h)} key. ${He(h)} told the doctors that ${he(h)} fell. The doctors asked how far.`, [h], 4, true, `${cap(s.kind === 'captain' ? 'police captain' : SEAT_DEFS[s.kind].label.toLowerCase())} beaten`, 'law');
      return `${you ? 'You did it yourself, with a borrowed ball bat,' : `${name} and a cousin met ${him(h)} outside ${his(h)} garage,`} while ${he(h)} was looking for ${his(h)} key. ${you ? 'You were' : 'They were'} careful of the face. ${He(h)}'s got a knee that'll tell ${him(h)} the weather from now on. ${soft ? `${He(h)}'s had visitors all week, and has told every one of them that ${he(h)} fell. They say ${he(h)}'s asked about ${his(h)} pension.` : `${He(h)} told the nurse ${he(h)}'d be back by the first of the month after next. Then ${he(h)} asked for a pencil, and for the list of your doors.`}${tail}`;
    }
    addSore(w, m.o.id, 9); x.aim = { at: m.o.id, until: w.day + 230 };
    if (dealOf(w, s)) endTerms(c, s, 'broken');
    if (you) { addHeat(m.p, 26); addOutfitHeat(m.o, 6); return `${who} had been a heavyweight in the police games, and nobody had thought to mention it. You got away over a wall, with one shoe. They've got the shoe. A detective is taking it round the shops.${tail}`; }
    jail(c, by, rng.int(1, 3), `an assault on ${who}`); w.metrics.arrests++;
    return `${who} had been a heavyweight in the police games, and nobody had thought to mention it. ${name} was driven to the station in the back of ${his(h)} own car, asleep. It's ${numberWord(by.prisonUntil ? Math.max(1, Math.round((by.prisonUntil - w.day) / 365)) : 2)} years. Everybody at ${placeOf(s)} has been in to look at ${him(by)}.${tail}`;
  }

  // the loudest
  const tail = unasked(c, m, 22);
  if (rng.chance(killOdds(by, s, h))) {
    const where = rng.pick(['on the steps of his own house, with the milk'.replace('his', his(h)), 'getting out of a barber\'s chair', 'on the platform, with the evening paper', 'outside St. Brendan\'s, in the rain']);
    murder(c, by, h, { place: where, reason: `${placeOf(s)} was in the way` });
    const hunt = huntOn(w); if (hunt) hunt.known = true;
    if (isAlive(h)) return `${who} had a lucky day, and nobody can explain it.`;
    m.p.rep.menace = Math.min(100, m.p.rep.menace + 9);
    return `It was done ${where}. ${you ? 'You' : name} said ${he(h)} looked surprised, and then annoyed. By eight o'clock every policeman in New Harrow knew. By nine they'd started.${tail}`.replace('You said', 'You\'ll remember that');
  }
  addSore(w, m.o.id, 18); addOutrage(w, 6, m.o.id); x.aim = { at: m.o.id, until: w.day + 300 };
  if (dealOf(w, s)) endTerms(c, s, 'broken');
  addHeat(by, 30); addOutfitHeat(m.o, 9);
  if (!bigMatter(w, m.o) && s.weight >= 4 && rng.chance(0.6)) brew(c, m.o, 'city', `the shots at ${who}`);
  if (!you && rng.chance(0.55)) { jail(c, by, rng.int(12, 22), `the attempt on ${who}`); w.metrics.arrests++; }
  paper(w, `Two shots were fired at ${who} as ${he(h)} was getting into ${his(h)} car. One hit a mailbox and the other hit ${his(h)} hat. ${He(h)} wore the hat to the press conference.`, [h], 4, true, `Shots fired at ${s.kind === 'captain' ? 'a police captain' : `the ${SEAT_DEFS[s.kind].label.toLowerCase()}`}`, 'law');
  return `Two shots, and the mailbox was hit, and ${who}'s hat. ${He(h)} wore the hat to the press conference, with a finger through it. ${by.inside ? `They had ${name} before the smoke cleared. ${He(by)} got ${numberWord(Math.round((by.prisonUntil! - w.day) / 365))} years, and hasn't said whose idea it was.` : `${you ? 'You' : name} got clear. The hat's been put in a glass case at ${placeOf(s)}.`}${tail}`;
}
const His0 = (p: Person) => cap(his(p));

// ---------------------------------------------------------------- the other houses do it as well

/** Four times a year. A captain who has gone after somebody is dealt with, and now and then it is a captain the player was fond of. */
export function othersMove(c: Ctx) {
  const { w, rng } = c, m = mine(w), you = me(w)?.outfitId;
  for (const o of liveOutfits(w)) {
    if (o.id === you || !rng.chance(0.045)) continue;
    const rich = o.cash + Math.max(0, o.clean) > 4000;
    // first the man who has made them his business, then the one who has been through their doors, then a friend of an enemy's
    const foe = desks(w).find((s) => s.crusade?.against === o.id && holderOf(w, s)), pest = desks(w).find((s) => { const x = w.force?.pre[s.id]; return x && x.who === s.holder && x.aim?.at === o.id && x.last !== undefined && w.day - x.last < 200 && s.payroll[o.id] === undefined; });
    const spite = m && you !== undefined && you !== null && (o.grudges?.[you] ?? 0) >= 30 ? desks(w).find((s) => { const d = dealOf(w, s); return d && d.trust >= 45; }) : undefined;
    const s = foe ?? (spite && rng.chance(0.5) ? spite : pest) ?? spite;
    const h = s && holderOf(w, s);
    if (!s || !h || h.houseId === w.player.houseId || s.kin !== undefined) continue;
    const friends = seatsOf(w).filter((x) => (x.kind === 'mayor' || x.kind === 'council' || x.kind === 'ward') && holdOf(w, x, o.id) !== 'neutral' && holdOf(w, x, o.id) !== 'crusader');
    const near = m ? placesOn(w, m.o.id, s).length > 0 || s.hoods.includes(m.p.hood) : false;
    if (friends.length && rich && rng.chance(0.6)) {
      o.cash -= Math.min(Math.max(0, o.cash), cost(w, 380));
      reseat(c, s, 'moved', o.id);
      if (near || dealOf(w, s)) note(w, `${callHim(h)} has been given ${rng.pick(POSTINGS)}. It was ${o.name} who asked for it.`, s.id);
    } else if (rich && (h.secrets.length || Object.keys(s.payroll).length) && rng.chance(0.5)) {
      reseat(c, s, 'papers', o.id, rng.chance(0.4) ? 'school' : undefined);
      w.metrics.scandals++;
      paper(w, `${cap(rng.pick(PAPERS).name)} printed a page out of a ledger with ${callHim(h)}'s initials against every Friday. ${He(h)} said it was a smear, and then ${he(h)} said it was a misunderstanding, and then ${he(h)} handed in ${his(h)} badge. In ${w.hoods[s.hoods[0]].name} they say ${o.name} paid for the photograph.`, [h], 3, true, 'A captain resigns', 'scandal');
    } else if (rng.chance(0.25)) {
      const x = preOf(w, s); x.shy = undefined; h.health = Math.max(25, h.health - 30);
      felt(c, s, o.id, 14); addSore(w, o.id, 8);
      paper(w, `${callHim(h)} of ${house9(s)} was beaten outside ${his(h)} garage. ${He(h)} says ${he(h)} fell. ${cap(o.name)} sent flowers, which was thought to be in poor taste.`, [h], 3, true, 'Police captain beaten', 'law');
    }
  }
}
