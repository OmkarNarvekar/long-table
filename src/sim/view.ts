// What the player can see. Information is the scarce resource; this is where the fog lives.
import { placedAs, rungOf, yours, yoursWord } from './placed/kit';
import { rules } from './ext';
import { ERA } from './data/eras';
import { castLine, whoIn, whoInClip } from './who';
import { eraKey } from './era';
import { fmtDate, fmtLong, fmtMonth, MONTHS, dateOf, yearOf } from './calendar';
import { faceOf, frameOf, likeness, moodOf } from './face';
import { TRAITS } from './data/traits';
import { ployRows } from './schemers';
import { careerRows } from './careerview';
import { ROLES } from './data/places';
import { ROLE_LABEL, type Role } from './data/jobs';
import { LEVELS, TRADE } from './data/trades';
import { ahead } from './turnings';
import { traitDoes, traitFrom } from './traitinfo';
import { levelAt, tradesOf } from './trades';
import type { Decision, ChronicleEntry, FeelingKey, Feelings, Killing, Person, Rel, SkillKey, World } from './types';
import { FEELINGS, SKILLS } from './types';
import { diedLine, killingsBy, killingsWith, sceneLabel } from './deaths';
import { runsOf } from './view2';
import type { BoardView, CastRow, ChronicleView, DeadRow, CityHouse, CityView, Dossier, TradeView, FeelingView, HouseView, MemoryView, PersonRef, Summary, TreeNode } from './viewtypes';
import { crewOf } from './family';
import { friendsOf, rivalsOf, tieOf } from './ties';
import { knowsView } from './knows';
import { handOf } from './hands';
import { frozenOut, seatView } from './feared';
import { isPicked, PICKED_NAME } from './crews';
import { crewLine } from './crewnames';
import { powersLeft } from './fearedletters';
import { age, ctxOf, ensureIndex, getRel, grudgeLevel, hatred, houseMembers, isAlive, kindVec, kinLabel, loyalty, P, skill, masked } from './world';
import { dayHours } from './kit';
import { feelingWord, memoryLine, nm, isSenior, postLabel, roleLabel, rankName } from './text';
import { bookOf, debtLine } from './viewfavours';
import { feudsOf } from './hostility';
import { FREE_WORDS, freeEvening, playerActions } from './player';
import { members } from './outfits';
import { threatsOf } from './viewthreats';

const small = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

// ---------------------------------------------------------------- intel

interface Intel { level: number; source?: string }

export function sources(w: World): Set<number> {
  const s = new Set<number>();
  const idx = ensureIndex(w);
  for (const id of idx.alive) {
    const p = w.people[id];
    if (p.houseId === w.player.houseId) { s.add(id); continue; }
  }
  // sworn friends tell you things
  for (const f of w.people[w.player.charId]?.friends ?? []) if (idx.alive.has(f)) s.add(f);
  // friends who would tell you things
  const bs = idx.relsBy.get(w.player.charId);
  if (bs) for (const b of bs) {
    if (!idx.alive.has(b)) continue;
    const r = getRel(w, b, w.player.charId);
    if (r && r.f.affection > 25 && r.f.trust > 20) s.add(b);
  }
  return s;
}

export function intelOn(w: World, id: number, src?: Set<number>): Intel {
  if (!w.player.fog) return { level: 3 };
  const p = w.people[id];
  if (!p) return { level: 0 };
  if (id === w.player.charId || p.houseId === w.player.houseId) return { level: 3 };
  const S = src ?? sources(w);
  if (S.has(id)) return { level: 2, source: 'a friend' };
  // somebody told you about him, across a table (see talk/)
  if (w.player.hasFile && w.day - (w.player.hasFile[id] ?? -9999) < 730) return { level: 2, source: 'what you have been told' };
  if (w.people[w.player.charId]?.rivals?.includes(id)) return { level: 2, source: 'you keep a close watch on him' };
  const idx = ensureIndex(w);
  for (const s of S) {
    const r = getRel(w, s, id);
    if (!r) continue;
    const sp = w.people[s];
    if (r.f.affection > 22 || (sp && sp.houseId === p.houseId)) return { level: 2, source: s === w.player.charId ? 'you' : nm(sp) };
  }
  const mine = getRel(w, w.player.charId, id) || getRel(w, id, w.player.charId);
  if (mine) return { level: 1 };
  const pl = w.people[w.player.charId];
  if (pl && ((p.outfitId !== null && p.outfitId === pl.outfitId) || p.hood === pl.hood || p.standing >= 50)) return { level: 1 };
  void idx;
  return { level: 0 };
}

// ---------------------------------------------------------------- refs

/** A line in a ledger of the dead. */
export function deadRow(w: World, k: Killing, src?: Set<number>): DeadRow | undefined {
  const v = w.people[k.victim];
  if (!v) return undefined;
  const war = k.war !== undefined ? w.wars.find((x) => x.id === k.war) : undefined;
  return { ref: ref(w, v, src), date: fmtMonth(k.day), how: sceneLabel(w, k), war: war ? `${w.outfits[war.a]?.name ?? ''} and ${w.outfits[war.b]?.name ?? ''}` : undefined };
}

