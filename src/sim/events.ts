// Decisions put in front of the player. Two to four options; none obviously right; costs visible, outcomes not.
import { director } from './director';
import { Letter } from './directors/letter';
import { ears } from './ears';
import { fmtMonth, YEAR } from './calendar';
import type { Decision, DecisionOption, Delegation, Person, World } from './types';
import { ensureIndex, age, chron, closeKin, getRel, houseMembers, isAlive, P, remember, skill, type Ctx } from './world';
import { nm, his, He, His, yearOfDay, memoryLine, ownWords } from './text';
import { tidy } from './prose';
import { realKin } from './realkin';
import { offerMatch } from './matches';

type Ctxt = Record<string, number | string>;

const me = (c: Ctx) => c.w.people[c.w.player.charId];
const per = (c: Ctx, id: number | string | undefined) => (id === undefined ? undefined : c.w.people[Number(id)]);
/** The men who stood for a chair and did not get it, as the event was told them (a comma list of ids). */
export const lostClaimants = (c: Ctx, x: Ctxt): Person[] => String(x.lost ?? '').split(',').filter((v) => v !== '').map((v) => c.w.people[Number(v)]).filter((q): q is Person => !!q && isAlive(q));


/** True when the player has handed this part of the business to their people (or the game is running itself). */
export function delegated(w: World, d: keyof Delegation): boolean { return !!w.player.auto || !!w.player.delegate?.[d]; }

/** Raise a decision for the player. The Director decides whether it goes on the desk now; with nobody playing, or for a part of the business that
 *  he has handed over, it is answered at once (directors/standins.ts). `force`: it isn't held. */
export function raise(c: Ctx, kind: string, ctx: Ctxt, force = false) { director.bring(c, kind, ctx, force); }

const letterOf = (kind: string): Letter | undefined => { const s = director.scene(kind); return s instanceof Letter ? s : undefined; };
/** When the player hands something over, whatever was waiting on their desk for it goes with it. */
export function sweepDelegated(c: Ctx) {
  const { w } = c;
  const moving = w.pending.filter((d) => { const dom = letterOf(d.kind)?.domain; return dom && w.player.delegate?.[dom]; });
  if (!moving.length) return;
  w.pending = w.pending.filter((d) => !moving.includes(d));
  for (const d of moving) raise(c, d.kind, d.ctx);
}

