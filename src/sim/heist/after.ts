// What a night comes to. Who got home and who was carried, what was in the car when it stopped, whose envelope is thin, and what
// happens afterwards to everybody who was there: the men, the watchman who saw a face, the capo who reads the papers. The night
// keeps to its own dice; this is where it touches the city.
import { finishScore, hooks, jobNoun, oddsOf, type Played } from '../jobs';
import { jobDeathLine } from '../deaths';
import { Cap, his, nm } from '../text';
import type { Job, Person, World } from '../types';
import { closeKin, has, isAlive, P, remember, skill, type Ctx } from '../world';
import { law, wayOf, yearNow } from './build';
import { openRoad } from './road';
import { MID } from './env';
import { Rng, seedRng } from '../rng';
import type { After, Count, Env4, Man, Night, Score, ScoreEnd } from './types';

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const num = (n: number) => NUM[n] ?? String(n);

// ---------------------------------------------------------------- the clock, in words

const HOURS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const PAST: Record<number, string> = { 5: 'five past', 10: 'ten past', 15: 'a quarter past', 20: 'twenty past', 25: 'twenty-five past', 30: 'half past', 35: 'twenty-five to', 40: 'twenty to', 45: 'a quarter to', 50: 'ten to', 55: 'five to' };
/** 'ten past one in the morning'. */
export function clockWords(sec: number): string {
  const m5 = Math.round(sec / 300) * 5, day = ((m5 % 1440) + 1440) % 1440, h = Math.floor(day / 60), m = day % 60;
  if (h === 12 && m === 0) return 'noon';
  if (h === 0 && m === 0) return 'midnight';
  const part = h < 12 ? 'in the morning' : h < 18 ? 'in the afternoon' : h < 21 ? 'in the evening' : 'at night';
  const hour = HOURS[(m > 30 ? h + 1 : h) % 12];
  return `${m ? `${PAST[m]} ${hour}` : `${hour} o'clock`} ${part}`;
}
/** '1:12', the way the clock on the screen has it. */
export const clockFace = (sec: number): string => { const t = Math.floor(sec / 60), h = ((Math.floor(t / 60) % 24) + 24) % 24, m = t % 60; return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };

// ---------------------------------------------------------------- from the kerb to the lock-up

/** The car has gone. If there is somebody behind it, there is a road to drive. */
export function afterNight(w: World, job: Job, s: Score) {
  const n = s.night!;
  if (!n.over || s.road || s.count || s.end) return;
  if (n.tail) {
    const home = n.men.filter((m) => m.end === 'home');
    const best = (r: 'wheelman' | 'gun', xs: Man[]) => [...xs].sort((a, b) => (b.lv[r] ?? 0) * 4 + b.sk.nerve * 0.3 - (a.lv[r] ?? 0) * 4 - a.sk.nerve * 0.3)[0] as Man | undefined;
    const driver = home.find((m) => m.post === 'wheel' && m.hurt < 2) ?? best('wheelman', home.filter((m) => m.hurt < 2)) ?? home[0];
    const gun = best('gun', home.filter((m) => m !== driver && m.hurt < 2));
    const h = ((n.at + n.t) / 3600) % 24, o = job.outfit !== null ? w.outfits[job.outfit] : undefined;
    const own = !!o?.turf.includes(job.hood) || w.people[w.player.charId]?.hood === job.hood;
    s.road = openRoad({ seed: seedRng((s.seed ^ 0x3c6ef372) + n.t), tail: n.tail, year: yearNow(w), driver, gun, fast: n.car.fast, route: !!s.have.route, dark: h < 6 || h >= 19, own });
  }
}
/** The chase is over: what is left in the car, and who is left to count it. */
export function afterRoad(s: Score) {
  const r = s.road, n = s.night!;
  if (!r?.over || r.had.told) return;
  r.had.told = 1;
  const rng = new Rng(r.rng);
  const inCar = n.men.filter((m) => m.end === 'home');
  if (r.thrown) n.car.v = Math.round(n.car.v * Math.max(0.4, 1 - r.thrown * 0.14));
  for (let k = 0; k < (r.had.hurt ?? 0); k++) { const m = inCar.length ? rng.pick(inCar) : undefined; if (m) m.hurt = Math.min(2, m.hurt + 1) as Man['hurt']; }
  if (r.over === 'caught') { for (const m of inCar) m.end = 'caught'; n.car.v = 0; }
  if (r.over === 'wreck') {
    // four doors open at once. What a man can run with is one bag
    let away = 0;
    for (const m of inCar) if (rng.chance(m.hurt >= 2 ? 0.85 : 0.34 - (m.sk.cunning - MID) * 0.02)) m.end = 'caught'; else { m.end = 'foot'; away++; }
    const share = Math.min(1, (away * 9) / Math.max(9, n.car.load));
    n.car.v = Math.round(n.car.v * share);
  }
  n.tally.shots += r.had.shots ?? 0;
}