export function ref(w: World, p: Person, src?: Set<number>, intel?: number): PersonRef {
  const lvl = intel ?? intelOn(w, p.id, src).level;
  const pl = w.people[w.player.charId];
  const traits = lvl >= 1 ? p.traits.filter((t) => (TRAITS[t]?.group === 'earned' || lvl >= 2) && (lvl >= 3 || p.id === pl?.id || !!w.player.marks?.[`face${p.id}`] || !masked(p, t))) : [];
  return {
    id: p.id, name: nm(p), first: p.first, last: p.last, nick: p.nick, nickWhy: p.nickWhy, sex: p.sex, age: age(w, p), alive: isAlive(p),
    house: w.houses[p.houseId]?.name ?? p.last, houseId: p.houseId, rank: p.rank, role: roleLabel(p, w), post: postLabel(p, w), intel: lvl,
    died: p.died !== undefined ? fmtDate(p.died) : undefined, heritage: p.heritage, standing: Math.round(p.standing),
    portraitSeed: p.id * 7919 + p.born, traits,
    kin: pl && pl.id !== p.id ? kinLabel(w, pl, p) : undefined,
    tie: pl && pl.id !== p.id ? tieOf(w, pl.id, p.id) : undefined,
    face: lvl > 0 ? { ...faceOf(w, p), ...rules.wears(w, p), ...moodOf(w, p, lvl, traits), frame: frameOf(w, p, lvl) } : undefined,
  };
}

/** In plain words: what the thing was, who did it and to whom, and whether he saw it or only heard. */
export function memoryHelp(w: World, m: import('./types').Memory): string {
  const d = m.deed !== undefined ? w.deeds.find((x) => x.id === m.deed) : undefined;
  const who = P(w, m.subject), to = m.victim !== undefined ? P(w, m.victim) : undefined;
  const what = (d?.act ?? m.act).replace(/_/g, ' ');
  const how = m.act === 'reputation' ? 'Not seen first-hand: it came by talk, and talk improves.' : m.act.startsWith('saw_') ? 'Seen first-hand.' : m.inherited ? 'Handed down in the family.' : 'Done to them or theirs, or in front of them.';
  return `${what.charAt(0).toUpperCase()}${what.slice(1)}${who ? `, by ${who.first} ${who.last}` : ''}${to ? `, to ${to.first} ${to.last}` : ''}${d?.place ? `, at ${d.place}` : ''}, ${yearOf(m.day)}. ${how}`;
}

function memView(w: World, holder: Person, r: Rel, you: boolean): MemoryView[] {
  return r.mems.slice().sort((a, b) => b.w - a.w).map((m) => {
    const v = kindVec(m.kind);
    const contrib: Partial<Record<FeelingKey, number>> = {};
    for (const k of FEELINGS) { const x = Math.round(v[k] * m.w); if (x) contrib[k] = x; }
    return { id: m.id, line: memoryLine(w, holder, m, you), kind: m.kind, weight: Math.round(m.w), w0: Math.round(m.w0), year: yearOf(m.day), inherited: !!m.inherited, told: m.told ?? 0, contrib, help: memoryHelp(w, m) };
  });
}

function feelingView(w: World, a: Person, b: Person, you: boolean): FeelingView | undefined {
  const r = getRel(w, a.id, b.id);
  const value: Feelings = r ? r.f : { affection: 0, respect: 0, fear: 0, trust: 0 };
  const base: Feelings = r ? r.base : value;
  const word = {} as Record<FeelingKey, string>;
  for (const k of FEELINGS) word[k] = feelingWord(value[k], k);
  const whole = (f: Feelings): Feelings => ({ affection: Math.round(f.affection), respect: Math.round(f.respect), fear: Math.round(f.fear), trust: Math.round(f.trust) });
  return {
    value: whole(value), base: whole(base),
    memories: r ? memView(w, a, r, you) : [], word, loyalty: loyalty(w, a.id, b.id), hostility: grudgeLevel(w, a.id, b.id), hatred: Math.round(hatred(w, a.id, b.id)),
  };
}

const SKILL_WORDS = (v: number) => (v >= 17 ? 'formidable' : v >= 13 ? 'strong' : v >= 9 ? 'able' : v >= 5 ? 'middling' : 'weak');

const AMBITION_TEXT: Record<string, string> = {
  rise: 'Wants to rise in the outfit', chair: 'Wants the boss\'s chair', avenge: 'Wants vengeance', wealth: 'Wants to be rich',
  legit: 'Wants to go straight', children: 'Wants better for the children', peace: 'Wants peace for the family',
};
const FEAR_TEXT: Record<string, string> = { prison: 'Prison', poverty: 'Dying poor', bullet: 'A bullet', disgrace: 'Disgrace', god: 'God', children: 'Harm to the children' };

// ---------------------------------------------------------------- dossier

