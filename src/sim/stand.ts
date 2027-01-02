// The stand: holding a place of your own when another outfit has its eye on it. What works here goes by what the player and his
// best man can do, and never by how many men the outfit has, so a small outfit with good people in it can keep its ground.
// There are quiet ways and violent ones, and a clever man on the other side may answer with more men. watch.ts shows these answers beside the old ones and carries them out; ops.ts and corner/raids.ts count what was got ready.
import { beating, murder } from './acts';
import { nextDoor, runner } from './connected';
import { era, lim, oldMan } from './corner/kit';
import { liveOutfits, outfitStrength } from './family';
import { grantFavour } from './favours';
import { addHeat as manHeat } from './law';
import { atWar, warsOf } from './ops';
import { members } from './outfits';
import { outNow, sendOut } from './out';
import { addHeat, moveSentiment, sentiment } from './street';
import { first, He, he, him, his, nm } from './text';
import type { OpIntel, Operation, Outfit, Person, Rank, Venue, World } from './types';
import { chron, isAlive, isInside, loyalty, P, remember, skill, type Ctx } from './world';

export type StandKey = 'ask' | 'parley' | 'trap' | 'turn' | 'street' | 'ruling' | 'guns' | 'first' | 'kill' | 'burn' | 'more';
/** One answer: who does it, the chance of it (nothing is rolled without one), what it costs, and what comes of it. */
interface Answer { key: StandKey; label: string; blurb: string; tip: string; by?: Person; men?: number; p?: number; price?: number; why?: string; run: (c: Ctx, ok: boolean) => string }
/** What the street has to think of the outfit before it will come out of its doors. */
export const STREET_LEAST = 20;
const BOUGHT = 2, YEAR = 365;
/** How cunning he has to be, or a free man of his, to see that they are sending more men. */
export const SEES = 12;
/** How cunning the man who leads it has to be before he thinks of it. */
const THINKS = 7;
export const WARNED_OF = ` If they see that you're ready, they may send more men. You'd hear of that if you, or a free man of yours, had a cunning of ${SEES}, or if you'd bought one of theirs.`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const me = (w: World): Person => w.people[w.player.charId];

/** The place, when somebody is coming for one that belongs to the player's own outfit. */
export function standPlace(w: World, op: Operation): Venue | undefined {
  const mine = me(w)?.outfitId;
  if (mine === null || mine === undefined || op.outfit === mine || op.venue === undefined || (op.kind !== 'takeover' && op.kind !== 'bombing')) return undefined;
  const v = w.venues.find((x) => x.id === op.venue);
  return v?.owner === mine ? v : undefined;
}

// ---------------------------------------------------------------- an outfit that keeps away for a while
export const shyOf = (w: World, a: Outfit, b: number | undefined): boolean => b !== undefined && (a.shy?.[b] ?? 0) > w.day && !atWar(w, a.id, b);
/** It keeps away, and drops whatever else it had coming for them outside a war. `but` is the move being settled now, which ends by itself. */
function keepAway(w: World, a: Outfit, b: number, days: number, but?: Operation) {
  (a.shy ??= {})[b] = Math.max(a.shy[b] ?? 0, w.day + days);
  for (const x of w.ops) if (x !== but && !x.done && x.outfit === a.id && x.war === undefined && (x.kind === 'takeover' || x.kind === 'bombing') && w.venues.find((v) => v.id === x.venue)?.owner === b) callOff(w, x);
}