// ---------------------------------------------------------------- the money on the table

export const at = (s: Score, end: Man['end']) => s.night!.men.filter((m) => m.end === end);
/** What came home: what was in the car, and what the men who walked had under their coats. */
export function takeOf(s: Score): number {
  const n = s.night!;
  const up = n.men.some((m) => m.end === 'home' || m.end === 'foot');
  if (!up) return 0;
  const car = at(s, 'home').length || s.road?.over === 'wreck' ? n.car.v : 0;
  return Math.max(0, Math.round(car + at(s, 'foot').reduce((q, m) => q + m.v, 0)));
}
/** Nobody was sent for, nobody was hurt and nobody was kept. */
export const quietOf = (s: Score): boolean => { const n = s.night!; return n.law.called === undefined && !n.tally.shots && !n.tally.dead && !n.tally.hurt && !n.men.some((m) => m.end === 'caught' || m.end === 'dead'); };
export const youIn = (s: Score) => s.night!.men.find((m) => m.you);
/** Is there anything to share out, and is the player there to do it? */
export function countNow(s: Score): Count | undefined {
  const take = takeOf(s), y = youIn(s);
  if (take <= 0 || !y || y.end === 'dead' || y.end === 'caught') return undefined;
  return { take, env: Object.fromEntries(s.night!.men.filter((m) => !m.you).map((m) => [m.id, 0])) as Count['env'], up: 'true' };
}
/** Who hears the figure, if it is anybody but the player. */
export function hears(w: World, job: Job): Person | undefined {
  const pl = w.people[w.player.charId], o = job.outfit !== null ? w.outfits[job.outfit] : undefined;
  if (!o || !pl || o.boss === pl.id) return undefined;
  const capo = P(w, pl.capo), boss = P(w, o.boss);
  return capo && isAlive(capo) && capo.id !== pl.id ? capo : boss && isAlive(boss) ? boss : undefined;
}
const WEIGHT: Record<Env4, number> = { [-2]: 0, [-1]: 0.5, 0: 1, 1: 1.5 };

/** What each man will have in his hand, by the split as it stands: the screen shows it before anything is handed over. */
export function sharesOf(w: World, job: Job, s: Score, k: Count): { house: number; capo: number; men: Record<number, number> } {
  const pl = w.people[job.leader], o = job.outfit !== null ? w.outfits[job.outfit] : undefined;
  const told = k.up === 'short' ? Math.round(k.take * 0.6) : k.take;
  let rest = k.take, house = 0, toCapo = 0;
  if (o && pl.id !== o.boss) { house = Math.round(told * o.kickup); rest -= house; const c = P(w, pl.capo); if (c && isAlive(c) && c.id !== pl.id && (job.source === 'capo' || rest > 2000)) { toCapo = Math.round(rest * 0.1); rest -= toCapo; } }
  else if (o) { house = Math.round(k.take * 0.5); rest -= house; }
  const cut = s.plan?.cut ?? 'even';
  const wt = (m: Man) => (m.you ? 1 : cut === 'big' ? 1.5 : cut === 'small' ? 0.5 : 1) * (m.you ? 1 : WEIGHT[k.env[m.id] ?? 0]);
  const tot = s.night!.men.reduce((q, m) => q + wt(m), 0) || 1;
  return { house, capo: toCapo, men: Object.fromEntries(s.night!.men.map((m) => [m.id, Math.round((rest * wt(m)) / tot)])) };
}

/** What would be the player's own out of so much, by the split as it was agreed: for the file, before there is anything to share. */
export function yourEnd(w: World, job: Job, crew: number, cut: Job['cut'], take: number): number {
  const pl = w.people[job.leader], o = job.outfit !== null ? w.outfits[job.outfit] : undefined, capo = P(w, pl.capo);
  let rest = take * (o ? (pl.id === o.boss ? 0.5 : 1 - o.kickup) : 1);
  if (o && pl.id !== o.boss && capo && isAlive(capo) && (job.source === 'capo' || rest > 2000)) rest *= 0.9;
  return Math.round(rest / (1 + crew * (cut === 'big' ? 1.5 : cut === 'small' ? 0.5 : 1)));
}

// ---------------------------------------------------------------- what each of them did