/** His trades, best first, the ones he is only starting on included. */
export function tradeViews(w: World, p: Person): TradeView[] {
  const t = tradesOf(p);
  return (Object.keys(t) as Role[]).sort((a, b) => t[b]! - t[a]!).map((r) => {
    const l = levelAt(t[r]!);
    return { role: r, name: TRADE[r].name, label: ROLE_LABEL[r], level: l, word: LEVELS[l].word, use: TRADE[r].use, from: p.got?.[`t:${r}`]?.w ?? (p.id === w.player.charId ? 'something you picked up growing up' : 'before you knew him'), practice: t[r]!, next: LEVELS[l + 1]?.at, skill: TRADE[r].skill };
  });
}

export function dossier(w: World, id: number): Dossier | undefined {
  const p = w.people[id];
  if (!p) return undefined;
  const src = sources(w);
  const intel = intelOn(w, id, src);
  const L = intel.level;
  const pl = w.people[w.player.charId];
  const r = ref(w, p, src, L);
  const visibleTraits = p.traits.filter((t) => L < 3 && p.id !== pl?.id && !w.player.marks?.[`face${p.id}`] && masked(p, t) ? false : L >= 2 || TRAITS[t]?.group === 'earned' || TRAITS[t]?.group === 'inherited' || (L >= 1 && TRAITS[t]?.group === 'temperament' && p.traits.indexOf(t) === p.traits.findIndex((x) => TRAITS[x]?.group === 'temperament')));
  const d: Dossier = {
    ref: r, intel: L, intelSource: intel.source,
    traits: visibleTraits.map((t) => ({ key: t, label: TRAITS[t]?.label ?? t, desc: TRAITS[t]?.desc ?? '', group: TRAITS[t]?.group ?? '', does: traitDoes(t, p.id === w.player.charId), from: traitFrom(w, p, t) })),
    hiddenTraits: p.traits.length - visibleTraits.length,
    rep: { honour: Math.round(p.rep.honour), menace: Math.round(p.rep.menace), generosity: Math.round(p.rep.generosity), cunning: Math.round(p.rep.cunning) },
    family: [], favours: [], actions: [], bio: bio(w, p), hood: w.hoods[p.hood]?.name ?? '', address: p.died === undefined && L >= 1 ? rules.address(w, p) : undefined, chronicle: [], likeness: L >= 1 ? likeness(w, p) : undefined,
    outfit: p.outfitId !== null ? w.outfits[p.outfitId]?.name : undefined,
    work: (p.rank === 'none' || p.rank === 'associate') && ROLES[p.role]?.does ? { label: ROLES[p.role].label, does: ROLES[p.role].does! } : undefined,
  };
  // what a man has to be alive for: a chair, a crew, places to mind, a course to finish, his health and his money
  const here = isAlive(p);
  if (here) d.seat = seatView(w, p, L);
  if (d.seat && p.id === pl?.id) d.seat.powers = powersLeft(w);
  if (p.id === pl?.id && frozenOut(w, p)) d.frozen = 'Somebody has said a word about you. The work has stopped coming, and it will be a few months.';
  if (L >= 1 && here && isPicked(w, p)) {
    const k = w.people[p.capo!];
    d.picked = `${p.id === pl?.id ? 'You are' : `${p.first} is`} ${PICKED_NAME[k.rank].one}: one of the few who answer to ${k.id === pl?.id ? 'you' : nm(k)} and nobody else. ${k.rank === 'underboss' ? 'When they get out of a car, people go inside.' : 'They say please and thank you, and they have already spoken to your landlord.'}`;
  }
  if (L >= 1 && here) d.crewed = crewLine(w, p);
  if (L >= 1) {
    d.skillWords = {} as Record<SkillKey, string>;
    for (const k of SKILLS) d.skillWords[k] = SKILL_WORDS(skill(p, k));
    d.knownFor = tradeViews(w, p);
    if (here) d.runs = runsOf(w, p, src);
    const career = careerRows(w, p, L);
    if (career.length) d.career = career;
    const sly = ployRows(w, p, L >= 3).filter((x) => isAlive(p) || x.out);
    if (sly.length) d.sly = sly.map((x) => ({ year: yearOf(x.day), line: x.line, out: x.out }));
    if (here && p.course && (p.id === w.player.charId || p.houseId === w.player.houseId || L >= 2)) d.course = `Learning ${TRADE[p.course.role].name.toLowerCase()}, until ${fmtMonth(p.course.until)}.`;
    if (p.id === w.player.charId) d.ahead = ahead(w, p);
    const assoc: { rel: string; q: Person }[] = [];
    const seen = new Set<number>([p.id]);
    const add = (q: Person | undefined, rel: string) => { if (q && isAlive(q) && !seen.has(q.id) && assoc.length < 8) { seen.add(q.id); assoc.push({ rel, q }); } };
    add(P(w, p.capo), 'the capo');
    if (p.outfitId !== null && w.outfits[p.outfitId]) add(P(w, w.outfits[p.outfitId].boss), 'the boss');
    for (const q of crewOf(w, p.id)) add(q, 'in his crew');
    // runs with: only the men who have done several jobs with him. The game counts that for the player alone.
    if (p.id === w.player.charId) for (const [sid, n] of Object.entries(w.player.set ?? {}).sort((x, y) => y[1] - x[1])) if (n >= 2) add(P(w, Number(sid)), `runs with, ${n} jobs`);
    if (assoc.length) d.associates = assoc.map((a) => ({ who: ref(w, a.q, src), rel: a.rel }));
  }
  if (L >= 2) {
    d.skills = {} as Record<SkillKey, number>;
    for (const k of SKILLS) d.skills[k] = skill(p, k);
    d.ambition = AMBITION_TEXT[p.ambition.kind] + (p.ambition.target !== undefined && P(w, p.ambition.target) ? `: ${nm(P(w, p.ambition.target))}` : '');
    d.fear = FEAR_TEXT[p.fear];
    if (here) { d.health = Math.round(p.health); d.wealth = Math.round(p.wealth); }
    d.kills = L >= 3 ? Math.max(p.kills, killingsBy(w, p.id).length) : undefined;
    if (L >= 3 || p.id === w.player.charId) {
      const rows = (ks: Killing[]) => ks.slice().reverse().map((k) => deadRow(w, k, src)).filter((r): r is DeadRow => !!r);
      const mine = rows(killingsBy(w, p.id)), withHim = rows(killingsWith(w, p.id));
      if (mine.length) d.killed = mine;
      if (withHim.length) d.killedWith = withHim;
    }
    // their grudges and bonds
    const bs = ensureIndex(w).relsBy.get(p.id);
    const grudges: Dossier['grudges'] = [];
    const bonds: Dossier['bonds'] = [];
    if (bs) for (const b of bs) {
      const q = w.people[b];
      if (!q || !isAlive(q)) continue;
      const h = hatred(w, p.id, b);
      const rr = getRel(w, p.id, b)!;
      const top = rr.mems.slice().sort((x, y) => y.w - x.w)[0];
      if (h >= 22) grudges.push({ who: ref(w, q, src), level: grudgeLevel(w, p.id, b), hatred: Math.round(h), line: top ? memoryLine(w, p, top, false) : undefined, help: top ? memoryHelp(w, top) : undefined });
      else if (rr.f.affection >= 30 && q.houseId !== p.houseId && !p.friends?.includes(q.id)) bonds.push({ who: ref(w, q, src), affection: rr.f.affection, line: top && (top.kind === 'bond' || top.kind === 'debt') ? memoryLine(w, p, top, false) : undefined });
    }
    const row = (q: Person) => {
      const top = getRel(w, p.id, q.id)?.mems.slice().sort((x, y) => y.w - x.w)[0];
      return { who: ref(w, q, src), line: top ? memoryLine(w, p, top, false) : undefined };
    };
    const fr = friendsOf(w, p), ri = rivalsOf(w, p);
    if (fr.length) d.friends = fr.map(row);
    if (ri.length) d.rivalry = ri.map(row);
    d.grudges = grudges.sort((a, b) => b.hatred - a.hatred).slice(0, 8);
    d.bonds = bonds.sort((a, b) => b.affection - a.affection).slice(0, 8);
    if (p.vendetta && P(w, p.vendetta.target)) d.nemesis = { who: ref(w, P(w, p.vendetta.target)!, src), since: yearOf(p.vendetta.since), origin: p.vendetta.origin };
    d.why = p.why.slice().reverse().map((x) => ({ year: yearOf(x.day), month: MONTHS[dateOf(x.day).m], act: x.act, target: x.target !== undefined && P(w, x.target) ? ref(w, P(w, x.target)!, src) : undefined, score: x.score, why: x.why }));
  }
  const nemOf: PersonRef[] = [];
  for (const aid of ensureIndex(w).alive) { const q = w.people[aid]; if (q.vendetta?.target === id && (L >= 3 || intelOn(w, q.id, src).level >= 2)) nemOf.push(ref(w, q, src)); }
  if (nemOf.length) d.nemesisOf = nemOf;
  if (pl && pl.id !== p.id) {
    if (L >= 2) d.towardYou = feelingView(w, p, pl, false);
    d.youToward = feelingView(w, pl, p, true);
  }
  // secrets: what your people know, or everything with the fog lifted
  const houseIds = new Set(houseMembers(w, w.player.houseId).map((m) => m.id));
  const known = p.secrets.filter((s) => L >= 3 && !w.player.fog || s.knownBy.some((k) => houseIds.has(k)) || p.houseId === w.player.houseId && p.id === w.player.charId);
  if (known.length) d.secrets = known.map((s) => ({ kind: s.kind, about: s.about !== undefined && P(w, s.about) ? ref(w, P(w, s.about)!, src) : undefined, year: yearOf(s.day), severity: s.severity }));
  // family
  const fam: { rel: string; who: Person }[] = [];
  for (const k of [P(w, p.father), P(w, p.mother), P(w, p.spouse), ...p.children.map((c) => w.people[c])]) if (k) fam.push({ rel: kinLabel(w, p, k) ?? 'kin', who: k });
  const sibs = new Set<number>();
  for (const par of [P(w, p.father), P(w, p.mother)]) if (par) for (const c of par.children) if (c !== p.id) sibs.add(c);
  for (const s of sibs) fam.push({ rel: w.people[s].sex === 'm' ? 'brother' : 'sister', who: w.people[s] });
  d.family = fam.map((f) => ({ rel: f.rel, who: ref(w, f.who, src) }));
  // favours involving this person or their house and the player's house
  for (const f of w.favours) {
    if (f.status !== 'open') continue;
    if (f.creditorHouse === w.player.houseId && (f.debtor === id || f.debtorHouse === p.houseId)) d.favours.push({ id: f.id, direction: 'owes_you', what: small(debtLine(w, f)), size: f.size, year: yearOf(f.day), status: f.status });
    else if (f.debtorHouse === w.player.houseId && (f.creditor === id || f.creditorHouse === p.houseId)) d.favours.push({ id: f.id, direction: 'you_owe', what: small(debtLine(w, f)), size: f.size, year: yearOf(f.day), status: f.status });
  }
  if (pl && isAlive(p) && p.outfitId !== null && p.outfitId === pl.outfitId) {
    const by = handOf(w, p), of = Object.values(w.people).find((q) => q.hand?.who === p.id && handOf(w, q)?.id === p.id);
    // the men around a capo can see who comes out of his office; a boss's arrangements are his own
    const seen = (q: Person) => q.id === pl.id || pl.rank === 'boss' || q.id === pl.capo || q.capo === pl.id;
    if (by && seen(p) || of && seen(of)) d.hand = { ...(by && seen(p) ? { by: ref(w, by, src) } : {}), ...(of && seen(of) ? { of: ref(w, of, src) } : {}) };
  }
  if (pl && isAlive(pl) && p.id !== pl.id && L >= 1) d.knows = knowsView(ctxOf(w), p);
  d.actions = pl && isAlive(pl) && isAlive(p) && pl.id !== p.id ? playerActions(w, pl, p) : [];
  if (pl && isAlive(pl) && isAlive(p) && pl.id !== p.id) { const why = freeEvening(w, pl, p); if (why) d.freeEvening = FREE_WORDS[why]; }
  const set = placedAs(w, id); if (set) { const r = rungOf(set).is; d.placed = { line: `${p.sex === 'm' ? 'He' : 'She'}’s ${r}, and ${yoursWord(yours(w, set))}.`, list: set.list !== undefined }; }
  d.chronicle = visibleChronicle(w, { person: id, limit: 30 });
  return d;
}

