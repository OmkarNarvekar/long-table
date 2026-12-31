// Wars as campaigns: the neighbourhoods fought over and the skirmishes in them, how each side means to fight, the men
// who go to ground and the men sent to find them, and the letters a war puts on the player's desk.
import { Caller, type Offer } from './directors/caller';
import type { Outfit, Person, War, WarFront, WarPosture, World } from './types';
import { chron, has, isAlive, isInside, P, skill, type Ctx } from './world';
import { members } from './outfits';
import { He, nm, numberWord } from './text';
import { outfitStrength } from './family';
import { beating, murder } from './acts';
import { addHeat as hoodHeat, claimVenue, hoodShares, moveSentiment } from './street';
import { recordLoss, startOp } from './ops';
import { delegated, raise } from './events';
import { civicDebts } from './favours';
import { rules } from './ext';
import { owns } from './kit';
import { closeBook, placeTakenBy } from './warbook';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const me = (w: World) => w.people[w.player.charId];

export const POSTURES: WarPosture[] = ['hit', 'streets', 'head', 'mattresses', 'earn', 'talk'];
export const POSTURE_LABEL: Record<WarPosture, string> = {
  hit: 'Go after their men', streets: 'Take the street', head: 'Go for the head', mattresses: 'Go to the mattresses', earn: 'Keep earning', talk: 'Look for a table',
};
export const POSTURE_HINT: Record<WarPosture, string> = {
  hit: 'Cars go out at night after their soldiers and capos. More of theirs die; more of yours too.',
  streets: 'Men on every corner of the neighbourhoods in dispute. The fronts move your way; the fights are in the open.',
  head: 'Find where their leaders sleep and go for them. Slow, and it ends wars.',
  mattresses: 'Your men sleep in safe houses and eat out of pots. Fewer losses; less money; the fronts slip.',
  earn: 'Keep the rackets open and the money coming. The war goes on at its own pace.',
  talk: 'Let it be known you would sit down. Fewer killings, and a table sooner.',
};
export const POSTURE_WORD: Record<WarPosture, string> = { hit: 'going after their men', streets: 'fighting for the street', head: 'hunting their leaders', mattresses: 'at the mattresses', earn: 'keeping the money coming', talk: 'looking for a table' };
const FRONT_F: Record<WarPosture, number> = { streets: 1.4, hit: 1.15, head: 1, earn: 0.9, talk: 0.85, mattresses: 0.7 };

export const isHiding = (w: World, p: Person | undefined) => !!p && p.hiding !== undefined && p.hiding > w.day;
export const sideOf = (war: War, oid: number | null | undefined): 'a' | 'b' | undefined => (oid === war.a ? 'a' : oid === war.b ? 'b' : undefined);
export function postureOf(war: War, oid: number): WarPosture { const s = sideOf(war, oid); return (s && war.posture?.[s]) || 'hit'; }

export function diary(war: War, day: number, text: string) {
  (war.diary ??= []).push({ day, text });
  if (war.diary.length > 30) war.diary.splice(0, war.diary.length - 30);
}

// ---------------------------------------------------------------- the fronts

/** Where a war will be fought: the neighbourhoods both sides hold a piece of, or the nearest ground between them. */
export function initFronts(c: Ctx, war: War) {
  const { w } = c;
  const a = w.outfits[war.a], b = w.outfits[war.b];
  war.fronts = [];
  war.found ??= []; war.diary ??= []; war.skirmishes ??= 0;
  if (!a || !b) return;
  const tiers = new Map<number, { a: number; b: number }>();
  for (const v of w.venues) {
    if (v.owner !== a.id && v.owner !== b.id) continue;
    const t = tiers.get(v.hood) ?? { a: 0, b: 0 };
    if (v.owner === a.id) t.a += v.tier; else t.b += v.tier;
    tiers.set(v.hood, t);
  }
  const shared = [...tiers.entries()].filter(([, t]) => t.a > 0 && t.b > 0).sort((x, y) => (y[1].a + y[1].b) - (x[1].a + x[1].b)).map(([h]) => h).slice(0, 3);
  const picked = new Set<number>(shared);
  if (picked.size < 2) {
    const near = (from: number[], to: number[]) => {
      let best: number | undefined, bd = 1e9;
      for (const h of to) for (const g of from) { const d = Math.hypot(w.hoods[h].x - w.hoods[g].x, w.hoods[h].y - w.hoods[g].y); if (d < bd && !picked.has(h)) { bd = d; best = h; } }
      return best;
    };
    const intoB = near(a.turf, b.turf), intoA = near(b.turf, a.turf);
    if (intoB !== undefined) picked.add(intoB);
    if (intoA !== undefined && picked.size < 3) picked.add(intoA);
  }
  for (const h of picked) {
    const sh = hoodShares(w, h);
    war.fronts.push({ hood: h, p: clamp(((sh.get(a.id) ?? 0) - (sh.get(b.id) ?? 0)) * 45, -35, 35), since: w.day });
  }
  war.posture = { a: 'hit', b: aiPosture(c, war, b, a, 'b') };
}

