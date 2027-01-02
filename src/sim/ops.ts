// Operations, not armies: takeovers, shakedowns, hits, hijackings, bombings and recruiting drives, carried out
// by named men who can botch them, talk about them or refuse them. And wars, which are made of operations.
import { eraMod } from './era';
import { yearOf } from './calendar';
import { RACKETS } from './data/rackets';
import type { OpKind, Operation, Outfit, Person, Venue, War, World } from './types';
import { age, chron, has, isAlive, loyalty, nid, P, remember, skill, type Ctx } from './world';
import { members } from './outfits';
import { beating, failedHit, murder } from './acts';
import { addHeat, claimVenue, moveSentiment, releaseVenue, sentiment, venuesOf } from './street';
import { nm, he, his, him, He, first, venue } from './text';
import { countInWar } from './deaths';
import { delegated, raise } from './events';
import { liveOutfits, outfitStrength } from './family';
import { outfitHold } from './unions';
import { treatyMatch } from './matches';
import { openBook, placeTakenBy, placesCeded, warBooksMonthly } from './warbook';
import { spoiledResolve, spoiledShare } from './watch';
import { tightOf, towardAim } from './crews';
import { answerFor, counsel, TOP_BLOOD } from './feared';
import { groundDef, isOut, outNow } from './out';
import { noteKilling, noteMove } from './knows';
import { doorLeak, resolveMove } from './moves';
import { runner } from './connected';
import { raidNight, raidOver, winOdds } from './corner/raids';
import { lim } from './corner/kit';
import { bombStopped, doublesUp, holdMen, shyOf, standBonus, standNight, standPlace } from './stand';
import { hasRule } from './corner/rules';
import { rules } from './ext';
import { endCampaign, hidingPenalty, initFronts, isHiding, POSTURE_AGGRESSION, postureOf, warCampaign } from './war';

const OP_LABEL: Record<OpKind, string> = {
  takeover: 'a takeover', shakedown: 'a shakedown', hit: 'a hit', hijack: 'a hijacking', bombing: 'a bombing', recruit: 'a recruiting drive',
  absorb: 'a sit-down to take in another outfit', generosity: 'a season of generosity', front: 'buying a business outright',
};
export const opLabel = (k: OpKind) => OP_LABEL[k];

export interface OpOpts { venue?: number; target?: number; war?: number; team?: Person[]; player?: boolean; parts?: Operation['parts'] }

/** Starts an operation. The leader picks a team from his crew. */
export function startOp(c: Ctx, o: Outfit, kind: OpKind, leader: Person, opts: OpOpts = {}): Operation | undefined {
  const { w, rng } = c;
  if (w.ops.some((x) => !x.done && x.leader === leader.id && x.kind === kind && x.target === opts.target && x.venue === opts.venue)) return undefined;
  // burned once, or told to by somebody bigger: it lets that outfit's places alone for now
  if ((kind === 'takeover' || kind === 'bombing') && !opts.player && opts.war === undefined && o.shy && shyOf(w, o, w.venues.find((x) => x.id === opts.venue)?.owner)) return undefined;
  const away = outNow(w);
  const crew = members(w, o).filter((p) => p.id !== leader.id && (p.capo === leader.id || (leader.capo !== undefined && p.capo === leader.capo)) && !(p.prisonUntil && p.prisonUntil > w.day) && !away.has(p.id));
  const team = opts.team ?? rng.shuffle(crew).slice(0, kind === 'hit' ? rng.int(1, 2) : kind === 'recruit' || kind === 'generosity' || kind === 'front' ? 0 : rng.int(1, 3));
  const op: Operation = {
    id: nid(w), kind, outfit: o.id, leader: leader.id, team: team.map((p) => p.id), venue: opts.venue, target: opts.target,
    progress: 0, started: w.day, war: opts.war, player: opts.player, ...(opts.parts ? { parts: opts.parts } : {}),
  };
  w.ops.push(op);
  w.metrics.opsLaunched++;
  return op;
}

export const OP_SPEED: Record<OpKind, number> = { takeover: 18, shakedown: 34, hit: 30, hijack: 40, bombing: 22, recruit: 50, absorb: 14, generosity: 60, front: 45 };