const aOrAn = (s: string) => `${/^[aeiou]/i.test(s) ? 'an' : 'a'} ${s}`;

function bio(w: World, p: Person): string {
  const born = yearOf(p.born);
  const house = w.houses[p.houseId];
  const parts: string[] = [];
  parts.push(`Born ${born}${p.birthHouse !== p.houseId ? `, a ${w.houses[p.birthHouse]?.name ?? ''} by birth` : ''}.`);
  if (p.died !== undefined) parts.push(diedLine(w, p));
  if (p.rank === 'none' && p.role === 'homemaker') parts.push(`${p.sex === 'm' ? 'He' : 'She'} ${p.died !== undefined ? 'kept' : 'keeps'} the ${house?.name ?? p.last} house, in ${w.hoods[p.hood]?.name}.`);
  else if (p.rank === 'associate' && ROLES[p.role]) parts.push(`${p.sex === 'm' ? 'He' : 'She'} ${p.died !== undefined ? 'was' : 'is'} ${aOrAn(`${isSenior(p) ? 'senior ' : ''}${rankName(w, p)}`)} of ${w.outfits[p.outfitId ?? -1]?.name ?? 'an outfit'}, ${ROLES[p.role].label} by trade, of the ${house?.name ?? p.last} house, in ${w.hoods[p.hood]?.name}.`);
  else parts.push(`${p.sex === 'm' ? 'He' : 'She'} is ${p.rank === 'none' && (p.role === 'idle' || p.role === 'retired') ? roleLabel(p, w) : aOrAn(roleLabel(p, w))}${p.outfitId !== null && p.rank !== 'none' ? ` of ${w.outfits[p.outfitId]?.name ?? 'an outfit'}` : ''}, of the ${house?.name ?? p.last} house, in ${w.hoods[p.hood]?.name}.`.replace('He is', p.died !== undefined ? 'He was' : 'He is').replace('She is', p.died !== undefined ? 'She was' : 'She is'));
  return parts.join(' ');
}