/** Monthly, for each war: postures, the fronts, men going to ground and men being found, and the player's letters. */
export function warCampaign(c: Ctx, war: War) {
  const { w, rng } = c;
  const a = w.outfits[war.a], b = w.outfits[war.b];
  if (!a || !b || war.ended) return;
  if (!war.fronts) initFronts(c, war);
  for (const [mine, them, side] of [[a, b, 'a'], [b, a, 'b']] as const) {
    const boss = P(w, mine.boss);
    const playerRuns = !!boss && boss.id === w.player.charId && !delegated(w, 'war') && !w.player.auto;
    const cur = war.posture?.[side];
    if (!playerRuns && (!cur || rng.chance(0.3))) setPosture(c, war, mine, aiPosture(c, war, mine, them, side));
  }
  const ma = members(w, a), mb = members(w, b);
  for (const f of war.fronts ?? []) if (f.ended === undefined) front(c, war, f, a, b, ma, mb);
  if ((war.fronts ?? []).every((f) => f.ended !== undefined) && (war.fronts?.length ?? 0) < 5) openFront(c, war, a, b);
  hide(c, war, a, ma);
  hide(c, war, b, mb);
  hunt(c, war, a, b, mb);
  hunt(c, war, b, a, ma);
}

function openFront(c: Ctx, war: War, a: Outfit, b: Outfit) {
  const { w } = c;
  const used = new Set((war.fronts ?? []).map((f) => f.hood));
  const winner = war.fronts?.length ? war.fronts[war.fronts.length - 1].won : undefined;
  const [att, def] = winner === b.id ? [b, a] : [a, b];
  let best: number | undefined, bd = 1e9;
  for (const h of def.turf) for (const g of att.turf) {
    if (used.has(h)) continue;
    const d = Math.hypot(w.hoods[h].x - w.hoods[g].x, w.hoods[h].y - w.hoods[g].y);
    if (d < bd) { bd = d; best = h; }
  }
  if (best === undefined) return;
  (war.fronts ??= []).push({ hood: best, p: att.id === war.a ? 10 : -10, since: w.day });
  diary(war, w.day, `The war moved into ${w.hoods[best].name}.`);
}

/** How strong an outfit is in one neighbourhood: its places, its men who live there, the fear it is held in. */
function strengthIn(w: World, o: Outfit, hood: number, posture: WarPosture, men: Person[]): number {
  let s = 0;
  for (const v of w.venues) if (v.hood === hood && v.owner === o.id) s += v.tier * 1.5;
  for (const m of men) {
    if (m.hood !== hood || isInside(w, m)) continue;
    s += (m.rank === 'capo' ? 3 : m.rank === 'soldier' ? 2 : m.rank === 'associate' ? 1 : 1.5) * (isHiding(w, m) ? 0.3 : 1);
  }
  const st = w.hoodState[hood]?.sent[o.id];
  if (st) s += Math.max(0, st.fear) / 15 + Math.max(0, st.respect) / 25;
  s += outfitStrength(w, o) / 12;
  return s * FRONT_F[posture];
}