/** Monthly: operations advance, leak, and resolve. */
export function opsMonthly(c: Ctx) {
  const { w, rng } = c;
  for (const op of w.ops) {
    if (op.done) continue;
    const o = w.outfits[op.outfit];
    const leader = P(w, op.leader);
    if (!o || o.dissolved || !leader || !isAlive(leader) || leader.outfitId !== op.outfit) { finish(op, 'abandoned'); continue; }
    if (leader.prisonUntil && leader.prisonUntil > w.day) { if (op.stand) holdMen(w, op); continue; }   // it waits for him, and so do the men who were put there
    const t = P(w, op.target);
    if (op.kind === 'hit' && (!t || !isAlive(t))) { finish(op, 'overtaken'); continue; }
    const v = op.venue !== undefined ? w.venues.find((x) => x.id === op.venue) : undefined;
    if ((op.kind === 'takeover' || op.kind === 'shakedown' || op.kind === 'bombing' || op.kind === 'front') && !v) { finish(op, 'abandoned'); continue; }
    const pace = OP_SPEED[op.kind] + skill(leader, op.kind === 'hit' || op.kind === 'bombing' ? 'nerve' : 'cunning') * 1.2 + op.team.length * 3;
    const hidden = op.kind === 'hit' && t ? hidingPenalty(w, t, op.war) : 0;
    op.progress += pace * (0.7 + rng.next() * 0.6) * (hidden > 0 ? 0.35 : 1);
    // every man who knows is a man who can talk
    const talkers = op.team.length + 1;
    if (!op.leaked && (op.kind === 'takeover' || op.kind === 'hit' || op.kind === 'bombing') && rng.chance(0.025 * talkers * (1.3 - (op.parts ? doorLeak(w, op) : skill(leader, 'discretion')) / 25))) leak(c, op, o);
    if (op.progress >= 100) resolveOp(c, op, o, leader, v, t);
    else if (op.stand) { doublesUp(c, op); holdMen(w, op); }   // he is ready for them: they may send more, and the men he put there stay there
  }
  if (w.ops.length > 300) w.ops = w.ops.filter((x) => !x.done || w.day - x.started < 3 * 365);
}

function finish(op: Operation, result: string) { op.done = true; op.result = result; }

function leak(c: Ctx, op: Operation, o: Outfit) {
  const { w, rng } = c;
  op.leaked = true;
  const t = P(w, op.target);
  const v = op.venue !== undefined ? w.venues.find((x) => x.id === op.venue) : undefined;
  const victimOutfit = t?.outfitId ?? v?.owner;
  if (victimOutfit === undefined || victimOutfit === null) return;
  const other = w.outfits[victimOutfit];
  if (!other || other === o) return;
  (other.grudges ??= {})[o.id] = (other.grudges[o.id] ?? 0) + 8;
  if (t && isAlive(t)) {
    remember(w, t.id, op.leader, { kind: 'dread', act: 'heard_contract', w: 14 });
    if (t.id === w.player.charId) {
      const talker = op.team.length ? rng.pick(op.team) : undefined;
      if (talker !== undefined && isAlive(w.people[talker])) raise(c, 'warned_of_plot', { plotter: op.leader, informer: talker });
      else raise(c, 'notice', { title: 'Word on the street', text: `A bartender who owes you a favour leaned over and said it quietly: ${nm(w.people[op.leader])} of ${o.name} has been asking where you eat, and when.` });
    }
  }
}