const dead = (n: Night) => n.folk.filter((f) => f.st === 'dead' && f.k !== 'dog');
/** A line for the table about one man's night. It goes after his name, so it starts with what he did. */
export function manLine(s: Score, m: Man): string {
  const n = s.night!, d = m.did;
  const He = m.you ? 'You' : m.sex === 'f' ? 'She' : 'He', his1 = m.you ? 'your' : m.sex === 'f' ? 'her' : 'his';
  const carrier = n.men.find((o) => o.did.carrier && o !== m), carried = n.men.find((o) => o.did.carried && o !== m);
  if (m.end === 'dead') return 'Did not come home.';
  if (m.end === 'caught') return d.left ? 'Was left on the floor, and found there.' : s.road?.over === 'caught' || s.road?.over === 'wreck' ? 'Taken in the street, beside the car.' : m.st === 'left' ? 'Was still inside when the car went.' : 'Taken there, with both hands up.';
  const did: string[] = [];
  if (d.carried) did.push(`Was hit, and went down the stairs on ${carrier ? (carrier.you ? 'your' : `${carrier.n}'s`) : 'somebody\'s'} back.`);
  if (d.carrier) did.push(`Went back, and carried ${carried ? (carried.you ? 'you' : carried.n) : 'a man'} out.`);
  if (d.killed) { const f = dead(n).find((q) => q.by === m.id); did.push(`Killed ${f ? f.n : 'a man'}. Nobody has brought it up.`); }
  if (d.cop) did.push('Stood in front of a policeman, and did not blink first.');
  if (d.box) did.push(d.box > 1 ? 'Opened both of them.' : 'Opened the safe.');
  if (d.case) did.push(n.mode === 'guise' ? 'Had the case open with the owner two feet away.' : 'Broke the glass, and brought some of it home in the bag.');
  if (d.truck) did.push('Got the back of it open.');
  if (d.boxes) did.push('Went along the boxes with a bar.');
  if (d.switch) did.push('Changed one case for the other, in the open street.');
  if (d.grab) did.push('Had it out of a man\'s hand in the middle of the day.');
  if (d.wire) did.push('Found the right wire, and cut it.');
  if (d.over_the_wall) did.push('Went over a wall, and was not seen again until breakfast.');
  if (d.lamp) did.push('Stood on the track with a red lamp until it stopped.');
  if (d.gun) did.push('Showed them the gun, and did not need it.');
  if ((d.talk ?? 0) >= 2) did.push('Did most of the talking.');
  if (d.kind) did.push(m.sex === 'f' && !m.you ? 'Was gentle with somebody who will remember it.' : 'Was decent to somebody who will remember it.');
  if (d.cruel) did.push('Was rougher than it needed.');
  const coat = n.mode === 'guise';
  if (coat && d.bag) did.push(d.bag >= 4 ? `Came out with a good deal more in ${his1} coat than ${m.you ? 'you' : m.sex === 'f' ? 'she' : 'he'} went in with.` : `Had something in ${his1} coat as well.`);
  else if ((d.bag ?? 0) >= 4) did.push(`Filled ${num(d.bag)} bags and carried them.`);
  else if (d.bag) did.push(d.bag > 1 ? `Filled ${num(d.bag)} bags.` : 'Filled a bag.');
  if (d.talk === 1) did.push('Talked one of them round.');
  if (d.tie) did.push('Tied knots that held.');
  if ((d.door ?? 0) > 1) did.push(`Opened ${num(d.door)} doors.`); else if (d.door) did.push('Opened a door.');
  if (d.pay) did.push(`Paid a man out of ${his1} own pocket.`);
  if (!did.length) did.push(m.post === 'wheel' ? 'Sat at the kerb with the engine turning over.' : m.post === 'watch' ? 'Stood lookout, and there was not much to look at.' : m.end === 'foot' ? 'Walked home.' : m.post === 'mind' ? 'Kept the room quiet.' : `Stood where ${m.you ? 'you were' : m.sex === 'f' ? 'she was' : 'he was'} told to.`);
  let out = did.slice(0, 2).join(' ');
  if (m.hurt === 1 && !d.sore) out += ` ${He} ${m.you ? 'have' : 'has'} a hole in ${his1} arm.`;
  else if (m.calm < 22 && !m.you) out += ` ${He} ${'has'} not stopped shaking.`;
  else if (m.end === 'foot' && did.length < 2 && !d.over_the_wall && !/home/.test(out)) out += ` Came home on foot.`;
  return out;
}

// ---------------------------------------------------------------- the story of it

const STORY: Record<string, string> = {
  'loft.roof': '{all} went down through the skylight at {at}, on a rope, into a room full of other people\'s coats.',
  'loft.watchman': 'The watchman had his envelope and was asleep by midnight. {all} went up the back stairs at {at}.',
  'loft.alarm': '{all} stood in the alley until the wire had been dealt with, and went up at {at}.',
  'jeweller.smash': 'A brick went through the window on {street} at {at}, and {all} went in after it.',
  'jeweller.closing': '{all} were the last customers of the day on {street}. The blinds came down at {at}.',
  'jeweller.appraisal': '{all} sat down in front of the good stones at {at}, in good suits, with a wedding to talk about.',
  'jeweller.dresser': 'The window dresser had left the alley door on the latch. {all} were among the glass cases by {at}.',
  'bank.noon': '{all} walked into the bank on {street} at {at}, with the lunch crowd.',
  'bank.wall': 'It took three nights to dig. {all} came through the wall into the bank at {at}.',
  'bank.manager': '{all} met the manager at the side door of the bank at {at}. He had not slept either.',
  'bank.window': '{all} drove up to the window of the bank at {at}, and sent in a very polite note.',
  'payroll.sidewalk': '{all} were standing about on {street} at {at}, when the payroll came along it on foot.',
  'payroll.office': '{all} walked into the paymaster\'s office at {at}, while they were filling the envelopes.',
  'payroll.box': '{all} shut the payroll car in between two others on {street} at {at}.',
  'payroll.turkey': '{all} delivered the turkeys at {at}, in white coats.',
  'armored.depot': 'The side door of the depot was on the latch, as promised. {all} went in at {at}.',
  'armored.road': '{all} had a dump truck across {street} at {at}, and the armoured car came round the bend and found it.',
  'airfield.clerk': '{all} went in at the freight shed at {at}, with a key that had been copied in soap.',
  'airfield.uniforms': '{all} walked into the freight shed at {at}, in coveralls, with a clipboard.',
  'bonds.snatch': '{all} were on {street} at {at}, when the messenger came by with the satchel.',
  'bonds.clerk': 'The clerk had said which bag and which day. {all} were on {street} at {at}.',
  'bonds.pledge': '{all} met the messenger on {street} at {at}, by accident, and the paper was at a bank in another state before anybody counted it.',
  'rail.signal': 'The red light stopped the mail at {at}. {all} came up the bank with a sledge.',
  'rail.clerk': '{all} were beside the line at {at} when the mail stood, and the third car was not locked.',
  'rail.siding': '{all} cut the car loose at {at}, and let it roll into the siding by itself.',
  'track.after': '{all} went up to the cash room at {at}, in the caps and jackets of the armoured company.',
  'track.teller': 'The teller had gone home sick and left the bolt back. {all} went in at {at}, after the last race.',
  'track.road': '{all} waited on the service road behind the stables, and at {at} the deposit came along it in an ordinary car.',
  'gallery.cleaners': '{all} went in with the cleaning women at {at}, and carried a bucket.',
  'gallery.copy': '{all} were over the garden wall at {at}, with a picture in a blanket.',
  'gallery.party': '{all} were at her party by {at}, in evening clothes, and nobody asked who had invited them.',
  'gems.bump': 'The courier went down on the pavement of {street} at {at}, and {all} were very sorry about it.',
  'gems.cab': 'The courier got into a taxi on {street} at {at}. {all} had brought it.',
  'gems.cutter': 'The clerk sent the case home by another street. {all} were on it at {at}.',
};
/** The account of it that is kept: what they did, what went wrong, and what it came to. */
export function storyOfNight(w: World, job: Job, s: Score, take: number): string[] {
  const n = s.night!, r = s.road;
  // whoever sat in the car or stood at the corner did not go up the stairs with the others
  const outside = n.men.filter((m) => /^(Sat at the kerb|Stood lookout)/.test(manLine(s, { ...m, end: 'home' }))), went = outside.length < n.men.length ? n.men.filter((m) => !outside.includes(m)) : n.men;
  const named = (ms: Man[]) => list([...ms.filter((m) => m.you).map(() => 'You'), ...ms.filter((m) => !m.you).map((m) => m.n)]);
  const all = named(went), one = went.length === 1 && !went[0].you;
  const key = `${job.def}.${job.approach}`;
  const out = [(STORY[key] ?? '{all} went in at {at}.').replace('{all}', all).replace('{at}', clockWords(n.at)).replace('{street}', s.street).replace(/^([a-z])/, (x) => x.toUpperCase())];
  if (one) out[0] = out[0].replace(`${all} were`, `${all} was`);
  if (went.length < n.men.length) out.push(`${named(outside)} waited outside.`);
  const you = (m: Man) => (m.you ? 'you' : m.n);
  if (n.had.missed && take <= 0) { out.push('It went by, and nobody moved. You all went home separately.'); return out; }
  // two or three things about it, the ones that will be told
  const said: [number, string][] = [];
  for (const f of dead(n)) if (f.k === 'cop') said.push([12, 'A policeman was killed.']); else said.push([11, `${Cap(f.n)} was killed.`]);
  if (n.folk.some((f) => f.k === 'cop' && f.hit && f.st !== 'dead')) said.push([9, 'A policeman was hurt.']);
  const carried = n.men.find((m) => m.did.carried), carrier = n.men.find((m) => m.did.carrier);
  if (carried && carrier) said.push([10, `${Cap(you(carried))} ${carried.you ? 'were' : 'was'} hit, and ${you(carrier)} went back for ${carried.you ? 'you' : carried.sex === 'f' ? 'her' : 'him'}.`]);
  for (const m of n.men) if (m.did.left && !m.you) said.push([10, `${m.n} was left behind.`]);
  const box = n.men.find((m) => m.did.box);
  if (box) said.push([6, `${Cap(you(box))} had the safe open.`.replace('had the safe open', box.did.box > 1 ? 'opened two safes' : 'opened the safe')]);
  const tied = n.folk.find((f) => f.st === 'tied' && (f.k === 'watch' || f.k === 'guard' || f.k === 'boss'));
  if (tied) said.push([5, `${Cap(tied.n)} was left tied to a chair, with a coat over ${tied.sex === 'f' ? 'her' : 'his'} knees.`]);
  const cop = n.men.find((m) => m.did.cop);
  if (cop && !n.folk.some((f) => f.k === 'cop' && f.hit)) said.push([7, `A patrolman stopped, and ${you(cop)} dealt with him.`]);
  if (n.had.blood) said.push([3, 'There was blood on the glass, and it was ours.']);
  if ((n.had.loads ?? 0) >= 4) said.push([2, `It took ${num(n.had.loads)} trips to bring it down.`]);
  out.push(...said.sort((a, b) => b[0] - a[0]).slice(0, 2).map((x) => x[1]));
  // the police
  if (r?.over === 'wreck') out.push(r.had.foot ? 'They came after you. You left the car in the road with its doors open and most of it still on the seat.' : 'They came after you, and it ended in the side of a police car. Most of it is still on the back seat.');
  else if (r?.over === 'caught') out.push('They came after you, and they stopped the car.');
  else if (r?.over === 'away') out.push(r.had.by === 1 ? 'They came after you as far as the lock-up, and went by.' : r.had.by === 2 ? 'They came after you as far as the bridge.' : r.had.by === 3 ? 'They came after you, and the street shut behind you.' : 'They came after you, and lost you.');
  else if (n.law.here !== undefined) out.push('The police were in the street before you were out of it.');
  else if (n.law.called !== undefined) out.push('Somebody sent for the police, and they found an open door and a cold stove.');
  else if (take > 0) out.push(wayOf(job, job.approach).mode === 'open' ? 'Nobody was hurt.' : 'Nobody sent for anybody.');
  const mins = Math.max(1, Math.round(n.t / 60));
  if (take > 0) out.push(`You were ${mins > 1 ? `${mins} minutes` : 'a minute'} about it. ${usd(take)} came off it.`);
  else out.push('Nothing came off it.');
  return out;
}

// ---------------------------------------------------------------- the paper

const PLACE_SAY: Record<string, string> = { loft: 'a fur loft on {street}', shop: 'a jeweller\'s on {street}', bank: 'the bank on {street}', plant: 'the works on {street}', depot: 'the armoured car depot on {street}', freight: 'the freight shed at the airfield', rail: 'the night mail', track: 'the racetrack', house: 'a house on {street}', street: '{street}' };
/** The same, for a killing record or a man's memory of it. */
const WHERE: Record<string, string> = { loft: 'at the fur loft on {street}', shop: 'at the jeweller\'s on {street}', bank: 'at the bank on {street}', plant: 'at the works on {street}', depot: 'at the armoured car depot on {street}', freight: 'in the freight shed at the airfield', rail: 'on the line, beside the night mail', track: 'at the racetrack', house: 'at the big house on {street}', street: 'on {street}' };
export function paper(w: World, job: Job, s: Score, take: number): { head: string; text: string } {
  const n = s.night!, way = wayOf(job, job.approach), h = w.hoods[job.hood]?.name ?? 'the city';
  const place = PLACE_SAY[way.t].replace('{street}', s.street);
  const men = n.men.length, loud = n.mode === 'open' || n.tally.shots > 0;
  const died = dead(n).filter((f) => f.k !== 'cop'), taken = at(s, 'caught').length, own = at(s, 'dead').length;
  const loss = take > 0 ? take : 0;
  const parts: string[] = [];
  const masked = s.have.masks ? ' with stockings over their faces' : '';
  if (way.t === 'street') parts.push(`${Cap(num(men))} ${men > 1 ? 'men' : 'man'}${masked} took ${jobNoun(job.def)} on ${s.street} ${way.mode === 'guise' && !loud ? 'without anybody noticing, the man who was carrying it included' : 'in front of a street full of people'}.`);
  else if (loud) parts.push(`${Cap(num(men))} ${men > 1 ? 'men' : 'man'}${masked} held up ${place} at ${clockWords(n.at)}.`);
  else if (way.mode === 'guise') parts.push(`${Cap(place)} was robbed by ${men > 1 ? 'people' : 'somebody'} nobody can describe, because ${men > 1 ? 'they were all so polite' : 'he was so polite'}.`);
  else parts.push(`Staff at ${place} came to work and found it had been worked in already.`.replace('Staff at the night mail', 'The crew of the night mail').replace(/Staff at a house on ([^ ].*?) came to work/, 'The household of a house on $1 came down in the morning').replace('and found it had been worked in already', way.t === 'house' ? 'and found something missing' : 'and found that somebody had been at work before them'));
  if (loss) parts.push(`The loss is put at ${usd(loss)}.`); else parts.push('Nothing is missing, by the police account.');
  if (died.length) parts.push(`${died.length > 1 ? `${Cap(num(died.length))} people are dead` : `${Cap(died[0].name ?? died[0].n)} is dead`}.`);
  if (own) parts.push(own > 1 ? `${Cap(num(own))} of the robbers were killed.` : 'One of the robbers was killed.');
  parts.push(taken ? `${Cap(num(taken))} ${taken > 1 ? 'men are' : 'man is'} in custody.` : 'There have been no arrests. The detective bureau says it has leads.');
  const k = job.def, lost = loss > 0;
  const head = died.length ? `Killing at ${way.t === 'street' ? s.street : h}` : !lost && taken ? `Robbery foiled in ${h}` : !lost ? `Break-in at ${h}` : k === 'gallery' ? 'Painting gone from the wall' : k === 'rail' ? 'Night mail robbed' : k === 'track' ? 'Racetrack robbed' : k === 'gems' ? 'Courier\'s case is full of lead' : k === 'loft' ? 'Fur loft emptied' : k === 'bonds' ? 'Bonds stolen' : k === 'airfield' ? 'Cargo theft at the airfield' : k === 'armored' ? 'Armoured car taken' : k === 'bank' ? `Bank robbed in ${h}` : k === 'jeweller' ? `Jewel robbery in ${h}` : `Payroll taken in ${h}`;
  return { head, text: parts.join(' ') };
}

// ---------------------------------------------------------------- the settling up

/** Somebody of the city the stranger could have been, when he was nobody in particular. */
export const strangers: { pick?: (c: Ctx, hood: number) => Person | undefined } = {};

/** Everything a night does to the people of the city, once the money has been divided. `count` is missing when there was nobody or nothing to count. */
export function settle(c: Ctx, job: Job, count: Count | undefined): string {
  const { w, rng } = c;
  const s = job.score!, n = s.night!;
  const pl = w.people[job.leader], take = takeOf(s), quiet = quietOf(s);
  const caught = at(s, 'caught').map((m) => m.id);
  const result: Played['result'] = take > 0 ? (quiet ? 'clean' : 'messy') : caught.length ? 'busted' : 'failed';
  const env = count?.env ?? {};
  const base = oddsOf(w, job, job.approach, job.crew, job.cut).heat;
  const heat = base * (quiet ? 0.55 : 1.05) * (n.law.called !== undefined ? 1.2 : 1) + Math.min(10, n.tally.shots * 2.5) + Math.min(6, n.tally.faces * 1.5) + (n.had.missed && take <= 0 ? -base * 0.5 : 0);
  const spent = Math.round(n.spent ?? 0);
  if (spent > 0) { const k = Math.min(spent, Math.max(0, Math.round(pl.wealth))); pl.wealth -= k; (w.ledger ??= []).push({ day: w.day, line: 'handed over on the night', amount: -k }); }
  const lines = storyOfNight(w, job, s, take);
  const shares = count ? sharesOf(w, job, s, count) : undefined;
  s.end = endOf(w, job, s, take, quiet, shares?.men);
  const text = finishScore(c, job, {
    result, take, heat: Math.max(1, heat), caught, lines, print: paper(w, job, s, take), told: count?.up === 'short' ? Math.round(take * 0.6) : take,
    env: Object.fromEntries(n.men.map((m) => [m.id, m.you ? 1 : WEIGHT[env[m.id] ?? 0]])),
    then: () => consequences(c, job, s, count, take),
  });
  void rng;
  // nothing of the night is kept but what happened
  s.place = undefined; s.night = undefined; s.road = undefined; s.count = undefined;
  return text;
}
function endOf(w: World, job: Job, s: Score, take: number, quiet: boolean, got?: Record<number, number>): ScoreEnd {
  const n = s.night!;
  return {
    day: w.day, take, worth: s.worth, approach: job.approach ?? '', mode: n.mode, mins: Math.max(1, Math.round(n.t / 60)), ...(quiet ? { quiet: 1 as const } : {}), shots: n.tally.shots, dead: n.tally.dead,
    men: n.men.map((m) => ({ id: m.id, n: m.you ? 'You' : m.n, end: m.end ?? 'home', hurt: m.hurt, line: manLine(s, m), got: (got?.[m.id] ?? 0) + (m.pocket ?? 0) })),
  };
}

function consequences(c: Ctx, job: Job, s: Score, count: Count | undefined, take: number): string[] {
  const { w, rng } = c;
  const n = s.night!, pl = w.people[job.leader], out: string[] = [];
  const where = WHERE[wayOf(job, job.approach).t].replace('{street}', s.street), after: After[] = [];
  const you = n.men.find((m) => m.you);
  const person = (m: Man) => w.people[m.id];
  const doctor = !!s.have.doctor;

  // the strangers first: they did not ask to be there
  for (const f of n.folk) {
    const by = w.people[f.by ?? n.men.find((m) => m.did[f.st === 'dead' ? 'killed' : 'hurt'])?.id ?? pl.id] ?? pl;
    if (f.k === 'cop') { if (f.hit) law.hurt(c, { hood: job.hood, outfit: job.outfit, by, cop: P(w, f.pid), dead: f.st === 'dead', place: where, seen: n.tally.faces > 0 || at(s, 'caught').length > 0 }); continue; }
    if (f.k === 'dog' || f.k === 'car') continue;
    const real = P(w, f.pid);
    if (f.st === 'dead') { const v = real && isAlive(real) ? real : strangers.pick?.(c, job.hood); if (v) { hooks.murder?.(c, by, v, { place: where }); hooks.outrage?.(w, 8, job.outfit); } continue; }
    if (!real || !isAlive(real)) continue;
    if (f.hit) { hooks.beating?.(c, by, real, where); continue; }
    // a man who never saw a face has nobody to hold it against
    if (!f.face) continue;
    if (f.st === 'tied' || f.st === 'held') remember(w, real.id, pl.id, { kind: 'dread', act: 'tied_to_chair', w: 14, place: where });
    if (take > 0 && f.k === 'boss') remember(w, real.id, pl.id, { kind: 'slight', act: 'robbed_the_place', w: 10, place: where });
    if (n.tally.kind > 0 && f.st !== 'tied') remember(w, real.id, pl.id, { kind: 'debt', act: 'decent_on_a_job', w: 8, place: where });
  }

  // the men: what they saw each other do
  for (const m of n.men) {
    const x = person(m);
    if (!x) continue;
    if (m.pocket) x.wealth += m.pocket;
    if (m.you) continue;
    if (m.did.left || (m.st === 'left' && you?.end === 'home')) remember(w, x.id, pl.id, { kind: 'wound', act: 'left_behind', w: m.end === 'caught' ? 18 : 8, place: where });
    if (m.did.carried) { const o = n.men.find((q) => q.did.carrier && q !== m); if (o) remember(w, x.id, o.id, { kind: 'debt', act: 'carried_out', w: 26, place: where }); if (o && !o.you) remember(w, pl.id, o.id, { kind: 'esteem', act: 'went_back_for_him', w: 12, victim: x.id, place: where }); }
    if (you?.did.carried && m.did.carrier) remember(w, pl.id, x.id, { kind: 'debt', act: 'carried_out', w: 26, place: where });
    if (m.did.shamed) remember(w, x.id, pl.id, { kind: 'slight', act: 'shouted_at_on_job', w: 8, place: where });
    if (m.did.steadied) remember(w, x.id, pl.id, { kind: 'bond', act: 'steadied_on_job', w: 9, place: where });
    if (m.did.let_steal) remember(w, x.id, pl.id, { kind: 'bond', act: 'saw_and_said_nothing', w: 5, place: where });
    else if (m.pocket && n.had.pocket) remember(w, pl.id, x.id, { kind: 'slight', act: 'pocketed_on_job', w: 9, place: where });
    if ((m.did.cop || m.did.box || m.did.over_the_wall) && m.calm >= 45 && n.law.called !== undefined) remember(w, pl.id, x.id, { kind: 'esteem', act: 'held_his_nerve', w: 8, place: where });
    if (m.calm < 14 && m.end !== 'dead') remember(w, pl.id, x.id, { kind: 'slight', act: 'lost_his_head', w: 4, place: where });
  }

  // the envelopes
  if (count) for (const m of n.men) {
    if (m.you) continue;
    const x = person(m), k = count.env[m.id] ?? 0;
    if (!x) continue;
    if (m.end === 'dead') {
      const kin = closeKin(w, x).filter(isAlive).sort((a, b) => (b.id === x.spouse ? 1 : 0) - (a.id === x.spouse ? 1 : 0))[0];
      if (kin) { if (k >= 0) remember(w, kin.id, pl.id, { kind: 'debt', act: 'brought_his_end', w: k > 0 ? 24 : 18, victim: x.id }); else remember(w, kin.id, pl.id, { kind: k < -1 ? 'wound' : 'slight', act: 'kept_his_end', w: k < -1 ? 18 : 9, victim: x.id }); }
      for (const o of n.men) if (!o.you && o !== m && (o.end === 'home' || o.end === 'foot') && k !== 0) remember(w, o.id, pl.id, k > 0 ? { kind: 'esteem', act: 'brought_his_end', w: 6, victim: x.id } : { kind: 'slight', act: 'kept_his_end', w: k < -1 ? 9 : 5, victim: x.id });
      if (kin && k >= 0) out.push(`${m.n}'s end went to ${kin.id === x.spouse ? his(x) + ' ' + (x.sex === 'f' ? 'husband' : 'wife') : nm(kin)}, in the kitchen, and nobody sat down.`);
      continue;
    }
    if (m.end === 'caught') { if (k >= 0) remember(w, x.id, pl.id, { kind: 'debt', act: 'kept_my_end', w: k > 0 ? 20 : 14 }); else remember(w, x.id, pl.id, { kind: k < -1 ? 'wound' : 'slight', act: 'spent_my_end', w: k < -1 ? 18 : 9 }); continue; }
    if (k > 0) remember(w, x.id, pl.id, { kind: 'bond', act: 'fat_share', w: 10 });
    else if (k < 0) remember(w, x.id, pl.id, { kind: 'slight', act: 'short_end', w: has(x, 'greedy') || has(x, 'proud') ? 15 : 10 });
  }

  // the wounds, and then the dead
  for (const m of n.men) {
    const x = person(m);
    if (!x || !isAlive(x) || m.end === 'dead') continue;
    const worse = m.hurt - (m.did.sore ? 1 : 0);
    if (worse <= 0) continue;
    x.health -= Math.round((worse > 1 ? rng.int(26, 48) : rng.int(9, 22)) * (doctor ? 0.55 : 1));
    if (x.health <= 0) { if (doctor) x.health = rng.int(3, 9); else { hooks.die?.(c, x, 'killed on a job', { place: where, scene: 'job', job: job.def }); out.push(m.you ? 'You did not get as far as the hospital.' : `${m.n} died in the back of the car, on the way to somebody who might have helped.`); continue; } }
    if (doctor && worse > 1) out.push(`The vet took ${worse > 1 ? 'two bullets' : 'a bullet'} out of ${m.you ? 'you' : m.n} on a table meant for dogs.`);
  }
  for (const m of n.men) if (m.end === 'dead') { const x = person(m); if (x && isAlive(x)) { hooks.die?.(c, x, 'killed on a job', { place: where, scene: 'job', job: job.def }); out.push(jobDeathLine(rng, w, x, !!m.you, where)); } }
  const names = at(s, 'caught').map((m) => (m.you ? 'you' : m.n));
  if (names.length) out.push(`${Cap(list(names))} went to Halloran in the back of a van.`);

  // and what is still to come of it
  const seenBy = n.folk.find((f) => f.face && f.pid !== undefined && f.st !== 'dead' && f.st !== 'bought' && isAlive(P(w, f.pid)));
  const named = n.men.find((m) => m.id === n.had.named);
  if (isAlive(pl)) {
    const capo = hears(w, job);
    if (count?.up === 'short' && capo) {
      const thin = n.men.filter((m) => !m.you && (count.env[m.id] ?? 0) < 0 && (m.end === 'home' || m.end === 'foot')).length;
      if (rng.chance(Math.min(0.85, 0.22 + thin * 0.16 + (take > 12000 ? 0.12 : 0) - (skill(pl, 'cunning') - MID) * 0.02))) { const who = n.men.filter((m) => !m.you && (m.end === 'home' || m.end === 'foot')).sort((a, b) => (count.env[a.id] ?? 0) - (count.env[b.id] ?? 0))[0]; after.push({ k: 'score_short', day: w.day + rng.int(6, 18), n: take, ...(who && thin ? { who: who.id } : {}) }); }
    }
    if (seenBy && (named || rng.chance(0.3 + Math.min(0.3, n.tally.faces * 0.08)))) after.push({ k: 'score_face', day: w.day + rng.int(8, 24), who: seenBy.pid });
    if (n.had.letters) after.push({ k: 'score_letters', day: w.day + rng.int(5, 15) });
    const spender = n.men.filter((m) => !m.you && (m.end === 'home' || m.end === 'foot')).map((m) => person(m)).find((x) => x && isAlive(x) && ['spendthrift', 'gambler', 'drinker', 'proud', 'hotblooded'].some((t) => has(x, t)));
    if (take > 0 && spender && after.length < 2 && rng.chance((count?.env[spender.id] ?? 0) > 0 ? 0.7 : 0.42)) after.push({ k: 'score_loud', day: w.day + rng.int(7, 22), who: spender.id, n: s.end?.men.find((q) => q.id === spender.id)?.got ?? 0 });
    if (take > 0 && after.length < 2 && ['jeweller', 'loft', 'bonds', 'gallery', 'gems'].includes(job.def) && rng.chance(0.45)) after.push({ k: 'score_back', day: w.day + rng.int(10, 30), n: Math.round((take * (0.08 + rng.next() * 0.06)) / 10) * 10 });
  }
  if (after.length) s.after = after;
  return out;
}
export const lootWord = (n: number) => usd(n);
