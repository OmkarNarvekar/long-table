// The War Room: the wars your outfit is fighting and the state's war on it, seen from your chair, with what a man of
// your rank can do about them. A soldier walks the avenue and asks for work; a capo puts his crew on a corner, sends
// cars and buys detectives; the boss decides how the war is fought, asks for a table, and, once, perhaps, gives the
// order nobody says out loud. Everything here costs hours, and most of it costs something else as well.
import { fmtMonth, yearOf } from './calendar';
import type { Crackdown, CrackStance, Outfit, Person, War, WarPosture, World } from './types';
import type { BizView, DeadRow, PersonRef } from './viewtypes';
import { warKillings } from './deaths';
import { has, isAlive, isAway, isInside, P, remember, skill, spendHours, type Ctx } from './world';
import { deadRow, ref, sources } from './view';
import { members } from './outfits';
import { first, He, his, him, nm } from './text';
import { POSTURES, POSTURE_HINT, POSTURE_LABEL, POSTURE_WORD, diary, isHiding, postureOf, setPosture, sideOf } from './war';
import {
  activeCrackdowns, buyChance, buyCost, feedable, feedRival, hitTheLead, leanOnWitness, OUTCOME_LABEL, politicalHold, pullStrings,
  setStance, STANCE_LABEL, tryBuy, weaknessOf, willWord, witnessesOf,
} from './crackdown';
import { boardOf, offerWarJob } from './jobs';
import { JOB } from './data/jobs';
import { startOp } from './ops';
import { beating } from './acts';
import { moveSentiment } from './street';
import { civicDebts } from './favours';
import { raise } from './events';
import { policeCover } from './seats';