function front(c: Ctx, war: War, f: WarFront, a: Outfit, b: Outfit, ma: Person[], mb: Person[]) {
  const { w, rng } = c;
  const pa = postureOf(war, a.id), pb = postureOf(war, b.id);
  const sa = strengthIn(w, a, f.hood, pa, ma), sb = strengthIn(w, b, f.hood, pb, mb);
  const delta = (sa - sb) / Math.max(4, sa + sb) * 28 + rng.gauss() * 7 + (f.push ?? 0);
  f.push = undefined;
  f.p = clamp(f.p + delta, -100, 100);
  const sk = 0.28 + (pa === 'streets' || pb === 'streets' ? 0.2 : 0) + (pa === 'hit' || pb === 'hit' ? 0.06 : 0) - (pa === 'mattresses' && pb === 'mattresses' ? 0.18 : 0) - (pa === 'talk' && pb === 'talk' ? 0.18 : 0);
  if (rng.chance(sk)) skirmish(c, war, f, delta >= 0 ? a : b, delta >= 0 ? b : a, delta >= 0 ? ma : mb, delta >= 0 ? mb : ma);
  if (f.p >= 60) breakLine(c, war, f, a, b);
  else if (f.p <= -60) breakLine(c, war, f, b, a);
}

/** Men from each side meet on the street. Mostly fists and bats; sometimes a gun; now and then a funeral. */
function skirmish(c: Ctx, war: War, f: WarFront, win: Outfit, lose: Outfit, wm: Person[], lm: Person[]) {
  const { w, rng } = c;
  const fit = (m: Person) => !isInside(w, m) && !isHiding(w, m) && m.id !== w.player.charId && (m.rank === 'soldier' || m.rank === 'associate' || m.rank === 'capo');
  const ws = wm.filter(fit), ls = lm.filter(fit);
  if (!ws.length || !ls.length) return;
  const near = (arr: Person[]) => { const local = arr.filter((m) => m.hood === f.hood); return rng.pick(local.length ? local : arr); };
  const x = near(ws), y = near(ls);
  const v = w.venues.find((q) => q.hood === f.hood && (q.owner === win.id || q.owner === lose.id));
  const street = v?.street ?? 'the avenue';
  const hood = w.hoods[f.hood]?.name ?? 'the neighbourhood';
  const roll = rng.next();
  let text: string;
  if (roll < 0.04) {
    murder(c, x, y, { reason: 'the war', place: `outside ${v?.name ?? 'a bar'} on ${street}` });
    recordLoss(w, war.id, y);
    text = `${nm(y)} of ${lose.name} was shot dead outside ${v?.name ?? 'a bar'} on ${street}, in ${hood}. ${nm(x)} of ${win.name} was seen walking away, not fast.`;
  } else if (roll < 0.3) {
    y.health = Math.max(5, y.health - rng.int(15, 40));
    text = `Shots on ${street} in ${hood}: ${nm(y)} of ${lose.name} was hit in the leg and dragged into a doorway by ${y.sex === 'm' ? 'his' : 'her'} friends.`;
  } else {
    beating(c, x, y, `on ${street}`);
    text = `${cap(numberWord(rng.int(2, 4)))} of ${win.name} caught ${nm(y)} of ${lose.name} outside ${v?.name ?? 'a candy store'} on ${street}. ${He(y)} went to the hospital.`;
  }
  hoodHeat(w, f.hood, 5);
  moveSentiment(w, f.hood, win.id, 0, 2);
  moveSentiment(w, f.hood, lose.id, 0, -1);
  war.skirmishes = (war.skirmishes ?? 0) + 1;
  w.metrics.skirmishes++;
  diary(war, w.day, text);
}