// ---------------------------------------------------------------- on the night
const up = (w: World, p: Person | undefined): p is Person => isAlive(p) && !isInside(w, p);
/** Still on his feet, and still one of the player's own. */
const ours = (w: World, id: number | undefined): boolean => { const p = P(w, id); return up(w, p) && p.outfitId === me(w)?.outfitId; };
/** What was got ready for the night, line by line, as corner/raids.ts shows it. A man's help lasts as long as the man does. */
export function standLines(w: World, op: Operation | undefined): { t: string; n: number; how: string }[] {
  const s = op?.stand, out: { t: string; n: number; how: string }[] = [], men = (s?.men ?? []).filter((id) => ours(w, id)).length;
  if (s?.trap) out.push({ t: 'You are waiting for them', n: s.trap, how: 'the welcome you had waiting for them' });
  if (s?.guns && ours(w, s.gunner)) out.push({ t: 'You are waiting for them with guns', n: s.guns, how: 'the shotguns on the other side of the door' });
  if (s?.more && men) out.push({ t: men === 1 ? 'One more of yours is sleeping there' : 'Two more of yours are sleeping there', n: Math.round(s.more * men / s.men!.length), how: men === 1 ? 'the extra man you had sent over' : 'the extra men you had sent over' });
  if (s?.turned !== undefined && up(w, P(w, s.turned))) out.push({ t: 'One of theirs has been bought', n: BOUGHT, how: 'the man of theirs who stayed home that night' });
  if (s?.street) out.push({ t: 'The street is standing with you', n: s.street, how: 'the neighbours sitting up with their lamps lit' });
  return out;
}
export const standBonus = (w: World, op: Operation | undefined) => standLines(w, op).reduce((n, x) => n + x.n, 0);
/** A bomb is hard to stop, and only somebody who got ready for it has a chance. */
export const bombStopped = (w: World, op: Operation) => { const n = standBonus(w, op) - 3 * (op.stand?.doubled ?? 0); return n > 0 ? lim(0.15 + n / 16, 0, 0.85) : 0; };
/** What came of it on the night: the trap, the guns, and the extra men he may never have heard about. Called before the place changes hands or
 *  after it, and it says so in a line or three. */
export function standNight(c: Ctx, op: Operation, leader: Person, v: Venue, holder: number, lost: boolean): string {
  const { w, rng } = c, s = op.stand, pl = me(w), o = w.outfits[op.outfit];
  if (!s) return '';
  const n = s.doubled ?? 0, late = n && !s.seen ? ` There ${n === 1 ? 'was one more of them' : 'were two more of them'} than anybody had told you about. They'd known that you were ready.` : '';
  const mine = [s.gunner, ...(s.men ?? []), runner(w, v)?.id].map((id) => P(w, id)).filter((p): p is Person => up(w, p) && (p.id === pl.id || p.outfitId === holder));
  if (!s.guns || !ours(w, s.gunner)) {
    if (lost || !s.trap) return late;
    remember(w, leader.id, pl.id, { kind: 'humiliation', act: 'walked_into_trap', w: 12 });
    keepAway(w, o, holder, YEAR, op);
    return `${late} You'd been expecting them. ${cap(o.name)} will keep away from your places for a year.`;
  }
  addHeat(w, v.hood, 25); v.heat = Math.min(100, v.heat + 25);
  if (lost) {
    const man = mine.find((p) => p.id !== pl.id);
    if (!man || !rng.chance(0.5)) return `${late} There was shooting, and it didn't stop them.`;
    murder(c, leader, man, { reason: 'business', place: `inside ${v.name}`, scene: 'hit' });
    return `${late} There was shooting, and it didn't stop them.${isAlive(man) ? '' : ` ${nm(man)} is dead. They found ${him(man)} behind the bar with one shoe off.`}`;
  }
  const shooter = mine[0], floor: Person[] = [], team = op.team.map((id) => P(w, id)).filter((p): p is Person => up(w, p)), them = team.length ? rng.shuffle(team) : [leader];
  if (shooter) for (const x of them.slice(0, 2)) if (rng.chance(floor.length ? 0.4 : 0.85)) { murder(c, shooter, x, { reason: 'business', place: `on the floor of ${v.name}`, scene: 'hit' }); if (!isAlive(x)) floor.push(x); }
  if (isAlive(leader)) remember(w, leader.id, pl.id, { kind: 'humiliation', act: 'walked_into_trap', w: 12 });
  keepAway(w, o, holder, 2 * YEAR, op);
  for (const x of liveOutfits(w)) if (x.id !== holder && x.id !== o.id) keepAway(w, x, holder, Math.round(YEAR / 2));
  return `${late} You were waiting for them with guns. ${floor.length ? `${floor.map(nm).join(' and ')} ${floor.length === 1 ? 'is' : 'are'} dead, on your floor, and there are detectives measuring it.` : 'The ceiling will have to be done again, and nobody was killed.'} ${cap(o.name)} will keep away from your places for two years, and everybody else has heard about it.`;
}