export interface WarAct extends BizView { arg?: number; hard?: boolean; current?: boolean }
export interface FrontRow { hood: string; hoodId: number; ours: number; word: string; state: 'open' | 'ours' | 'theirs' | 'quiet'; since: string; actions: WarAct[] }
export interface HuntRow { ref: PersonRef; state: 'about' | 'hiding' | 'found'; line: string; actions: WarAct[] }
export interface WarCard {
  id: number; other: string; otherKind: string; since: string; months: number; cause: string; declaredByUs: boolean;
  dead: { ours: number; theirs: number }; leaders: { ours: number; theirs: number };
  posture: WarPosture; postureWord: string; theirs: string;
  fronts: FrontRow[]; hunted: HuntRow[]; hidden: { ref: PersonRef; found: boolean }[];
  diary: { date: string; text: string }[];
  fallen: { ours: DeadRow[]; theirs: DeadRow[] };
  postures: WarAct[]; actions: WarAct[];
}
export interface ForceRow { ref?: PersonRef; inside: boolean; weakness?: string; actions: WarAct[] }
export interface CrackCard {
  id: number; name: string; level: 'city' | 'federal'; target: string; started: string; months: number; why: string;
  lead?: PersonRef; leadTitle: string; leadLine: string;
  will: number; willWord: string; scalps: number; appetite: number; street: number; streetWord: string;
  stance?: string; inside?: PersonRef; routine: boolean; known: boolean; unknownForce: number;
  force: ForceRow[]; witnesses: { ref: PersonRef; actions: WarAct[] }[]; rivals: { id: number; name: string; kind: string; fed: boolean; actions: WarAct[] }[];
  log: { date: string; text: string; front: 'street' | 'shadow' | 'state' }[];
  counts: { raids: number; shootouts: number; arrests: number; dead: number; copsDead: number };
  stances: WarAct[]; actions: WarAct[];
}
export interface WarRoomView {
  you: { name: string; rank: string; outfit?: string; hours: number; hiding: boolean; hidingUntil?: string; heat: number; inside: boolean; actions: WarAct[]; line: string };
  wars: WarCard[];
  crackdowns: CrackCard[];
  city: { wars: { a: string; b: string; since: string; dead: number; word: string }[]; crackdowns: { name: string; target: string; level: string; will: string; since: string }[] };
  history: { date: string; text: string; fallen?: { ours: DeadRow[]; theirs: DeadRow[] } }[];
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const me = (w: World) => w.people[w.player.charId];
const SENIOR = new Set(['capo', 'underboss', 'consigliere', 'boss']);
const COUNCIL = new Set(['underboss', 'consigliere', 'boss']);
const RANK_WORD: Record<string, string> = { boss: 'the boss', underboss: 'the underboss', consigliere: 'the consigliere', capo: 'a capo', soldier: 'a soldier', associate: 'an associate', none: 'nobody, yet' };
const cooling = (w: World, k: string) => (w.player.cool?.[k] ?? 0) > w.day;
const cool = (w: World, k: string, days: number) => { (w.player.cool ??= {})[k] = w.day + days; };
const odds = (p: number) => (p >= 0.7 ? 'likely' : p >= 0.5 ? 'even' : p >= 0.3 ? 'a long shot' : 'unlikely');
const frontWord = (n: number) => (n >= 40 ? 'ours, nearly' : n >= 12 ? 'leaning our way' : n > -12 ? 'anybody\'s' : n > -40 ? 'leaning theirs' : 'theirs, nearly');
const streetWord = (n: number) => (n >= 60 ? 'a shooting war' : n >= 30 ? 'hot' : n >= 10 ? 'tense' : 'quiet');

function act(w: World, key: string, label: string, hint: string, hours: number, target: number, why?: string, arg?: number, hard?: boolean): WarAct {
  const pl = me(w);
  const reason = why ?? (pl && isInside(w, pl) ? (isAway(w, pl) ? 'You are overseas.' : 'You are inside.') : (w.player.ap ?? 0) < hours ? 'Not enough hours left today.' : undefined);
  return { key, label, hint, hours, target, enabled: !reason, reason, arg, hard };
}

const enemyOf = (w: World, war: War, oid: number) => w.outfits[war.a === oid ? war.b : war.a];
const kindWord = (o: Outfit) => ({ family: 'a family', crew: 'an Irish crew', syndicate: 'a combination', gang: 'a street gang' } as Record<string, string>)[o.kind] ?? 'an outfit';

// ---------------------------------------------------------------- the view

export function warRoomView(w: World): WarRoomView | undefined {
  const pl = me(w);
  if (!pl) return undefined;
  const src = sources(w);
  const o = pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  const senior = SENIOR.has(pl.rank), boss = !!o && o.boss === pl.id, council = COUNCIL.has(pl.rank);
  const wars = o ? w.wars.filter((x) => !x.ended && (x.a === o.id || x.b === o.id)) : [];
  const cd = o ? activeCrackdowns(w).find((x) => x.target === o.id) : undefined;
  const hiding = isHiding(w, pl);

  const you: WarRoomView['you'] = {
    name: nm(pl), rank: RANK_WORD[pl.rank] ?? pl.rank, outfit: o?.name, hours: w.player.ap ?? 0, hiding, hidingUntil: hiding ? fmtMonth(pl.hiding!) : undefined,
    heat: Math.round(pl.heat ?? 0), inside: isInside(w, pl), actions: [],
    line: !o ? 'You are not with an outfit. Wars and crackdowns are other people\'s business, for now.'
      : !wars.length && !cd ? `${cap(o.name)} is at peace, and nobody downtown has its name on a door. It will not last.`
        : [wars.length ? `${cap(o.name)} is at war with ${wars.map((x) => enemyOf(w, x, o.id)?.name).join(' and ')}.` : '', cd ? `${cap(cd.name)} has ${o.name} in its sights.` : ''].filter(Boolean).join(' '),
  };
  if (o && (wars.length || cd)) {
    you.actions.push(hiding
      ? act(w, 'unhide', 'Come home', 'Sleep in your own bed again. Easier to work; easier to find.', 1, pl.id)
      : act(w, 'hide', 'Go to ground', 'Sleep somewhere else for three months: a room over a bakery, a cousin\'s couch. Harder to find, harder to reach.', 1, pl.id));
  }

  const warCards: WarCard[] = wars.map((war) => warCard(w, war, o!, pl, src, senior, boss));
  const crackCards: CrackCard[] = cd ? [crackCard(w, cd, o!, pl, src, senior, boss, council)] : [];

  const city = {
    wars: w.wars.filter((x) => !x.ended && !(o && (x.a === o.id || x.b === o.id))).map((x) => ({
      a: w.outfits[x.a]?.name ?? '', b: w.outfits[x.b]?.name ?? '', since: fmtMonth(x.started), dead: x.losses.a + x.losses.b,
      word: `${cap(w.outfits[x.a]?.name ?? '')} ${POSTURE_WORD[postureOf(x, x.a)]}; ${w.outfits[x.b]?.name ?? ''} ${POSTURE_WORD[postureOf(x, x.b)]}.`,
    })),
    crackdowns: activeCrackdowns(w).filter((x) => x !== cd).map((x) => ({ name: cap(x.name), target: w.outfits[x.target]?.name ?? '', level: x.level === 'federal' ? 'federal' : 'city', will: willWord(x.will), since: fmtMonth(x.started) })),
  };

  const history: { day: number; text: string; fallen?: { ours: DeadRow[]; theirs: DeadRow[] } }[] = [];
  if (o) {
    for (const x of w.wars) {
      if (!x.ended || (x.a !== o.id && x.b !== o.id)) continue;
      const en = enemyOf(w, x, o.id);
      history.push({ day: x.ended, text: `The war with ${en?.name ?? 'them'}, ${yearOf(x.started)} to ${yearOf(x.ended)}: ${x.losses.a + x.losses.b} dead. ${x.terms ? `Ended at a table: ${x.terms}.` : x.winner === o.id ? 'We won it.' : x.winner !== undefined ? 'We lost it.' : 'It ended.'}`, fallen: fallenOf(w, x, o.id, src) });
    }
    for (const x of w.crackdowns ?? []) {
      if (!x.ended || x.target !== o.id) continue;
      history.push({ day: x.ended, text: `${cap(x.name)}, ${yearOf(x.started)} to ${yearOf(x.ended)}: ${OUTCOME_LABEL[x.outcome ?? 'spent']}. ${x.raids} raids, ${x.arrests} arrests${x.dead ? `, ${x.dead} of ours shot down` : ''}.` });
    }
  }
  history.sort((a, b) => b.day - a.day);
  return { you, wars: warCards, crackdowns: crackCards, city, history: history.slice(0, 12).map((h) => ({ date: fmtMonth(h.day), text: h.text, fallen: h.fallen })) };
}

function warCard(w: World, war: War, o: Outfit, pl: Person, src: Set<number>, senior: boolean, boss: boolean): WarCard {
  const side = sideOf(war, o.id)!;
  const them = enemyOf(w, war, o.id);
  const theirSide = side === 'a' ? 'b' : 'a';
  const hiding = isHiding(w, pl);
  const posture = postureOf(war, o.id);
  const months = Math.round((w.day - war.started) / 30.44);
  const onBoard = boardOf(w).some((j) => JOB[j.def]?.war === 'war' && !j.done);

  const fronts: FrontRow[] = (war.fronts ?? []).map((f) => {
    const ours = Math.round(side === 'a' ? f.p : -f.p);
    const state: FrontRow['state'] = f.ended === undefined ? 'open' : f.won === o.id ? 'ours' : f.won !== undefined ? 'theirs' : 'quiet';
    const actions: WarAct[] = [];
    if (state === 'open') {
      const k = `walk:${war.id}:${f.hood}`;
      actions.push(act(w, 'walk', 'Walk the avenue', 'Show your face: the shopkeepers see who is still standing. A little danger.', 2, f.hood, hiding ? 'You are in hiding.' : cooling(w, k) ? 'You walked it this week.' : undefined, war.id));
      if (senior) {
        const kh = `hold:${war.id}:${f.hood}`;
        actions.push(act(w, 'hold', 'Put your crew on the corners', 'A month of your men on every corner. The line moves your way. Costs the outfit $300.', 2, f.hood, cooling(w, kh) ? 'Your men are already on it this month.' : o.cash < 300 ? 'The outfit cannot pay for it.' : undefined, war.id));
      }
    }
    return { hood: w.hoods[f.hood]?.name ?? '', hoodId: f.hood, ours, word: state === 'open' ? frontWord(ours) : state === 'ours' ? 'ours now' : state === 'theirs' ? 'theirs now' : 'gone quiet', state, since: fmtMonth(f.since), actions };
  });

  const ranks: Record<string, number> = { boss: 0, underboss: 1, consigliere: 2, capo: 3 };
  const leaders = them ? members(w, them).filter((m) => ranks[m.rank] !== undefined && !isInside(w, m)).sort((a, b) => ranks[a.rank] - ranks[b.rank]).slice(0, 8) : [];
  const hunted: HuntRow[] = leaders.map((m) => {
    const found = !!war.found?.includes(m.id);
    const state: HuntRow['state'] = isHiding(w, m) ? (found ? 'found' : 'hiding') : 'about';
    const actions: WarAct[] = [];
    const out = w.ops.some((op) => !op.done && op.kind === 'hit' && op.target === m.id && op.outfit === o.id);
    if (state === 'hiding') {
      const p = huntChance(w, o, pl, m);
      actions.push(act(w, 'hunt', 'Find where he sleeps', `Ask the bakers, the barbers, the women at the laundry. Chances: ${odds(p)}.`.replace('he sleeps', `${m.sex === 'm' ? 'he' : 'she'} sleeps`), 2, m.id, cooling(w, `hunt:${m.id}`) ? 'You asked around this week.' : undefined, war.id));
    }
    if (state !== 'hiding' && m.rank !== 'boss' || state === 'found') {
      if (senior) actions.push(act(w, 'order', 'Send a car', `Give a shooter ${his(m)} name and ${his(m)} habits.`, 1, m.id, out ? 'A car is already out.' : undefined, war.id, true));
      else actions.push(act(w, 'ask_hit', 'Ask for the job', `Ask your capo to let you do it. It goes on your board.`, 1, m.id, out ? 'Somebody already has it.' : undefined, war.id, true));
    }
    const line = state === 'found' ? 'In hiding, and we know where.' : state === 'hiding' ? 'Gone to ground. Nobody knows where.' : m.rank === 'boss' ? 'Never alone, never in the same place twice.' : 'About. Eats where he always eats.'.replace(/\bhe\b/, m.sex === 'm' ? 'he' : 'she');
    return { ref: ref(w, m, src), state, line, actions };
  });

  const hidden = members(w, o).filter((m) => isHiding(w, m) && m.id !== pl.id).map((m) => ({ ref: ref(w, m, src), found: !!them && w.wars.some((x) => !x.ended && x.found?.includes(m.id)) }));

  const postures: WarAct[] = POSTURES.map((p) => ({ ...act(w, `posture_${p}`, POSTURE_LABEL[p], POSTURE_HINT[p], 1, war.id, !boss ? 'The boss decides how the war is fought.' : p === posture ? 'This is how we are fighting it now.' : undefined), current: p === posture }));
  const actions: WarAct[] = [];
  if (boss) actions.push(act(w, 'sitdown', 'Send a priest to ask for a table', 'They may say no. Asking costs nothing but a little pride.', 2, war.id, war.asked !== undefined && w.day - war.asked < 60 ? 'You asked lately. Asking again looks like begging.' : undefined));
  if (!boss) actions.push(act(w, 'volunteer', 'Ask for war work', 'A hit, a fire, a corner to hold, a man to find. It goes on your board.', 1, war.id, onBoard ? 'There is war work on your board already.' : undefined));

  return {
    id: war.id, other: them?.name ?? 'them', otherKind: them ? kindWord(them) : '', since: fmtMonth(war.started), months, cause: war.cause, declaredByUs: war.a === o.id,
    dead: { ours: war.losses[side], theirs: war.losses[theirSide] }, leaders: { ours: war.leaders[side], theirs: war.leaders[theirSide] },
    posture, postureWord: POSTURE_WORD[posture], theirs: them ? POSTURE_WORD[postureOf(war, them.id)] : '',
    fallen: fallenOf(w, war, o.id, src),
    fronts, hunted, hidden, diary: (war.diary ?? []).slice(-14).reverse().map((d) => ({ date: fmtMonth(d.day), text: d.text })), postures, actions,
  };
}

function crackCard(w: World, cd: Crackdown, o: Outfit, pl: Person, src: Set<number>, senior: boolean, boss: boolean, council: boolean): CrackCard {
  const lead = P(w, cd.lead);
  const months = Math.round((w.day - cd.started) / 30.44);
  const knows = cd.known || cd.inside !== undefined || !w.player.fog;
  const ins = P(w, cd.inside);
  const force: ForceRow[] = [];
  let unknownForce = 0;
  for (const id of cd.force) {
    const a = w.people[id];
    if (!isAlive(a) || isInside(w, a)) continue;
    if (!knows) { unknownForce++; continue; }
    const actions: WarAct[] = [];
    if (senior && a.id !== cd.inside) {
      const p = buyChance(w, cd, a, pl);
      const cost = buyCost(cd);
      actions.push(act(w, 'buy', `Offer an envelope ($${cost.toLocaleString()})`, `In a church, through a cousin. Chances: ${odds(p)}. If he says no, he says it in court.`.replace(/\bhe\b/g, a.sex === 'm' ? 'he' : 'she'), 2, a.id,
        cd.inside !== undefined ? 'You already have a man inside.' : (cd.bought ?? []).includes(a.id) ? 'Already said no.' : o.cash < cost ? `The outfit cannot spare $${cost.toLocaleString()}.` : undefined, cd.id, true));
    }
    force.push({ ref: ref(w, a, src), inside: a.id === cd.inside, weakness: weaknessOf(a), actions });
  }
  const witnesses = witnessesOf(w, cd).slice(0, 5).map((x) => ({
    ref: ref(w, x, src),
    actions: [
      ...(senior ? [
        act(w, 'pay', 'Pay him to forget ($1,500)'.replace('him', x.sex === 'm' ? 'him' : 'her'), 'A house in Florida, a sister who needs looking after. Honest people take it to the task force.', 2, x.id, o.cash < 1500 ? 'The outfit cannot spare it.' : undefined, cd.id),
        act(w, 'scare', 'Have him frightened'.replace('him', x.sex === 'm' ? 'him' : 'her'), 'A visit, a word about the children. It works, or it is one more thing to testify about.', 2, x.id, undefined, cd.id, true),
      ] : []),
      act(w, 'silence', 'Put it on the board', 'A job: talk to the witness, one way or another.', 1, x.id, boardOf(w).some((j) => j.def === 'cd_witness' && !j.done) ? 'There is a witness job on your board already.' : undefined, cd.id, true),
    ],
  }));
  const rivals = senior ? feedable(w, o).slice(0, 4).map((r) => ({
    id: r.id, name: r.name, kind: kindWord(r), fed: cd.fed.includes(r.id),
    actions: [act(w, 'feed', 'Give them to the task force', `An address in an envelope with no name on it. ${r.kind === 'family' ? 'Feeding a family to the government is the one thing the others never forgive.' : 'Nobody at the table will mourn them.'}`, 2, r.id, cd.fed.includes(r.id) ? 'You already gave them that one.' : undefined, cd.id, r.kind === 'family')],
  })) : [];

  const stanceKeys: (CrackStance | 'none')[] = ['lie_low', 'none', 'fight'];
  const stanceLabel: Record<string, [string, string]> = {
    lie_low: ['Lie low', 'Close what they can see, stop buying cars, go to Mass. Fewer raids to find anything; less money.'],
    none: ['Carry on', 'Business as usual, with one eye on the door.'],
    fight: ['Stand and fight', 'Nobody closes, nobody runs. More shooting, and the papers will love it.'],
  };
  const cur = cd.stance === 'lie_low' || cd.stance === 'fight' ? cd.stance : 'none';
  const stances: WarAct[] = boss ? stanceKeys.map((s) => ({ ...act(w, `stance_${s}`, stanceLabel[s][0], stanceLabel[s][1], 1, cd.id, s === cur ? 'This is the word now.' : undefined), current: s === cur })) : [];

  const actions: WarAct[] = [];
  actions.push(act(w, 'lowkey', 'Keep your head down', 'A month of Sunday dinners and early nights. Your own heat comes down.', 1, cd.id, cooling(w, 'lowkey') ? 'You are already keeping your head down.' : (pl.heat ?? 0) < 8 ? 'Nobody is looking at you.' : undefined));
  if (!knows) actions.push(act(w, 'dig', 'Find out who is on the task force', 'A desk sergeant, a stenographer, a cousin in the building.', 2, cd.id, cooling(w, `dig:${cd.id}`) ? 'You asked around this week.' : undefined));
  const managed = w.venues.filter((v) => v.manager === pl.id && v.owner === o.id && v.racket);
  if (managed.length) actions.push(act(w, 'books', 'Clean out your places', `Move the ledgers and the stash out of ${managed.length === 1 ? managed[0].name : `your ${managed.length} places`} for six weeks.`, 1, cd.id, cooling(w, 'books') ? 'Your places are already clean.' : undefined));
  if (council) {
    const hold = politicalHold(w, o.id, cd.level);
    actions.push(act(w, 'strings', 'Call in your friends at City Hall', cd.level === 'federal' ? 'A senator who owes the governor; a United States attorney with other priorities. Costs $1,000.' : 'The finance committee, the mayor\'s office, the editorial page. Costs $1,000.', 2, cd.id,
      hold <= 0.25 ? 'Nobody in power owes you enough.' : cd.pulled !== undefined && w.day - cd.pulled < 120 ? 'You leaned on them lately. They need time.' : o.cash < 1000 ? 'The outfit cannot spare it.' : undefined));
  }
  if (senior && cd.routine !== true && cd.struck === undefined) actions.push(act(w, 'tail', `Have ${lead ? first(lead) : 'him'} followed`, 'A job for your board: when he leaves, where he eats, when he is alone.', 1, cd.id, boardOf(w).some((j) => j.def === 'cd_tail' && !j.done) ? 'It is on your board already.' : undefined));
  if (!senior) actions.push(act(w, 'help', 'Ask for work against the task force', 'Moving books, talking to a witness, planting something on a rival. It goes on your board.', 1, cd.id, boardOf(w).some((j) => JOB[j.def]?.war === 'crackdown' && !j.done) ? 'There is work like that on your board already.' : undefined));
  if (boss && lead && isAlive(lead)) {
    actions.push(act(w, 'lead', `Have ${nm(lead)} killed`, `${cd.routine ? 'You know his routine.' : 'Nobody has learned his routine: it will be harder.'} If it is done clean, the case loses its centre. If it is traced, every family in the city pays, and the federal government comes.`.replace(/\bhis\b/g, his(lead)), 2, cd.id,
      cd.struck !== undefined ? 'It has been tried.' : months < 2 ? 'Too soon. Every eye is on him.' : undefined, undefined, true));
  }

  return {
    id: cd.id, name: cap(cd.name), level: cd.level, target: o.name, started: fmtMonth(cd.started), months, why: cap(cd.why),
    lead: lead ? ref(w, lead, src) : undefined, leadTitle: cd.leadTitle,
    leadLine: lead ? [has(lead, 'honest') ? 'People who have tried say he cannot be bought.' : 'Nobody knows yet what he costs.', has(lead, 'climber') ? 'He wants to be governor.' : '', cd.routine ? 'You know when he leaves the house.' : ''].filter(Boolean).join(' ').replace(/\bhe\b/g, lead.sex === 'm' ? 'he' : 'she').replace(/\bHe\b/g, He(lead)) : '',
    will: Math.round(cd.will), willWord: willWord(cd.will), scalps: Math.round(cd.scalps * 10) / 10, appetite: cd.appetite, street: Math.round(cd.street), streetWord: streetWord(cd.street),
    stance: cd.stance ? STANCE_LABEL[cd.stance] : undefined, inside: ins && isAlive(ins) ? ref(w, ins, src) : undefined, routine: !!cd.routine, known: knows, unknownForce,
    force, witnesses, rivals, log: cd.log.slice(-16).reverse().map((l) => ({ date: fmtMonth(l.day), text: l.text, front: l.front })),
    counts: { raids: cd.raids, shootouts: cd.shootouts, arrests: cd.arrests, dead: cd.dead, copsDead: cd.copsDead }, stances, actions,
  };
}

function huntChance(w: World, o: Outfit, pl: Person, t: Person): number {
  return Math.min(0.85, 0.15 + skill(pl, 'cunning') / 45 + Math.min(4, civicDebts(w, o.id, t.hood).length) * 0.05 + (pl.hood === t.hood ? 0.1 : 0));
}

// ---------------------------------------------------------------- the commands

export interface WarResult { ok: boolean; title: string; text: string; art: string; stamp: string; job?: number }

export function cmdWar(c: Ctx, key: string, target: number, arg?: number): WarResult {
  const { w } = c;
  const fail = (text: string): WarResult => ({ ok: false, title: '', text, art: 'paper', stamp: '' });
  const v = warRoomView(w);
  const pl = me(w);
  if (!v || !pl || !isAlive(pl) || pl.outfitId === null) return fail('Not possible.');
  const o = w.outfits[pl.outfitId];
  const all: WarAct[] = [
    ...v.you.actions,
    ...v.wars.flatMap((x) => [...x.postures, ...x.actions, ...x.fronts.flatMap((f) => f.actions), ...x.hunted.flatMap((h) => h.actions)]),
    ...v.crackdowns.flatMap((x) => [...x.stances, ...x.actions, ...x.force.flatMap((f) => f.actions), ...x.witnesses.flatMap((y) => y.actions), ...x.rivals.flatMap((y) => y.actions)]),
  ];
  const a = all.find((y) => y.key === key && y.target === target && (y.arg ?? null) === (arg ?? null));
  if (!a) return fail('Not possible.');
  if (!a.enabled) return fail(a.reason ?? 'Not possible.');
  for (const [k, d] of Object.entries(w.player.cool ?? {})) if (d <= w.day) delete w.player.cool![k];
  spendHours(w, a.hours ?? 1);
  const war = w.wars.find((x) => x.id === (arg ?? target) && !x.ended);
  const cd = (w.crackdowns ?? []).find((x) => x.id === (arg ?? target) && !x.ended);
  const W = (title: string, text: string, art = 'street', job?: number): WarResult => ({ ok: true, title, text, art, stamp: 'THE WAR', job });
  const C = (title: string, text: string, art = 'court', job?: number): WarResult => ({ ok: true, title, text, art, stamp: 'THE CRACKDOWN', job });

  if (key === 'hide') { pl.hiding = w.day + 90; w.metrics.hidden++; return W('Gone to ground', `You packed a bag after dark and left by the back stairs. For the next three months you sleep ${c.rng.pick(['over a bakery on the other side of the river', 'on a cousin\'s couch in a building with two ways out', 'in a back room of a funeral parlour, which nobody finds funny but you', 'in a hotel by the racetrack, under your mother\'s name'])}.`, 'door'); }
  if (key === 'unhide') { pl.hiding = undefined; return W('Home', 'You slept in your own bed for the first time in weeks. You slept badly.', 'door'); }

  if (key.startsWith('posture_') && war) return W(POSTURE_LABEL[key.slice(8) as WarPosture], setPosture(c, war, o, key.slice(8) as WarPosture), 'table');
  if (key === 'sitdown' && war) return W('A priest with a message', askTable(c, war, o), 'church');
  if (key === 'volunteer' || key === 'ask_hit') {
    const job = key === 'ask_hit' ? offerWarJob(c, 'war', 'war_hit', target) : offerWarJob(c, 'war');
    if (!job) return W('Nothing for you', 'Your capo looked at you a long moment and said there was nothing, right now. Be ready.', 'table');
    const t = P(w, job.target);
    return W('War work', `${JOB[job.def].label}${t ? `: ${nm(t)}` : ''}. It is on your board, and it will not wait long.`, 'table', job.id);
  }
  if (key === 'walk' && war) return W(`Walking ${w.hoods[target]?.name ?? 'the avenue'}`, walkFront(c, war, o, pl, target), 'street');
  if (key === 'hold' && war) return W(`The corners of ${w.hoods[target]?.name ?? 'the neighbourhood'}`, holdFront(c, war, o, pl, target), 'street');
  if (key === 'hunt' && war) return W('Asking around', huntFor(c, war, o, pl, w.people[target]), 'alley');
  if (key === 'order' && war) return W('A car goes out', orderHit(c, war, o, pl, w.people[target]), 'car');

  if (cd) {
    if (key.startsWith('stance_')) { const s = key.slice(7); if (s === 'none') { cd.stance = undefined; cd.stanceDay = w.day; return C('Business as usual', 'The word went out: carry on, and keep one eye on the door.', 'table'); } return C(stanceLabelOf(s), setStance(c, cd, s as CrackStance), 'table'); }
    if (key === 'lowkey') { pl.heat = Math.max(0, (pl.heat ?? 0) - 12); cool(w, 'lowkey', 30); return C('Sunday dinners', 'A month of early nights, Sunday dinners at your mother\'s, and no cars outside the club. The detectives watching your building got bored by the third week.', 'door'); }
    if (key === 'dig') {
      cool(w, `dig:${cd.id}`, 7);
      const p = 0.3 + skill(pl, 'cunning') / 40 + Math.max(0, policeCover(w, o.id)) * 0.2;
      if (c.rng.chance(Math.min(0.9, p))) { cd.known = true; return C('Names', `A stenographer in the building, for a new coat and a promise: ${cd.force.map((id) => w.people[id]).filter((x) => isAlive(x)).map(nm).join(', ') || 'nobody you know'}. You know who is on ${cd.name} now, and which of them ${c.rng.pick(['drink', 'gamble', 'have expensive wives'])}.`, 'paper'); }
      return C('Nothing', 'The desk sergeant who usually talks did not, and looked at the door while he did not. Somebody is careful in that building.', 'paper');
    }
    if (key === 'books') {
      cool(w, 'books', 60);
      for (const v2 of w.venues.filter((x) => x.manager === pl.id && x.owner === o.id && x.racket)) (cd.warned ??= {})[v2.id] = w.day + 45;
      return C('Clean books', 'The ledgers went into a coal cellar in Steinway Corners and the stash into a baby carriage. For six weeks, if they come, they will find a business that loses money honestly.', 'paper');
    }
    if (key === 'strings') return C('City Hall', pullStrings(c, cd, o, pl), 'envelope');
    if (key === 'tail' || key === 'help') {
      const job = offerWarJob(c, 'crackdown', key === 'tail' ? 'cd_tail' : undefined);
      if (!job) return C('Nothing for you', 'Nobody had anything for you. That is its own kind of answer.', 'table');
      return C('Work against the task force', `${JOB[job.def].label}. It is on your board.`, 'table', job.id);
    }
    if (key === 'silence') {
      const job = offerWarJob(c, 'crackdown', 'cd_witness', target);
      if (!job) return C('Nothing to do', 'The witness is beyond reach, for now.', 'court');
      return C('A witness', `${JOB[job.def].label}: ${nm(w.people[target])}. It is on your board.`, 'court', job.id);
    }
    if (key === 'lead') return C(`The ${cd.leadTitle}`, hitTheLead(c, cd, o, pl), 'street');
    if (key === 'buy') return C('An envelope', tryBuy(c, cd, o, pl, target), 'envelope');
    if (key === 'pay' || key === 'scare') return C('A witness', leanOnWitness(c, cd, o, pl, target, key), 'court');
    if (key === 'feed') { const r = w.outfits[target]; if (!r) return fail('Not possible.'); return C('An envelope with no name on it', feedRival(c, cd, o, r, pl) || 'Nothing came of it.', 'paper'); }
  }
  return fail('Not possible.');
}

const stanceLabelOf = (s: string) => ({ lie_low: 'Lying low', fight: 'Standing and fighting' } as Record<string, string>)[s] ?? 'The word goes out';

function askTable(c: Ctx, war: War, o: Outfit): string {
  const { w, rng } = c;
  war.asked = w.day;
  const them = enemyOf(w, war, o.id);
  if (!them) return '';
  const mine = sideOf(war, o.id)!, theirs = mine === 'a' ? 'b' : 'a';
  const months = (w.day - war.started) / 30.44;
  const p = 0.25 + (postureOf(war, them.id) === 'talk' ? 0.35 : 0) + (war.losses[theirs] > war.losses[mine] ? 0.15 : -0.05) + Math.min(0.25, months / 48);
  if (rng.chance(p)) {
    diary(war, w.day, `${cap(o.name)} asked for a table, and ${them.name} said yes.`);
    raise(c, 'sitdown', { war: war.id });
    return `The priest came back on Sunday with a time and a place: a restaurant with the shutters down, neutral ground. ${cap(them.name)} will listen.`;
  }
  diary(war, w.day, `${cap(o.name)} asked for a table. ${cap(them.name)} sent the priest back with nothing.`);
  (them.grudges ??= {})[o.id] = Math.max(0, (them.grudges[o.id] ?? 0) - 5);
  return `The priest came back with nothing to say, and said it carefully. ${cap(them.name)} thinks they are winning. They may be right.`;
}

function walkFront(c: Ctx, war: War, o: Outfit, pl: Person, hood: number): string {
  const { w, rng } = c;
  const f = (war.fronts ?? []).find((x) => x.hood === hood && x.ended === undefined);
  if (!f) return 'The fighting has moved on from there.';
  cool(w, `walk:${war.id}:${hood}`, 7);
  const dir = sideOf(war, o.id) === 'a' ? 1 : -1;
  f.push = (f.push ?? 0) + 3 * dir;
  moveSentiment(w, hood, o.id, 2, 1);
  pl.standing = Math.min(100, pl.standing + 1);
  const them = enemyOf(w, war, o.id);
  const name = w.hoods[hood]?.name ?? 'the neighbourhood';
  const street = w.venues.find((v) => v.hood === hood)?.street ?? 'the avenue';
  const local = them ? members(w, them).filter((m) => m.hood === hood && !isInside(w, m) && (m.rank === 'soldier' || m.rank === 'associate')) : [];
  if (local.length && rng.chance(0.14)) {
    const e = rng.pick(local);
    if (skill(pl, 'nerve') + rng.int(0, 8) >= skill(e, 'nerve') + rng.int(0, 8)) {
      beating(c, pl, e, `on ${street}`);
      pl.standing = Math.min(100, pl.standing + 3);
      return `${nm(e)} of ${them!.name} came out of a candy store on ${street} with two friends and the wrong idea. You put ${him(e)} through the window. The whole block saw it, which was the point.`;
    }
    beating(c, e, pl, `on ${street}`);
    return `They were waiting on ${street}: ${nm(e)} and two others from ${them!.name}. You woke up in the back of the pharmacy with the druggist's wife holding ice to your head. The block saw that too.`;
  }
  return rng.pick([
    `You walked ${street} from end to end, slowly, and stopped at every shop. The baker gave you a loaf and would not take money. In ${name} that is a kind of vote.`,
    `You bought a newspaper on ${street}, read it on the bench outside the barber's, and let the whole of ${name} see you do it. Nobody from ${them?.name ?? 'the other side'} came out to argue.`,
    `You spent the afternoon on ${street}, shaking hands. An old woman told you her grandson had been beaten by ${them?.name ?? 'the other side'}'s men. You told her it would not happen again. She believed you, or wanted to.`,
  ]);
}

function holdFront(c: Ctx, war: War, o: Outfit, pl: Person, hood: number): string {
  const { w, rng } = c;
  const f = (war.fronts ?? []).find((x) => x.hood === hood && x.ended === undefined);
  if (!f) return 'The fighting has moved on from there.';
  cool(w, `hold:${war.id}:${hood}`, 30);
  o.cash -= 300;
  const dir = sideOf(war, o.id) === 'a' ? 1 : -1;
  f.push = (f.push ?? 0) + 12 * dir;
  moveSentiment(w, hood, o.id, 0, 3);
  const crew = members(w, o).filter((m) => m.capo === pl.id && !isInside(w, m)).length;
  diary(war, w.day, `${nm(pl)}'s crew took the corners of ${w.hoods[hood]?.name ?? 'the neighbourhood'}.`);
  return `${crew ? `Your ${crew === 1 ? 'man' : `${crew} men`}` : 'Men borrowed from another crew'} stood on the corners of ${w.hoods[hood]?.name ?? 'the neighbourhood'} for a month with their coats open, ${rng.pick(['eating standing up', 'in shifts', 'in the rain, most of it'])}. Nobody from the other side came to sell anything there.`;
}

function huntFor(c: Ctx, war: War, o: Outfit, pl: Person, t: Person | undefined): string {
  const { w, rng } = c;
  if (!t || !isAlive(t)) return 'Nobody is looking for a dead man.';
  cool(w, `hunt:${t.id}`, 7);
  const p = huntChance(w, o, pl, t);
  if (rng.chance(p)) {
    (war.found ??= []).includes(t.id) || war.found!.push(t.id);
    w.metrics.found++;
    const street = w.venues.find((v) => v.hood === t.hood)?.street ?? 'a side street';
    const where = rng.pick([`a room over a bakery on ${street}`, `a sister-in-law's apartment on ${street}`, 'a farmhouse out past the airfield', `the back of a funeral parlour on ${street}`, 'a hotel by the racetrack, under a false name', 'a boarding house near the piers']);
    diary(war, w.day, `${cap(o.name)} found where ${nm(t)} is sleeping.`);
    return `A woman who does the laundry for half the building took twenty dollars and told you: ${nm(t)} is sleeping in ${where}. ${He(t)} goes out for cigarettes at eleven.`;
  }
  return `You asked at the barber's, the bakery and the numbers drop. Everybody knew ${nm(t)}. Nobody had seen ${him(t)} since the war started, and one of them will mention that you asked.`;
}

function orderHit(c: Ctx, war: War, o: Outfit, pl: Person, t: Person | undefined): string {
  const { w } = c;
  if (!t || !isAlive(t)) return 'He is already dead.';
  const shooter = members(w, o).filter((m) => (m.rank === 'soldier' || m.rank === 'associate') && !isInside(w, m) && !isHiding(w, m) && m.id !== pl.id)
    .sort((a, b) => skill(b, 'nerve') + (b.capo === pl.id ? 4 : 0) - skill(a, 'nerve') - (a.capo === pl.id ? 4 : 0))[0];
  if (!shooter) return 'There is nobody free to send. Every man you have is inside, in hiding, or in the ground.';
  const op = startOp(c, o, 'hit', shooter, { target: t.id, war: war.id });
  if (!op) return `${first(shooter)} is already out on something like it.`;
  if (war.found?.includes(t.id)) op.progress = Math.max(op.progress, 50);
  remember(w, shooter.id, pl.id, { kind: 'esteem', act: 'trusted_with', w: 8 });
  return `You gave ${nm(shooter)} the name, and ${war.found?.includes(t.id) ? 'the address' : 'the places he eats'}. ${first(shooter)} did not ask why. The car goes out when it goes out.`.replace(/\bhe eats\b/, `${t.sex === 'm' ? 'he' : 'she'} eats`);
}

/** Everyone who died in a war, split into our side and theirs, newest first. */
function fallenOf(w: World, war: War, oid: number, src: Set<number>): { ours: DeadRow[]; theirs: DeadRow[] } {
  const out = { ours: [] as DeadRow[], theirs: [] as DeadRow[] };
  for (const k of warKillings(w, war).slice().reverse()) {
    const r = deadRow(w, k, src);
    if (!r) continue;
    (k.victimOutfit === oid ? out.ours : out.theirs).push(r);
  }
  return out;
}