/** The line breaks: a place changes hands, and when the last one goes, the neighbourhood does. */
function breakLine(c: Ctx, war: War, f: WarFront, win: Outfit, lose: Outfit) {
  const { w, rng } = c;
  const hood = w.hoods[f.hood]?.name ?? 'the neighbourhood';
  const vs = w.venues.filter((v) => v.hood === f.hood && v.owner === lose.id).sort((x, y) => y.tier - x.tier);
  const close = () => {
    f.ended = w.day; f.won = win.id;
    w.metrics.frontsWon++;
    diary(war, w.day, `${hood} belongs to ${win.name} now.`);
    chron(w, { kind: 'war', head: `${cap(win.name)} takes ${hood} from ${lose.name}`, text: `${cap(lose.name)} has nothing left in ${hood}. The shopkeepers on ${rng.pick(w.venues.filter((v) => v.hood === f.hood).map((v) => v.street).concat(['the avenue']))} pay ${win.name} now, and say good morning to different men.`, people: [], houses: [], weight: 3, public: true });
  };
  if (!vs.length) { close(); return; }
  const v = vs[0];
  claimVenue(c, v, win);
  const mgr = members(w, win).find((m) => m.hood === f.hood && (m.rank === 'soldier' || m.rank === 'capo') && !isInside(w, m));
  if (mgr) { v.manager = mgr.id; placeTakenBy(w, v, mgr.id); }
  moveSentiment(w, f.hood, win.id, -1, 5);
  (lose.grudges ??= {})[win.id] = (lose.grudges[win.id] ?? 0) + 15;
  w.metrics.takeovers++;
  if (vs.length === 1) close();
  else { f.p = win.id === war.a ? 25 : -25; diary(war, w.day, `${cap(win.name)} took ${v.name} on ${v.street}, in ${hood}.`); }
}

// ---------------------------------------------------------------- postures

export function setPosture(c: Ctx, war: War, o: Outfit, p: WarPosture): string {
  const { w, rng } = c;
  const side = sideOf(war, o.id);
  if (!side) return '';
  const cur = war.posture?.[side];
  (war.posture ??= {})[side] = p;
  if (p === 'mattresses') o.mattresses = Math.max(o.mattresses ?? 0, w.day + rng.int(80, 130));
  else if (cur === 'mattresses' && o.mattresses && o.mattresses > w.day) o.mattresses = undefined;
  if (cur !== p && cur) diary(war, w.day, `${cap(o.name)}: ${POSTURE_WORD[p]}.`);
  return ({
    hit: 'Two cars go out after midnight, and keep going out.',
    streets: 'Every corner in the disputed neighbourhoods has your men on it, with their coats open.',
    head: 'The word went out: find where their capos sleep. Whoever finds it will be remembered.',
    mattresses: 'The men are sleeping over a laundry and a funeral parlour. Nobody goes home.',
    earn: 'The rackets stay open. The war will keep.',
    talk: 'The consigliere let it be known, through a priest, that you would listen.',
  } as Record<WarPosture, string>)[p];
}

function aiPosture(c: Ctx, war: War, mine: Outfit, them: Outfit, side: 'a' | 'b'): WarPosture {
  const { w, rng } = c;
  const boss = P(w, mine.boss);
  const b = (t: string) => !!boss && has(boss, t);
  const lost = war.losses[side], dealt = war.losses[side === 'a' ? 'b' : 'a'];
  const ratio = outfitStrength(w, mine) / Math.max(1, outfitStrength(w, them));
  const months = (w.day - war.started) / 30.44;
  const losingGround = (war.fronts ?? []).some((f) => f.ended === undefined && (side === 'a' ? f.p < -30 : f.p > 30));
  const opts: [WarPosture, number][] = [
    ['hit', 1 + (ratio > 1.1 ? 1 : 0) + (b('hotblooded') ? 0.6 : 0) + (b('cruel') ? 0.3 : 0)],
    ['mattresses', (lost > dealt + 1 ? 1.5 : 0.2) + (b('patient') ? 0.4 : 0) + (b('paranoid') ? 0.4 : 0)],
    ['streets', (losingGround ? 1 : 0.3) + (mine.kind === 'gang' || mine.kind === 'crew' ? 0.5 : 0)],
    ['head', (months > 4 && ratio > 0.9 ? 0.8 : 0.1) + (b('vindictive') ? 0.6 : 0) + (b('cruel') ? 0.3 : 0)],
    ['earn', (mine.cash < 0 ? 1.5 : 0.2) + (b('greedy') ? 0.4 : 0) + (b('modern') ? 0.2 : 0)],
    ['talk', (lost > dealt + 2 ? 1 : 0.1) + (months > 12 ? 0.6 : 0) + (b('forgiving') ? 0.4 : 0) + (b('merciful') ? 0.3 : 0)],
  ];
  return rng.weighted(opts, (x) => x[1])?.[0] ?? 'hit';
}

