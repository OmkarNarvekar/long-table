// Views for the work, the seats of power, the law and the yard. Filtered through the fog like everything else.
import { groundLine } from './ground';
import { soreWord, takenLately, TALKED } from './poach';
import { leadOf } from './crews';
import { fmtDate, fmtMonth, YEAR, yearOf } from './calendar';
import type { Hold, Institution, Job, Person, Seat, World } from './types';
import type { BizView, PersonRef } from './viewtypes';
import { brewLine } from './brew';
import { knowsView, type KnowsView } from './knows';
import { age, ctxOf, has, isAlive, isAway, isInside, P, skill } from './world';
import { dayHours } from './kit';
import { ref, sources } from './view';
import { CAT_LABEL, JOB, ROLE_DESC, ROLE_LABEL } from './data/jobs';
import { LEVELS, TRADE, TRADE_KEYS } from './data/trades';
import { aptitude, levelAt, schoolBar, schoolCost, tradeLevel, tradesOf } from './trades';
import { PRECAUTIONS, priceOf, whyNot } from './precautions';
import { coolOffers, type CoolOffer } from './coolheat';
import { approachOk, archetype, ARCHETYPE_WORD, boardOf, cautionCost, cautionsFor, cautionWhy, crewCandidates, jobCapacity, jobLoad, hasWay, jobNoun, jobParts, leaderFit, sendPlan, loadOf, oddsOf, ownIdeas, paceWord, runningJobs, seriousWork, specialities, usualPlan } from './jobs';
import { muddleOf, relay } from './hands';
import { chainView, type ChainView } from './chainview';
import type { JobDef } from './data/jobs';
import { deniableLine, deniablesOf } from './deniables';
import { HOLD_LABEL, holdOf, holderOf, ownerOf, payFor, seatOpen, seatsOf, policeCover, courtCover, fedCover, pressCover, prisonCover } from './seats';
import { INSTITUTIONS, SEAT_DEFS } from './data/seats';
import { ensureLaw, caseStrength } from './law';
import { ensurePrisons, inmates, prisonActions, PRISON_NAME } from './prison';
import { lockWord, prisonPanel, type CarView, type SectionView, type StaffView } from './prison/view';
import { FOCUS, rosterOf, roundsLog, TREATS, treatOf } from './rounds';
import { members } from './outfits';
import { agree, first, nm, ownWords } from './text';
import { jobLead, jobRival } from './warwork';
import { atPlace, groundOf, keeperName, labelOf, streetOf, twistOf } from './jobs';
import { isScore } from './heist/build';
import { stageOf } from './heist/view';

const me = (w: World) => w.people[w.player.charId];

// ---------------------------------------------------------------- the work

export interface ApproachCard { key: string; label: string; hint: string; skill: string; enabled: boolean; reason?: string; odds: string; oddsN: number; pay: [number, number]; heat: number; cost?: number }
export interface JobCard {
  id: number; key: string; label: string; cat: string; catLabel: string; blurb: string; hood: string; hoodId: number; venue?: string; source: Job['source']; sourceLine: string;
  giver?: PersonRef; target?: PersonRef; expires: string; crew: [number, number]; roles: { role: string; label: string; desc: string }[]; fit: string;
  approaches: ApproachCard[]; def: string; danger: string; takes: string;
  /** Whose ground it is, when it is not the man's own: another outfit's, or nobody's. */
  ground?: string;
  /** What it does to the place it happens at, when it does anything (see ground.ts). */
  mark?: string;
  /** What he was told in a letter, or what has been said since, and what that does to the odds, in a hundred, and to the pay. */
  word?: { heard: boolean; odds: number; pay: number };
  /** Another crew is asking after it, and will have it by a certain day. */
  eye?: { by: PersonRef; until: string };
  /** It is another capo's by rights. */
  meant?: PersonRef;
  /** What it weighs on a man, in the units of what he can carry; and whether it fits on top of what he has. */
  load: number; loadWord: string; fits: boolean; noFit?: string;
  /** How he would do it without thinking: what "the usual way" does, and where the planning sheet starts. */
  /** The man he could send in his place, when he has men to send. */
  send?: { n: string; p: number; pay: [number, number]; crew: string[]; /** Who could say afterwards whose word it was, and the chance it is passed on wrong. */ names?: string; mid?: string; muddle?: number };
  usual?: { approach: string; way: string; crew: { id: number; n: string }[]; p: number; pay: [number, number]; heat: number; short: number };
  /** A big score: it has a file, a plan and a night of its own (sim/heist), and not the ordinary planning sheet. */
  score?: 1;
}
export interface WorkView {
  you: { archetype: string; word: string; specialities: string[]; rank: string; hours: number; dayHours: number; scores: number; canLead: boolean; why?: string; load: number; capacity: number; /** Who hands him work: his capo, or whoever stands there in an outfit that has none. */ above: string };
  board: JobCard[];
  /** The nine trades, what each is for, how the player stands in it, who near him is best at it and what is asking for it. */
  trades: { role: string; name: string; use: string; from: string; skill: string; level: number; word: string; practice: number; next?: number; held: boolean; best?: { ref: PersonRef; word: string }; wanted: number;
    learn: { label: string; hint: string; cost: number; bar?: string }; natural: boolean }[];
  course?: string;
  ideas: { key: string; label: string; cat: string; hood: string; hoodId: number; blurb: string; fit: string }[];
  /** The big scores with a file open: when the night is, how much is known, and who is out finding out the rest. */
  hand: { id: number; label: string; hood: string; night: string; days: number; way: string; out: string[]; crew: PersonRef[]; known: number }[];
  running: { id: number; label: string; hood: string; crew: PersonRef[]; approach: string; due: string; leader: PersonRef; mine: boolean }[];
  done: { id: number; label: string; result: string; take?: number; text: string; date: string; score?: 1 }[];
  set: { ref: PersonRef; jobs: number; roles: string[] }[];
  deniables: { ref: PersonRef; line: string; nerves: number; jobs: number; caught: boolean; busy: boolean; actions: BizView[] }[];
  turned: { ref: PersonRef; outfit: string; since: number }[];
  /** Who in the player's outfit has been doing whose work, the sorest first (see poach.ts). */
  whose: { taker: PersonRef; from: PersonRef; n: number; word: string; quiet: boolean; yours?: 'lost' | 'took' }[];
  /** The men of the player's own outfit who are at the same game: his rank and the one above, busiest first. */
  peers: { ref: PersonRef; rank: string; scores: number; roles: string[]; inside: boolean }[];
}
export interface CautionView { key: string; label: string; hint: string; enabled: boolean; reason?: string; cost: number; days: number; hours: number; heat: number; odds: number; pay: number }
export interface JobPlanView {
  odds: { p: number; word: string; pay: [number, number]; heat: number; danger: string; notes: string[]; missing: string[] };
  /** What can be done at the table to keep it quiet, with what each costs and what it buys, as percentages. */
  cautions: CautionView[];
  candidates: { ref: PersonRef; roles: string[]; will: number; word: string; why: string; rel: string; jobs: number; knows?: KnowsView }[];
  /** Who does what, with the men picked so far. A man at level 0 is learning it on the job. */
  parts: { role: string; label: string; name: string; use: string; who?: string; level: number; word: string }[];
}