// ---------------------------------------------------------------- chronicle

export function entryVisible(w: World, e: ChronicleEntry, houseIds?: Set<number>): boolean {
  if (!w.player.fog) return true;
  if (e.cheat && w.player.hideCheats) return false;
  if (e.public) return true;
  if (e.outfit !== undefined && e.outfit === w.people[w.player.charId]?.outfitId) return true;
  if (e.houses.includes(w.player.houseId)) return true;
  if (w.player.overheard?.includes(e.id)) return true;
  const hs = houseIds ?? new Set(houseMembers(w, w.player.houseId, false).map((m) => m.id));
  return e.people.some((id) => hs.has(id));
}

export function visibleChronicle(w: World, o: { person?: number; house?: number; limit?: number; minWeight?: number; before?: number; mineOnly?: boolean; noJobs?: boolean } = {}): ChronicleView[] {
  const hs = new Set(houseMembers(w, w.player.houseId, false).map((m) => m.id));
  const out: ChronicleView[] = [];
  for (let i = w.chronicle.length - 1; i >= 0 && out.length < (o.limit ?? 200); i--) {
    const e = w.chronicle[i];
    if (o.before !== undefined && e.id >= o.before) continue;
    if (o.person !== undefined && !e.people.includes(o.person)) continue;
    if (o.house !== undefined && !e.houses.includes(o.house)) continue;
    if (o.minWeight !== undefined && e.weight < o.minWeight) continue;
    if (o.noJobs && e.kind === 'action') continue;
    if (!entryVisible(w, e, hs)) continue;
    const mine = e.houses.includes(w.player.houseId) || e.people.some((id) => hs.has(id));
    if (o.mineOnly && !mine) continue;
    out.push({ ...e, date: fmtMonth(e.day), mine, who: whoInClip(w, e.text, e.people) });
  }
  return out;
}