/** What an option says, for the paper: a spoken line, or (when the label is a stage direction in brackets) a thing done. */
export function optionWords(label: string): { say: boolean; text: string } {
  const unquote = (x: string) => x.trim().replace(/^["“]\s*/, '').replace(/\s*["”]$/, '');
  // a price or a note after the closing quote ("I will take the one." ($1,200)) is not part of what was said
  const s0 = label.trim().replace(/(["”])\s*\([^)]*\)$/, '$1');
  const spoken = /^["“]/.test(s0);
  const s = unquote(s0);
  const m = /^\(([^)]*)\)\s*([\s\S]*)$/.exec(s);
  if (!m) return { say: true, text: s };
  const [, tag, rest] = m;
  if (spoken || /^(Cunning|Nerve|Acumen|Presence|Discretion)\b/.test(tag)) return { say: true, text: unquote(rest) };
  return { say: false, text: unquote(rest) || tag.trim() };
}
/** How the paper writes up what the player chose. */
export function choiceLine(label: string): string {
  const { say, text } = optionWords(label), said = /[.!?…]$/.test(text) ? text : `${text}.`;
  return say ? `You answered, “${said}”` : `You chose to ${said.charAt(0).toLowerCase()}${said.slice(1)}`;
}
/** True when the paper has run these words lately, so a report is not printed twice. */
function printed(w: World, body: string): boolean {
  const key = body.slice(0, 50);
  for (let i = w.chronicle.length - 1; i >= 0 && i > w.chronicle.length - 80; i--) {
    const e = w.chronicle[i];
    if (w.day - e.day > 5) break;
    if (e.text.includes(key)) return true;
  }
  return false;
}

export function resolveDecision(c: Ctx, id: number, key: string): string | void {
  const { w } = c;
  const d = w.pending.find((x) => x.id === id);
  if (!d) return;
  w.pending = w.pending.filter((x) => x.id !== id);
  const letter = letterOf(d.kind);
  const raw0 = letter?.resolve(c, d.ctx, key);
  const out = typeof raw0 === 'string' ? tidy(ownWords(w, realKin(w, raw0))) : raw0;
  if (typeof out === 'string') ears.answer?.(w, d, out);
  const opt = d.options.find((o) => o.key === key);
  if (opt && !letter?.ownPaper) {
    const head = d.title.replace(/[.!?]$/, '');
    const who = { people: [w.player.charId], houses: [w.player.houseId], weight: 1, public: false };
    if (d.options.length > 1) {
      chron(w, { kind: 'choice', text: `${head}. ${choiceLine(opt.label)}${out ? ' ' + out : ''}`, ...who });
    } else {
      // a letter with one button asks nothing, so there is no answer to write down. News goes in the paper as news, the same
      // way it does when the player has handed notices to the family; a scene with nothing to report goes in no paper at all
      const news = letter?.domain === 'notices' ? d.text.replace(/^[A-Z][a-z]+ \d{4}\. /, '') : '';
      const body = [news, typeof out === 'string' ? out : ''].filter(Boolean).join(' ');
      if (body && !printed(w, body)) chron(w, { kind: 'notice', text: `${head}. ${body}`, ...who });
    }
  }
  return out;
}

// lazy imports to avoid cycles at module-evaluation time
import * as acts from './acts';
import * as family from './family';
import * as schemes from './schemes';
import * as favours from './favours';
import * as variety from './variety';


export function payFromPurse(c: Ctx, p: Person, cost: number) {
  if (cost <= 0) return;
  const o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined;
  if (o && (p.rank === 'boss' || p.rank === 'underboss') && o.cash + o.clean >= cost) { if (o.cash >= cost) o.cash -= cost; else { o.clean -= cost - Math.max(0, o.cash); o.cash = Math.min(0, o.cash); } }
  else p.wealth -= cost;
}
export function addHeatTo(p: Person, n: number) { p.heat = Math.min(100, (p.heat ?? 0) + n); }

export function booksOpenFor(c: Ctx): boolean { const p = me(c); const o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined; return !o || family.booksOpen(c.w, o); }

export function resolvePlotAgainst(c: Ctx, plotter: Person, k: string): string | void {
  const { w, rng } = c; const p = me(c);
  for (const s of w.schemes) if (!s.done && s.owner === plotter.id && s.target === p.id) { s.done = true; s.exposed = true; }
  if (!isAlive(plotter)) return;
  if (k === 'first') { const s = schemes.startScheme(c, 'murder', p, plotter, 'self-defence'); s.progress = 55; return 'Your men are already moving, and one of them has gone out to buy new gloves.'; }
  if (k === 'confront') {
    if (rng.chance(0.3 + skill(p, 'presence') * 0.025)) { acts.reconcile(c, p, plotter, 'in the back of a restaurant'); return `${plotter.first} looked at the tablecloth for a long time, and then put out ${his(plotter)} hand. It was damp.`; }
    return `${plotter.first} denied everything, politely, and asked after your health twice. ${He(plotter)} will hurry now.`;
  }
  if (k === 'boss') {
    const boss = per(c, w.outfits[p.outfitId ?? -1]?.boss);
    if (boss && isAlive(boss)) {
      favours.grantFavour(c, boss, p, 'large', `called ${nm(plotter)} off him`);
      remember(w, plotter.id, boss.id, { kind: 'dread', act: 'threatened', w: 25 });
      return `${boss.first} sent for ${plotter.first}. Nobody knows what was said. ${plotter.first} came out sweating through a clean shirt and has stopped asking about your barber.`;
    }
  }
  p.standing = Math.max(0, p.standing - 6);
  p.prisonUntil = undefined;
  return 'You took the train upstate to a cousin\'s farm and stayed until the leaves turned. You learned to milk a cow, badly.';
}


/** Fathers bring their daughters to a man the street has heard of: some standing in the outfit, and a reputation to go with it.
 *  A son is weighed by his father's name. */
export const hasAName = (p: Person) => p.standing >= 26 && p.rep.honour + p.rep.menace + p.rep.generosity + p.rep.cunning >= 8;

/** Seasonal player events: the Telling at Easter and Christmas, schooling, matches. */
export function seasonalPlayerEvents(c: Ctx) {
  const { w, rng } = c;
  const p = me(c);
  if (!isAlive(p)) return;
  const m = new Date(Date.UTC(1920, 0, 1) + w.day * 86400000).getUTCMonth();
  const house = w.houses[w.player.houseId];
  if ((m === 3 || m === 11) && house) {
    const elders = houseMembers(w, house.id).filter((x) => age(w, x) >= 45);
    const elder = elders.sort((a, b) => a.born - b.born)[0];
    if (elder) {
      const g = elderGrievance(c, elder);
      if (g) {
        const occasion = `${variety.tellingOccasion(house.heritage, m === 3)}, ${yearOfDay(w.day)}`;
        const text = `${occasion.charAt(0).toUpperCase()}${occasion.slice(1)}. ${variety.tellingOpening(w, elder, house.heritage, occasion, yearOfDay(g.day))}\n\n${memoryLine(w, elder, g, false)}\n\nThe youngest ones have heard it before. They listen anyway.`;
        raise(c, 'telling', { occasion, text, elder: elder.id });
      }
    }
  }
  // schooling: each child at eight
  for (const k of p.children.map((id) => w.people[id])) {
    if (!isAlive(k)) continue;
    if (age(w, k) === 8 && !k.upbringing && rng.chance(0.25)) raise(c, 'upbringing', { child: k.id });
  }
  // a match, now and then, for the player or the player's sons: but a father does not bring his daughter to a nobody
  if (rng.chance(0.05) && hasAName(p)) {
    // a house in the life with somebody to marry; and only if there is none, a girl from the wider city
    if (offerMatch(c)) return;
    const grooms = [p, ...p.children.map((id) => w.people[id])].filter((g) => isAlive(g) && g.sex === 'm' && age(w, g) >= 19 && age(w, g) <= 40 && !isAlive(P(w, g.spouse)));
    const groom = grooms[0];
    if (groom) {
      const brides = Object.values(w.houses).filter((h) => !h.civilian && h.id !== house.id).flatMap((h) => houseMembers(w, h.id))
        .filter((b) => b.sex === 'f' && b.birthHouse === b.houseId && age(w, b) >= 17 && age(w, b) <= 30 && !isAlive(P(w, b.spouse)) && b.tier === 'full');
      if (brides.length) raise(c, 'marriage_offer', { groom: groom.id, bride: rng.pick(brides).id });
      else {
        const any = Object.values(w.people).filter((b) => isAlive(b) && b.sex === 'f' && b.heritage === groom.heritage && age(w, b) >= 17 && age(w, b) <= 30 && !isAlive(P(w, b.spouse)) && b.houseId !== house.id);
        if (any.length) raise(c, 'marriage_offer', { groom: groom.id, bride: rng.pick(any).id });
      }
    }
  }
}

function elderGrievance(c: Ctx, elder: Person) {
  const { w } = c;
  let best: import('./types').Memory | undefined;
  for (const b of ensureIndex(w).relsBy.get(elder.id) ?? []) {
    const r = getRel(w, elder.id, b);
    if (!r) continue;
    for (const m of r.mems) if ((m.kind === 'wound' || m.kind === 'humiliation' || m.kind === 'betrayal') && m.w0 >= 25 && (!best || m.w > best.w)) best = m;
  }
  return best;
}


// ---------------------------------------------------------------- letters written by other modules
// The letters are cards (cards/), which their sub-directors bring. A mechanic with a letter whose answers it works out as it is read
// registers it from its own files (directors/window.ts).
export { registerSpecs, type Spec as EventSpec } from './directors/window';
export type EventCtx = Ctxt;
/** Two letters that share a name without saying so: one has been written over the other, which is how a gang leader came to be told
 *  about nobody at all. `npm run check:letters` fails on it. A letter that means to do it says `replaces`. */
export const clashes = director.clashes;
/** Every letter there is, by name. */
export const letterKinds = () => director.names();
export const evOpt = (key: string, label: string, hint?: string, req?: string): DecisionOption => ({ key, label, hint, req });
export const evMonth = (c: Ctx) => fmtMonth(c.w.day);
export { closeKin, His, YEAR };
