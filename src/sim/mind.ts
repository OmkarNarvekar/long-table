// The character mind. Each month a person weighs what they could do, by their own lights, and does one thing.
import { lean } from './data/traits';
import type { Person, Reasoning, World } from './types';
import { age, ensureIndex, feel, getRel, has, hatred, hatredOf, isAlive, loyalty, P, remember, skill, type Ctx } from './world';
import { yearOf } from './calendar';
import { activeScheme, startScheme } from './schemes';
import { marriedTo } from './unions';
import { befriend, doFavour, gift, insult, reconcile, slap, threaten } from './acts';
import { activeFeud, definingMemory } from './hostility';
import { collects, decideCallIn, favoursOwedTo, holderOf, settleFavour } from './favours';
import { raise } from './events';
import { memoryLine } from './text';
import { heldBack, openWords } from './talk/word';

interface Option { act: string; target: number; score: number; why: string[]; run: () => void }

const ACTIVITY = 0.36;
/** What a man feels about somebody he has no history with. Read, never written. */
const NO_FEELING = { affection: 0, respect: 0, fear: 0, trust: 0 };
const HOSTILE = new Set(['insult', 'slap', 'threaten', 'plot_beating', 'plot_murder', 'plot_ruin', 'press']);

export function think(c: Ctx, p: Person) {
  const { w, rng } = c;
  if (!isAlive(p) || (p.id === w.player.charId && !w.player.auto) || p.tier !== 'full') return;
  const a = age(w, p);
  if (a < 16 || p.prisonUntil && p.prisonUntil > w.day) return;
  if (!rng.chance(ACTIVITY * (a > 70 ? 0.5 : 1))) return;
  const opts: Option[] = [];
  const idx = ensureIndex(w);
  const rels = idx.relsBy.get(p.id);
  let targets = rels ? [...rels].filter((b) => idx.alive.has(b)) : [];
  if (targets.length > 20) targets = rng.shuffle(targets).slice(0, 20);
  // the vendetta target is always in mind
  if (p.vendetta && isAlive(w.people[p.vendetta.target]) && !targets.includes(p.vendetta.target)) targets.push(p.vendetta.target);
  const busy = activeScheme(w, p.id);
  const nerve = skill(p, 'nerve'), cunning = skill(p, 'cunning');
  // what his traits make of each leaning is the same for every man he thinks about: work it out once, not once a target
  const Lm: Partial<Record<Parameters<typeof lean>[1], number>> = {};
  const L = (k: Parameters<typeof lean>[1]) => Lm[k] ?? (Lm[k] = lean(p.traits, k));
  const rising = p.ambition.kind === 'rise' || p.ambition.kind === 'chair';
  const boss = p.outfitId !== null ? P(w, w.outfits[p.outfitId]?.boss) : undefined;
  const yr = yearOf(w.day);
  const inlaws = marriedTo(w, p.houseId);   // the houses his is married to: a man thinks twice about them
  // until the 1970s a woman's violence goes through the men of her family
  const veiled = p.sex === 'f' && yr < 1970 && p.rank === 'none';
  // he gave somebody his word that he would leave one of them alone (talk/word.ts)
  const pledged = w.words?.length ? openWords(w).filter((x) => x.by === p.id && x.what === 'leave') : [];
  const recent = (tid: number) => p.why.some((x) => x.target === tid && w.day - x.day < 180 && HOSTILE.has(x.act));

  // and so is his nature
  const isCruel = has(p, 'cruel'), isDevout = has(p, 'devout'), isGenerous = has(p, 'generous'), isGreedy = has(p, 'greedy'), isParanoid = has(p, 'paranoid'), isPatient = has(p, 'patient'), isPhilanderer = has(p, 'philanderer'), isProud = has(p, 'proud'), isVindictive = has(p, 'vindictive');
  for (const tid of targets) {
    const t = w.people[tid];
    const ta = age(w, t);
    if (ta < 14) continue;
    const rl = getRel(w, p.id, tid);
    const f = rl ? rl.f : NO_FEELING;
    let h = rl && !p.friends?.includes(tid) ? hatredOf(rl) : 0;   // a sworn friend is not plotted against
    if (h > 12 && pledged.length && pledged.some((x) => x.who === tid) && heldBack(w, p, tid)) h = 12;   // he has given his word, and he keeps it
    const kin = t.houseId === p.houseId;
    const sameOutfit = p.outfitId !== null && t.outfitId === p.outfitId;
    const isVend = p.vendetta?.target === tid;
    const feud = activeFeud(w, p.houseId, t.houseId);
    const held = inlaws ? (inlaws.get(t.houseId)?.hold ?? 0) / 100 : 0;
    const hWhy = `hatred:${tid}:${Math.round(h)}`;
    const tStand = t.standing - p.standing;

    // --- warmth
    if (h < 25 && !isVend && t.vendetta?.target !== p.id) {
      let s = 3 * L('social') + Math.max(0, f.affection) * 0.04 + (rising ? Math.max(0, tStand) * 0.12 : 0) - h * 0.2 + (kin ? -1.5 : 0);
      opts.push({ act: 'befriend', target: tid, score: s, why: [rising && tStand > 0 ? 'wants friends above him' : 'enjoys the company'], run: () => befriend(c, p, t) });
      // a man behind a wall cannot be helped with a landlord or a doctor: no favours pile up on the inmates
      if (p.wealth > 150 && !t.inside && !(t.prisonUntil && t.prisonUntil > w.day)) {
        s = 2.2 * L('favour') * L('kindness') + (tStand > 10 ? 3 + (rising ? 3 : 0) : 0) + f.affection * 0.03 - h * 0.3 + (t.wealth < 80 ? 2 : 0) - (isGreedy ? 2 : 0) - (kin ? 3 : 0);
        const big = p.wealth > 2500 && tStand > 20;
        opts.push({ act: 'favour', target: tid, score: s, why: [tStand > 10 ? 'a favour to a man who can repay it' : 'helping someone in need', ...(isGenerous ? ['Generous'] : [])], run: () => doFavour(c, p, t, big ? 'large' : 'small') });
      }
      if (p.wealth > 600 && t.wealth < 100) opts.push({ act: 'gift', target: tid, score: 1.5 * L('kindness') - 1, why: ['a family in need'], run: () => gift(c, p, t, 100 + Math.round(p.wealth * 0.05)) });
    }

    // --- hostility
    if (veiled && h > 30) {
      const men = closeKinMen(w, p);
      if (men.length) opts.push({ act: 'press', target: tid, score: h * 0.08 + (isVindictive ? 3 : 0) - 3, why: [hWhy, 'will not let the men forget'], run: () => pressKin(c, p, t, men) });
    }
    if (h > 12 && !veiled) {
      const fearT = f.fear * 0.1 + (recent(tid) ? 6 : 0);
      const insultS = (h * 0.16 + (isProud && tStand > -15 ? 2.5 : 0)) * L('insult') - fearT - 6 - (kin ? 4 : 0);
      opts.push({ act: 'insult', target: tid, score: insultS, why: [hWhy], run: () => insult(c, p, t) });
      const slapS = h * 0.13 * L('insult') * L('violence') + nerve * 0.18 - fearT * 1.4 - 8.5 - (kin ? 6 : 0) - (t.traits.includes('made') && !p.traits.includes('made') ? 5 : 0);
      opts.push({ act: 'slap', target: tid, score: slapS, why: [hWhy, `Nerve ${nerve}`], run: () => slap(c, p, t) });
      const thrS = h * 0.1 + (isCruel ? 2.5 : 0) + nerve * 0.12 - fearT - 7 - (kin ? 5 : 0);
      opts.push({ act: 'threaten', target: tid, score: thrS, why: [hWhy], run: () => threaten(c, p, t, isCruel && t.children.length > 0) });
    }
    if (!busy && h > 25 && !veiled) {
      const prot = (t.traits.includes('made') && !(sameOutfit && boss?.id === p.id) ? 5 : 0) + (t.rank === 'boss' ? 8 : 0);
      const beatS = h * 0.17 * L('violence') * (0.4 + nerve / 16) - 8 - f.fear * 0.1 - prot - (kin ? 10 : 0) - (sameOutfit ? 3 : 0) - (t.sex === 'f' ? 12 : 0) - (recent(tid) ? 6 : 0) - held * 6;
      opts.push({ act: 'plot_beating', target: tid, score: beatS, why: [hWhy, `Nerve ${nerve}`], run: () => startScheme(c, 'beating', p, t, 'an answer for what he did') });
    }
    if (!busy && !veiled && (h > 45 || isVend || (feud && feud.heat > 30))) {
      let killS = (h * 0.24 + (isVend ? 22 : 0) + (feud ? feud.heat * 0.18 : 0)) * L('violence') * (0.45 + nerve / 18) - 20
        - (p.fear === 'bullet' ? 4 : 0) - (p.fear === 'prison' ? 3 : 0) - (isDevout ? 3 : 0) - (t.rank === 'boss' ? 8 : 0) - (kin ? 25 : 0) - f.fear * 0.06 - (sameOutfit && t.traits.includes('made') ? 6 : 0);
      if (isVend && isPatient && !rng.chance(0.35)) killS -= 15; // waits for the right moment
      if (t.sex === 'f' || ta < 16) killS -= 30;
      if (recent(tid)) killS -= 4;
      killS -= held * (isVend ? 7 : 14);
      opts.push({ act: 'plot_murder', target: tid, score: killS, why: [isVend ? 'nemesis' : hWhy, ...(feud ? [`blood feud with the ${w.houses[t.houseId].name}s`] : []), `Nerve ${nerve}`], run: () => startScheme(c, 'murder', p, t, isVend ? 'vendetta' : feud ? 'feud' : 'hatred') });
    }
    if (!busy && h > 30 && t.secrets.some((s) => s.knownBy.includes(p.id))) {
      opts.push({ act: 'plot_ruin', target: tid, score: h * 0.2 * L('scheme') + cunning * 0.25 - 6, why: [hWhy, 'knows a secret'], run: () => startScheme(c, 'ruin', p, t, 'exposure') });
    }
    if (h > 20 || (isParanoid && f.trust < 0)) {
      opts.push({ act: 'dig', target: tid, score: h * 0.07 * L('scheme') + cunning * 0.18 - 4 + (isParanoid ? 2 : 0), why: [hWhy, `Cunning ${cunning}`], run: () => dig(c, p, t) });
    }
    // --- appetite and greed
    if (!busy && t.sex !== p.sex && ta >= 18 && Math.abs(ta - a) < 18 && (p.spouse !== undefined || t.spouse !== undefined) && t.spouse !== p.id && !kin) {
      const s = L('affair') * 1.6 + f.affection * 0.04 + (has(t, 'handsome') ? 1 : 0) - 6.5 - (isDevout ? 2 : 0);
      opts.push({ act: 'seduce', target: tid, score: s, why: ['desire', ...(isPhilanderer ? ['Philanderer'] : [])], run: () => startScheme(c, 'seduce', p, t, 'desire', { noRecruit: true }) });
    }
    if (!busy && boss && boss.id === tid && ['soldier', 'capo', 'underboss'].includes(p.rank) && !p.secrets.some((s) => s.kind === 'skim')) {
      const s = L('greed') * 1.6 + L('betray') * 1.2 - loyalty(w, p.id, tid) * 0.06 - 5.5 + (p.wealth < 100 ? 2 : 0);
      opts.push({ act: 'skim', target: tid, score: s, why: ['greed', `loyalty ${loyalty(w, p.id, tid)}`], run: () => startScheme(c, 'skim', p, t, 'greed', { noRecruit: true }) });
    }
    // --- peace
    if (h > 15 && h < 95 && !p.why.some((x) => x.target === tid && x.act === 'reconcile' && w.day - x.day < 730)) {
      let s = 3 * L('forgive') + (p.ambition.kind === 'peace' ? 5 : 0) - h * 0.05 - (isVend ? 30 : 0) - 3;
      s += held * 5;
      if (feud && w.houses[p.houseId].head === p.id && feud.deaths.a + feud.deaths.b >= 2) s += 4 + (feud.deaths.a + feud.deaths.b);
      opts.push({ act: 'reconcile', target: tid, score: s, why: [hWhy, 'wants it over'], run: () => tryReconcile(c, p, t) });
    }
  }

  // --- calling in what is owed
  const owed = (p.wealth < 120 || rising) && rng.chance(0.3) ? favoursOwedTo(w, p.houseId).filter((f) => collects(w, p, f)) : [];
  if (owed.length) {
    const f = rng.pick(owed);
    const debtor = holderOf(w, f.debtor, f.debtorHouse);
    if (isAlive(debtor) && debtor.id !== p.id) {
      const s = 3 + (p.wealth < 120 ? 3 : 0) + (rising && debtor.standing > p.standing ? 2 : 0);
      opts.push({ act: 'call_in', target: debtor.id, score: s, why: ['a debt is owed: ' + f.what], run: () => callIn(c, p, debtor, f.id) });
    }
  }
  // --- asking a patron
  if (rising && a < 40 && boss && isAlive(boss) && boss.id !== p.id && rng.chance(0.15)) {
    opts.push({ act: 'ask_favour', target: boss.id, score: 2 + skill(p, 'presence') * 0.1, why: ['wants a patron'], run: () => askFavour(c, p, boss) });
  }

  if (!opts.length) return;
  for (const o of opts) o.score += rng.gauss() * 1.6;
  opts.sort((x, y) => y.score - x.score);
  const best = opts[0];
  if (best.score <= 0) return;
  const why = best.why.map((s) => {
    const m = /^hatred:(\d+):(\d+)$/.exec(s);
    if (!m) return s;
    const def = definingMemory(w, p.id, Number(m[1]));
    return def ? `hatred ${m[2]}: ${memoryLine(w, p, def, false)}` : `hatred ${m[2]}`;
  });
  const r: Reasoning = { day: w.day, act: best.act, target: best.target, score: Math.round(best.score * 10) / 10, why };
  p.why.push(r);
  if (p.why.length > 6) p.why.shift();
  if (HOSTILE.has(best.act)) {
    const def = definingMemory(w, p.id, best.target);
    if (def?.inherited) w.metrics.inheritedActs++;
  }
  best.run();
}