function resolveOp(c: Ctx, op: Operation, o: Outfit, leader: Person, v: Venue | undefined, t: Person | undefined) {
  const { w, rng } = c;
  if (op.stand && !standPlace(w, op)) op.stand = undefined;   // the place is not his any more, and what he got ready for the night is no use to whoever has it
  if (spoiledResolve(c, op)) return;
  if (op.parts && resolveMove(c, op, o, leader, v)) return;
  const team = op.team.map((id) => w.people[id]).filter(isAlive);
  const pl = w.people[w.player.charId];
  const mine = op.player || leader.id === pl?.id || team.includes(pl);
  let text = '';
  switch (op.kind) {
    case 'shakedown': {
      if (!v) break;
      if (v.owner !== undefined && v.owner !== o.id && shyOf(w, o, v.owner)) { finish(op, 'abandoned'); break; }
      if (v.owner !== undefined && v.owner !== o.id) { op.kind = 'takeover'; op.progress = 40; if (w.watch) delete w.watch.seen[op.id]; return; }   // it is another thing now, and is heard of afresh
      const st = w.hoodState[v.hood];
      if (st.heat > 70 && rng.chance(0.4)) { text = `The precinct was all over ${w.hoods[v.hood].name} that month. ${first(leader)} walked past ${v.name} twice and went home.`; finish(op, 'failed'); w.metrics.opsFailed++; break; }
      // an independent has friends of its own: a cousin at the precinct, a priest, an alderman, a shotgun
      const resist = 0.22 + (o.turf.includes(v.hood) ? 0 : 0.25) + (v.tier - 1) * 0.08 - skill(leader, 'presence') * 0.012;
      if (!op.player && rng.chance(Math.max(0.05, resist))) {
        text = `The man who owns ${v.name} listened to ${first(leader)}, poured a coffee, and said no. ${rng.pick(['His brother-in-law is a desk sergeant.', 'He has a nephew on the alderman\'s staff.', 'He keeps a shotgun under the counter and everybody on the street knows it.', 'The priest is his cousin, and the priest has a big parish.'])}`;
        finish(op, 'failed'); w.metrics.opsFailed++; break;
      }
      claimVenue(c, v, o);
      v.manager = leader.id;
      towardAim(w, leader, 'take', 1, v.hood);
      leader.standing = Math.min(100, leader.standing + 2);
      moveSentiment(w, v.hood, o.id, -2, 4);
      addHeat(w, v.hood, 3);
      text = `${nm(leader)} had a word with the owner of ${v.name}. ${v.racket ? `It runs ${RACKETS[v.racket].label} for ${o.name} now.` : 'There is an envelope on Fridays now.'}`;
      finish(op, 'done');
      break;
    }
    case 'takeover': {
      if (!v) break;
      const defender = v.owner !== undefined ? w.outfits[v.owner] : undefined;
      if (!defender || defender.dissolved || defender === o) { op.kind = 'shakedown'; resolveOp(c, op, o, leader, v, t); return; }
      const dm = runner(w, v), night = raidNight(w, v, op);   // whoever runs it from day to day is the one who is there
      const att = skill(leader, 'nerve') + team.length * 3 + outfitStrength(w, o) / 6 + (op.leaked ? -4 : 0);
      const def = (dm && isAlive(dm) && !isOut(w, dm.id) ? skill(dm, 'nerve') : 4) + groundDef(w, v, o.id) + (dm && isAlive(dm) ? (tightOf(w, dm) - 50) / 12 : 0) + outfitStrength(w, defender) / 6 + (defender.mattresses && defender.mattresses > w.day ? 3 : 0)
        + lim(sentiment(w, v.hood, defender.id).respect / 25, -1.5, 3) + standBonus(w, op);   // the street's good word, and whatever the player got ready
      const win = rng.chance(night ? winOdds(w, v, op, night.n) : Math.max(0.15, Math.min(0.85, 0.5 + (att - def) / 30)));
      const you = dm?.id === pl?.id && night && !night.r.self && !rng.chance(0.4);   // he minds it, and need not have been in
      (defender.grudges ??= {})[o.id] = (defender.grudges[o.id] ?? 0) + (win ? 26 : 12);
      let after = '';   // what came of whatever the player got ready
      if (win) {
        if (dm && isAlive(dm)) {
          if (!you && rng.chance(0.55)) beating(c, leader, dm, `outside ${v.name} on ${v.street}`);
          else remember(w, dm.id, leader.id, { kind: 'humiliation', act: 'took_venue', w: 22 });
        }
        claimVenue(c, v, o);
        v.manager = leader.id;
        placeTakenBy(w, v, leader.id);
        towardAim(w, leader, 'take', 1, v.hood);
        leader.standing = Math.min(100, leader.standing + 4);
        w.metrics.takeovers++;
        addHeat(w, v.hood, 6);
        moveSentiment(w, v.hood, o.id, -1, 6);
        moveSentiment(w, v.hood, defender.id, -3, -4);
        text = `${v.name} on ${v.street} belongs to ${o.name} now. ${dm ? `${nm(dm)} of ${defender.name} was told to find somewhere else to stand.` : ''}${(after = standNight(c, op, leader, v, defender.id, true))}`;
        finish(op, 'done');
      } else {
        after = standNight(c, op, leader, v, defender.id, false);
        if (dm && isAlive(dm) && isAlive(leader) && !op.stand?.guns && !you && rng.chance(0.5)) beating(c, dm, leader, `outside ${v.name} on ${v.street}`);
        text = `${nm(leader)} went to take ${v.name} from ${defender.name} and ${isAlive(leader) ? 'came back' : 'was carried out'} without it.${after}`;
        finish(op, 'failed'); w.metrics.opsFailed++;
      }
      if (night && !mine) {
        raidOver(c, v, op, win, leader, night);
        if (after) raise(c, 'notice', { title: `The night at ${v.name}`, text: after.trim() });   // the Corner's letter tells the rest
      }
      else if ((defender.boss === pl?.id || (op.stand && defender.id === pl?.outfitId)) && !mine) raise(c, 'notice', { title: win ? `${v.name} is gone` : `Someone tried for ${v.name}`, text });
      break;
    }
    case 'hit': {
      if (!t || !isAlive(t)) { finish(op, 'overtaken'); break; }
      const shooter = team.length && rng.chance(0.6) ? rng.pick(team) : leader;
      const guard = t.outfitId !== null && w.outfits[t.outfitId]?.mattresses && w.outfits[t.outfitId].mattresses! > w.day ? 0.2 : 0;
      const p = 0.5 + (skill(shooter, 'nerve') - skill(t, 'cunning')) / 40 - guard - (op.leaked ? 0.15 : 0) + (t.rank === 'boss' ? -0.12 : 0) - hidingPenalty(w, t, op.war) - rules.guarded(w, t, o.id);
      const scene = venue(w, rng, t.hood);   // one place for the whole of it: where he was taken, or where the try went wrong
      if (rng.chance(Math.max(0.12, Math.min(0.9, p)))) {
        murder(c, shooter, t, { accomplices: team.filter((x) => x !== shooter), reason: op.war !== undefined ? 'the war' : 'business', place: scene, scene: 'hit', war: op.war });
        if (op.war !== undefined) recordLoss(w, op.war, t);
        noteKilling(w, op.player ? pl : P(w, o.boss), shooter, t);
        finish(op, 'done');
        if (mine && pl?.id !== shooter.id) text = `It was done, by ${nm(shooter)}. ${nm(t)} is dead.`;
      } else {
        const shot = rng.chance(0.25) && isAlive(shooter) && shooter.id !== pl?.id;
        failedHit(c, shooter, t, scene, shot);   // when the target kills the shooter, the one notice tells both halves
        finish(op, 'failed'); w.metrics.opsFailed++;
        if (shot) {
          murder(c, t, shooter, { reason: 'self-defence', place: scene, defence: true, war: op.war });
          if (op.war !== undefined) recordLoss(w, op.war, shooter);
        }
        if (mine) text = `${nm(t)} is still alive, and knows it was meant otherwise.`;
      }
      if (t.outfitId !== null && t.outfitId !== o.id) { const other = w.outfits[t.outfitId]; if (other) (other.grudges ??= {})[o.id] = (other.grudges[o.id] ?? 0) + (t.traits.includes('made') ? 40 : 25); }
      break;
    }
    case 'hijack': {
      const take = Math.round((800 + rng.next() * 3500) * (yearOf(w.day) >= 1946 ? 1.4 : 1) * spoiledShare(op));
      const caught = rng.chance(0.12 + Math.max(0, (8 - skill(leader, 'cunning'))) * 0.02);
      if (caught) {
        leader.prisonUntil = w.day + rng.int(60, 360);
        text = `The truck was full of tinned peaches and two detectives from the safe-and-loft squad. ${nm(leader)} is in the Halloran lockup.`;
        finish(op, 'failed'); w.metrics.opsFailed++;
      } else {
        const crewCut = Math.round(take * (1 - o.kickup));
        o.cash += take - crewCut;
        const share = Math.round(crewCut / (team.length + 1));
        leader.wealth += share; for (const p of team) p.wealth += share;
        if (pl && (leader.id === pl.id || team.includes(pl))) (w.ledger ??= []).push({ day: w.day, line: 'your end of a truck off the piers', amount: share });
        leader.standing = Math.min(100, leader.standing + 2);
        text = `A truck left ${rng.pick(['the Columbia Wharf terminal', 'the grain terminal', 'the airfield cargo road', 'the meat sheds'])} with ${rng.pick(['fur coats', 'cigarettes', 'nylons', 'Scotch in bond', 'radios', 'penicillin'])} and arrived somewhere else. $${take.toLocaleString()} came off it.`;
        finish(op, 'done');
      }
      addHeat(w, leader.hood, 6);
      break;
    }
    case 'bombing': {
      if (!v || v.owner === undefined) { finish(op, 'abandoned'); break; }
      const stop = standPlace(w, op) ? bombStopped(w, op) : 0;
      if (stop && rng.chance(stop)) {
        finish(op, 'failed'); w.metrics.opsFailed++;
        addHeat(w, v.hood, 4);
        const after = standNight(c, op, leader, v, v.owner, false);
        raise(c, 'notice', { title: `They came for ${v.name}`, text: `${nm(leader)} came at ten past four in the morning with a parcel, and somebody was there to ask what was in it. ${isAlive(leader) ? `${He(leader)} left it in the road and ran.` : `The parcel is still in the road, with a bucket over it.`} ${cap(v.name)} still has its windows.${after}` });
        break;
      }
      const after = standNight(c, op, leader, v, v.owner, true);
      if (after) raise(c, 'notice', { title: `They got to ${v.name}`, text: `You were ready for them, and the parcel went in by the coal hole.${after}` });
      const victim = w.outfits[v.owner];
      v.tier = Math.max(1, v.tier - 1);
      v.closedUntil = w.day + rng.int(90, 240);
      v.stash = 0;
      addHeat(w, v.hood, 30);
      moveSentiment(w, v.hood, o.id, -10, 12);
      if (victim) (victim.grudges ??= {})[o.id] = (victim.grudges[o.id] ?? 0) + 35;
      chron(w, { kind: 'bombing', head: `Explosion on ${v.street}`, text: `At ten past four in the morning ${v.name} on ${v.street} came apart. Windows went for half a block. Nobody was inside, which was the message, and everyone on ${v.street} understood it.`, people: [], houses: [], weight: 4, public: true });
      finish(op, 'done');
      break;
    }
    case 'recruit': {
      finish(op, 'done');
      break;
    }
    case 'generosity': {
      const hood = v?.hood ?? leader.hood;
      const spend = Math.min(Math.max(0, o.cash), 2500);
      o.cash -= spend;
      moveSentiment(w, hood, o.id, spend / 120, 0);
      w.hoodState[hood].heat *= 0.8;
      if (rng.chance(0.3)) chron(w, { kind: 'generosity', head: `A new roof from ${o.name}`, text: `${cap(o.name)} paid for a new roof on the church in ${w.hoods[hood].name}, and turkeys went up the stairs of every building on ${rng.pick(w.hoods[hood] ? [w.hoods[hood].name] : ['the block'])} at Christmas. The priest said a Mass for the donors, who were not named.`, people: [], houses: [], weight: 2, public: true });
      finish(op, 'done');
      break;
    }
    case 'front': {
      if (!v) break;
      const cost = 2500 * v.tier;
      if (o.clean >= cost && v.owner === o.id) { o.clean -= cost; v.front = true; text = `${cap(o.name)} bought ${v.name} outright. The books are clean, which is what it is for.`; }
      finish(op, 'done');
      break;
    }
    case 'absorb': {
      finish(op, 'done');
      break;
    }
  }
  if (op.result === 'done' && v && (op.kind === 'takeover' || op.kind === 'bombing')) noteMove(w, op, team, v.name, v.hood, P(w, o.boss));
  if (mine && text && op.kind !== 'hit') raise(c, 'op_result', { title: `${cap(OP_LABEL[op.kind])}`, text });
  else if (mine && text) raise(c, 'op_result', { title: 'The contract', text });
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve'];
const deadLine = (n: number) => n === 0 ? 'Nobody had died yet, which was the point of sitting down.' : `${NUM[n] ?? n} ${n === 1 ? 'man was' : 'men were'} dead by then.`;

// ---------------------------------------------------------------- killings between outfits

/** Called after any killing: the organisations keep their own score. */
export function afterKilling(c: Ctx, actor: Person, target: Person, believed: Person | undefined) {
  const { w } = c;
  addHeat(w, target.hood, target.standing > 40 ? 22 : 12);
  answerFor(c, target, believed ?? actor);
  const by = (believed ?? actor).outfitId;
  if (target.outfitId === null || by === null || by === undefined || by === target.outfitId) return;
  const victim = w.outfits[target.outfitId], killer = w.outfits[by];
  if (!victim || !killer) return;
  (victim.grudges ??= {})[killer.id] = (victim.grudges[killer.id] ?? 0) + (target.traits.includes('made') ? 45 : 25) + (target.rank === 'boss' ? 60 : TOP_BLOOD[target.rank] ?? 0);
  moveSentiment(w, target.hood, killer.id, -2, 6);
  // the Commission's one rule: a made man is not touched without the table's say
  const cm = w.commission;
  if (cm && target.traits.includes('made') && cm.seats.includes(victim.id) && !cm.sanctioned.includes(target.id) && !atWar(w, victim.id, killer.id)) {
    cm.grievances.push({ killer: killer.id, victim: victim.id, day: w.day, man: target.id });
  }
}

// ---------------------------------------------------------------- wars

export function atWar(w: World, a: number, b: number): War | undefined {
  return w.wars.find((x) => !x.ended && ((x.a === a && x.b === b) || (x.a === b && x.b === a)));
}
export const warsOf = (w: World, o: number) => w.wars.filter((x) => !x.ended && (x.a === o || x.b === o));
/** A peace made at a table holds for a few years, mostly. */
export const inTruce = (w: World, a: number, b: number) => w.wars.some((x) => x.ended && x.truce !== undefined && x.truce > w.day && ((x.a === a && x.b === b) || (x.a === b && x.b === a)));

export function declareWar(c: Ctx, a: Outfit, b: Outfit, cause: string): War | undefined {
  const { w } = c;
  if (a === b || a.dissolved || b.dissolved || atWar(w, a.id, b.id)) return undefined;
  // the city's rule, if somebody has made it one: they sit down first, and half the time that is the end of it
  if (hasRule(w, 'table') && a.boss !== w.player.charId && b.boss !== w.player.charId && c.rng.chance(0.5)) return undefined;
  const war: War = { id: nid(w), a: a.id, b: b.id, started: w.day, cause, losses: { a: 0, b: 0 }, leaders: { a: 0, b: 0 } };
  w.wars.push(war);
  openBook(w, war);
  w.metrics.wars++;
  initFronts(c, war);
  const ba = P(w, a.boss), bb = P(w, b.boss);
  const news = chron(w, {
    kind: 'war', head: `${cap(a.name)} and ${b.name} at war`,
    text: `${cap(a.name)} and ${b.name} are at war over ${cause}. ${ba && bb ? `${nm(ba)} and ${nm(bb)} have not been in the same room since.` : ''} On the street the men have stopped sitting with their backs to doors.`,
    people: [ba?.id, bb?.id].filter((x): x is number => x !== undefined), houses: [ba?.houseId, bb?.houseId].filter((x): x is number => x !== undefined), weight: 4, public: true,
  });
  const pl = w.people[w.player.charId];
  if (pl && isAlive(pl) && (pl.outfitId === a.id || pl.outfitId === b.id)) {
    raise(c, 'war', { war: war.id });
    if (w.pending.some((d) => d.kind === 'war' && d.ctx.war === war.id)) news.told = true;   // his own war, and the letter says so
  }
  return war;
}

export function recordLoss(w: World, warId: number, dead: Person) {
  const war = w.wars.find((x) => x.id === warId);
  if (!war) return;
  countInWar(w, war, dead);   // once only: a man the ledger already put on the war's list is not counted again
}

/** Monthly: each side at war sends men out, digs in, or looks for a table to sit at. */
export function warsMonthly(c: Ctx) {
  const { w, rng } = c;
  warBooksMonthly(w);
  for (const war of w.wars) {
    if (war.ended) continue;
    const a = w.outfits[war.a], b = w.outfits[war.b];
    if (!a || !b || a.dissolved || b.dissolved) { war.ended = w.day; war.terms = 'one side was gone'; w.metrics.warsEnded++; endCampaign(w, war); continue; }
    warCampaign(c, war);
    if (war.ended) continue;
    const months = (w.day - war.started) / 30;
    for (const [me, them, side] of [[a, b, 'a'], [b, a, 'b']] as const) {
      const boss = P(w, me.boss);
      if (!boss || !isAlive(boss)) continue;
      if (boss.id === w.player.charId && !delegated(w, 'war')) continue;   // the player runs their own war, unless the underboss does
      const lost = war.losses[side], dealt = war.losses[side === 'a' ? 'b' : 'a'];
      const posture = postureOf(war, me.id);
      if (posture === 'mattresses' && me.mattresses && me.mattresses > w.day && rng.chance(0.08)) chron(w, { kind: 'war', text: `${cap(me.name)} has gone to the mattresses. The men are sleeping in apartments over ${rng.pick(['a laundry', 'a funeral parlour', 'a shoe store'])} on ${rng.pick(['the avenue', 'a side street', 'the river road'])}, eating out of pots, and not going home.`, people: [boss.id], houses: [boss.houseId], weight: 2, public: true });
      const aggression = 0.3 + (has(boss, 'hotblooded') ? 0.15 : 0) + (has(boss, 'cruel') ? 0.08 : 0) - (has(boss, 'patient') ? 0.08 : 0) + POSTURE_AGGRESSION[posture];
      if (me.cash > 0 && rng.chance(Math.max(0.03, aggression))) {
        const head = posture === 'head';
        const targets = members(w, them).filter((p) => (p.rank !== 'associate' || rng.chance(0.3)) && (!head || p.rank !== 'soldier' || rng.chance(0.2)));
        if (!targets.length) continue;
        const allowBoss = !hasRule(w, 'bosses') && (months > 6 || head) && (has(boss, 'cruel') || has(boss, 'vindictive') || head || lost > dealt + 2);
        const t = rng.weighted(targets.filter((p) => p.rank !== 'boss' || allowBoss), (p) => (1 + p.standing / 20 + (p.rank === 'capo' ? 2 : 0) + (head && p.rank !== 'soldier' && p.rank !== 'associate' ? 4 : 0)) * (isHiding(w, p) && !(war.found ?? []).includes(p.id) ? 0.25 : 1) * (p.id === w.player.charId && w.day - w.player.started < 365 ? 0.1 : 1));
        const shooters = members(w, me).filter((p) => (p.rank === 'soldier' || p.rank === 'associate') && !(p.prisonUntil && p.prisonUntil > w.day) && p.id !== w.player.charId);
        const leader = shooters.length ? shooters.sort((x, y) => skill(y, 'nerve') - skill(x, 'nerve') + (rng.next() - 0.5) * 6)[0] : undefined;
        if (t && leader && !w.ops.some((op) => !op.done && op.war === war.id && op.outfit === me.id && op.target === t.id)) {
          const op = startOp(c, me, 'hit', leader, { target: t.id, war: war.id });
          if (op) op.progress = 25;
        }
      }
      // in a long war, the venues change hands too
      if (rng.chance(0.12)) {
        const contested = venuesOf(w, them).filter((v) => me.turf.includes(v.hood));
        const v = contested.length ? rng.pick(contested) : undefined;
        const leader = members(w, me).find((p) => p.rank === 'capo' && p.id !== w.player.charId);
        if (v && leader) startOp(c, me, 'takeover', leader, { venue: v.id, war: war.id });
      }
    }
    // the way out
    const total = war.losses.a + war.losses.b;
    const heat = Math.max(...[...new Set([...a.turf, ...b.turf])].map((h) => w.hoodState[h]?.heat ?? 0), 0);
    const commission = w.commission && w.commission.seats.includes(a.id) && w.commission.seats.includes(b.id) ? 0.05 : 0;
    const talk = (war.posture?.a === 'talk' ? 0.06 : 0) + (war.posture?.b === 'talk' ? 0.06 : 0);
    const chance = Math.min(0.45, 0.015 + months * 0.004 + total * 0.025 + (heat > 60 ? 0.05 : 0) + commission + talk + (a.cash < 0 || b.cash < 0 ? 0.08 : 0));
    const playerBoss = [a, b].some((o) => o.boss === w.player.charId) && !w.player.auto;
    if (months >= 2 && rng.chance(chance)) {
      // he got up from the last one: nobody puts up another for a season
      if (playerBoss) { if (!war.sat || w.day - war.sat.day > 120) raise(c, 'sitdown', { war: war.id }); }
      else sitDown(c, war);
    }
  }
}

/** The sit-down: a neutral table, a consigliere for each side, and terms. */
export function sitDown(c: Ctx, war: War, forced?: string): string {
  const { w, rng } = c;
  const a = w.outfits[war.a], b = w.outfits[war.b];
  if (war.ended) return '';
  const ground = (o: Outfit, side: 'a' | 'b') => (war.fronts ?? []).reduce((n, f) => n + (f.won === o.id ? 4 : f.won !== undefined ? -4 : (side === 'a' ? f.p : -f.p) / 25), 0);
  const score = (o: Outfit, side: 'a' | 'b') => outfitStrength(w, o) - war.losses[side] * 3 - war.leaders[side] * 4 + (o.cash > 0 ? 2 : -3) + ground(o, side) + counsel(w, o);
  const sa = score(a, 'a'), sb = score(b, 'b');
  const [winner, loser] = sa >= sb ? [a, b] : [b, a];
  const wb = P(w, winner.boss), lb = P(w, loser.boss);
  const terms: string[] = [];
  // ceded venues
  const contested = venuesOf(w, loser).filter((v) => winner.turf.includes(v.hood));
  const asked = rng.shuffle(contested.length ? contested : venuesOf(w, loser)).slice(0, rng.int(1, 3)), cede = asked.filter((v) => rules.ground(w, winner, v) !== undefined);
  for (const v of cede) claimVenue(c, v, winner);
  placesCeded(w, war, cede);
  if (cede.length) terms.push(`${cede.map((v) => v.name).join(', ').replace(/, ([^,]*)$/, ' and $1')} ${cede.length === 1 ? 'goes' : 'go'} to ${winner.name}`);
  // reparations
  const rep = Math.round(Math.max(0, loser.cash) * (asked.length && !cede.length ? 0.4 : 0.25));   // ground that's no use to them is paid for instead
  if (rep > 500) { loser.cash -= rep; winner.cash += rep; terms.push(`$${rep.toLocaleString()} changes hands`); }
  // a man handed over, sometimes
  const culprits = members(w, loser).filter((p) => p.kills > 0 && p.rank !== 'boss' && p.id !== w.player.charId);
  if (culprits.length && rng.chance(0.25) && lb && isAlive(lb)) {
    const man = culprits.sort((x, y) => y.kills - x.kills)[0];
    terms.push(`${nm(man)} is given up`);
    murder(c, lb, man, { reason: 'the peace', sanctioned: true });
  }
  // or a marriage that makes it hard to start again
  else if (wb && lb && rng.chance(0.3)) {
    const match = treatyMatch(c, winner, loser);
    if (match) terms.push(match);
  }
  return closeWar(c, war, winner, loser, terms, forced);
}

/** The end of a war, whoever wrote the terms: the truce, what each side feels about it, and the line in the city's book. */
export function closeWar(c: Ctx, war: War, winner: Outfit, loser: Outfit, terms: string[], forced?: string): string {
  const { w, rng } = c, a = w.outfits[war.a], b = w.outfits[war.b], wb = P(w, winner.boss), lb = P(w, loser.boss);
  war.ended = w.day; war.winner = winner.id; war.terms = terms.join('; ') || 'nothing anybody would write down';
  war.truce = w.day + rng.int(3, 7) * 365;
  w.metrics.warsEnded++;
  (a.grudges ??= {})[b.id] = (a.grudges[b.id] ?? 0) * 0.3;
  (b.grudges ??= {})[a.id] = (b.grudges[a.id] ?? 0) * 0.3;
  a.mattresses = undefined; b.mattresses = undefined;
  endCampaign(w, war);
  if (wb && lb) {
    remember(w, lb.id, wb.id, { kind: 'humiliation', act: 'lost_war', w: 20 });
    remember(w, wb.id, lb.id, { kind: 'esteem', act: 'sat_down', w: 6 });
  }
  const some = rng.pick(['a restaurant in Gull Strand with the shutters down', 'the back room of a funeral parlour on neutral ground', 'a farmhouse upstate that belongs to nobody', 'a hotel suite on Gaslight Row, booked under a dentist\'s name']), where = war.at ?? some;
  chron(w, {
    kind: 'sitdown', head: `Peace between ${a.name} and ${b.name}`,
    text: `${forced ? forced + ' ' : ''}They sat down at ${where}. ${deadLine(war.losses.a + war.losses.b)} The terms: ${war.terms}. ${wb && lb ? `${nm(wb)} and ${nm(lb)} embraced at the door for the photographers who were not there.` : ''}`,
    people: [wb?.id, lb?.id].filter((x): x is number => x !== undefined), houses: [wb?.houseId, lb?.houseId].filter((x): x is number => x !== undefined), weight: 4, public: true,
  });
  return war.terms;
}

/** An AI outfit decides whether a grudge has become a war. */
export function considerWar(c: Ctx, o: Outfit) {
  const { w, rng } = c;
  const boss = P(w, o.boss);
  if (!boss || !isAlive(boss) || boss.id === w.player.charId) return;
  if (warsOf(w, o.id).length >= 2) return;
  const g = o.grudges ?? {};
  let worst: Outfit | undefined, wv = 0;
  for (const k in g) { const x = w.outfits[Number(k)], n = x ? rules.grudge(w, o, x, g[k]) : 0; if (n > wv) { wv = n; worst = x; } }
  if (!worst || worst.dissolved || atWar(w, o.id, worst.id)) return;
  const truce = inTruce(w, o.id, worst.id);
  if (truce && !(wv >= 160 && (has(boss, 'hotblooded') || has(boss, 'vindictive')) && rng.chance(0.25))) return;
  const threshold = (60 + (has(boss, 'patient') ? 30 : 0) - (has(boss, 'hotblooded') ? 18 : 0) - (has(boss, 'vindictive') ? 10 : 0) + (has(boss, 'coward') ? 25 : 0)) / eraMod(w, o.id, 'war') * (1 + 1.2 * outfitHold(w, o.id, worst.id));
  const ratio = (outfitStrength(w, o) + rules.allies(w, o, worst)) / Math.max(1, outfitStrength(w, worst));
  if (wv >= threshold && ratio >= 0.7 && rng.chance(0.5)) declareWar(c, o, worst, warCause(w, o, worst));
}

function warCause(w: World, o: Outfit, other: Outfit): string {
  const shared = o.turf.filter((t) => other.turf.includes(t));
  if (shared.length) return `${w.hoods[shared[0]].name}`;
  const ob = P(w, other.boss), mb = P(w, o.boss);
  if (ob && mb) return `what ${nm(ob)} did, and what ${nm(mb)} will not forget`;
  return 'an old account';
}

export function releaseAll(w: World, o: Outfit) { for (const v of venuesOf(w, o)) releaseVenue(w, v); }
export const opsOf = (w: World, o: number) => w.ops.filter((x) => !x.done && x.outfit === o);
export const describeOp = (w: World, op: Operation) => {
  const v = op.venue !== undefined ? w.venues.find((x) => x.id === op.venue) : undefined;
  const t = P(w, op.target);
  return `${cap(OP_LABEL[op.kind])}${v ? ` at ${v.name}` : ''}${t ? ` against ${nm(t)}` : ''}, led by ${nm(w.people[op.leader])}`;
};