/** How hard each side pushes, by posture: used by the monthly war round in ops.ts. */
export const POSTURE_AGGRESSION: Record<WarPosture, number> = { hit: 0.12, head: 0.06, streets: -0.04, earn: -0.15, talk: -0.25, mattresses: -0.12 };

// ---------------------------------------------------------------- men in hiding, and the men who find them

function hide(c: Ctx, war: War, o: Outfit, men: Person[]) {
  const { w, rng } = c;
  const posture = postureOf(war, o.id);
  for (const m of men) {
    if (!(m.rank === 'capo' || m.rank === 'underboss' || m.rank === 'consigliere' || m.rank === 'boss')) continue;
    if (m.id === w.player.charId || isHiding(w, m) || isInside(w, m)) continue;
    const wanted = w.ops.some((op) => !op.done && op.war === war.id && op.target === m.id && op.leaked);
    const p = (posture === 'mattresses' ? 0.3 : 0.02) + (wanted ? 0.45 : 0) + (m.rank === 'boss' ? 0.08 : 0) + (has(m, 'paranoid') ? 0.1 : 0) - (has(m, 'proud') ? 0.08 : 0) + (has(m, 'coward') ? 0.2 : 0);
    if (rng.chance(p)) {
      m.hiding = w.day + rng.int(60, 150);
      w.metrics.hidden++;
      if (m.rank !== 'capo' || rng.chance(0.3)) diary(war, w.day, `${nm(m)} of ${o.name} stopped going home at night.`);
    }
  }
}

const SAFEHOUSE = ['a room over a bakery on {street}', 'his sister-in-law\'s apartment on {street}', 'a farmhouse out past the airfield', 'the back of a funeral parlour on {street}', 'a hotel by the racetrack, under his wife\'s maiden name', 'a boarding house near the piers'];

function hunt(c: Ctx, war: War, mine: Outfit, them: Outfit, theirs: Person[]) {
  const { w, rng } = c;
  const hidden = theirs.filter((m) => isHiding(w, m) && !(war.found ?? []).includes(m.id));
  if (!hidden.length) return;
  const posture = postureOf(war, mine.id);
  const best = Math.max(0, ...members(w, mine).filter((m) => m.rank === 'capo' || m.rank === 'underboss' || m.rank === 'consigliere').map((m) => skill(m, 'cunning')));
  const turned = theirs.some((x) => x.turned && x.turned.outfit === mine.id);
  for (const t of hidden) {
    const p = 0.05 + best / 150 + Math.min(4, civicDebts(w, mine.id, t.hood).length) * 0.03 + (posture === 'head' ? 0.1 : 0) + (turned ? 0.12 : 0);
    if (!rng.chance(p)) continue;
    (war.found ??= []).push(t.id);
    w.metrics.found++;
    const street = w.venues.find((v) => v.hood === t.hood)?.street ?? 'a side street';
    const where = rng.pick(SAFEHOUSE).replace('{street}', street).replace(/\bhis\b/g, t.sex === 'm' ? 'his' : 'her');
    diary(war, w.day, `${cap(mine.name)} found where ${nm(t)} is sleeping: ${where}.`);
    if (t.id === w.player.charId) raise(c, 'notice', { title: 'They know where you sleep', text: `A boy who runs numbers for the outfit came up the back stairs out of breath: men from ${mine.name} were asking about ${where}, by name. It is time to sleep somewhere else.` });
    if ((posture === 'head' || posture === 'hit' && rng.chance(0.4)) && !w.ops.some((op) => !op.done && op.target === t.id && op.outfit === mine.id)) {
      const shooter = members(w, mine).filter((m) => (m.rank === 'soldier' || m.rank === 'associate') && !isInside(w, m) && m.id !== w.player.charId).sort((x, y) => skill(y, 'nerve') - skill(x, 'nerve'))[0];
      if (shooter) { const op = startOp(c, mine, 'hit', shooter, { target: t.id, war: war.id }); if (op) op.progress = 45; }
    }
  }
}