// ---------------------------------------------------------------- they answer what he did
/** Monthly, for a move on a place of the player's that is still coming: a leader with his wits about him may send more men, once. */
export function doublesUp(c: Ctx, op: Operation): boolean {
  const { w, rng } = c, s = op.stand, lead = P(w, op.leader), o = w.outfits[op.outfit];
  if (!s?.noticed || s.doubled || !lead || !standPlace(w, op)) return false;
  const cun = skill(lead, 'cunning'), out = outNow(w);
  if (cun < THINKS || !rng.chance(lim(0.4 + (cun - THINKS) * 0.06, 0, 0.9))) return false;
  const men = members(w, o).filter((p) => p.id !== lead.id && p.id !== w.player.charId && p.tier === 'full' && p.rank !== 'boss' && p.rank !== 'underboss' && !isInside(w, p) && !out.has(p.id) && p.id !== s.turned && !op.team.includes(p.id))
    .sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve') || a.id - b.id).slice(0, 2);
  if (!men.length) return false;
  op.team.push(...men.map((p) => p.id)); s.doubled = men.length;
  op.progress = Math.min(op.progress, 80);   // it takes time to fetch them, and there is time to do something about it
  return true;
}
/** Is he good enough to have seen it? He is, or a free man of his is, or there's somebody on their side who has been paid. */
export function seesDouble(w: World, op: Operation): boolean {
  const s = op.stand;
  return !!s?.doubled && (!!s.seen || isAlive(P(w, s.turned)) || [me(w), ...freeMen(w)].some((p) => skill(p, 'cunning') >= SEES));
}
/** The men he sent to sleep there are busy until it's over. */
export function holdMen(w: World, op: Operation) {
  const v = standPlace(w, op), ids = (op.stand?.men ?? []).filter((id) => isAlive(P(w, id)));
  if (!v || !ids.length) return;
  for (const id of ids) { const p = w.people[id]; p.tiedUntil = Math.max(p.tiedUntil ?? 0, w.day + 40); }
  sendOut(w, ids, w.day, w.day + 40, v.hood);
}

// ---------------------------------------------------------------- the answers
const ORDER: Rank[] = ['none', 'associate', 'soldier', 'capo', 'consigliere', 'underboss', 'boss'];
/** The men he can send: nobody above him (the same rule as in cards/rivals/met.ts). */
function freeMen(w: World): Person[] {
  const pl = me(w), o = pl?.outfitId === null || pl?.outfitId === undefined ? undefined : w.outfits[pl.outfitId];
  if (!o) return [];
  const out = outNow(w), under = (p: Person) => pl.rank === 'boss' || ORDER.indexOf(p.rank) <= ORDER.indexOf(pl.rank);
  return members(w, o).filter((p) => p.id !== pl.id && p.tier === 'full' && under(p) && !isInside(w, p) && !out.has(p.id) && !((p.tiedUntil ?? 0) > w.day));
}
/** The strongest boss with no war on with either side. */
function judge(w: World, a: number, b: number): Person | undefined {
  return liveOutfits(w).filter((o) => o.id !== a && o.id !== b && !warsOf(w, o.id).some((x) => [x.a, x.b].some((y) => y === a || y === b)) && isAlive(P(w, o.boss)) && !isInside(w, P(w, o.boss)))
    .map((o) => ({ o, n: outfitStrength(w, o) })).sort((x, y) => y.n - x.n || x.o.id - y.o.id).map((x) => P(w, x.o.boss)!)[0];
}
function callOff(w: World, op: Operation) { op.done = true; op.result = 'called off'; w.metrics.opsFailed++; }