// ---------------------------------------------------------------- house

export function houseView(w: World, houseId: number): HouseView | undefined {
  const h = w.houses[houseId];
  if (!h) return undefined;
  const src = sources(w);
  const all = Object.values(w.people).filter((p) => p.houseId === houseId || p.birthHouse === houseId);
  const gens = new Map<number, number>();
  const genOf = (p: Person): number => {
    if (gens.has(p.id)) return gens.get(p.id)!;
    const f = P(w, p.father) ?? P(w, p.mother);
    const g = f && (f.houseId === houseId || f.birthHouse === houseId) ? genOf(f) + 1 : p.spouse !== undefined && P(w, p.spouse) && P(w, p.spouse)!.birthHouse === houseId && p.birthHouse !== houseId ? -1 : 0;
    gens.set(p.id, g);
    return g;
  };
  const nodes: TreeNode[] = all.map((p) => ({ ref: ref(w, p, src), father: p.father, mother: p.mother, spouse: p.spouse, born: p.born, died: p.died, gen: genOf(p), player: p.id === w.player.charId }));
  for (const n of nodes) if (n.gen === -1) { const sp = nodes.find((x) => x.ref.id === n.spouse); n.gen = sp ? sp.gen : 0; }
  const grievances: HouseView['grievances'] = [];
  for (const m of houseMembers(w, houseId)) {
    const bs = ensureIndex(w).relsBy.get(m.id);
    if (!bs) continue;
    for (const b of bs) {
      const q = w.people[b];
      if (!q || q.houseId === houseId) continue;
      const r = getRel(w, m.id, b)!;
      for (const mm of r.mems) if ((mm.kind === 'wound' || mm.kind === 'betrayal' || mm.kind === 'humiliation') && mm.w >= 12) grievances.push({ holder: ref(w, m, src), subject: ref(w, q, src), line: memoryLine(w, m, mm, m.id === w.player.charId), weight: Math.round(mm.w), year: yearOf(mm.day), inherited: !!mm.inherited });
    }
  }
  grievances.sort((a, b) => b.weight - a.weight);
  const feuds = w.feuds.filter((f) => f.a === houseId || f.b === houseId).map((f) => {
    const other = w.houses[f.a === houseId ? f.b : f.a];
    return { id: f.id, other: other.name, otherId: other.id, started: yearOf(f.started), cause: f.cause, deaths: f.deaths.a + f.deaths.b, heat: Math.round(f.heat), ended: f.ended !== undefined ? yearOf(f.ended) : undefined, endReason: f.endReason };
  });
  const pref = (id: number) => (P(w, id) ? ref(w, P(w, id)!, src) : null);
  return {
    id: h.id, name: h.name, heritage: h.heritage, founded: yearOf(h.founded), motto: h.motto, telling: h.id === w.player.houseId ? w.player.tellingKept : h.telling, headId: h.head,
    members: nodes, feuds, grievances: grievances.slice(0, 40),
    ...bookOf(w, houseId, src),
    wealth: Math.round(houseMembers(w, houseId).reduce((a, p) => a + Math.max(0, p.wealth), 0)),
  };
}

// ---------------------------------------------------------------- board