/** A man who is hiding is hard to hit, unless the other side has found him. Used by the hit operation. */
export function hidingPenalty(w: World, t: Person, warId?: number): number {
  if (!isHiding(w, t)) return 0;
  const war = warId !== undefined ? w.wars.find((x) => x.id === warId) : undefined;
  if (war?.found?.includes(t.id) || w.wars.some((x) => !x.ended && x.found?.includes(t.id))) return -0.1;
  return 0.3;
}

/** When a war ends, the men come home and the fronts go quiet. */
export function endCampaign(w: World, war: War) {
  for (const f of war.fronts ?? []) if (f.ended === undefined) f.ended = w.day;
  for (const oid of [war.a, war.b]) {
    const o = w.outfits[oid];
    if (!o) continue;
    for (const m of members(w, o)) if (m.hiding && m.id !== w.player.charId && !w.wars.some((x) => !x.ended && x !== war && (x.a === oid || x.b === oid))) m.hiding = undefined;
  }
  war.found = [];
  closeBook(w, war);
}

// ---------------------------------------------------------------- the player's desk

const resting = (w: World, k: string) => (w.player.cool?.[k] ?? 0) > w.day, rest = (w: World, k: string, days: number) => { (w.player.cool ??= {})[k] = w.day + days; };
/** What a war has to ask of the player this month, for the Director to choose from. */
function warOffers(c: Ctx): Offer[] {
  const { w, rng } = c, pl = me(w), out: Offer[] = [];
  if (!pl || !isAlive(pl) || isInside(w, pl)) return out;
  for (const war of w.wars) {
    if (war.ended !== undefined) continue;
    const a = w.outfits[war.a], b = w.outfits[war.b], mine = pl.outfitId === a?.id ? a : pl.outfitId === b?.id ? b : undefined;
    if (!mine) continue;
    const them = mine === a ? b : a, months = (w.day - war.started) / 30.44, boss = pl.rank === 'boss';
    if (!them) continue;
    // each of them keeps quiet for a while after it has spoken, whichever war it was about
    const add = (kind: string, weight: number, days: number, x: Record<string, number> = {}) => {
      if (resting(w, kind)) return;
      out.push({ kind, weight, with: { war: war.id, ...x }, matters: 0.8, taken: () => { w.metrics.warLetters++; rest(w, kind, days); if (x.target !== undefined) rest(w, `alone:${x.target}`, 365); } });
    };
    const senior = pl.rank === 'capo' || pl.rank === 'underboss' || pl.rank === 'consigliere' || boss;
    if (!isHiding(w, pl)) add('war_ambush', (0.6 + (pl.standing > 30 ? 0.4 : 0) + (pl.rank === 'capo' ? 0.4 : 0)) * (owns(w, 'shutters') ? 0.45 : 1) * rules.atTheDoor(w), 80);   // iron shutters, a dog and a cousin on the porch
    // (the same one isn't found by himself twice in a year)
    const targets = members(w, them).filter((m) => (m.rank === 'capo' || m.rank === 'soldier') && !isInside(w, m) && !isHiding(w, m) && !resting(w, `alone:${m.id}`)).sort((x, y) => y.standing - x.standing);
    if (!boss && targets.length) add('war_chance', 1.2, 50, { target: targets[rng.int(0, Math.min(2, targets.length - 1))].id });
    const defectors = members(w, them).filter((m) => (m.rank === 'soldier' || m.rank === 'associate') && !isInside(w, m) && !has(m, 'made'));
    if (senior && defectors.length) add('war_defector', 0.6, 150, { man: rng.pick(defectors).id });
    if (boss && months >= 3) add('war_feeler', 0.8, 100);
    if ((pl.rank === 'capo' || boss) && mine.mattresses && mine.mattresses > w.day && months >= 2) add('war_restless', 0.8, 80);
  }
  return out;
}
export const WAR_CALLS = new Caller('a war of his own', { often: 0.36, alone: 0.1, offers: warOffers });