function tryReconcile(c: Ctx, p: Person, t: Person) {
  const { w, rng } = c;
  if (t.id === w.player.charId) {
    // only somebody the player actually knows may send a priest: same outfit, same house, or a shared history of acts
    const known = (p.outfitId !== null && p.outfitId === t.outfitId) || p.houseId === t.houseId || (getRel(w, t.id, p.id)?.mems.length ?? 0) > 0;
    if (known) raise(c, 'peace_offered', { from: p.id });
    return;
  }
  const back = hatred(w, t.id, p.id);
  const accept = back < 50 || (has(t, 'forgiving') || has(t, 'merciful')) && back < 80 || rng.chance(0.15);
  if (t.vendetta?.target === p.id && has(t, 'vindictive')) return;
  if (accept) reconcile(c, p, t, rng.pick(['at a christening', 'in the back of a restaurant on Pell Row', 'at the Feast of San Gennaro', 'at a cousin\'s wedding', 'in a priest\'s study']));
}

/** Intelligence work: learning what someone hides. */
export function dig(c: Ctx, p: Person, t: Person): boolean {
  const { rng } = c;
  const s = t.secrets.find((x) => !x.knownBy.includes(p.id));
  if (!s) return false;
  const odds = 0.15 + (skill(p, 'cunning') - skill(t, 'discretion')) * 0.025;
  if (rng.chance(Math.max(0.04, odds))) { s.knownBy.push(p.id); return true; }
  return false;
}