export function boardView(w: World, centreId?: number): BoardView {
  const centre = w.people[centreId ?? w.player.charId];
  const src = sources(w);
  const idx = ensureIndex(w);
  const nodes = new Map<number, { ref: PersonRef; ring: number; group: string }>();
  const edges: BoardView['edges'] = [];
  if (!centre) return { nodes: [], edges: [], centre: -1 };
  const add = (p: Person, ring: number, group: string) => { if (!nodes.has(p.id)) nodes.set(p.id, { ref: ref(w, p, src), ring, group }); };
  add(centre, 0, 'you');
  // ring 1: close kin in the house; ring 2: people with strong feelings either way; ring 3: their nemeses
  for (const m of houseMembers(w, centre.houseId)) if (m.id !== centre.id && m.tier === 'full' && age(w, m) >= 14) { add(m, 1, 'family'); edges.push({ a: centre.id, b: m.id, kind: 'kin', weight: 1, label: kinLabel(w, centre, m) }); }
  const cand: { p: Person; score: number; kind: BoardView['edges'][number]['kind']; label?: string }[] = [];
  const consider = (holder: Person, other: Person) => {
    const r = getRel(w, holder.id, other.id);
    if (!r || !isAlive(other)) return;
    const h = hatred(w, holder.id, other.id);
    const lvl = grudgeLevel(w, holder.id, other.id);
    if (lvl !== 'none') cand.push({ p: other, score: h + (lvl === 'nemesis' ? 200 : 0), kind: lvl, label: undefined });
    else if (r.f.affection >= 28 && other.houseId !== holder.houseId) cand.push({ p: other, score: r.f.affection, kind: 'bond' });
  };
  for (const m of [centre, ...houseMembers(w, centre.houseId).filter((x) => x.tier === 'full')]) {
    const bs = idx.relsBy.get(m.id);
    if (bs) for (const b of bs) if (w.people[b]?.houseId !== centre.houseId) consider(m, w.people[b]);
    // who hates them (only what your sources can see)
    for (const s of [...src]) {
      const r = getRel(w, s, m.id);
      if (!r) continue;
      const sp = w.people[s];
      if (sp.houseId === centre.houseId) continue;
      const h = hatred(w, s, m.id);
      if (h >= 22) cand.push({ p: sp, score: h, kind: grudgeLevel(w, s, m.id) as 'grudge' });
    }
  }
  cand.sort((a, b) => b.score - a.score);
  const seen = new Set<number>();
  for (const cnd of cand) {
    if (nodes.size >= 26) break;
    const key = cnd.p.id * 10 + ['nemesis', 'rival', 'grudge', 'bond'].indexOf(cnd.kind);
    if (seen.has(key)) continue;
    seen.add(key);
    add(cnd.p, 2, cnd.kind === 'bond' ? 'friend' : 'enemy');
  }
  // feuding houses' heads
  for (const f of feudsOf(w, centre.houseId)) {
    const other = w.houses[f.a === centre.houseId ? f.b : f.a];
    const head = P(w, other.head);
    if (isAlive(head)) { add(head, 2, 'enemy'); edges.push({ a: centre.id, b: head.id, kind: 'feud', weight: f.heat, label: `blood since ${yearOf(f.started)}` }); }
  }
  // edges among the nodes, as far as you can see them
  const ids = [...nodes.keys()];
  for (const a of ids) for (const b of ids) {
    if (a === b) continue;
    const pa = w.people[a], pb = w.people[b];
    if (pa.houseId === pb.houseId && pa.houseId === centre.houseId) continue;
    const ia = intelOn(w, a, src).level;
    if (ia < 2) continue;
    const lvl = grudgeLevel(w, a, b);
    if (lvl !== 'none') edges.push({ a, b, kind: lvl, weight: hatred(w, a, b) });
    else {
      const r = getRel(w, a, b);
      if (r && r.f.affection >= 30 && a < b) edges.push({ a, b, kind: 'bond', weight: r.f.affection });
    }
  }
  for (const f of w.favours) {
    if (f.status !== 'open') continue;
    if (nodes.has(f.creditor) && nodes.has(f.debtor)) edges.push({ a: f.debtor, b: f.creditor, kind: 'debt', weight: f.size === 'life' ? 3 : f.size === 'large' ? 2 : 1, label: `in ${yearOf(f.day)} ${small(debtLine(w, f)).slice(0, -1)}` });
  }
  return { nodes: [...nodes.values()], edges, centre: centre.id };
}

// ---------------------------------------------------------------- city

/** The families of note, in three groups: the ones that head an outfit, the ones with men in an outfit, and everybody else (the shopkeepers, the parish, the precinct). */
function familiesOfNote(w: World, src: Set<number>): CityHouse[] {
  const live = Object.values(w.outfits).filter((o) => !o.dissolved);
  const heads = new Map<number, string>();
  for (const o of live) { const b = P(w, o.boss); if (b) heads.set(b.houseId, o.name); }
  const shopsBy = new Map<number, string[]>();
  for (const v of w.venues) {
    const k = P(w, v.proprietor);
    if (k && isAlive(k)) { const a = shopsBy.get(k.houseId); if (a) a.push(v.name); else shopsBy.set(k.houseId, [v.name]); }
  }
  const out: CityHouse[] = [];
  for (const h of Object.values(w.houses)) {
    const m = houseMembers(w, h.id);
    if (!m.length) continue;
    if (h.civilian && !shopsBy.has(h.id) && !m.some((p) => p.tier === 'full')) continue;
    const names: string[] = [];
    const runs = heads.get(h.id);
    if (runs) names.push(runs);
    for (const p of m) if (p.outfitId !== null) { const o = w.outfits[p.outfitId]; if (o && !o.dissolved && !names.includes(o.name)) names.push(o.name); }
    const head = P(w, h.head);
    out.push({
      id: h.id, name: h.name, members: m.length, head: head ? ref(w, head, src) : undefined, civilian: h.civilian, heritage: h.heritage,
      group: runs ? 'heads' : names.length ? 'tied' : 'civilian', outfits: names, hoods: [...new Set(m.map((p) => p.hood))].sort((x, y) => x - y), shops: shopsBy.get(h.id) ?? [],
    });
  }
  return out.sort((a, b) => b.members - a.members || a.id - b.id);
}