/** Everything he can do about it that goes by skill. With only a rumour there is one thing: finding out. */
export function standAnswers(w: World, op: Operation, it: OpIntel): Answer[] {
  const v = standPlace(w, op), lead = P(w, op.leader), rival = w.outfits[op.outfit], pl = me(w), mine = w.outfits[pl.outfitId!];
  if (!v || !lead || !rival) return [];
  const inside = isInside(w, pl), own = inside ? 'You can\'t do it from where you are.' : undefined;
  const sly = [...(inside ? [] : [pl]), ...freeMen(w)].sort((a, b) => skill(b, 'cunning') - skill(a, 'cunning'))[0] as Person | undefined;
  const cun = sly ? skill(sly, 'cunning') : 0, whose = !sly || sly.id === pl.id ? 'Your own cunning' : `The cunning of ${nm(sly)}, your best free man for it,`, nobody = sly ? undefined : 'You have nobody free.';
  const you = sly?.id === pl.id, sure = () => { it.stage = op.progress < 40 ? 'planned' : 'underway'; it.certain = true; it.culprit = op.outfit; const r = w.player.corner?.raids.find((x) => x.op === op.id); if (r && r.known < 2) r.known = 2; };
  if (it.stage === 'rumour') return [{
    key: 'ask', label: 'Find out who it is', blurb: 'Somebody in the neighbourhood knows. With a name you can do something about it.', by: sly, why: nobody,
    tip: `${whose} decides it, against how well they keep their mouths shut. You can try it once.`, p: lim(0.55 + (cun - skill(lead, 'discretion')) / 28, 0.15, 0.92),
    run: (_c, ok) => {
      if (!ok) return `${you ? 'You' : nm(sly!)} bought drinks in four bars and heard four different names. One of them was the barman's.`;
      sure();
      return `It took two evenings and a barber. It's ${nm(lead)}, of ${rival.name}, and what ${he(lead)} wants is ${v.name}.`;
    },
  }];
  const bad = Math.max(rival.grudges?.[mine.id] ?? 0, mine.grudges?.[rival.id] ?? 0), war = !!atWar(w, rival.id, mine.id), pres = skill(pl, 'presence'), out: Answer[] = [];
  const sour = (n: number) => { (rival.grudges ??= {})[mine.id] = (rival.grudges[mine.id] ?? 0) + n; };
  out.push({
    key: 'parley', label: `Sit down with ${him(lead)}`, blurb: `You and ${nm(lead)}, across a table, with your hands where ${he(lead)} can see them. If it goes badly, ${he(lead)} knows that you know.`, by: pl, why: own ?? (isInside(w, lead) ? `${He(lead)} isn't where you could sit down with ${him(lead)}.` : undefined),
    tip: `Your presence decides it, against ${his(lead)} nerve and cunning. ${war ? 'The war makes it harder.' : bad < 8 ? 'It helps that there is no grudge between the two outfits.' : 'It would go easier if there were no grudge between the two outfits.'}${WARNED_OF}`,
    p: lim(0.45 + (pres - (skill(lead, 'nerve') + skill(lead, 'cunning')) / 2) / 24 + (bad < 8 ? 0.1 : 0) - (war ? 0.15 : 0), 0.08, 0.88),
    run: (_c, ok) => {
      if (!ok) { op.leaked = true; return `${nm(lead)} ate your veal, said that ${he(lead)}'d never heard of ${v.name}, and asked what time it closes. ${He(lead)} knows that you know.`; }
      callOff(w, op);
      for (const [a, b] of [[rival, mine], [mine, rival]]) if ((a.grudges?.[b.id] ?? 0) > 0) a.grudges![b.id] = Math.max(0, a.grudges![b.id] - 8);
      remember(w, lead.id, pl.id, { kind: 'esteem', act: 'talked_out_of_it', w: 5 });
      return `You talked about ${his(lead)} mother for an hour and about ${v.name} for two minutes. ${nm(lead)} says that there's been a misunderstanding. ${He(lead)} let you pay for the coffee.`;
    },
  });
  const wait = Math.round(4 + cun * 0.3);
  out.push({
    key: 'trap', label: 'Be waiting for them, quietly', blurb: 'Let them come, and be ready, with nobody killed. If it fails on them, they\'ll keep away from your places for a year. You can\'t do this and have guns there too.', by: sly, why: op.stand?.guns ? 'You are waiting for them with guns.' : nobody,
    tip: `${whose} decides how good it is: worth ${wait} on the night, where a man on the door is worth about 3. Nothing is rolled until they come.`,
    run: () => { (op.stand ??= {}).trap = wait; return `${you ? 'You have' : `${nm(sly!)} has`} been over ${v.name} with a piece of chalk, and marked where everybody is to stand. There's a car in the alley with its lamps off. All they have to do is come.`; },
  });
  const brave = freeMen(w).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve') || a.id - b.id), man = brave[0] as Person | undefined, nerve = man ? skill(man, 'nerve') : 0, none = man ? undefined : 'You have nobody free.';
  const gun = [...(inside ? [] : [pl]), ...brave].sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0] as Person | undefined, loud = Math.round(8 + (gun ? skill(gun, 'nerve') : 0) * 0.25);
  out.push({
    key: 'guns', label: 'Be waiting for them, with guns', blurb: 'If it fails on them, one or two of them will likely die on your floor. They\'ll keep away for two years, and everybody else for six months. The police will come. If they get in anyway, you may lose a man.', by: gun, why: op.stand?.trap ? 'You are waiting for them quietly.' : gun ? undefined : 'You have nobody free.',
    tip: `${!gun || gun.id === pl.id ? 'Your own nerve' : `The nerve of ${nm(gun)}, your best free man for it,`} decides how good it is: worth ${loud} on the night, where a man on the door is worth about 3. Nothing is rolled until they come. You can wait quietly or with guns, and can't do both.`,
    run: () => { Object.assign((op.stand ??= {}), { guns: loud, gunner: gun!.id }); return `There are three shotguns under a tablecloth at ${v.name}, and the cook has been sent home until further notice. ${gun!.id === pl.id ? 'You' : nm(gun!)} took the good mirror down and put it in the cellar.`; },
  });
  const ln = skill(lead, 'nerve'), lc = skill(lead, 'cunning'), gone = isInside(w, lead) ? `${He(lead)} is locked up, and nobody can get at ${him(lead)}.` : undefined;
  /** It went wrong: the man is hurt or lifted, and they come sooner. */
  const wrong = (c: Ctx, m: Person, sooner: number, grudge: number, hurt: number): string => {
    op.progress = Math.min(99, op.progress + sooner); sour(grudge); manHeat(m, 6);
    if (c.rng.chance(0.25)) { m.prisonUntil = w.day + c.rng.int(30, 120); return ` ${nm(m)} was picked up by a radio car on ${his(m)} way home, and is in the cells.`; }
    m.health = Math.max(5, m.health - c.rng.int(hurt, hurt + 18));
    return ` ${nm(m)} was hurt getting back to the car.`;
  };
  out.push({
    key: 'first', label: `Get to ${him(lead)} first`, blurb: `Your best man catches ${nm(lead)} alone, the week before. If it works, ${he(lead)}'s laid up and the move is off. If it doesn't, your man is hurt and they come sooner.`, by: man, why: gone ?? none,
    tip: `The nerve of ${man ? nm(man) : 'your best free man'} against the nerve of ${nm(lead)}. The size of the outfits has nothing to do with it. It leaves a grudge.${WARNED_OF}`, p: lim(0.5 + (nerve - ln) / 22, 0.1, 0.88),
    run: (c, ok) => {
      const at = `behind a garage in ${w.hoods[lead.hood].name}`;
      if (!ok) { remember(w, lead.id, pl.id, { kind: 'wound', act: 'sent_to_catch', w: 12 }); addHeat(w, lead.hood, 5); return `${nm(lead)} wasn't alone. ${He(lead)} had a brother-in-law in the back seat, eating a peach.${wrong(c, man!, 25, 10, 12)} They'll be coming sooner than they'd planned.`; }
      callOff(w, op); sour(12); addHeat(w, lead.hood, 8); manHeat(man!, 4);
      beating(c, man!, lead, at);
      if (!isAlive(lead)) return `${nm(man!)} found ${nm(lead)} ${at}, and hit ${him(lead)} once too often. Nobody is coming for ${v.name}. ${cap(rival.name)} is burying ${him(lead)} on Thursday.`;
      lead.health = Math.max(10, Math.min(lead.health, 45)); sendOut(w, [lead.id], w.day, w.day + 75, lead.hood);
      return `${nm(man!)} found ${nm(lead)} ${at}, going through ${his(lead)} pockets for a match. ${He(lead)}'s in St Brendan's with ${his(lead)} jaw wired, drinking soup through a straw. Nobody is coming for ${v.name}.`;
    },
  });
  const old = oldMan(w);
  out.push({
    key: 'kill', label: `Have ${him(lead)} killed`, blurb: `The move dies with ${nm(lead)}. There'll be a lot of police, and ${rival.name} won't forget it: it could come to a war.`, by: man, why: gone ?? none,
    tip: `The nerve of ${man ? nm(man) : 'your best free man'} against the nerve of ${nm(lead)}, and ${his(lead)} cunning as well, so it's harder than catching ${him(lead)}.${old ? ` ${nm(old)} will hear that you didn't ask first, and unless ${he(old)} thinks well of you, you'll pay for it in standing.` : ''}${WARNED_OF}`, p: lim(0.42 + (nerve - ln) / 22 - lc / 50, 0.05, 0.8),
    run: (c, ok) => {
      // he wasn't asked, and he may have said yes if he had been
      const fine = !old || c.rng.chance(lim(0.2 + pl.standing / 110 + loyalty(w, old.id, pl.id) / 130, 0.05, 0.9));
      if (old && !fine) { pl.standing = Math.max(0, pl.standing - 5); remember(w, old.id, pl.id, { kind: 'slight', act: 'shrugged_off', w: 14 }); }
      const word = old && !fine ? ` ${nm(old)} sent for you. ${He(old)} wanted to know since when you decide a thing like that by yourself.` : '', at = `behind a garage in ${w.hoods[lead.hood].name}`;
      if (ok) murder(c, man!, lead, { reason: 'business', place: at, sanctioned: fine });
      const lives: boolean = isAlive(lead);
      if (lives) { remember(w, lead.id, pl.id, { kind: 'wound', act: 'tried_to_kill', w: 40 }); addHeat(w, lead.hood, 15); return `${nm(lead)} bent down to tie ${his(lead)} shoe, and the window behind ${him(lead)} went instead.${wrong(c, man!, 30, 20, 18)} ${He(lead)} knows who sent ${him(man!)}, and ${he(lead)}'s coming sooner.${word}`; }
      callOff(w, op); sour(20); addHeat(w, lead.hood, 20); manHeat(man!, 12);
      return `${nm(lead)} was found ${at}, with ${his(lead)} hat on ${his(lead)} chest. Nobody is coming for ${v.name}. There are four detectives on ${v.street}, and ${rival.name} has ordered a great many flowers.${word}`;
    },
  });
  const near = nextDoor(w, v.hood), far = (x: Venue) => (x.hood === v.hood ? 0 : near.has(x.hood) ? 1 : w.hoods[x.hood].borough === w.hoods[v.hood].borough ? 2 : 3);
  const theirs = w.venues.filter((x) => x.owner === rival.id && !((x.closedUntil ?? 0) > w.day)).sort((a, b) => far(a) - far(b) || a.tier - b.tier || a.id - b.id)[0] as Venue | undefined;
  if (theirs) {
    const keeper = runner(w, theirs), keeps = isAlive(keeper) && !isInside(w, keeper) ? keeper : undefined;
    out.push({
      key: 'burn', label: 'Burn one of theirs', blurb: `${cap(theirs.name)}, in ${w.hoods[theirs.hood].name}. It would be shut for months, and they'd have to pull men back to look after the rest. They might drop the whole thing. The street won't like it.`, by: man, why: none,
      tip: `The nerve of ${man ? nm(man) : 'your best free man'} against the nerve of ${keeps ? `${nm(keeps)}, who runs it` : 'whoever is there, since nobody runs it'}. There's a grudge either way.${WARNED_OF}`, p: lim(0.5 + (nerve - (keeps ? skill(keeps, 'nerve') : 4)) / 22, 0.1, 0.88),
      run: (c, ok) => {
        if (!ok) { addHeat(w, theirs.hood, 10); return `Somebody was sleeping at ${theirs.name}, and he had a dog. The petrol is all over the pavement.${wrong(c, man!, 0, 15, 12)} Everybody knows whose man ${he(man!)} is.`; }
        theirs.closedUntil = w.day + c.rng.int(90, 240); theirs.tier = Math.max(1, theirs.tier - 1); theirs.stash = 0;
        addHeat(w, theirs.hood, 25); manHeat(man!, 8); moveSentiment(w, theirs.hood, mine.id, -8, 10); sour(25);
        if (keeps) remember(w, keeps.id, pl.id, { kind: 'humiliation', act: 'burned_place', w: 14 });
        chron(w, { kind: 'fire', head: `Fire at ${theirs.name}`, text: `${theirs.name} on ${theirs.street} burned in the small hours. The fire marshal found two cans in the alley, and no lids.`, people: [], houses: [], weight: 2, public: true }).told = true;
        const says = `${nm(man!)} left a window open at ${theirs.name}, and something burning under it. By six there was a wall and a cash register.`;
        if (c.rng.chance(0.4)) { callOff(w, op); return `${says} ${cap(rival.name)} has called everybody home to count the chairs, and ${v.name} has been forgotten about.`; }
        op.progress = Math.max(0, op.progress - 50); if (op.team.length > 1) op.team.pop();
        return `${says} ${cap(rival.name)} has pulled men back to sit outside the others. They haven't given up on ${v.name}, and it will be a good while before they're ready.`;
      },
    });
  }
  if (seesDouble(w, op)) {
    const there = new Set([runner(w, v)?.id, op.stand!.gunner, ...(op.stand!.men ?? []), ...Object.values(v.book?.posts ?? {})]), two = brave.filter((p) => !there.has(p.id)).slice(0, 2), n = Math.round(two.reduce((t, p) => t + 1 + skill(p, 'nerve') / 4, 0)), extra = op.stand!.doubled === 1 ? 'one more man' : 'two more men';
    out.push({
      key: 'more', label: 'Send more men', blurb: `They know that you're ready, and they're sending ${extra} than they were. ${two.length === 1 ? 'One of yours' : 'Two of yours'} could sleep there until it's over, and would be good for nothing else meanwhile.`, men: two.length || 2, why: two.length ? undefined : 'You have nobody free.',
      tip: two.length ? `The nerve of ${two.map(nm).join(' and ')} decides what it's worth: ${n} on the night, where each man of theirs is worth 3. Nothing is rolled until they come.` : 'The nerve of the two best men you have free decides what it\'s worth on the night.',
      run: () => { Object.assign(op.stand!, { more: n, men: two.map((p) => p.id) }); holdMen(w, op); return `${two.map(nm).join(' and ')} ${two.length === 1 ? 'has' : 'have'} moved into the back of ${v.name} with a card table and a ham. ${two.length === 1 ? `${He(two[0])} says` : 'They say'} that the bed is a disgrace.`; },
    });
  }
  const men = op.team.filter((id) => id !== lead.id).map((id) => P(w, id)).filter((p): p is Person => isAlive(p) && !isInside(w, p));
  const weak = men.sort((a, b) => loyalty(w, a.id, lead.id) - loyalty(w, b.id, lead.id))[0] as Person | undefined;
  if (weak) {
    const price = era(w, 120 + 60 * v.tier), best = Math.max(pres, skill(pl, 'cunning'));
    out.push({
      key: 'turn', label: `Buy one of ${his(lead)} men`, blurb: `There's always one who thinks he isn't paid enough. If he takes it he stays home, and they come one short. If he doesn't, he tells ${nm(lead)}.`, by: pl, price, why: own ?? (pl.wealth < price ? `It would take $${price.toLocaleString()}, and you haven't got it.` : undefined),
      tip: `Your cunning or your presence, whichever is better, against what the man thinks of ${nm(lead)}. The money is gone either way.${WARNED_OF}`,
      p: lim(0.6 + (best - 8) / 28 - loyalty(w, weak.id, lead.id) / 90, 0.1, 0.9),
      run: (_c, ok) => {
        pl.wealth -= price; weak.wealth += price;
        (w.ledger ??= []).push({ day: w.day, line: `to one of the men who were coming for ${v.name}`, amount: -price });
        if (!ok) { sour(10); return `${nm(weak)} put your $${price.toLocaleString()} in ${his(weak)} coat and went straight to ${nm(lead)} with the story. ${He(weak)} didn't mention the money.`; }
        op.team = op.team.filter((id) => id !== weak.id); (op.stand ??= {}).turned = weak.id; sure();
        return `${nm(weak)} counted $${price.toLocaleString()} twice and told you which door they mean to use. On the night ${he(weak)}'s going to have a bad stomach.`;
      },
    });
  }
  const resp = sentiment(w, v.hood, mine.id).respect;
  out.push({
    key: 'street', label: 'Ask the street to stand with you', blurb: 'The shopkeepers sit up with their lights on. It slows them down, and it counts on the night. They\'ll hear that you know.', by: pl,
    why: own ?? (resp < STREET_LEAST ? `The street doesn't think enough of you yet. It respects you ${Math.round(resp)}, and it would take ${STREET_LEAST}.` : undefined),
    tip: `What decides it is how much ${w.hoods[v.hood].name} respects your outfit. It takes ${STREET_LEAST}, and more of it is worth more on the night. Nothing is rolled.${WARNED_OF}`,
    run: () => { op.progress = Math.max(0, op.progress - 30); op.leaked = true; (op.stand ??= {}).street = lim(Math.round(resp / 15), 1, 5); return `The baker leaves his lamp on all night now, and the widow over ${v.name} has a saucepan and a chair by the window. ${nm(lead)}'s car has been round the block twice and hasn't stopped.`; },
  });
  const boss = war ? undefined : judge(w, rival.id, mine.id);
  if (boss) out.push({
    key: 'ruling', label: 'Ask for a ruling', blurb: `Take it to ${nm(boss)} of ${w.outfits[boss.outfitId!].name}, who has no side in it. If ${he(boss)} speaks for you, they keep away for a year and a half, and you owe ${him(boss)} a large favour.`, by: pl, why: own,
    tip: `Your standing and your presence decide it, and what ${nm(boss)} thinks of you.`,
    p: lim(0.2 + pl.standing / 180 + (pres - 8) / 36 + loyalty(w, boss.id, pl.id) / 150, 0.06, 0.88),
    run: (c, ok) => {
      if (!ok) return `${nm(boss)} heard you out and sent you home with a salami. ${He(boss)} says somebody who can't look after ${v.name} should get a smaller one.`;
      callOff(w, op); keepAway(w, rival, mine.id, Math.round(YEAR * 1.5));
      grantFavour(c, boss, pl, 'large', `spoke for him when somebody came for ${v.name}`);   // a debt is always written "him": bookWords puts it right for a woman, and for the reader
      return `${nm(boss)} sent for ${nm(lead)} and kept ${him(lead)} standing. ${cap(v.name)} stays yours, and ${rival.name} will keep away for eighteen months. ${first(boss)} walked you to the door and said that ${he(boss)}'d think of something you could do for ${him(boss)}.`;
    },
  });
  return out;
}

/** What the other side can't help but notice, when it goes wrong. */
const LOUD: ReadonlySet<StandKey> = new Set<StandKey>(['parley', 'turn', 'first', 'kill', 'burn']);
/** Carries one out. It can be tried once for each operation, and a man who was sent is busy for a month. */
export function standAct(c: Ctx, a: Answer, opId: number): { ok: boolean; text: string } {
  const hit = a.p === undefined || c.rng.chance(a.p), text = a.run(c, hit), op = c.w.ops.find((x) => x.id === opId);
  const ok = hit && !(a.key === 'kill' && op && !op.done);   // the shot was good, and the man got up again
  if (op && !op.done && (a.key === 'street' || (!ok && LOUD.has(a.key)))) (op.stand ??= {}).noticed = true;
  if (a.by && a.by.id !== c.w.player.charId) a.by.tiedUntil = c.w.day + 30;
  return { ok, text };
}