function callIn(c: Ctx, p: Person, debtor: Person, fid: number) {
  const { w } = c;
  const f = w.favours.find((x) => x.id === fid);
  if (!f || f.status !== 'open') return;
  if (debtor.id === w.player.charId) { if (!w.pending.some((d) => d.kind === 'favour_called' && d.ctx.favour === f.id)) raise(c, 'favour_called', { favour: f.id, creditor: p.id }); return; }
  const cost = 10 + (debtor.wealth < 200 ? 15 : 0);
  const yes = decideCallIn(c, f, debtor, p, cost);
  settleFavour(c, f, yes, debtor, p);
  if (yes) { debtor.wealth -= 100; p.wealth += 100; p.standing = Math.min(100, p.standing + (debtor.standing > p.standing ? 3 : 1)); }
}

function askFavour(c: Ctx, p: Person, patron: Person) {
  const { w, rng } = c;
  if (patron.id === w.player.charId) { raise(c, 'favour_asked', { from: p.id }); return; }
  const r = getRel(w, patron.id, p.id);
  const yes = (r?.f.affection ?? 0) + (r?.f.trust ?? 0) * 0.5 + (has(patron, 'generous') ? 15 : 0) + rng.gauss() * 10 > 10;
  if (yes) doFavour(c, patron, p, 'small');
}

function closeKinMen(w: World, p: Person): Person[] {
  const out: Person[] = [];
  for (const id of [p.spouse, ...p.children, p.father]) {
    const q = P(w, id);
    if (isAlive(q) && q.sex === 'm' && age(w, q) >= 17 && q.tier === 'full') out.push(q);
  }
  return out;
}

/** She tells it at the table until the men cannot stop hearing it. */
function pressKin(c: Ctx, p: Person, t: Person, men: Person[]) {
  const { w } = c;
  const def = definingMemory(w, p.id, t.id);
  for (const m of men) {
    if (m.id === t.id || m.houseId === t.houseId && m.birthHouse === t.birthHouse) continue;
    remember(w, m.id, t.id, { kind: def?.kind === 'betrayal' ? 'betrayal' : 'wound', act: def?.act ?? 'insulted', w: Math.min(40, (def?.w ?? 15) * 0.5), victim: def?.victim ?? p.id, day: def?.day, inherited: 1, place: def?.place });
  }
}

export function lastReason(w: World, p: Person): Reasoning | undefined { return p.why[p.why.length - 1]; }