export function cityView(w: World): CityView {
  const src = sources(w);
  const outfits = Object.values(w.outfits);
  const boroughs = ['Battery Isle', 'Kingsferry', 'Northmoor', 'Ashgrove', 'Sorrel Island'].map((b) => ({
    name: b,
    hoods: w.hoods.filter((h) => h.borough === b).map((h) => ({ id: h.id, name: h.name, heritage: h.heritage, wealth: h.wealth, outfits: outfits.filter((o) => !o.dissolved && o.turf.includes(h.id)).map((o) => o.name) })),
  }));
  return {
    boroughs,
    outfits: outfits.map((o) => ({ id: o.id, name: o.name, heritage: o.heritage, boss: P(w, o.boss) ? ref(w, P(w, o.boss)!, src) : undefined, members: members(w, o).length, turf: o.turf.map((t) => w.hoods[t]?.name), dissolved: !!o.dissolved })),
    feuds: w.feuds.filter((f) => !f.ended).map((f) => ({ a: w.houses[f.a].name, b: w.houses[f.b].name, aId: f.a, bId: f.b, started: yearOf(f.started), deaths: f.deaths.a + f.deaths.b, heat: Math.round(f.heat) })),
    houses: familiesOfNote(w, src),
  };
}

// ---------------------------------------------------------------- summary

/** The people in a story, for the list under it. A name is a real person, so everybody who is named has a page; whoever isn't named is only passing through. */
export function castRows(w: World, who: (Person | undefined)[], most = 6): CastRow[] {
  const pl = w.people[w.player.charId], l = [...new Set(who)].filter((p): p is Person => !!p && p.id !== pl?.id);
  return pl ? l.slice(0, most).map((p) => ({ ref: ref(w, p), line: castLine(w, pl, p, l) })) : [];
}
/** The same for a letter, from the words as the player reads them: a name that has been blanked is not given away here. */
const castOf = (w: World, d: Decision, shown: string) => { const hay = `${d.title} ${shown} ${d.options.map((o) => o.label).join(' ')}`; return castRows(w, whoIn(w, d).filter((x) => x.match.some((m) => hay.includes(m))).map((x) => w.people[x.id])); };

let version = 0;
export function summary(w: World, speed: number, paused: boolean): Summary {
  version++;
  const p = w.people[w.player.charId];
  const pr = p ? ref(w, p) : undefined;
  return {
    day: w.day, dateLong: fmtLong(w.day), speed, paused, seed: w.seed,
    player: pr && p ? { ...pr, wealth: Math.round(p.wealth), health: Math.round(p.health), ap: w.player.ap ?? 0, apMax: dayHours(w), delegate: w.player.delegate ?? {} } : undefined,
    houseName: w.houses[w.player.houseId]?.name ?? '',
    pending: w.pending.map((d) => ({ ...d, text: rules.reads(w, d.text, d.kind), who: whoIn(w, d), cast: castOf(w, d, rules.reads(w, d.text, d.kind)) })),
    chronCount: w.chronicle.length,
    version,
    gameOver: !p || !isAlive(p),
    ending: w.ended ? { kind: w.ended.kind, shown: !!w.ended.shown, year: yearOf(w.ended.day) } : undefined,
    fog: w.player.fog, cheatsUsed: w.player.cheatsUsed, ironman: !!w.player.ironman,
    era: (() => { const e = ERA[eraKey(w)]; return { key: e.key, name: e.name, line: e.line }; })(),
    away: p && isAlive(p) && p.away && p.away.until > w.day ? { since: fmtMonth(p.away.since), until: fmtMonth(p.away.until), where: p.away.where } : undefined,
    path: w.player.path, bookmark: w.player.bookmark,
    talk: w.player.talk ? true : undefined, room: w.player.room ? true : undefined, hour: w.player.pen?.hour ? true : undefined,
    threats: p && isAlive(p) ? threatsOf(w) : undefined,
  };
}

export function search(w: World, q: string, limit = 30): PersonRef[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  const src = sources(w);
  const out: PersonRef[] = [];
  const idx = ensureIndex(w);
  for (const id of idx.full) {
    const p = w.people[id];
    const n = `${p.first} ${p.last} ${p.nick ?? ''}`.toLowerCase();
    if (n.includes(s)) out.push(ref(w, p, src));
    if (out.length >= limit) break;
  }
  return out;
}

export const roleName = (k: string) => ROLES[k]?.label ?? k;
export { fmtDate };