/** Every sentence begins with a capital, whatever was put at the front of it. */
const sentences = (s: string) => s.replace(/(^|[.?!] )([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());
const SOURCE_LINE: Record<Job['source'], string> = { capo: 'from your capo', tip: 'a tip from someone who owes you', own: 'your own idea', boss: 'from the boss', crew: 'brought by one of your crew' };

function fillBlurb(w: World, job: Job, s: string): string {
  const v = job.venue !== undefined ? w.venues.find((x) => x.id === job.venue) : undefined;
  const t = P(w, job.target);
  const out = atPlace(s, v).replace(/\{street\}/g, v?.street ?? streetOf(w, job.hood)).replace(/\{place\}/g, v?.name ?? 'the place')
    .replace(/\{hood\}/g, w.hoods[job.hood]?.name ?? 'the neighbourhood').replace(/\{victim\}/g, t ? nm(t) : 'a man')
    .replace(/\{owner\}/g, keeperName(w, v)).replace(/\{giver\}/g, () => (P(w, job.giver) ? nm(P(w, job.giver)!) : 'a friend'))
    .replace(/\{rival\}/g, () => jobRival(w, job)).replace(/\{lead\}/g, () => jobLead(w, job)).replace(/\{[a-z0-9]+\}/g, '');
  // war work names one of theirs, who may be a woman; a name dropped in at the start of a sentence ('the Garrity crew wants...') still starts it
  return (JOB[job.def].war ? agree(out, t) : out).replace(/(^|[.!?] )([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());
}

/** Whose ground a job is on, when that matters: another outfit's ground is where a loud night is remembered. */
function groundWord(w: World, job: Job): string | undefined {
  const o = job.outfit !== null ? w.outfits[job.outfit] : undefined;
  if (!o || o.turf.includes(job.hood)) return undefined;
  const owner = groundOf(w, job.hood, o.id);
  return owner ? `${owner.name}'s. They will hear about a loud night.` : 'nobody\'s. No one will mind.';
}

/** Only a job with a file and a plan is a big score. The rest of that shelf is stealing, like any other. */
const catWord = (def: JobDef, score: boolean) => CAT_LABEL[def.cat === 'heist' && !score ? 'theft' : def.cat];
function card(w: World, job: Job): JobCard {
  const def = JOB[job.def];
  const pl = me(w);
  const src = sources(w);
  // the ways of doing it are written about a man, and the mark may be a woman
  const mark = P(w, job.target);
  const aps: ApproachCard[] = def.approaches.filter((a) => hasWay(job, a)).map((a) => {
    const why = approachOk(w, job, a, pl);
    const o = oddsOf(w, job, a.key, [], 'even');
    return { key: a.key, label: agree(a.label, mark), hint: agree(a.hint, mark), skill: `${a.skill} ${skill(pl, a.skill)}`, enabled: !why, reason: why, odds: o.word, oddsN: Math.round(o.p * 100), pay: o.pay, heat: o.heat, cost: a.cost };
  });
  const best = aps.filter((a) => a.enabled).sort((a, b) => b.oddsN - a.oddsN)[0];
  const lf = leaderFit(pl, def);
  const v = job.venue !== undefined ? w.venues.find((x) => x.id === job.venue) : undefined;
  // what the job is, told as the premise it is: a loose end has its own words, a premise its own, and a kind its plain account
  const tw = twistOf(job);
  const told = job.note ?? tw?.blurb ?? def.blurb;
  const load = jobLoad(def), carrying = loadOf(w, pl), room = jobCapacity(w, pl);
  const fits = carrying === 0 || carrying + load <= room;
  const us = isScore(job) ? undefined : usualPlan(w, job);
  const sp = isScore(job) ? undefined : sendPlan(w, job);
  return {
    id: job.id, key: def.key, label: def.war ? agree(labelOf(job), mark) : labelOf(job), cat: def.cat, catLabel: catWord(def, isScore(job)), blurb: fillBlurb(w, job, told), hood: w.hoods[job.hood]?.name ?? '', hoodId: job.hood, ground: groundWord(w, job), mark: groundLine(w, job),
    venue: def.place.venues || tw?.venues || def.victim === 'rival' || def.victim === 'shop' || told.includes('{place}') ? v?.name : undefined,
    source: job.source, sourceLine: job.note ? 'a loose end from your last job' : ownWords(w, SOURCE_LINE[job.source]), giver: job.giver !== undefined && P(w, job.giver) ? ref(w, P(w, job.giver)!, src) : undefined,
    target: job.target !== undefined && P(w, job.target) ? ref(w, P(w, job.target)!, src) : undefined,
    expires: fmtMonth(job.expires), crew: def.crew, roles: def.roles.map((r) => ({ role: r, label: ROLE_LABEL[r], desc: ROLE_DESC[r] })),
    fit: lf >= 0.12 ? 'Made for you' : lf >= 0.05 ? 'Suits you' : lf <= -0.06 ? 'Not your kind of work' : '',
    approaches: aps, def: best?.key ?? aps[0]?.key ?? '', danger: oddsOf(w, job, best?.key, [], 'even').danger, takes: paceWord(job.def, JOB[job.def].months ?? 0),
    load, loadWord: load === 1 ? 'an errand' : load === 2 ? 'a week\'s work' : 'a month of your time', fits, noFit: fits ? undefined : `That would be ${load} more on top of the ${carrying} you are carrying, and you can carry ${room}.`,
    ...(us ? { usual: { approach: us.approach, way: agree(def.approaches.find((x) => x.key === us.approach)!.label, mark), crew: us.crew.map((id) => ({ id, n: w.people[id].first })), p: Math.round(us.odds.p * 100), pay: us.odds.pay, heat: us.odds.heat, short: Math.max(0, def.crew[0] - us.crew.length) } } : {}),
    ...(sp ? { send: { n: `${sp.dep.first} ${sp.dep.last}`, p: Math.round(sp.odds.p * 100), pay: sp.odds.pay.map((x) => Math.round(x * (1 - (pl && pl.outfitId !== null ? w.outfits[pl.outfitId]?.kickup ?? 0.3 : 0.3)) * 0.2 / 10) * 10) as [number, number], crew: sp.crew.map((id) => w.people[id].first), ...sentWord(w, def, sp.dep) } } : {}),
    ...(tw?.heard || job.said ? { word: { heard: !!tw?.heard, odds: Math.round(((tw?.heard ? tw.odds ?? 0 : 0) + (job.said ?? 0)) * 100), pay: Math.round(((tw?.heard ? tw.pay ?? 1 : 1) - 1) * 100) } } : {}),
    ...(isScore(job) ? { score: 1 as const } : {}),
    ...(job.eye && P(w, job.eye.by) ? { eye: { by: ref(w, P(w, job.eye.by)!, src), until: fmtDate(job.eye.day) } } : {}),
    ...(job.meant !== undefined && isAlive(P(w, job.meant)) ? { meant: ref(w, P(w, job.meant)!, src) } : {}),
  };
}

const roleWords = (p: Person, n: number) => specialities(p, n).map((r) => { const l = tradeLevel(p, r); return l >= 2 ? `${l === 3 ? 'master' : 'good'} ${ROLE_LABEL[r]}` : ROLE_LABEL[r]; });

function tradeRows(w: World, pl: Person, src: ReturnType<typeof sources>): WorkView['trades'] {
  const t = tradesOf(pl);
  const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  const near = o ? members(w, o).filter((x) => x.id !== pl.id && isAlive(x) && !isInside(w, x) && (x.capo === pl.id || (pl.capo !== undefined && x.capo === pl.capo) || (w.player.guys ?? []).includes(x.id) || (w.player.set?.[x.id] ?? 0) > 0)) : [];
  const board = boardOf(w);
  return TRADE_KEYS.map((r) => {
    const xp = t[r] ?? 0, l = levelAt(xp), d = TRADE[r];
    const best = near.filter((x) => tradeLevel(x, r) >= 1).sort((a, b) => (tradesOf(b)[r] ?? 0) - (tradesOf(a)[r] ?? 0))[0];
    return { role: r, name: d.name, use: d.use, from: d.from, skill: d.skill, level: l, word: t[r] === undefined ? '' : LEVELS[l].word, practice: xp, next: LEVELS[l + 1]?.at, held: t[r] !== undefined,
      best: best ? { ref: ref(w, best, src), word: LEVELS[tradeLevel(best, r)].word } : undefined, wanted: board.filter((j) => JOB[j.def].roles.includes(r)).length,
      learn: { label: d.school.label, hint: d.school.hint, cost: schoolCost(w, r), bar: schoolBar(w, pl, r) }, natural: aptitude(pl, r) >= 11 };
  });
}

export function workView(w: World): WorkView | undefined {
  const pl = me(w);
  if (!pl || !isAlive(pl)) return undefined;
  const src = sources(w);
  const arch = archetype(pl);
  const running = runningJobs(w).filter((j) => j.leader === pl.id || j.crew.includes(pl.id) || j.by === pl.id);
  const load = loadOf(w, pl), capacity = jobCapacity(w, pl);
  const busy = load >= capacity;
  const inside = isInside(w, pl);
  const view: WorkView = {
    you: {
      archetype: arch, word: ARCHETYPE_WORD[arch], specialities: roleWords(pl, 3), rank: pl.rank, hours: w.player.ap ?? 0, dayHours: dayHours(w), scores: pl.scores ?? 0,
      above: ownWords(w, 'your capo'), canLead: !inside && !busy && age(w, pl) >= 16, why: inside ? (isAway(w, pl) ? 'You are overseas, in uniform. The work waits.' : 'You are inside. The work waits.') : busy ? `You are carrying all the work you can (${load} of ${capacity}). Finish something first.` : age(w, pl) < 16 ? 'Too young for this.' : undefined, load, capacity,
    },
    board: boardOf(w).map((j) => card(w, j)),
    trades: tradeRows(w, pl, src), course: pl.course ? `You are learning ${TRADE[pl.course.role].name.toLowerCase()}, until ${fmtMonth(pl.course.until)}.` : undefined,
    ideas: inside ? [] : ownIdeas(w).filter((x) => !boardOf(w).some((j) => j.def === x.def.key && j.source === 'own')).map((x) => ({ key: x.def.key, label: x.about?.label ?? x.def.label, cat: catWord(x.def, isScore({ def: x.def.key } as Job)), hood: w.hoods[x.hood]?.name ?? '', hoodId: x.hood, blurb: sentences((x.about?.blurb ?? x.def.blurb).replace(/\{[a-z0-9]+\}/g, (m) => (m === '{street}' ? streetOf(w, x.hood) : m === '{hood}' ? w.hoods[x.hood]?.name ?? '' : m === '{place}' ? 'a place' : 'someone'))), fit: leaderFit(pl, x.def) >= 0.05 ? 'Suits you' : '' })),
    hand: running.filter((j) => j.score && j.leader === pl.id && stageOf(j.score) !== 'end').map((j) => ({ id: j.id, label: labelOf(j), hood: w.hoods[j.hood]?.name ?? '', night: j.due !== undefined ? fmtDate(j.due) : '', days: Math.max(0, (j.due ?? w.day) - w.day), way: JOB[j.def].approaches.find((a) => a.key === (j.score!.plan?.approach ?? j.approach))?.label ?? '', out: j.score!.legs.map((l) => (l.by === pl.id ? 'You' : P(w, l.by)?.first ?? '')), crew: (j.score!.plan?.crew ?? j.crew).map((id) => P(w, id)).filter((x): x is Person => !!x).map((x) => ref(w, x, src)), known: Object.keys(j.score!.known).length })),
    running: running.filter((j) => !j.score || j.leader !== pl.id).map((j) => ({ id: j.id, label: labelOf(j), hood: w.hoods[j.hood]?.name ?? '', crew: j.crew.map((id) => P(w, id)).filter((x): x is Person => !!x).map((x) => ref(w, x, src)), approach: JOB[j.def].approaches.find((a) => a.key === j.approach)?.label ?? '', due: j.due !== undefined ? (j.due - w.day <= 7 ? 'any day now' : `by ${fmtMonth(j.due)}`) : '', leader: ref(w, w.people[j.leader], src), mine: j.leader === pl.id })),
    done: (w.jobs ?? []).filter((j) => j.done && j.player && j.result !== 'lapsed').slice(-12).reverse().map((j) => ({ id: j.id, label: labelOf(j), result: j.result ?? '', take: j.take, text: j.text ?? '', date: fmtMonth(j.due ?? j.offered), ...(j.score?.end ? { score: 1 as const } : {}) })),
    set: Object.entries(w.player.set ?? {}).map(([id, n]) => ({ p: P(w, Number(id)), n })).filter((x): x is { p: Person; n: number } => !!x.p && isAlive(x.p)).sort((a, b) => b.n - a.n).slice(0, 12)
      .map((x) => ({ ref: ref(w, x.p, src), jobs: x.n, roles: roleWords(x.p, 2) })),
    deniables: deniablesOf(w, pl.id).map((x) => ({ ref: ref(w, x, src), line: deniableLine(w, x), nerves: Math.round(x.cutout!.nerves), jobs: x.cutout!.jobs, caught: !!x.cutout!.caught, busy: !!x.cutout!.busy, actions: deniableActions(w, pl, x) })),
    whose: (w.poached ?? []).filter((x) => x.outfit === pl.outfitId && x.sore >= TALKED && takenLately(w, x) > 0 && isAlive(P(w, x.taker)) && isAlive(P(w, x.from))).sort((a, b) => b.sore - a.sore).slice(0, 6)
      .map((x) => ({ taker: ref(w, w.people[x.taker], src), from: ref(w, w.people[x.from], src), n: takenLately(w, x), word: soreWord(x.sore), quiet: (x.quiet ?? 0) > w.day, ...(x.from === leadOf(pl) ? { yours: 'lost' as const } : x.taker === leadOf(pl) ? { yours: 'took' as const } : {}) })),
    peers: peersOf(w, pl).map((x) => ({ ref: ref(w, x, src), rank: x.rank, scores: x.scores ?? 0, roles: roleWords(x, 2), inside: isInside(w, x) })),
    turned: Object.values(w.people).filter((p) => p.turned?.by === pl.id && isAlive(p)).map((p) => ({ ref: ref(w, p, src), outfit: p.outfitId !== null ? w.outfits[p.outfitId]?.name ?? '' : '', since: yearOf(p.turned!.since) })),
  };
  return view;
}

const RANK_ORDER = ['none', 'associate', 'soldier', 'capo', 'consigliere', 'underboss', 'boss'];
/** The men in the player's outfit who are on the same board: his own rank and the one above, the busiest first. */
function peersOf(w: World, pl: Person): Person[] {
  const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  if (!o) return [];
  const at = RANK_ORDER.indexOf(pl.rank);
  return members(w, o)
    .filter((x) => x.id !== pl.id && isAlive(x) && (x.scores ?? 0) > 0 && RANK_ORDER.indexOf(x.rank) >= at && RANK_ORDER.indexOf(x.rank) <= at + 1)
    .sort((a, b) => (b.scores ?? 0) - (a.scores ?? 0))
    .slice(0, 8);
}

export function deniableActions(w: World, pl: Person, x: Person): BizView[] {
  const cut = x.cutout;
  if (!cut || cut.done) return [];
  const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  const hrs = w.player.ap ?? 0;
  const out: BizView[] = [];
  const add = (key: string, label: string, hint: string, ok = true, reason?: string) => out.push({ key, label, hint, target: x.id, enabled: ok && hrs >= 1, reason: hrs < 1 ? 'Not enough hours left today.' : reason, hours: 1 });
  const his = x.sex === 'f' ? 'her' : 'his', him = x.sex === 'f' ? 'her' : 'him', He = x.sex === 'f' ? 'She' : 'He', he = x.sex === 'f' ? 'she' : 'he';
  const held = `${He} is held for trial.`;
  if (!cut.caught) add('calm', `Settle ${his} nerves ($300)`, 'A long night at a bar where nobody knows you. Nerves down.', pl.wealth >= 300, 'You cannot spare it.');
  add('away', `Put ${him} on a bus ($800)`, 'Out of the city and out of reach. No more use to you, and no danger either.', pl.wealth >= 800 && !cut.caught, cut.caught ? held : 'You cannot spare it.');
  if (o && (pl.rank !== 'associate' || o.kind !== 'family')) add('bring', `Bring ${him} in properly`, `${He} works for ${o.name}, with your name behind ${him}.`, !cut.caught, held);
  add('loose', `Cut ${him} loose`, `It is over. What ${he} does with what ${he} knows is up to ${him}.`);
  add('silence', `Make sure ${he} never talks`, 'Certain, and never quite forgotten.');
  if (cut.caught) {
    add('stand', `Stand behind ${him} ($800)`, `A lawyer from the neighbourhood, and an envelope for ${his} mother every Friday.`, pl.wealth >= 800 && !cut.support, cut.support ? 'You already are.' : 'You cannot spare it.');
  }
  return out;
}

export function jobPlanView(w: World, id: number, approach?: string, crew?: number[], cut?: Job['cut'], cautions?: string[]): JobPlanView | undefined {
  const job = (w.jobs ?? []).find((j) => j.id === id);
  if (!job) return undefined;
  const src = sources(w);
  const pl = me(w);
  const o = oddsOf(w, job, approach, crew ?? [], cut ?? 'even', cautions ?? []);
  const cx = ctxOf(w);
  return {
    odds: { ...o, missing: o.missing.map((r) => ROLE_LABEL[r]) },
    parts: jobParts(w, job, approach, crew ?? []).map((x) => ({ role: x.role, label: ROLE_LABEL[x.role], name: TRADE[x.role].name, use: TRADE[x.role].use, who: x.who ? (x.who.id === w.player.charId ? 'You' : first(x.who)) : undefined, level: x.level, word: LEVELS[x.level].word })),
    cautions: cautionsFor(job).map((c) => {
      const reason = pl ? cautionWhy(w, job, c, pl) : undefined;
      return { key: c.key, label: c.label, hint: c.hint, enabled: !reason, reason, cost: cautionCost(w, job, c), days: c.days ?? 0, hours: c.hours ?? 0,
        heat: Math.round((c.heat - 1) * 100), odds: Math.round((c.odds ?? 0) * 100), pay: Math.round(((c.pay ?? 1) - 1) * 100) };
    }),
    candidates: crewCandidates(w, job, cut ?? 'even').map((c) => ({ ref: ref(w, w.people[c.id], src), roles: roleWords(w.people[c.id], 3), will: c.will, word: c.word, why: c.why, rel: c.rel, jobs: c.jobs, knows: knowsView(cx, w.people[c.id]) })),
  };
}

// ---------------------------------------------------------------- the seats of power

export interface SeatRow {
  id: number; title: string; label: string; kind: string; area?: string; holder?: PersonRef; holdKey: Hold; hold: string; pay?: number; price: number; theirs?: string;
  crusade?: string; weight: number; elected: boolean; next?: string; actions: BizView[];
}
export interface SeatsView {
  insts: { key: Institution; label: string; blurb: string; seats: SeatRow[] }[];
  payroll: number; reach: string; cover: { label: string; value: number; word: string }[]; canApproach: string; elections: { office: string; date: string; candidates: { ref?: PersonRef; share: number; reformer: boolean; backed: boolean }[] }[];
}

const coverWord = (v: number) => v >= 0.8 ? 'yours' : v >= 0.4 ? 'leaning your way' : v > 0.05 ? 'a friend or two' : v < -0.3 ? 'against you' : 'nobody';

export function seatReach(pl: Person, s: Seat): string | undefined {
  if (pl.outfitId === null) return 'You need an outfit behind you.';
  if (pl.rank === 'boss' || pl.rank === 'underboss' || pl.rank === 'consigliere') return undefined;
  if (pl.rank === 'capo') return s.weight <= 5 ? undefined : 'Above a capo. The boss decides who goes near this one.';
  if (pl.rank === 'soldier') return s.weight <= 3 ? undefined : 'Above a soldier.';
  return 'Associates do not carry envelopes to officials.';
}

export function seatsView(w: World): SeatsView {
  const pl = me(w);
  const src = sources(w);
  const oid = pl?.outfitId ?? null;
  const hrs = w.player.ap ?? 0;
  let payroll = 0;
  const insts = INSTITUTIONS.map((inst) => ({ key: inst.key, label: inst.label, blurb: inst.blurb, seats: [] as SeatRow[] }));
  for (const s of seatsOf(w)) {
    if (!seatOpen(w, s)) continue;
    const h = holderOf(w, s);
    const hold = holdOf(w, s, oid);
    if (oid !== null && s.payroll[oid]) payroll += s.payroll[oid];
    const owner = ownerOf(w, s);
    const actions: BizView[] = [];
    if (pl && isAlive(pl) && h) {
      const reach = seatReach(pl, s);
      const add = (key: string, label: string, hint: string, ok = true, reason?: string) => out(actions, { key, label, hint, target: s.id, enabled: ok && !reach && hrs >= 2, reason: reach ?? (hrs < 2 ? 'Not enough hours left today (2 needed).' : reason), hours: 2 });
      if (oid !== null && s.payroll[oid]) add('drop', 'Stop the envelope', `Save $${s.payroll[oid]} a month. ${h.first} will notice.`);
      else {
        if (s.kind === 'captain') add('envelope', 'Sit down and hear the terms', 'What he takes, and what he won\'t have on his ground.', hold !== 'crusader', 'Not this one.');
        else add('envelope', `An envelope ($${payFor(w, s)} a month)`, 'Money, every month, for as long as you pay it.', hold !== 'crusader', 'Not this one.');
        if (hold === 'compromised') add('secret', 'Use what you know', 'Cheaper, and they will hate you for it.');
        if (hold === 'indebted') add('favour', 'Call in the debt', 'Their family owes yours.');
        add('threat', 'Lean on them', 'Cheap and fast, and some people go to the newspapers.');
      }
      add('dig', 'Find out what they hide', 'A few weeks and a few drinks.');
    }
    const row: SeatRow = {
      id: s.id, title: s.title, label: SEAT_DEFS[s.kind].label, kind: s.kind, area: s.area, holder: h ? ref(w, h, src) : undefined, holdKey: hold, hold: HOLD_LABEL[hold],
      pay: oid !== null ? s.payroll[oid] : undefined, price: payFor(w, s), theirs: owner !== undefined && owner !== oid ? w.outfits[owner]?.name : undefined,
      crusade: s.crusade ? `Crusading against ${w.outfits[s.crusade.against]?.name ?? 'an outfit'} since ${yearOf(s.crusade.since)}: ${s.crusade.why}` : undefined,
      weight: s.weight, elected: !!s.elected, next: s.nextElection ? fmtMonth(s.nextElection) : undefined, actions,
    };
    insts.find((i) => i.key === s.inst)?.seats.push(row);
  }
  for (const i of insts) i.seats.sort((a, b) => b.weight - a.weight);
  const cv = (label: string, v: number) => ({ label, value: Math.round(v * 100) / 100, word: coverWord(v) });
  return {
    insts: insts.filter((i) => i.seats.length),
    payroll,
    reach: !pl || pl.outfitId === null ? '' : pl.rank === 'boss' ? 'As boss you can go to any of them yourself.' : pl.rank === 'underboss' || pl.rank === 'consigliere' ? 'You can go to any of them, and the street knows your name when you do.' : pl.rank === 'capo' ? 'A capo can see the middling seats. The big ones are the boss\'s to open.' : pl.rank === 'soldier' ? 'A soldier can see the small seats, the ward men and the precinct captains.' : '',
    cover: [cv('Police', policeCover(w, oid, pl?.hood)), cv('Courts', courtCover(w, oid)), cv('Press', pressCover(w, oid)), cv('Prisons', prisonCover(w, oid)), cv('Federal', fedCover(w, oid))],
    canApproach: !pl || pl.outfitId === null ? 'You need an outfit behind you to deal with officials.' : pl.rank === 'associate' ? 'Associates do not carry envelopes to officials. Soldiers may approach the small seats, capos the middling ones, the boss and his officers any of them.' : '',
    elections: (w.elections ?? []).filter((e) => e.day >= w.day - 30 && e.winner === -1).map((e) => ({
      office: e.office, date: fmtMonth(e.day),
      candidates: e.candidates.map((c) => ({ ref: P(w, c.id) ? ref(w, P(w, c.id)!, src) : undefined, share: Math.round(c.share * 100), reformer: !!c.reformer, backed: oid !== null && c.backers.includes(oid) })),
    })),
  };
}
function out(a: BizView[], b: BizView) { a.push(b); }

// ---------------------------------------------------------------- the law

export interface CaseRow {
  id: number; agency: string; lead?: PersonRef; phase: string; started: string; why: string; targets: PersonRef[]; you: boolean; strength?: string;
  sources: number; wiretap?: string; enterprise: boolean; defendants: { ref: PersonRef; charge: string; verdict?: string; years?: number }[]; trial?: string;
}
export interface LawView {
  outrage: number; outrageWord: string; reform?: string; fed?: string; heat: number; heatWord: string; outfitHeat?: number;
  cases: CaseRow[]; rats: { ref: PersonRef; outfit: string; status: string }[]; scandals: { date: string; text: string }[];
  cover: { label: string; word: string }[]; trouble: string[];
  precautions: PrecautionView[];
  cool: CoolOffer[];
  chain: ChainView;
}
/** Who could say afterwards whose word it was, if the player sends this man, and the chance it reaches him wrong. */
function sentWord(w: World, def: JobDef, dep: Person): { names?: string; mid?: string; muddle?: number } {
  const pl = me(w);
  if (!pl || !seriousWork(def)) return {};
  const via = relay(w, pl, dep), low = via.length > 1 ? w.people[via[via.length - 2]] : dep;
  return { names: low.first, ...(via.length > 1 ? { mid: w.people[via[0]].first, muddle: Math.max(1, Math.round(muddleOf(w, via) * 100)) } : {}) };
}

export interface PrecautionView { key: string; label: string; blurb: string; effect: string; price: number; on: boolean; enabled: boolean; reason?: string }
const AGENCY: Record<string, string> = { police: 'Police detective bureau', da: "District Attorney's office", tax: 'Revenue agents', narcotics: 'Federal narcotics bureau', federal: 'Federal bureau' };
const PHASE: Record<string, string> = { surveillance: 'Watching', sources: 'Working sources', grand_jury: 'Before a grand jury', indicted: 'Indictments handed down', closed: 'Closed' };
const heatWord = (h: number) => h >= 70 ? 'every cop in the city knows your face' : h >= 45 ? 'hot' : h >= 20 ? 'warm' : 'cool';

export function lawView(w: World): LawView {
  const pl = me(w);
  const src = sources(w);
  const law = ensureLaw(w);
  const oid = pl?.outfitId ?? null;
  const o = oid !== null ? w.outfits[oid] : undefined;
  const cases: CaseRow[] = [];
  for (const inv of w.cases ?? []) {
    const you = !!pl && (inv.targets.includes(pl.id) || !!inv.defendants?.some((d) => d.id === pl.id));
    const known = (oid !== null && inv.knownBy.includes(oid)) || you && inv.phase === 'indicted' || (!w.player.fog);
    if (!known || (inv.phase === 'closed' && w.day - (inv.ended ?? inv.started) > 2 * YEAR)) continue;
    const st = pl ? caseStrength(w, inv, pl.id) : 0;
    cases.push({
      id: inv.id, agency: AGENCY[inv.agency] ?? inv.agency, lead: P(w, inv.lead) ? ref(w, P(w, inv.lead)!, src) : undefined, phase: inv.phase === 'closed' ? `Closed${inv.outcome ? ': ' + inv.outcome : ''}` : PHASE[inv.phase],
      started: fmtMonth(inv.started), why: inv.why, targets: inv.targets.map((id) => P(w, id)).filter((x): x is Person => !!x).map((x) => ref(w, x, src)), you,
      strength: you ? (st >= 40 ? 'They have a great deal on you.' : st >= 25 ? 'They have enough to worry about.' : st >= 10 ? 'They have something on you.' : 'They have very little on you, yet.') : undefined,
      sources: inv.sources.length, wiretap: inv.wiretap ? `A wire at ${w.venues.find((v) => v.id === inv.wiretap!.venue)?.name ?? 'one of your places'}` : undefined, enterprise: !!inv.enterprise,
      defendants: (inv.defendants ?? []).map((d) => ({ ref: ref(w, w.people[d.id], src), charge: d.charge, verdict: d.verdict, years: d.years })), trial: inv.trialDay ? fmtMonth(inv.trialDay) : undefined,
    });
  }
  const rats = (w.informants ?? []).filter((i) => i.burned !== undefined && (i.outfit === oid || !w.player.fog)).slice(-10).reverse().map((i) => ({ ref: ref(w, w.people[i.person], src), outfit: w.outfits[i.outfit]?.name ?? '', status: isAlive(w.people[i.person]) ? (i.kind === 'undercover' ? 'an agent, gone home' : 'alive, somewhere') : 'dead' }));
  const trouble: string[] = [];
  const coming = brewLine(w);
  if (coming) trouble.push(coming);
  if (pl?.inside) trouble.push(pl.inside.pretrial ? `You are held on Halloran Island for trial, charged with ${pl.inside.crime}.` : `You are serving time for ${pl.inside.crime}.`);
  for (const id of w.deniables ?? []) { const x = w.people[id]; if (x?.cutout?.by === pl?.id && x.cutout?.caught && !x.cutout.done) trouble.push(`${nm(x)}, one of your deniables, is held for trial.`); }
  return {
    outrage: Math.round(law.outrage), outrageWord: law.outrage >= 70 ? 'The city is furious. Every killing is front-page news.' : law.outrage >= 40 ? 'The papers are restless.' : 'The city looks the other way, mostly.',
    reform: (law.reformUntil ?? 0) > w.day ? `A reform administration is in until ${yearOf(law.reformUntil!)}. Envelopes are harder to place.` : undefined,
    fed: law.fedFocus ? `The federal government has taken organised crime seriously since ${yearOf(law.fedFocus)}.` : undefined,
    heat: Math.round(pl?.heat ?? 0), heatWord: heatWord(pl?.heat ?? 0), outfitHeat: o ? Math.round(o.heat ?? 0) : undefined,
    cases: cases.sort((a, b) => Number(b.you) - Number(a.you)), rats, scandals: law.scandals.slice(-6).reverse().map((s) => ({ date: fmtMonth(s.day), text: s.text })),
    cover: [{ label: 'Police', word: coverWord(policeCover(w, oid, pl?.hood)) }, { label: 'Courts', word: coverWord(courtCover(w, oid)) }, { label: 'Federal', word: coverWord(fedCover(w, oid)) }],
    trouble,
    chain: chainView(w, (p) => ref(w, p, src)),
    cool: coolOffers(w),
    precautions: PRECAUTIONS.map((p) => { const reason = whyNot(w, p); return { key: p.key, label: p.label, blurb: p.blurb, effect: p.effect, price: priceOf(w, p), on: (w.player.precautions ?? []).includes(p.key), enabled: !reason, reason }; }),
  };
}

// ---------------------------------------------------------------- the yard

export interface RoundsView {
  on: boolean; focus: string; halt?: string;
  focuses: { key: string; label: string; hint: string }[];
  treats: { key: string; label: string }[];
  people: { ref: PersonRef; guard: boolean; treat: string; pri: number; custom: boolean; note: string }[];
  log: { head: string; text: string }[];
}

export interface PlaceView {
  at: string; atName: string; blurb: string; juice: number; juiceWord: string; fear: number; scrut: number; lock: string; tension: number; holeUntil?: string;
  sections: SectionView[]; cars: CarView[]; staff: StaffView[]; here: { ref: PersonRef; crime: string; juice: number; side: string }[];
  schemes: { name: string; step: string; wait: string }[]; owes: string[]; owed: string[]; pipe?: string; prices: { name: string; word: string }[];
  cards: { name: string; text: string; due: string; options: { label: string; hint: string; target: number; hard?: boolean; enabled: boolean; reason: string }[] }[]; riot: boolean;
  news: string[]; threats: string[]; marks: { name: string; by: string; saved: boolean }[];
}

export interface YardView {
  you?: { prison: string; since: string; until: string; pretrial: boolean; juice: number; job?: string; crime: string; /** The month the parole board would first see him. */ parole?: string; /** It would see him now. */ board?: boolean; actions: BizView[]; inmates: { ref: PersonRef; crime: string; until: string; juice: number; side: string; tag?: string }[]; rounds: RoundsView; place?: PlaceView };
  prisons: { key: string; name: string; tension: number; kitchen?: string; laundry?: string; riots: number; ours: number; total: number }[];
  ours: { ref: PersonRef; prison: string; crime: string; until: string; pretrial: boolean }[];
}

const TAG_WORD: Record<string, string> = { protect: 'protective', neutral: 'neutral', fawn: 'fawning', aloof: 'standoffish', threaten: 'threatening' };
function roundsTag(w: World, pl: Person, x: Person): string | undefined {
  if (!w.player.rounds?.on) return undefined;
  const t = treatOf(w, pl, x, false);
  return t.t === 'leave' ? undefined : `${TAG_WORD[t.t]}${t.pri === 3 ? ', high' : t.pri === 1 ? ', low' : ''}`;
}

function roundsView(w: World, pl: Person, src: ReturnType<typeof sources>): RoundsView {
  const r = w.player.rounds;
  return {
    on: !!r?.on, focus: r?.focus ?? 'balanced', halt: r?.halt, focuses: FOCUS, treats: TREATS,
    people: rosterOf(w).map(({ p, guard }) => {
      const t = treatOf(w, pl, p, guard);
      return { ref: ref(w, p, src), guard, treat: t.t, pri: t.pri, custom: t.custom, note: guard ? 'the guard' : p.outfitId !== null && p.outfitId === pl.outfitId ? 'one of ours' : p.outfitId !== null ? (w.outfits[p.outfitId]?.name ?? '') : '' };
    }),
    log: roundsLog(w, pl.inside?.job).slice(0, 15),
  };
}

function placeView(w: World, pl: Person, src: ReturnType<typeof sources>): PlaceView | undefined {
  const pn = prisonPanel(w, pl);
  if (!pn) return undefined;
  const oid = pl.outfitId;
  return {
    at: pn.at, atName: pn.atName, blurb: pn.blurb, juice: pn.juice, juiceWord: pn.juiceWord, fear: pn.fear, scrut: pn.scrut, lock: lockWord(pn.lock), tension: pn.tension,
    holeUntil: pn.hole ? fmtMonth(pn.hole) : undefined, schemes: pn.schemes, owes: pn.owes, owed: pn.owed, pipe: pn.pipe, prices: pn.prices, cards: pn.cards, riot: pn.riot, news: pn.news, threats: pn.threats, marks: pn.marks, sections: pn.sections, cars: pn.cars, staff: pn.staff,
    here: pn.here.sort((a, b) => b.inside!.juice - a.inside!.juice).slice(0, 40).map((x) => ({ ref: ref(w, x, src), crime: x.inside!.crime, juice: Math.round(x.inside!.juice), side: oid !== null && x.outfitId === oid ? 'ours' : x.outfitId !== null ? (w.outfits[x.outfitId]?.name ?? '') : '' })),
  };
}

export function yardView(w: World): YardView {
  const pl = me(w);
  const src = sources(w);
  const oid = pl?.outfitId ?? null;
  const all = inmates(w);
  const view: YardView = {
    prisons: ensurePrisons(w).filter((p) => yearOf(w.day) >= p.opens).map((p) => ({
      key: p.key, name: p.name, tension: Math.round(p.tension), kitchen: p.kitchen !== undefined ? w.outfits[p.kitchen]?.name : undefined, laundry: p.laundry !== undefined ? w.outfits[p.laundry]?.name : undefined,
      riots: p.riots, ours: all.filter((x) => x.inside!.prison === p.key && oid !== null && x.outfitId === oid).length, total: all.filter((x) => x.inside!.prison === p.key).length,
    })),
    ours: all.filter((x) => x.id !== pl?.id && ((oid !== null && x.outfitId === oid) || x.houseId === w.player.houseId || (x.cutout?.by === pl?.id && !x.cutout?.done)))
      .map((x) => ({ ref: ref(w, x, src), prison: PRISON_NAME(x.inside!.prison), crime: x.inside!.crime, until: fmtMonth(x.inside!.until), pretrial: !!x.inside!.pretrial })),
  };
  if (pl?.inside) {
    const ins = pl.inside;
    const here = all.filter((x) => x.inside!.prison === ins.prison && x.id !== pl.id);
    view.you = {
      prison: PRISON_NAME(ins.prison), since: fmtMonth(ins.since), until: fmtMonth(ins.until), pretrial: !!ins.pretrial, juice: Math.round(ins.juice), job: ins.job, crime: ins.crime,
      parole: ins.parole !== undefined && ins.parole > w.day ? fmtMonth(ins.parole) : undefined, board: ins.parole !== undefined && ins.parole <= w.day || undefined, actions: prisonActions(w),
      rounds: roundsView(w, pl, src),
      place: placeView(w, pl, src),
      inmates: here.sort((a, b) => b.inside!.juice - a.inside!.juice).slice(0, 24).map((x) => ({ ref: ref(w, x, src), crime: x.inside!.crime, until: fmtMonth(x.inside!.until), juice: Math.round(x.inside!.juice), side: oid !== null && x.outfitId === oid ? 'ours' : x.outfitId !== null ? (w.outfits[x.outfitId]?.name ?? 'another outfit') : '', tag: roundsTag(w, pl, x) })),
    };
  }
  return view;
}
void has; void members;
