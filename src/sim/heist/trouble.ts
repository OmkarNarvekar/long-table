// When the clock stops. A Trouble is a thing that has gone wrong (or might), what the player can say about it, and what comes
// of each. The odds on an option are the odds: what is printed beside it is what is rolled. The trouble that can happen in any
// building is here; what belongs to one place, or one way in, is in trouble2.ts and trouble3.ts.
import type { Folk, Man, Stop } from './types';
import { best, chance, clamp, crewIn, dist, doorOf, fixOf, inside, knows, lead, lookout, roomOf, spot, trait, trouble as canShout, type Env } from './env';
import { beside, bolt, callLaw, did, doorNow, drop, fixNow, halt, hit, hold, hurtFolk, later, leave, loud, nearestTo, openDoor, phones, seenBy, send, sendFolk, shake, shot, steady, stir, tie, trip } from './deeds';
import { bindReady, drive, HOW_LABEL, mins, setTo, takeOdds, ways } from './night';
import { armful, fmt, fresh, pickLine, say, spend } from './lines';
import { Rng } from '../rng';

export interface TOpt {
  key: string;
  /** What the player says. */
  label: string;
  hint?: string;
  /** The odds, when there is something to roll. */
  p?: number;
  /** How long it will take him, in seconds. */
  secs?: number;
  /** Who does it. */
  who?: Man;
  cost?: number;
  /** Why it cannot be done. It is shown all the same, struck through. */
  off?: string;
  run: (ok: boolean) => string | void;
}
export interface Trouble {
  title: string | ((e: Env) => string);
  text: (e: Env, st: Stop) => string;
  /** For trouble that waits its turn: does it still make sense, and who is it about? Nothing, if it does not. */
  cast?: (e: Env) => Partial<Stop> | undefined;
  opts: (e: Env, st: Stop) => TOpt[];
}
export const T: Record<string, Trouble> = {};
export const add = (more: Record<string, Trouble>) => { for (const k in more) T[k] = more[k]; };

// ---------------------------------------------------------------- hands

const M = (e: Env): Man => e.m ?? lead(e);
export const F = (e: Env): Folk => e.f!;
/** The best man on his feet for a thing, wherever he is; the one it happened to, if he is as good. */
export const top = (e: Env, role?: Parameters<typeof best>[1], sk?: Parameters<typeof best>[2], from?: Man[]): Man => best(e, role, sk, from ?? inside(e)) ?? lead(e);
export const near = (e: Env, f: Folk): Man => nearestTo(e, f, crewIn(e, f.r)) ?? nearestTo(e, f) ?? lead(e);
/** Money for a stranger, in the money of the year. */
export const cash = (e: Env, d: number) => { const y = e.year; const k = 1 + Math.max(0, y - 1945) / 60; const v = d * k; return v < 40 ? Math.max(1, Math.round(v / 5) * 5) : Math.round(v / 10) * 10; };
export const pay = (e: Env, d: number) => { e.n.spent = (e.n.spent ?? 0) + d; };
const usd = (n: number) => `$${n.toLocaleString('en-US')}`;
const thing = (e: Env, id?: string) => (id ? fixOf(e, id)?.say ?? doorOf(e, id)?.say ?? 'it' : 'it');
/** He is out of the way, quietly. */
const quietly = (e: Env, m: Man, f: Folk, secs = 25) => { tie(e, f); m.stuck = secs; did(m, 'tie'); if (e.n.mode === 'quiet') stir(e, 4, f.r); };
/** It has gone wrong with the watchman, and he is on his way to tell somebody. */
const breaks = (e: Env, f: Folk) => { seenBy(e, f); stir(e, 26, f.r); bolt(e, f); };
/** Everybody in the room stands still for as long as it takes. */
const freeze = (e: Env) => { e.n.hush = 1; };
/** The ones who are looking at him now. */
const showGun = (e: Env, f: Folk, m: Man): TOpt => ({
  key: 'gun', label: f.sex === 'f' ? '"Not a sound, sister. Sit down."' : '"Not a sound. Sit down where you are."', hint: 'The gun comes out. After that it is a different sort of job, if anybody hears.', who: m, p: chance(e, m, 0.74, 'gun', 'nerve'),
  run: (ok) => {
    did(m, 'gun'); seenBy(e, f);
    if (ok) { quietly(e, m, f, 30); return '{F} looks at the gun for a while, and sits. {Fhe} has a photograph on the desk and {fhe} looks at that instead.'; }
    if (f.armed && e.rng.chance(0.45)) { shot(e, f.r); if (e.rng.chance(0.45)) hit(e, m); breaks(e, f); return '{F} has one too. It goes off before anybody has decided anything.'; }
    breaks(e, f);
    return '{F} throws the lamp and runs.';
  },
});
const muscle = (e: Env, f: Folk, m: Man, plus = 0, label = 'Take him, before he turns round.'): TOpt => ({
  key: 'take', label: f.sex === 'f' ? label.replace(/\bhim\b/g, 'her').replace(/\bhe\b/g, 'she') : label, who: m, p: clamp(Math.round((takeOdds(e, m, f) + plus) * 100) / 100, 0.05, 0.96),
  run: (ok) => {
    if (ok) { quietly(e, m, f); return e.rng.pick(['{M} {has|have} a hand over {fhis} mouth and a knee in {fhis} back. {Fhe} is tied up with {fhis} own bootlaces.', 'It is over in a moment, and nearly silent. {F} is on the floor with a coat round {fhis} head.', '{M} {sits|sit} on {fhim} while somebody finds the rope. {F} is told to breathe through {fhis} nose.']); }
    if (e.rng.chance(0.3)) { hurtFolk(e, f, m); stir(e, 14, f.r); return '{F} goes down wrong, against the corner of something. {Fhe} is breathing. There is a good deal of blood for a small cut.'; }
    breaks(e, f);
    return '{F} gets an elbow free, and {fhis} voice with it, and is gone through the door.';
  },
});
const bribe = (e: Env, f: Folk, m: Man, d: number, label?: string): TOpt => {
  const c = cash(e, d);
  return {
    key: 'pay', label: label ?? `"There is ${usd(c)} in it for a man who has seen nothing."`, cost: c, who: m, p: clamp(chance(e, m, 0.44, 'fixer', 'presence') + (knows(e, 'who') ? 0.12 : 0) - (f.brave - 9) * 0.04, 0.05, 0.95),
    run: (ok) => {
      if (ok) { pay(e, c); f.st = 'bought'; f.path = undefined; seenBy(e, f); did(m, 'pay'); return '{F} looks at the money, and at the door, and at the money. {Fhe} folds it very small.'; }
      breaks(e, f); return '"You have come to the wrong man," says {f}, and is off down the passage to prove it.'.replace('man', f.sex === 'f' ? 'woman' : 'man');
    },
  };
};
const bluff = (e: Env, f: Folk, m: Man, label: string, plus = 0, good?: string, bad?: string): TOpt => ({
  key: 'talk', label, who: m, p: clamp(chance(e, m, 0.42, 'talker', 'presence') + plus, 0.05, 0.95),
  run: (ok) => { seenBy(e, f); if (ok) { did(m, 'talk'); f.st = 'busy'; f.until = e.n.t + 420; f.path = undefined; stir(e, -10); return good ?? '{F} believes it, or is tired enough to. {Fhe} goes and sits down.'; } breaks(e, f); return bad ?? '{F} listens right to the end, very politely, and then goes to telephone.'; },
});
/** An option somebody has to be good at. The best man for it does it, unless it is said who. */
export function by(e: Env, key: string, label: string, role: Parameters<typeof best>[1], sk: Parameters<typeof best>[2], base: number, run: (ok: boolean, m: Man) => string | void, o: Partial<TOpt> = {}): TOpt {
  const m = o.who ?? top(e, role, sk);
  return { key, label, ...o, who: m, p: clamp(chance(e, m, base, role, sk), 0.05, 0.96), run: (ok) => run(ok, m) };
}
/** And one that only has to be said. */
export const just = (key: string, label: string, run: () => string | void, hint?: string): TOpt => ({ key, label, ...(hint ? { hint } : {}), run: () => run() });
/** Somebody of this kind who is about, and in a state to matter. */
export const some = (e: Env, k: Folk['k'] | Folk['k'][], st: Folk['st'][] = ['calm', 'look', 'busy', 'held']): Folk | undefined => e.n.folk.find((f) => (Array.isArray(k) ? k.includes(f.k) : f.k === k) && f.from === undefined && st.includes(f.st));
/** A stranger who was not in the building until now. */
export function enters(e: Env, k: Folk['k'], n: string, r: string, sex: 'm' | 'f' = 'm', o: Partial<Folk> = {}): Folk {
  const f: Folk = { id: `x${e.n.t}${k}`, k, n, sex, r, ...spot(e, r), st: 'calm', tough: 8, brave: 8, ...o };
  e.n.folk.push(f);
  return f;
}
/** More money than anybody said, straight into somebody's bag. */
export const extra = (e: Env, m: Man, share: number) => { m.v += Math.round(e.s.worth * share); };
export { M, thing, quietly, breaks, freeze, showGun, muscle, bribe, bluff, usd };
const still = (e: Env, plus: number, label = 'Everybody still.'): TOpt => {
  const f = F(e), room = e.r ?? f.r, here = crewIn(e, room);
  const r = roomOf(e, room);
  const p = clamp(Math.round((0.5 + r.hide * 0.13 - (r.lit ? 0.15 : 0) - Math.max(0, here.length - 1) * 0.05 + plus) * 100) / 100, 0.08, 0.95);
  return {
    key: 'still', label, hint: here.length > 1 ? `${here.length} of you, in ${r.say}.` : undefined, p,
    run: (ok) => {
      if (ok) { f.told = `stay_${room}`; e.n.had[`m_${f.id}_${room}`] = e.n.t + 60; steady(e, 4); did(lead(e), 'still'); stir(e, -8); for (const m of here) m.stuck = 40; f.st = 'calm'; return pickLine(e, 'stood_still', ['{F} puts the lamp round the walls, over a pair of shoes that belong to {m}, and on. {Fhe} hums as {fhe} goes.', '{F} comes in, stands, scratches, and goes out again. Nobody has breathed for a while.', 'The light goes over you like a hand. {F} is thinking about something else.']); }
      halt(e, 'seen', { f: f.id, m: here[0]?.id, r: room });
      return 'The lamp stops, and comes back.';
    },
  };
};

// ---------------------------------------------------------------- the round

add({
  coming: {
    title: 'Footsteps',
    text: (e) => fmt(e, fresh(e, ['{m} {holds|hold} up a hand. {F} is on {fhis} way to {r}.', 'You can hear keys. {F} is coming to {r}, and {fhe} is not hurrying.', '"Here {fhe} comes," {says|say} {m}. {F} is two doors from {r}.']).replace('"Here {fhe} comes," {says|say} {m}', '"Here {fhe} comes"')),
    opts: (e) => {
      const f = F(e), here = crewIn(e, e.r!);
      const m = top(e, 'muscle', 'nerve', here);
      const out: TOpt[] = [still(e, 0.24, 'Everybody still. Let him go by.')];
      const spare = e.p.doors.find((d) => (d.a === e.r || d.b === e.r) && d.a !== f.r && d.b !== f.r && (e.n.doors[d.id]?.open || !(e.n.doors[d.id]?.lock ?? d.lock) || d.free === e.r));
      if (spare) out.push({ key: 'move', label: 'Out of there, softly, until he has been.', hint: 'They lose their place in the work.', p: clamp(0.86 - here.length * 0.06, 0.3, 0.95), run: (ok) => { const to = spare.a === e.r ? spare.b : spare.a; for (const q of here) { drop(q); send(e, q, { r: to, ...spot(e, to) }, { k: 'stand', left: 60, of: 60 }); } if (ok) { f.told = `stay_${e.r}`; return 'They are through the other door before the handle turns.'; } stir(e, 16, e.r); return 'They go, and somebody\'s bag catches the door on the way.'; } });
      out.push(muscle(e, f, m, 0.16, 'Wait behind the door and take him as he comes through.'));
      if (knows(e, 'who') && f.k === 'watch') out.push(bribe(e, f, lead(e), 60, undefined));
      return out;
    },
  },
  walked_in: {
    title: (e) => fmt(e, '{F}'),
    text: (e) => fmt(e, fresh(e, ['The door opens, and it is {f}, with a lamp in one hand and a sandwich in the other. {m} {is|are} six feet away.', '{F} walks into {r} in {fhis} socks. Nobody heard {fhim}. {m} {is|are} the nearest.', 'A light comes on in {r}. {F} is standing under it, trying to understand.'])),
    opts: (e) => {
      const f = F(e), m = near(e, f), here = crewIn(e, f.r);
      const out: TOpt[] = [muscle(e, f, top(e, 'muscle', 'nerve', here), 0, 'Take him. Now.')];
      out.push(showGun(e, f, top(e, 'gun', 'nerve', here)));
      out.push(bluff(e, f, top(e, 'talker', 'presence', here), e.s.have.uniforms ? '"Fire inspection. Didn\'t they tell you?"' : '"Evening. The boss sent us up for the damaged stock."', (e.s.have.uniforms ? 0.12 : -0.12) + (knows(e, 'who') ? 0.08 : 0)));
      out.push(bribe(e, f, m, 80));
      return out;
    },
  },
  seen: {
    title: 'The lamp stops',
    text: (e) => fmt(e, fresh(e, ['The light has found {m}. {F} says, "Who is that?" and then, because it is a night for it, "Is that you, Father?"', '{F} is looking straight at {m}. Neither of you has decided what to do about it.', 'The lamp has come back to {ms} shoes, and is going slowly up.'])),
    opts: (e) => { const f = F(e), here = crewIn(e, f.r); return [muscle(e, f, top(e, 'muscle', 'nerve', here), 0.02, 'Take him.'), showGun(e, f, top(e, 'gun', 'nerve', here)), bluff(e, f, top(e, 'talker', 'presence', here), '"Thank God. Where is the way out of this place?"', -0.1, '{F} says people have died in here of being lost. {Fhe} walks {m} to the stairs, and holds the door, and {m} {comes|come} back up.')]; },
  },
  finds: {
    title: 'He is hurrying',
    text: (e, st) => fmt(e, st.x?.sign === 'enough' ? '{F} has had enough. {Fhe} is going for a telephone.' : '{F} has seen {sign}, and {fhe} knows what it means. There is a telephone, and {fhe} is on {fhis} way to it.', { x: st.x }),
    opts: (e) => {
      const f = F(e), m = near(e, f), d = dist(m, f);
      const out: TOpt[] = [];
      out.push({ key: 'after', label: 'After him.', hint: d > 40 ? 'He has a long start.' : 'He is not far.', who: m, p: clamp(chance(e, m, 0.72, 'muscle', 'nerve') - d * 0.008, 0.05, 0.95), run: (ok) => { if (ok) { m.x = f.x; m.y = f.y; m.r = f.r; drop(m); quietly(e, m, f); return '{M} {gets|get} {fhim} by the collar with one hand on the receiver. It swings on its cord, saying "Number, please."'; } stir(e, 20, f.r); return '{M} {goes|go} over a chair in the dark. {F} does not stop to look.'; } });
      const ph = e.p.fixes.find((q) => q.k === 'phone' && !e.n.fix[q.id]?.off && crewIn(e, q.r).length);
      if (ph) out.push({ key: 'wire', label: 'Pull the telephone out of the wall.', run: () => { fixNow(e, ph.id).off = 1; stir(e, 12); if (!phones(e)) { f.st = 'fled'; later(e, 'call', 200); f.path = undefined; return 'It comes out with a yard of plaster. {F} is heard going down the stairs, three at a time. {Fhe} will have to find one in the street.'; } bolt(e, f); return 'It comes out with a yard of plaster. There is another one somewhere, and {f} knows where.'; } });
      out.push({ key: 'fire', label: 'Put one in the ceiling. He will stop.', hint: 'And everybody else will start.', p: clamp(0.85 - f.brave * 0.03, 0.2, 0.9), run: (ok) => { shot(e, m.r); if (ok) { tie(e, f); return '{F} stops with {fhis} hands up, and there is plaster in {fhis} hair. The whole street will have heard it.'; } return '{F} runs faster.'; } });
      out.push({ key: 'go', label: 'Leave him. Everybody out, with what we have.', run: () => { leave(e, false); return 'You go while {f} is still finding the number.'; } });
      return out;
    },
  },
  reach: {
    title: 'Within reach',
    text: (e) => fmt(e, '{M} {is|are} close enough to {f} to count the hairs on {fhis} neck.'),
    opts: (e) => { const f = F(e), m = M(e); const out = [muscle(e, f, m, 0.04, 'Take him.'), showGun(e, f, m)]; if (canShout(f)) out.push(bribe(e, f, m, 70)); out.push({ key: 'no', label: 'Leave it. Come away.', run: () => 'You both think better of it.' }); return out; },
  },
  agency: {
    title: 'The telephone rings',
    text: (e) => fmt(e, `The watchman's agency rings when a man misses his clock. {F} has missed his. It is ringing now, and it is a loud one.`),
    opts: (e) => {
      const f = F(e), t = top(e, 'talker', 'cunning'), g = top(e, 'gun', 'presence');
      const out: TOpt[] = [];
      if (f.st === 'tied') out.push({ key: 'him', label: `Hold it to his ear. "Say you fell asleep."`, who: g, p: clamp(chance(e, g, 0.66, 'gun', 'presence') - (f.brave - 9) * 0.04 + (knows(e, 'who') ? 0.08 : 0), 0.05, 0.95), run: (ok) => { if (ok) { later(e, 'agency', 45 * 60, { f: f.id }); return '{F} says he fell asleep. The voice tells him it is the third time this month, and rings off.'; } callLaw(e, 'phone', e.rng.chance(0.5)); return '{F} says he fell asleep, and calls the man Harold. There is nobody at the agency called Harold.'; } });
      out.push({ key: 'as', label: '"Clock\'s stuck again. I\'ll do it by hand."', who: t, p: clamp(chance(e, t, 0.46, 'talker', 'cunning') + (knows(e, 'who') ? 0.18 : 0), 0.05, 0.95), run: (ok) => { if (ok) { later(e, 'agency', 45 * 60, { f: f.id }); return `{M} {does|do} the voice. It would not fool a child. At a quarter to three in the morning it does very well.`; } callLaw(e, 'phone', false); return 'There is a pause. "Put him on," says the voice, and {m} {hangs|hang} up.'; } });
      out.push({ key: 'ring', label: 'Let it ring.', hint: 'They send a man round when nobody answers.', run: () => { callLaw(e, 'phone', true, -240); return 'It rings thirty-one times. When it stops it is worse. They will send somebody. Not at once.'; } });
      return out;
    },
  },
  dog: {
    title: 'The dog',
    text: (e) => fmt(e, 'The dog has got up. It is a large dog, and it has not decided yet. It is making a noise like a car on a hill.'),
    opts: (e) => {
      const f = F(e), m = near(e, f);
      return [
        { key: 'meat', label: 'Give it the meat.', off: e.s.have.meat ? undefined : 'Nobody brought any.', p: 0.93, run: (ok) => { if (ok) { f.st = 'busy'; f.until = 1e9; f.path = undefined; return 'Two pounds of chuck. The dog looks at {m} the way nobody has for years.'; } stir(e, 40, f.r); f.st = 'calm'; return 'It eats the meat, and then it barks.'; } },
        { key: 'hand', label: 'Hold out a hand and talk nonsense to it.', who: m, p: chance(e, m, 0.5, undefined, 'nerve') + (trait(m, 'merciful') || trait(m, 'generous') ? 0.14 : 0), run: (ok) => { if (ok) { f.st = 'busy'; f.until = 1e9; f.path = undefined; steady(e, 6); return 'The dog smells {ms} hand, and leans its whole weight on {his} leg, and stays there for the rest of the night.'; } stir(e, 46, f.r); m.hurt = Math.max(m.hurt, e.rng.chance(0.4) ? 1 : 0) as Man['hurt']; f.st = 'calm'; return 'It takes the hand, and holds on, and tells the whole house through its nose.'; } },
        { key: 'door', label: 'Shut the door on it.', p: 0.6, run: (ok) => { f.st = 'busy'; f.until = 1e9; f.path = undefined; stir(e, ok ? 10 : 44, f.r); return ok ? 'It scratches for a minute and gives up. It sighs, on the other side, like a person.' : 'It barks at the door. It has all night.'; } },
      ];
    },
  },

  // -------------------------------------------------------------- the patrolman

  beat: {
    title: 'The beat man',
    text: (e, st) => fmt(e, st.early ? e.rng.pick(['{M} {whistles|whistle} two notes. The patrolman has turned into {r}, and is trying the doors one by one.', 'There is a policeman at the end of {r}. He is in no hurry. {M} {gives|give} him about a minute.']) : e.rng.pick(['The patrolman has come round the corner, and there you all are.', 'A torch comes on in {r}. "What is all this, then?" says the patrolman.'])),
    opts: (e, st) => {
      const f = F(e), here = crewIn(e, f.r), t = top(e, 'talker', 'presence', here.length ? here : undefined);
      const drv = e.n.men.find((m) => m.st === 'car');
      const out: TOpt[] = [];
      if (st.early) {
        out.push({ key: 'still', label: 'Everybody in, and quiet, until he has been.', p: clamp(0.86 - here.length * 0.07 + (e.s.have.car ? 0.06 : 0), 0.2, 0.96), run: (ok) => { f.told = 'x'; for (const m of here) { drop(m); m.stuck = 50; } if (ok) { steady(e, 3); return 'He tries the handle, drops a cigarette end, and walks on under the lamp.'; } halt(e, 'beatcar', { f: f.id, r: f.r, m: drv?.id ?? here[0]?.id }); return 'He gets as far as the car, and stops, and walks round it.'; } });
        if (drv && e.n.car.r === f.r) out.push({ key: 'round', label: 'Take the car round the block.', who: drv, p: clamp(chance(e, drv, 0.8, 'wheelman', 'discretion'), 0.2, 0.96), run: (ok) => { f.told = 'x'; e.n.car.away = e.n.t + (ok ? 240 : 420); for (const m of here) m.stuck = 50; return ok ? '{M} {pulls|pull} out like a man who has finished work. The patrolman does not turn his head.' : '{M} {stalls|stall} it, and {has|have} to be pushed off by the policeman, who tells {him} about a garage. It will take a while to come round again.'; } });
      } else out.push({ key: 'talk', label: e.s.have.uniforms ? '"Night delivery, officer. Sign here if you like."' : '"Moving out before the rent is due, officer. You know how it is."', who: t, p: clamp(chance(e, t, 0.46, 'talker', 'presence') + (e.s.have.uniforms ? 0.14 : 0), 0.05, 0.95), run: (ok) => { f.told = 'x'; seenBy(e, f); if (ok) { did(t, 'talk'); f.path = [{ x: roomOf(e, f.r).x + 1, y: f.y, r: f.r }]; return 'He holds the door for {m}, and says mind your back. He walks away whistling.'; } callLaw(e, 'phone', true, 60); f.st = 'fled'; leave(e, false); return 'He says he will just step to the box on the corner, and he goes, and he does not come back alone.'; } });
      const c = cash(e, 25);
      out.push({ key: 'pay', label: `"Cold night for it. Get yourself something hot." (${usd(c)})`, cost: c, who: t, p: clamp(chance(e, t, 0.52, 'fixer', 'presence'), 0.05, 0.95), run: (ok) => { f.told = 'x'; seenBy(e, f); if (ok) { pay(e, c); f.st = 'bought'; e.n.due = e.n.due.filter((d) => d.k !== 'beat'); did(t, 'pay'); return 'He looks at it, and puts it in his glove. He will be on the other side of the ward until morning, he says. It is a big ward.'; } callLaw(e, 'phone', true, 60); f.st = 'fled'; return 'He looks at the money as if it had been taken out of a drain, and puts his whistle in his mouth.'; } });
      if (!st.early) { const m = near(e, f); out.push({ key: 'hit', label: 'Put him down, before he gets the whistle out.', hint: 'A policeman. They will never let it go.', who: m, p: clamp(takeOdds(e, m, f) - 0.05, 0.05, 0.9), run: (ok) => { f.told = 'x'; did(m, 'cop'); if (ok) { f.st = 'tied'; e.n.tally.cop++; e.n.tally.hurt++; return '{M} {hits|hit} him once, behind the ear, and {catches|catch} him as he goes. You put him in a doorway with his hat on.'; } shot(e, f.r); if (e.rng.chance(0.5)) hit(e, m); callLaw(e, 'phone', true, 90); e.n.tally.cop++; return 'He is quicker than he looks. The shot goes off between the two of you.'; } }); }
      return out;
    },
  },
  beatcar: {
    title: 'He is looking at the car',
    text: (e) => { const d = e.n.men.find((m) => m.st === 'car'); return fmt(e, d ? 'The patrolman has his elbow on the roof of the car. "Waiting for somebody?" he says to {m}.' : 'The patrolman is standing by the car. He has felt the bonnet, and it is warm. He is taking out a notebook.', { m: d }); },
    opts: (e) => {
      const f = F(e), d = e.n.men.find((m) => m.st === 'car');
      const out: TOpt[] = [];
      if (d) {
        out.push({ key: 'talk', label: '"My wife\'s sister. She is saying goodbye. It takes her an hour."', who: d, p: clamp(chance(e, d, 0.55, 'talker', 'presence') + (e.s.have.car ? 0.1 : 0), 0.05, 0.95), run: (ok) => { seenBy(e, f); if (ok) return 'He laughs. He has one of those. He walks on.'; e.n.car.away = e.n.t + 600; return '"Then wait for her somewhere else," he says, and stands there until {m} {drives|drive} off. It will be ten minutes before {he} {can|can} come back.'; } });
        out.push({ key: 'off', label: 'Drive on. Come round again.', who: d, run: () => { e.n.car.away = e.n.t + 300; return '{M} {touches|touch} {his} hat and {pulls|pull} out. Five minutes, by way of the river.'; } });
      } else {
        out.push({ key: 'wait', label: 'Let him write it down.', p: e.s.have.car ? 0.9 : 0.5, run: (ok) => { if (ok) return e.s.have.car ? 'He writes down the number. It belongs to a dentist in another county, who will be very surprised.' : 'He writes down the number, yawns, and goes. The book is full of numbers.'; callLaw(e, 'phone', false, 0); return 'He writes it down, and walks to the box on the corner to ask about it.'; } });
        const m = top(e, 'talker', 'presence'); out.push({ key: 'talk', label: 'Send somebody down. "That is mine, officer. Is it in the way?"', who: m, p: clamp(chance(e, m, 0.6, 'talker', 'presence'), 0.05, 0.95), run: (ok) => { seenBy(e, f); if (ok) return 'It is not in the way. He only wondered. They talk about the price of tyres.'; callLaw(e, 'phone', true, 0); return 'He asks what is upstairs, and {m} {says|say} the wrong floor.'; } });
      }
      return out;
    },
  },

  // -------------------------------------------------------------- wires, locks and boxes

  wired: {
    title: 'There is a wire',
    text: (e, st) => fmt(e, fresh(e, ['{M} {stops|stop} with {his} hand an inch from {on}. There is a wire on it, painted over.', '"Nobody touch that," {says|say} {m}. There is a thread of copper along the edge of {on}, going up into the wall.']).replace('"Nobody touch that," {says|say} {m}', M(e).you ? '"Nobody touch that," you say' : '"Nobody touch that," says {m}'), { x: { on: thing(e, st.on) } }),
    opts: (e, st) => {
      const m = M(e), lv = m.lv.mechanic ?? 0, box = e.p.fixes.find((f) => f.k === 'alarm');
      const go = () => { setTo(e, m, st.on!); };
      const out: TOpt[] = [{ key: 'bridge', label: 'Bridge it here, and go in under it.', hint: mins([150, 100, 70, 45][lv]).replace(/^./, (c) => c.toUpperCase()), who: m, p: [0.34, 0.68, 0.85, 0.95][lv], run: (ok) => { m.stuck = [150, 100, 70, 45][lv]; if (ok) { e.n.had.wire = 1; did(m, 'wire'); go(); return '{M} {puts|put} two clips and a yard of flex across it, and nothing rings.'; } go(); trip(e, st.on!, m); return '{Ms} hand is not as steady as {he} said it was.'; } }];
      if (box && !e.n.had.saw_alarm) out.push({ key: 'box', label: 'Leave it. Find the box it runs to.', hint: 'Slower, and surer.', run: () => { e.n.had.saw_alarm = 1; drop(m); return '{M} {follows|follow} the wire along the wall with one finger.'; } });
      else if (box) out.push({ key: 'box', label: 'Leave it. Do the box first.', run: () => { drop(m); setTo(e, m, box.id); return '{M} {goes|go} back for the box.'; } });
      out.push({ key: 'risk', label: 'Open it, and be quick afterwards.', hint: 'It rings somewhere the moment it moves.', run: () => { e.n.had[`warn_${st.on}`] = 1; go(); if (m.then) m.then.left = Math.max(5, m.then.left); e.n.had.wire_left = 1; return e.n.alarm === 'bell' ? 'Then everybody will know about it at once. Bags open, before the door is.' : 'Then somebody will be told, somewhere you cannot hear. Bags open, before the door is.'; } });
      return out;
    },
  },
  bell: {
    title: 'The bell',
    text: (e) => fmt(e, `It is on the outside wall in a red box, and it is ringing for the whole ward. The precinct is about ${e.n.law.mins} minutes away. The windows across the street are lighting up in order.`),
    opts: (e) => {
      const m = top(e, 'mechanic', 'nerve');
      return [
        { key: 'go', label: 'That is it. Out, with what we have.', run: () => { leave(e, false); return `You go down ${armful(e)}, with the bell going over your heads.`; } },
        { key: 'work', label: `Two minutes more. Fill the bags.`, hint: 'You will have to tell them when to stop.', run: () => { for (const q of inside(e)) q.stuck = undefined; shake(e, 6); return 'Everybody works faster, and drops more.'; } },
        { key: 'box', label: 'Stop that noise.', hint: 'The neighbours might go back to bed. The precinct will not.', who: m, p: chance(e, m, 0.6, 'mechanic', 'nerve'), run: (ok) => { m.stuck = 30; if (ok) { e.n.law.due = (e.n.law.due ?? 0) + 90; stir(e, -40); return '{M} {puts|put} a coat into it, and then a boot. It chokes and stops. The quiet is worse.'; } hit(e, m); return '{M} {comes|come} down off the ledge faster than {he} went up.'; } },
      ];
    },
  },
  silent: {
    title: 'Nothing rang',
    text: (e) => fmt(e, fresh(e, ['{M} {looks|look} at the needle on the box, and it is on the wrong side. Nothing rang here. It rang somewhere else.', '"That has gone through," {says|say} {m}. "I felt it go."']).replace('"That has gone through," {says|say} {m}', M(e).you ? '"That has gone through," you say' : '"That has gone through," says {m}') + ` The precinct is about ${e.n.law.mins} minutes off, and they started when we did.`),
    opts: (e) => [
      { key: 'go', label: 'Out. Now, while the street is empty.', run: () => { leave(e, false); return 'Nobody argues.'; } },
      { key: 'work', label: 'Fill the bags. I will watch the clock.', run: () => { shake(e, 6); return 'You take out your watch and hold it where they can all see your face.'; } },
    ],
  },
  box: {
    title: (e) => fmt(e, '{r}', { r: e.m?.r }).replace(/^the /i, '').replace(/^./, (c) => c.toUpperCase()),
    text: (e, st) => {
      const lock = fixOf(e, st.on!)?.lock ?? doorOf(e, st.on!)?.lock ?? 2;
      const make = e.s.maker ?? 'Harriman';
      const it = lock >= 3 ? `a ${make}, the big one, with two dials and a man's weight of door` : lock === 2 ? `a ${make}, ten years old and well kept` : `an old ${make}, with a dent in it where somebody has tried before`;
      return fmt(e, `{M} {gets|get} down in front of {on} and {holds|hold} the light to it. It is ${it}. "How do you want it?"`.replace('"How do you want it?"', M(e).you ? 'It is for you to say how.' : '"How do you want it?" says {m}.'), { x: { on: thing(e, st.on) } });
    },
    opts: (e, st) => {
      const m = M(e);
      const list = ways(e, m, st.on!);
      const NOTE: Record<string, string> = { dial: 'No noise at all.', drill: 'It can be heard through a wall.', soup: 'Everybody will hear it once.', peel: 'Crude, and not quiet.', combo: 'We have the numbers.', make: 'He does it every morning.' };
      const LAB: Record<string, string> = { dial: 'By the dial. Take your time.', drill: 'Drill it.', soup: 'Blow it, and we are gone.', peel: 'Take the back off with a bar.', combo: 'Try the numbers.', make: 'Him. Bring him here.' };
      const out: TOpt[] = list.map((w) => ({ key: w.how, label: LAB[w.how] ?? HOW_LABEL[w.how], hint: `${mins(w.secs).replace(/^./, (c) => c.toUpperCase())}. ${NOTE[w.how] ?? ''}`.trim(), who: m, p: w.p, secs: w.secs, run: () => { const now = fixOf(e, st.on!) ? fixNow(e, st.on!) : doorNow(e, st.on!); now.how = w.how; now.left = undefined; setTo(e, m, st.on!, w.how); return ''; } }));
      out.push({ key: 'leave', label: 'Leave it. There is enough on the shelves.', run: () => { const now = fixOf(e, st.on!) ? fixNow(e, st.on!) : doorNow(e, st.on!); now.off = 1; now.how = 'none'; drop(m); return '{M} {pats|pat} it, as you would a horse, and {gets|get} up.'; } });
      return out;
    },
  },
  wont: {
    title: (e) => fmt(e, '{F}'),
    text: (e, st) => fmt(e, fresh(e, ['{F} says {fhe} cannot open it. {Fhe} says it twice, and looks at the clock on the wall while {fhe} says it.', '{F} has got the first number, and then {fhis} hands have started, and {fhe} has lost it.', '"It takes two keys," says {f}. "The other one is in Florida." {Fhe} is looking at {fhis} shoes.']), { x: { on: thing(e, st.on) } }),
    opts: (e, st) => {
      const f = F(e), t = top(e, 'talker', 'presence'), g = top(e, 'gun', 'nerve'), m = M(e);
      const now = () => (fixOf(e, st.on!) ? fixNow(e, st.on!) : doorNow(e, st.on!));
      const open = () => { const q = now(); q.open = 1; q.left = undefined; steady(e, 6); did(m, 'box'); };
      const out: TOpt[] = [
        { key: 'soft', label: knows(e, 'who') && f.name ? `"${f.name.split(' ')[0]}. Nobody will blame you. What is the first number?"` : '"Breathe. Nobody is going to blame you. What is the first number?"', hint: 'It takes a little while.', who: t, p: clamp(chance(e, t, 0.62, 'talker', 'presence') + (knows(e, 'who') ? 0.1 : 0), 0.05, 0.95), run: (ok) => { t.stuck = 24; if (ok) { open(); e.n.tally.kind++; return '{Fhe} says the numbers under {fhis} breath like a prayer, and turns the wheel. It opens.'; } now().how = undefined; e.n.had.nokey = 1; stir(e, 8); return '{Fhe} tries. {Fhe} really does try. It will not open for {fhim} today.'; } },
        { key: 'hard', label: `Break ${f.sex === 'f' ? 'her' : 'his'} finger.`, hint: 'It nearly always works. Everybody in the room will tell it for years.', who: g, p: clamp(chance(e, g, 0.84, undefined, 'nerve') - (f.brave - 9) * 0.02, 0.05, 0.96), run: (ok) => { e.n.tally.hurt++; did(g, 'cruel'); seenBy(e, f); stir(e, 14); shake(e, 6); if (ok) { open(); return 'It makes a small dry noise. {F} opens it with the other hand.'; } f.st = 'down'; now().how = undefined; e.n.had.nokey = 1; return '{F} faints. {Fhe} was telling the truth.'; } },
        { key: 'us', label: 'Then we do it ourselves.', run: () => { now().how = undefined; now().left = undefined; e.n.had.nokey = 1; halt(e, 'box', { m: m.id, on: st.on }); return ''; } },
        { key: 'leave', label: 'Leave it. Take what is lying about.', run: () => { now().off = 1; now().how = 'none'; drop(m); return '{F} sits down on the floor in front of it, and puts {fhis} head on {fhis} knees.'; } },
      ];
      return out;
    },
  },
  jam: {
    title: 'It will not give',
    text: (e, st) => fmt(e, st.x?.how === 'drill' ? 'The bit has snapped in the door. {M} {has|have} a piece of it in {his} cheek, and there is an inch of steel where the hole should be.' : st.x?.how === 'dial' ? 'The dial has gone round for the last time. {M} {sits|sit} back on {his} heels. "It is not talking to me."' : '{On} has beaten {him}. The plate has come up at one corner and stuck.', { x: { on: thing(e, st.on) } }),
    opts: (e, st) => {
      const m = M(e), list = ways(e, m, st.on!);
      const out: TOpt[] = [];
      for (const w of list.slice(0, 3)) out.push({ key: w.how, label: w.how === st.x?.how ? 'Start again.' : `${HOW_LABEL[w.how]}, then.`, hint: mins(w.secs).replace(/^./, (c) => c.toUpperCase()), who: m, p: w.p, secs: w.secs, run: () => { const now = fixOf(e, st.on!) ? fixNow(e, st.on!) : doorNow(e, st.on!); now.how = w.how; now.left = undefined; setTo(e, m, st.on!, w.how); return ''; } });
      const o = inside(e).filter((q) => q !== m && (q.lv.mechanic ?? 0) > (m.lv.mechanic ?? 0))[0];
      if (o) out.push({ key: 'other', label: `Let ${o.you ? 'me' : o.n} try.`, who: o, run: () => { const w = ways(e, o, st.on!)[0]; drop(m); const now = fixOf(e, st.on!) ? fixNow(e, st.on!) : doorNow(e, st.on!); now.how = w.how; setTo(e, o, st.on!, w.how); return '{M} {gets|get} up, and nobody looks at {him}.'; } });
      out.push({ key: 'leave', label: 'Leave it.', run: () => { (fixOf(e, st.on!) ? fixNow(e, st.on!) : doorNow(e, st.on!)).off = 1; drop(m); return 'You leave it with its scratches.'; } });
      return out;
    },
  },
  stubborn: {
    title: 'The lock',
    text: (e, st) => fmt(e, fresh(e, ['{M} {has|have} been at {on} twice, and it is still {on}.', '"It is a good lock," {says|say} {m}. That is not what anybody wanted to hear about {on}.']).replace('"It is a good lock," {says|say} {m}', M(e).you ? '"It is a good lock," you say' : '"It is a good lock," says {m}'), { x: { on: thing(e, st.on) } }),
    opts: (e, st) => {
      const m = M(e), o = inside(e).filter((q) => q !== m && q.post !== 'watch').sort((a, b) => (b.lv.mechanic ?? 0) - (a.lv.mechanic ?? 0))[0], b = top(e, 'muscle', 'nerve');
      const again = ways(e, m, st.on!).find((w) => w.how === 'pick');
      const out: TOpt[] = [{ key: 'force', label: 'Put a shoulder to it.', hint: 'Quick, and the whole building will hear.', who: b, run: () => { drop(m); setTo(e, b, st.on!, 'force'); return ''; } }];
      if (again) out.push({ key: 'again', label: 'Once more. Slowly.', hint: mins(again.secs).replace(/^./, (c) => c.toUpperCase()), who: m, p: again.p, run: () => { doorNow(e, st.on!).tried = 1; setTo(e, m, st.on!, 'pick'); return ''; } });
      if (o) { const w = ways(e, o, st.on!).find((q) => q.how === 'pick'); if (w) out.push({ key: 'other', label: `Let ${o.you ? 'me' : o.n} try it.`, hint: mins(w.secs).replace(/^./, (c) => c.toUpperCase()), who: o, p: w.p, run: () => { drop(m); doorNow(e, st.on!).tried = 1; setTo(e, o, st.on!, 'pick'); return ''; } }); }
      return out;
    },
  },
  refused: {
    title: 'Nobody is expecting you',
    text: (e, st) => fmt(e, 'Somebody says through {on} that nobody is expecting anybody, and what did you say the name was?', { x: { on: thing(e, st.on) } }),
    opts: (e, st) => {
      const m = M(e), t = top(e, 'talker', 'presence');
      return [
        { key: 'name', label: '"Ask him. Go on. Ring him at home and ask him."', who: t, p: chance(e, t, 0.52, 'talker', 'presence'), run: (ok) => { if (ok) { openDoor(e, st.on!); return 'There is a silence in which somebody imagines doing that. The bolt goes back.'; } stir(e, 24); return 'Somebody goes to ring him at home.'; } },
        { key: 'pick', label: 'Never mind. Do the lock, and stand in front of him while he does it.', who: m, run: () => { setTo(e, m, st.on!, 'pick'); return ''; } },
        { key: 'force', label: 'Guns out. Open it.', run: () => { loud(e); setTo(e, top(e, 'muscle', 'nerve'), st.on!, 'force'); return 'That is the end of the polite part.'; } },
      ];
    },
  },
  found: {
    title: 'Something else',
    text: (e, st) => fmt(e, fresh(e, ['{M} {has|have} pulled back a curtain, and there {it}. Nobody told us about it.', 'Nobody mentioned {on}. {M} {is|are} looking at it, and then at you.']).replace('there {it}', `there ${/s$/.test(thing(e, st.on)) ? 'are' : 'is'} {on}`), { x: { on: thing(e, st.on) } }),
    opts: (e, st) => [
      { key: 'yes', label: 'Take that too.', hint: 'It will cost time.', run: () => { e.n.had[`want_${st.on}`] = 1; e.n.idle = 0; return ''; } },
      { key: 'no', label: 'We came for what we came for.', run: () => { fixNow(e, st.on!).off = 1; steady(e, 5); return '{M} {lets|let} the curtain fall.'; } },
    ],
  },
  window: {
    title: 'A light across the way',
    text: (e) => fmt(e, 'A window has gone yellow across the street. A man in a vest is standing in it with his hands round his eyes, looking over here.'),
    opts: (e) => {
      const t = top(e, 'talker', 'presence');
      return [
        { key: 'still', label: 'Everybody down. Give him a minute to get cold.', p: 0.66, run: (ok) => { for (const m of inside(e)) m.stuck = 70; if (ok) { stir(e, -45); return 'He gets cold. The light goes out.'; } later(e, 'call', 30); return 'He goes away from the window. The light stays on.'; } },
        { key: 'wave', label: 'Put the lamp on and wave to him.', who: t, p: chance(e, t, 0.56, 'talker', 'presence'), run: (ok) => { if (ok) { stir(e, -50); did(t, 'talk'); return '{M} {puts|put} on a desk lamp, {rolls|roll} up {his} sleeves, and {waves|wave} like a man working late. The man in the vest waves back.'; } later(e, 'call', 20); return '{M} {waves|wave}. The man in the vest does not wave back.'; } },
        { key: 'go', label: 'That is enough. Out.', run: () => { leave(e, false); return 'You go down with what you have.'; } },
      ];
    },
  },
  dawn: {
    title: 'The time',
    text: (e) => fmt(e, e.n.mode === 'guise' ? 'You have been here longer than anybody ought to be. People have begun to count you.' : 'The window has gone from black to grey. The first tram is out. There are people whose job it is to come to this door in the morning, and they will be putting their boots on.'),
    opts: (e) => [
      { key: 'go', label: 'Down tools. Out.', run: () => { leave(e, false); return ''; } },
      { key: 'stay', label: 'One more load.', hint: 'You will have to say when.', run: () => { shake(e, 8); later(e, 'call', e.rng.int(5, 12) * 60); return 'One more load, then. Nobody says anything about the window.'; } },
    ],
  },

  // -------------------------------------------------------------- your own men

  pocket: {
    title: 'His own coat',
    text: (e) => fmt(e, 'Two for the bag and one for {ms} coat. {He} {has|have} not seen that you saw.'),
    opts: (e) => {
      const m = M(e);
      return [
        { key: 'see', label: `"That goes in the bag, ${m.n}."`, run: () => { m.v += m.pocket ?? 0; m.pocket = undefined; m.calm = clamp(m.calm - 6, 0, 100); did(m, 'shamed'); return '{He} {puts|put} it in the bag. {His} ears are red.'; } },
        { key: 'let', label: 'Say nothing. Remember it.', run: () => { e.n.had.pocket = 1; did(m, 'let_steal'); return 'You look at the ceiling. It will come up at the count, or it will not.'; } },
      ];
    },
  },
  nerve: {
    title: 'His hands',
    text: (e) => fmt(e, fresh(e, ['{M} {has|have} put {his} bag down. {He} {is|are} breathing through {his} mouth and looking at the door.', '"I can\'t," {m} {says|say}. "I can\'t. I\'m sorry. Listen. I can\'t."'])),
    opts: (e) => {
      const m = M(e), l = lead(e), kind = clamp(chance(e, l, 0.55, 'talker', 'presence'), 0.05, 0.95), hard = clamp(chance(e, l, 0.5, 'muscle', 'nerve'), 0.05, 0.95);
      const car = e.n.car;
      return [
        { key: 'kind', label: `"Look at me, ${m.n}. Count the bags. Only that."`, who: l, p: kind, run: (ok) => { did(m, 'steadied'); if (ok) { m.calm = 62; return '{He} {counts|count} the bags. By four {he} {is|are} all right.'; } m.calm = 34; m.stuck = 40; return '{He} {counts|count} to two.'; } },
        { key: 'hard', label: 'Take him by the shirt.', who: l, p: hard, run: (ok) => { did(m, 'shamed'); if (ok) { m.calm = 55; return '{He} {picks|pick} up the bag. {He} will remember your hand there longer than the job.'; } m.st = 'gone'; m.end = 'foot'; stir(e, 12, m.r); return '{He} {tears|tear} loose and {goes|go}, with {his} shirt open, down the way you came.'; } },
        { key: 'car', label: 'Let him sit in the car.', run: () => { drop(m); if (send(e, m, { r: car.r, x: car.x, y: car.y }, { k: 'load', left: 0, of: 0 })) { m.post = 'wheel'; } m.calm = 40; did(m, 'spared'); return '{He} {goes|go} without looking at anybody.'; } },
      ];
    },
  },
  downed: {
    title: 'He cannot walk',
    text: (e) => fmt(e, '{M} {is|are} sitting against the wall with both hands on {his} leg, and there is more blood than there ought to be. "Go on," {he} {says|say}. "I will be all right here."'),
    opts: (e) => {
      const m = M(e), c = top(e, 'muscle', 'nerve', inside(e).filter((q) => q !== m && q.hurt < 2));
      const out: TOpt[] = [];
      if (c !== m) out.push({ key: 'carry', label: `"Get his arm over your neck, ${c.you ? 'you old fool' : c.n}." Carry him.`, hint: 'He will not carry anything else.', who: c, run: () => { did(m, 'carried'); did(c, 'carrier'); c.load = 0; c.v = 0; m.st = 'car'; m.x = e.n.car.x; m.y = e.n.car.y; m.r = e.n.car.r; c.stuck = 40; leave(e, false); return `${c.you ? 'You take' : `${c.n} takes`} {him} down like a sack of coal, talking to {him} all the way.`; } });
      out.push({ key: 'leave', label: 'Leave him.', hint: 'They will find him, and he knows all your names.', run: () => { did(m, 'left'); m.st = 'left'; m.end = 'caught'; shake(e, 16); leave(e, false); return 'You put {his} hat straight. {He} {looks|look} at the floor so that you can go.'; } });
      return out;
    },
  },

  // -------------------------------------------------------------- under a story

  asks: {
    title: (e) => fmt(e, '{F}'),
    text: (e) => fmt(e, fresh(e, ['{F} has been watching {m} for some time, and now {fhe} comes over. "Who did you say you were with?"', '"I don\'t know you," says {f} to {m}, not unkindly. "I know everybody."', '{F} has put down {fhis} work. "Has somebody signed you in?"'])),
    opts: (e) => {
      const f = F(e), t = top(e, 'talker', 'presence'), m = near(e, f), g = top(e, 'gun', 'nerve');
      const u = e.s.have.uniforms ? 0.1 : 0, w = knows(e, 'who') ? 0.08 : 0;
      const calm = (secs = 300) => { f.st = 'busy'; f.until = e.n.t + secs; stir(e, -26); did(t, 'talk'); };
      return ([
        { key: 'cross', label: '"And I don\'t know you. What is your name?"', who: t, p: clamp(chance(e, t, 0.5, 'talker', 'presence') + u, 0.05, 0.95), run: (ok) => { seenBy(e, f); if (ok) { calm(360); return '{F} gives {fhis} name, and spells it, and goes back to work standing up straighter.'; } stir(e, 26); return 'It is the wrong tone for this one. {F} says {fhe} will just go and ask.'; } },
        { key: 'soft', label: '"First day. I am supposed to find a man called Eddie."', who: t, p: clamp(chance(e, t, 0.54, 'talker', 'cunning') + w, 0.05, 0.95), run: (ok) => { seenBy(e, f); if (ok) { calm(240); return 'There is always an Eddie. {F} tells {m} which stairs, and to watch the third step.'; } stir(e, 22); return '"There is no Eddie," says {f}.'; } },
        { key: 'busy', label: 'Give him something heavy to hold.', who: m, p: clamp(chance(e, m, 0.48, undefined, 'cunning') + u, 0.05, 0.95), run: (ok) => { if (ok) { calm(200); return '{F} holds it. {Fhe} is still holding it some time later.'; } stir(e, 24); return '{F} puts it down.'; } },
        { key: 'gun', label: 'Show him what is in your pocket.', hint: 'The end of the polite part, for him at least.', who: g, p: clamp(chance(e, g, 0.7, 'gun', 'presence'), 0.05, 0.95), run: (ok) => { seenBy(e, f); if (ok) { hold(e, f); f.st = 'tied'; stir(e, 6); return '{F} looks down, and up, and says in quite an ordinary voice that there is a cupboard {fhe} could wait in.'; } loud(e); bolt(e, f); return '{F} screams. It is a good one. It goes all through the building.'; } },
      ] as TOpt[]).map((o) => (f.sex === 'f' ? { ...o, label: o.label.replace('Give him', 'Give her').replace('Show him', 'Show her') } : o));
    },
  },

  // -------------------------------------------------------------- guns out

  draws: {
    title: (e) => fmt(e, '{F}'),
    text: (e) => fmt(e, fresh(e, ['{F} has {fhis} hand on {fhis} holster, and has not made up {fhis} mind. {Fhe} is looking at {m}.', '{F} is a yard from the wall with {fhis} coat unbuttoned. You can see the thought going across {fhis} face.'])),
    opts: (e) => {
      const f = F(e), m = near(e, f), t = top(e, 'talker', 'presence');
      const down = () => { f.armed = undefined; hold(e, f); };
      return ([
        { key: 'talk', label: knows(e, 'who') && f.name ? `"${f.name}. You have a pension in ${e.rng.int(2, 6)} years. Think about it."` : '"What do they pay you? Is it that much?"', who: t, p: clamp(chance(e, t, 0.5, 'talker', 'presence') - (f.brave - 9) * 0.04 + (knows(e, 'who') ? 0.14 : 0), 0.05, 0.95), run: (ok) => { if (ok) { down(); did(t, 'talk'); steady(e, 6); return '{F} thinks about it. {Fhe} takes the gun out with two fingers and puts it on the floor.'; } shot(e, f.r); if (e.rng.chance(0.5)) hit(e, t); hurtFolk(e, f, m); return '{F} is not that sort of guard. It is over quickly, and it is very loud.'; } },
        { key: 'rush', label: 'Get to him before he finishes thinking.', who: top(e, 'muscle', 'nerve', crewIn(e, f.r)), p: clamp(takeOdds(e, top(e, 'muscle', 'nerve', crewIn(e, f.r)), f), 0.05, 0.95), run: (ok) => { const b = top(e, 'muscle', 'nerve', crewIn(e, f.r)); if (ok) { down(); hurtFolk(e, f, b); f.st = 'held'; e.n.tally.shots += 0; return '{F} goes over a desk with somebody on top of {fhim}. The gun slides away under a radiator.'; } shot(e, f.r); if (e.rng.chance(0.55)) hit(e, b); down(); return 'It goes off in the struggle. {F} looks more surprised than anybody.'; } },
        { key: 'shoot', label: 'Shoot him.', hint: 'There is no going back from it.', who: m, p: clamp(chance(e, m, 0.78, 'gun', 'nerve'), 0.05, 0.95), run: (ok) => { shot(e, f.r); if (ok) { const dead = e.rng.chance(0.42); hurtFolk(e, f, m, dead); return dead ? '{F} sits down against the wall and looks at {fhis} shirt. {Fhe} does not get up again.' : '{F} drops the gun and holds {fhis} arm, and says a woman\'s name.'; } hit(e, m, e.rng.chance(0.3)); hold(e, f); return 'You both fire. {F} was the better shot, and is out of bullets, and knows it.'; } },
      ] as TOpt[]).map((o) => (f.sex === 'f' ? { ...o, label: o.label.replace('Shoot him', 'Shoot her').replace('Get to him before he finishes', 'Get to her before she finishes') } : o));
    },
  },
  cop: {
    title: 'A policeman',
    text: (e) => fmt(e, e.p.t === 'street' ? 'The patrolman has dropped his apple. He is getting his gun out from under his coat, and it is taking him a long time.' : 'A patrolman has come in to get out of the wind. He has his notebook in his hand. He looks at {m}, and {m} {looks|look} at him.'),
    opts: (e) => {
      const f = F(e), m = near(e, f), t = top(e, 'talker', 'presence');
      return [
        { key: 'drop', label: '"Don\'t. You are one man, and it is a quarter past the hour."', who: t, p: clamp(chance(e, t, 0.46, 'gun', 'presence'), 0.05, 0.95), run: (ok) => { seenBy(e, f); if (ok) { f.st = 'held'; f.armed = undefined; steady(e, 4); return 'He puts his hands on his head. He is about twenty-three. His notebook has fallen open at a drawing of a horse.'; } shot(e, f.r); if (e.rng.chance(0.5)) hit(e, m); callLaw(e, 'phone', true, 120); e.n.had.cop_loose = 1; f.st = 'fled'; return 'He fires twice, and goes backwards through the door, and you can hear his whistle all the way down the street.'; } },
        { key: 'shoot', label: 'Shoot first.', hint: 'A policeman. Every man in the city with a badge will want you.', who: m, p: clamp(chance(e, m, 0.72, 'gun', 'nerve'), 0.05, 0.95), run: (ok) => { shot(e, f.r); if (ok) { const dead = e.rng.chance(0.45); hurtFolk(e, f, m, dead); return dead ? 'He falls with his hat still on. Somebody is saying "no, no, no," and it is one of yours.' : 'He goes down holding his thigh. He is swearing at you by the name of his precinct.'; } hit(e, m, e.rng.chance(0.4)); callLaw(e, 'phone', true, 120); f.st = 'fled'; return 'You miss him, and he does not miss.'; } },
        { key: 'run', label: 'Go. Go now.', run: () => { callLaw(e, 'phone', true, 150); e.n.had.cop_loose = 1; f.st = 'fled'; leave(e, false); return 'You run. The whistle starts before the car does.'; } },
      ];
    },
  },
  restless: {
    title: 'The room',
    text: (e) => fmt(e, fresh(e, ['{F} has begun to cry, with no noise, and it is spreading. The man beside {fhim} is looking at the door.', 'They are starting to look at one another. That is how it begins. {F} has moved a foot nearer to the wall.', '"My heart," {f} is saying. "My heart, my heart." It may be true.', 'Somebody asks what time it is. Somebody tells him. Now all of them know how long it has been.'])),
    opts: (e) => {
      const f = F(e), t = top(e, 'talker', 'presence', crewIn(e, f.r).length ? crewIn(e, f.r) : undefined), g = top(e, 'gun', 'nerve');
      // the same promise is worth less each time it is made
      const nth = clamp(e.n.had.uneasy ?? 1, 1, 3) - 1, fired = !!e.n.had.ceiling;
      const say = ['"Two more minutes, and you can all go home and tell them about it."', '"I know what I said. It is two minutes from now."', '"Count the tiles. When you get to the wall we will be gone."'][nth];
      const yes = ['Somebody laughs. It is the wrong kind of laugh, and it helps.', 'They believe it a second time, or they are being polite.', 'You can see their lips moving. One of them is on his second wall.'][nth];
      const no = ['Nobody believes the two minutes.', '"You said that," says {f}.', 'Nobody counts.'][nth];
      return [
        { key: 'soft', label: say, who: t, p: clamp(chance(e, t, 0.6 - nth * 0.13, 'talker', 'presence'), 0.05, 0.95), run: (ok) => { if (ok) { stir(e, -26); e.n.had.calmed = 1; did(t, 'talk'); e.n.tally.kind++; return yes; } stir(e, 8); return no; } },
        { key: 'let', label: `Let ${f.sex === 'f' ? 'her' : 'him'} sit up, and give ${f.sex === 'f' ? 'her' : 'him'} some water.`, hint: 'It costs a minute and a pair of hands.', who: t, run: () => { stir(e, -20); t.stuck = 24; e.n.tally.kind++; if (!f.face) { f.face = 1; e.n.tally.faces++; } did(t, 'kind'); return pickLine(e, 'water', ['{F} holds the cup with both hands. {Fhe} has a good look at {m}, and says thank you.', '{F} drinks half of it and passes the rest along the floor. It goes all the way down the line.', '{F} says it is warm. {M} {says|say} that {he} {knows|know}.']); } },
        { key: 'roof', label: fired ? 'Put another one in the ceiling.' : 'Put one in the ceiling.', hint: fired ? 'They are getting used to it. The street is not.' : 'They will lie still. The street will hear it.', who: g, run: () => { shot(e, f.r); stir(e, fired ? -34 : -70); shake(e, 5); e.n.had.ceiling = 1; return fired ? 'They put their hands over their heads again. Less plaster comes down this time.' : 'After that nobody moves at all. Plaster comes down on their backs like snow.'; } },
      ];
    },
  },
  hero: {
    title: 'A hero',
    text: (e) => fmt(e, fresh(e, ['{F} has got up. {Fhe} is walking towards {m} with {fhis} hand out, as you would to a child with a knife.', '{F} has got hold of a chair. {Fhe} has the look of somebody who has been made a fool of once already today.'])),
    opts: (e) => {
      const f = F(e), m = near(e, f), b = top(e, 'muscle', 'nerve', crewIn(e, f.r).length ? crewIn(e, f.r) : undefined);
      return [
        { key: 'hit', label: `Knock ${f.sex === 'f' ? 'her' : 'him'} down.`, who: b, p: clamp(takeOdds(e, b, f) + 0.08, 0.05, 0.95), run: (ok) => { if (ok) { hurtFolk(e, f, b); f.st = 'held'; stir(e, -22); return 'One blow with the flat of the gun. {F} sits on the floor and holds {fhis} mouth, and the others look away.'; } shot(e, f.r); stir(e, 12); hurtFolk(e, f, b, e.rng.chance(0.25)); return 'They go down together, and the gun goes off between them.'; } },
        { key: 'talk', label: '"It is the bank\'s money. It is not your money. Sit down."'.replace("the bank's", e.p.t === 'bank' ? "the bank's" : "the company's"), who: m, p: clamp(chance(e, m, 0.45, 'talker', 'presence') - (f.brave - 9) * 0.03, 0.05, 0.95), run: (ok) => { if (ok) { stir(e, -24); did(m, 'talk'); e.n.tally.kind++; return '{F} thinks about whose money it is. {Fhe} sits down, and somebody pats {fhim} on the back.'; } stir(e, 18); if (e.rng.chance(0.4)) hit(e, m); return '{F} swings, and it connects.'; } },
        { key: 'go', label: 'Let it go. Everybody out.', run: () => { leave(e, false); return `You back out ${armful(e)}, past {f}, who does not know what to do with the chair.`; } },
      ];
    },
  },

  // -------------------------------------------------------------- the police

  radio: {
    title: 'The set',
    text: (e) => fmt(e, `A flat voice in the static. "Car nineteen, car nineteen." Then it says the name of the street you are in, and spells it. That is about ${Math.max(1, Math.round(((e.n.law.due ?? 0) - e.n.t) / 60))} minutes, for car nineteen.`),
    opts: (e) => [
      { key: 'go', label: 'Out, then. Before he has finished spelling it.', run: () => { leave(e, false); return ''; } },
      { key: 'work', label: 'We know when they are coming. Use it.', hint: 'You will have to say when.', run: () => { steady(e, 3); return 'You put your watch on the table, face up.'; } },
    ],
  },
  cars: {
    title: 'They are coming',
    text: (e) => fmt(e, fresh(e, ['{M} {has|have} seen them. Two cars at the far end, no lights, no siren. There is a minute, if that.', 'Two notes and then two more from {m}, outside. That was the signal nobody wanted. There is a minute, if they stop to talk it over.'])),
    opts: (e) => [
      { key: 'go', label: 'Out. Leave the rest.', run: () => { leave(e, false); return 'Nobody needs telling twice.'; } },
      { key: 'last', label: 'Finish what is in your hands.', hint: 'It will be close.', run: () => { e.n.had.last = 1; for (const m of inside(e)) if (m.doing?.k === 'bag') m.doing.left = Math.min(m.doing.left, 4); shake(e, 8); return 'They finish what is in their hands. Everybody is listening to something else.'; } },
    ],
  },
  law: {
    title: 'The police',
    text: (e) => { const n = inside(e).length; return fmt(e, `There are ${Math.max(2, e.n.law.men)} of them at the front. ${n ? `${n === 1 ? 'One of you is' : `${n} of you are`} still inside.` : 'You are in the car, and they are in front of it.'} A voice with a megaphone nobody needs is telling you what you already know.`.replace('with a megaphone nobody needs', e.year < 1935 ? 'you can hear three streets away' : 'through a loudspeaker')); },
    opts: (e) => {
      const L = e.n.law, m = lead(e), car = e.n.car, rear = !L.cover?.includes(e.p.rear), carRear = car.r === e.p.rear;
      const g = top(e, 'gun', 'nerve'), held = e.n.folk.filter((f) => (f.st === 'held' || f.st === 'tied') && crewIn(e, f.r).length);
      const out: TOpt[] = [];
      const known = knows(e, 'back') || e.way.enter === e.p.rear || carRear;
      if (inside(e).length) out.push({
        key: 'back', label: known ? `Out by ${roomOf(e, e.p.rear).say}.` : 'There must be a back way. Find it.', hint: rear ? 'They have not got round there yet.' : 'They are round there too.', who: m,
        p: clamp((known ? 0.8 : 0.5) - (rear ? 0 : 0.34) - inside(e).length * 0.03 + (e.s.have.route ? 0.06 : 0), 0.05, 0.95),
        run: (ok) => {
          for (const q of inside(e)) {
            const got = q.hurt < 2 && (ok ? e.rng.chance(0.93) : e.rng.chance(0.42));
            if (carRear && ok && got) { car.v += q.v; q.v = 0; q.load = 0; q.st = 'car'; q.end = 'home'; } else { q.st = got ? 'gone' : 'held'; q.end = got ? 'foot' : 'caught'; if (got) did(q, 'over_the_wall'); }
          }
          drive(e);
          return ok ? 'One at a time, bent double, and then you are in the next street, walking, with brick dust on your knees.' : 'They were waiting by the bins. Some of you run one way and some the other, and it matters which.';
        },
      });
      if (!inside(e).length || !carRear) out.push({
        key: 'through', label: inside(e).length ? 'Through them, to the car.' : 'Put your foot down.', hint: L.shoot > 0.6 ? 'They will shoot. They have been told to.' : 'They will shoot.', who: g, p: clamp(chance(e, g, 0.5, 'gun', 'nerve') - (L.men - 4) * 0.04 + (car.fast ? 0.05 : 0), 0.05, 0.9),
        run: (ok) => {
          shot(e); e.n.tally.shots += 2;
          for (const q of around2(e)) {
            if (e.rng.chance(ok ? 0.16 : 0.42 + L.shoot * 0.2)) hit(e, q, e.rng.chance(0.35));
            if (q.st === 'dead') continue;
            if (!ok && q.st === 'in' && e.rng.chance(0.4)) { q.st = 'held'; q.end = 'caught'; continue; }
            if (q.st === 'in') { car.v += q.v; q.v = 0; q.load = 0; q.st = 'car'; }
          }
          if (e.rng.chance(ok ? 0.2 : 0.35)) { e.n.tally.cop++; e.n.tally.hurt++; if (e.rng.chance(0.3)) e.n.tally.dead++; did(g, 'cop'); }
          drive(e); e.n.tail = Math.max(1, e.n.tail ?? 1);
          return ok ? 'You go through the middle with the doors open. Glass, and a noise like somebody running a stick along a fence, and then the corner.' : 'It goes badly from the first step.';
        },
      });
      if (held.length) { const f = held[0]; out.push({ key: 'shield', label: `Take ${f.sex === 'f' ? 'her' : 'him'} to the window, where they can see ${f.sex === 'f' ? 'her' : 'him'}.`, hint: 'It buys time. The city does not forgive it.', who: g, run: () => { L.shoot = 0.1; e.n.had.stalled = 1; e.n.had.hostage = 1; did(m, 'hostage'); L.here = e.n.t; shake(e, 10); for (const q of inside(e)) q.stuck = undefined; e.n.had[`rel_${f.id}`] = 1; return 'The voice stops in the middle of a word. {f} is very light, and will not stop apologising. They have pulled back to the corner. There are a few minutes in it.'.replace('{f}', f.name && knows(e, 'who') ? f.name : f.n); } }); }
      out.push({ key: 'up', label: 'Hands up. Nobody dies over this.', run: () => { for (const q of around2(e)) { q.st = 'held'; q.end = 'caught'; } car.v = 0; e.n.had.gave_up = 1; e.n.over = 1; return 'You put the bags down in a row and come out one at a time, holding your hats.'; } });
      return out;
    },
  },
  storm: {
    title: 'They are coming in',
    text: (e) => fmt(e, 'The talking has stopped. That is a bad sign. There are boots on the steps, and somebody is counting under his breath.'),
    opts: (e, st) => T.law.opts(e, st),
  },

  // -------------------------------------------------------------- the street

  tug: {
    title: (e) => (F(e).sex === 'f' ? 'She will not let go' : 'He will not let go'),
    text: (e) => fmt(e, fresh(e, ['{F} has both arms round it and has sat down on the pavement. {M} {is|are} pulling, and {f} is coming along with it.', '{F} has the strap wound round {fhis} wrist. {Fhe} is shouting, and heads are turning.'])),
    opts: (e) => {
      const f = F(e), m = M(e), g = top(e, 'gun', 'nerve');
      const got = () => { hold(e, f); const id = f.has; if (id) { const fx = fixOf(e, id)!; const u = fixNow(e, id).u ?? 0; m.v += fx.goods!.each * u; m.load += fx.goods!.bulk; fixNow(e, id).u = 0; f.has = undefined; } did(m, 'grab'); };
      // a street gives a man two goes at this, and no more
      const lost = () => { e.n.had.pulls = (e.n.had.pulls ?? 0) + 1; if (e.n.had.pulls < 2) { if (e.rng.chance(0.4)) callLaw(e, 'phone', false); return false; } f.st = 'fled'; e.n.had.missed = 1; callLaw(e, 'phone', true); leave(e, false); return true; };
      return [
        { key: 'hit', label: f.sex === 'f' ? 'Hit her.' : 'Hit him.', who: m, p: clamp(chance(e, m, 0.68, 'muscle', 'nerve'), 0.05, 0.96), run: (ok) => { stir(e, 14); if (ok) { got(); hurtFolk(e, f, m); leave(e, false); return 'Once is enough. {Fhe} lets go of it to hold {fhis} face.'; } if (lost()) return '{F} is up and away with it, into a doorway full of people. They close up behind {fhim}.'; halt(e, 'tug', { f: f.id, m: m.id }); return '{Fhe} takes it on the ear and holds on harder.'; } },
        { key: 'gun', label: '"Is it worth it to you? Look at me. Is it?"', who: g, p: clamp(chance(e, g, 0.7, 'gun', 'presence') - (f.brave - 9) * 0.04, 0.05, 0.96), run: (ok) => { stir(e, 8); if (ok) { got(); leave(e, false); return 'It is not worth it to {fhim}. {Fhe} opens {fhis} arms.'; } if (lost()) return 'A window goes up, and then another. {F} is still holding on when half the street comes out to see.'; halt(e, 'tug', { f: f.id, m: m.id }); return '{Fhe} shuts {fhis} eyes and holds on.'; } },
        { key: 'go', label: 'Leave it. Too many people.', run: () => { leave(e, false); e.n.had.missed = 1; return 'You leave {fhim} sitting there with it in {fhis} lap, and walk, and then do not walk.'; } },
      ];
    },
  },
  swerve: {
    title: 'It is going round you',
    text: (e) => fmt(e, 'The driver has seen it. {F} has two wheels on the pavement and is going through the gap with a noise like a saw.'),
    opts: (e) => {
      const f = F(e), d = e.n.men.find((q) => q.post === 'wheel') ?? lead(e), g = top(e, 'gun', 'nerve');
      const stop = () => { f.st = 'held'; e.n.had.stopped = 1; halt(e, 'boxed', { f: f.id, m: lead(e).id }); };
      return [
        { key: 'ram', label: 'Ram it.', who: d, p: clamp(chance(e, d, 0.6, 'wheelman', 'nerve'), 0.05, 0.95), run: (ok) => { e.n.car.fast = Math.max(0, e.n.car.fast - 1); stir(e, 16); shake(e, 8); if (ok) { stop(); return 'You put it into the wall with a sound you feel in your teeth. Your own radiator is steaming.'; } if (e.rng.chance(0.4)) hit(e, d); f.st = 'fled'; e.n.had.missed = 1; leave(e, false); return 'You hit it, and it keeps going, and you do not.'; } },
        { key: 'tyres', label: 'The tyres. Shoot the tyres.', who: g, p: clamp(chance(e, g, 0.52, 'gun', 'nerve'), 0.05, 0.95), run: (ok) => { shot(e); if (ok) { stop(); return 'It goes down on one side like a tired horse, and stops across the tramlines.'; } f.st = 'fled'; e.n.had.missed = 1; leave(e, false); return 'You hit a shop. The car goes round the corner with its horn blowing.'; } },
        { key: 'let', label: 'Let it go.', run: () => { f.st = 'fled'; e.n.had.missed = 1; leave(e, false); return 'It goes. In half a minute it is an ordinary street again with some black marks on it.'; } },
      ];
    },
  },
  boxed: {
    title: 'It has stopped',
    text: (e) => fmt(e, e.way.fixes?.some((f) => f.k === 'truck') ? 'There are two men in the cab behind an inch of glass, and one in the back with the money. The one in the cab is looking at the horn button.' : 'There are two of them in the front seat, and a strongbox between their feet. The one with the shotgun has it pointing at the floor, and is wondering about it.'),
    opts: (e) => {
      const f = F(e), g = top(e, 'gun', 'nerve'), t = top(e, 'talker', 'presence'), truck = e.way.fixes?.some((q) => q.k === 'truck'), id = f.has!;
      const fx = fixOf(e, id)!;
      const free = (open: boolean) => { f.has = undefined; fx.x = f.x - 4; fx.y = f.y; fx.r = f.r; if (open) fixNow(e, id).open = 1; };
      return [
        { key: 'out', label: '"Out. Hands first, then the rest of you."', who: g, p: clamp(chance(e, g, 0.6, 'gun', 'presence') - (f.brave - 9) * 0.03, 0.05, 0.95), run: (ok) => { if (ok) { free(!truck || e.rng.chance(0.55)); stir(e, 6); return truck ? 'They come out, one at a time, and lie down in the road. The one in the back takes a little longer to persuade.' : 'They come out with their hands up and stand by the wall like men waiting for a bus.'; } shot(e); if (e.rng.chance(0.55)) hit(e, g); hurtFolk(e, f, g, e.rng.chance(0.3)); f.st = 'held'; free(!truck); return 'The shotgun comes up. After that it is only noise, and then it is quiet, and somebody is counting how many of you are still standing.'; } },
        { key: 'talk', label: '"It is insured. You are not. Open it, and go and have your breakfast."', who: t, p: clamp(chance(e, t, 0.48, 'talker', 'presence') + (knows(e, 'who') ? 0.12 : 0) - (f.brave - 9) * 0.03, 0.05, 0.95), run: (ok) => { if (ok) { free(true); did(t, 'talk'); steady(e, 6); e.n.tally.kind++; return 'They look at one another. The older one says he has been waiting nineteen years for somebody to put it like that.'; } free(false); fixNow(e, id).lock = Math.max(1, fixNow(e, id).lock ?? fx.lock ?? 1); stir(e, 20); return 'The older one shakes his head and locks the door. You will have to open it yourselves.'; } },
        { key: 'glass', label: 'Never mind them. Open the back.', hint: `With a bar, ${mins(ways(e, M(e), id).filter((q) => q.how !== 'make')[0]?.secs ?? 120)}. They will use the horn.`, run: () => { free(false); fixNow(e, id).lock = Math.max(1, fixNow(e, id).lock ?? fx.lock ?? 1); stir(e, 24); callLaw(e, 'phone', true, 60); return 'The horn starts, and does not stop. {M} {goes|go} to work on the door with a bar.'; } },
      ];
    },
  },
  fumbled: {
    title: 'It has gone wrong',
    text: (e) => fmt(e, fresh(e, ['{M} {has|have} {his} hand on the case, and {f} has {fhis} hand on {ms}. They are both smiling. It cannot last.', 'The two cases have knocked together, and the wrong one has fallen. {F} is looking from one to the other.'])),
    opts: (e) => {
      const f = F(e), m = M(e), t = top(e, 'talker', 'presence');
      const take = () => { hold(e, f); const id = f.has; if (id) { const fx = fixOf(e, id)!; m.v += fx.goods!.each * (fixNow(e, id).u ?? 0); m.load += fx.goods!.bulk; fixNow(e, id).u = 0; f.has = undefined; } };
      return [
        { key: 'sorry', label: '"I am so sorry. Are you hurt? Is that yours, or mine?"', who: t, p: clamp(chance(e, t, 0.4, 'talker', 'presence'), 0.05, 0.95), run: (ok) => { seenBy(e, f); if (ok) { take(); f.st = 'calm'; f.path = undefined; f.go = [['pn', 97, 30]]; f.ri = undefined; did(t, 'switch'); leave(e, false); return '{F} is given a case, and {fhis} hat, and an apology. {Fhe} walks off with two of them.'; } stir(e, 40); f.st = 'alarmed'; halt(e, 'tug', { f: f.id, m: m.id }); return '{F} says, quite loudly, "That is mine."'; } },
        { key: 'grab', label: 'Take it and run.', hint: 'Then it is a robbery, and everybody has seen your face.', who: m, p: clamp(chance(e, m, 0.66, 'muscle', 'nerve'), 0.05, 0.95), run: (ok) => { loud(e); seenBy(e, f); if (ok) { take(); did(m, 'grab'); stir(e, 20); leave(e, false); return '{M} {has|have} it. {F} has a sleeve.'; } halt(e, 'tug', { f: f.id, m: m.id }); return '{F} has hold of it too.'; } },
        { key: 'walk', label: 'Tip your hat. Walk away.', run: () => { e.n.had.missed = 1; f.st = 'calm'; f.go = [['pn', 97, 30]]; f.ri = undefined; leave(e, false); return '{F} brushes {fhis} sleeve, and goes on. {Fhe} has the case in both arms now.'; } },
      ];
    },
  },
  fare: {
    title: 'He has got in',
    text: (e) => fmt(e, '{F} has given the address and sat back with the case on {fhis} knees. {M} {has|have} the flag down. It is eleven blocks.'),
    opts: (e) => {
      const f = F(e), d = M(e), g = top(e, 'gun', 'presence', e.n.men.filter((m) => m.st === 'in' || m.st === 'car'));
      const take = () => { const id = f.has; if (id) { const fx = fixOf(e, id)!; e.n.car.v += fx.goods!.each * (fixNow(e, id).u ?? 0); fixNow(e, id).u = 0; f.has = undefined; } f.st = 'fled'; };
      return [
        { key: 'switch', label: 'Brake hard at a crossing, and help him with his things.', hint: 'He will not know until the bank.', who: d, p: clamp(chance(e, d, 0.46, 'wheelman', 'cunning') + (e.n.had.friend ? 0.12 : e.n.had.doubt ? -0.12 : 0), 0.05, 0.95), run: (ok) => { seenBy(e, f); if (ok) { take(); did(d, 'switch'); leave(e, false); return 'The case goes on the floor, and a case is picked up off the floor. {F} tips a quarter.'; } stir(e, 40); halt(e, 'fumbled', { f: f.id, m: d.id }); return '{F} was thrown forward, and is sitting back, and is looking at the lock on the case.'; } },
        { key: 'round', label: 'Twelve blocks. Stop where the others are standing.', who: g, p: clamp(chance(e, g, 0.62, 'gun', 'presence') + (e.n.had.friend ? 0.12 : e.n.had.doubt ? -0.12 : 0), 0.05, 0.95), run: (ok) => { if (ok) { loud(e); seenBy(e, f); take(); leave(e, false); return 'The door opens on both sides at once. {F} hands the case across like a man passing the salt, and gets out into the wrong street.'; } halt(e, 'wrong_turn', { f: f.id, m: d.id }); return ''; } },
      ];
    },
  },
  no_fare: {
    title: 'He has waved it on',
    text: (e) => fmt(e, '{F} has looked at the cab, and at {m}, and shaken {fhis} head. {Fhe} is going to walk.'),
    opts: (e) => {
      const f = F(e), d = M(e), t = top(e, 'talker', 'presence');
      return [
        { key: 'rain', label: '"It is going to rain, mister. Half fare."', who: d, p: clamp(chance(e, d, 0.4, 'talker', 'presence'), 0.05, 0.95), run: (ok) => { if (ok) { halt(e, 'fare', { f: f.id, m: d.id }); return '{F} looks at the sky, and at {fhis} good hat, and gets in.'; } e.n.had.missed = 1; leave(e, false); return '{F} says {fhe} likes the rain.'; } },
        { key: 'bump', label: 'Then on foot. Go into him at the corner.', who: t, p: clamp(chance(e, t, 0.44, 'talker', 'cunning'), 0.05, 0.95), run: (ok) => { if (ok) { const id = f.has!; const fx = fixOf(e, id)!; t.v += fx.goods!.each * (fixNow(e, id).u ?? 0); t.load += 1; fixNow(e, id).u = 0; f.has = undefined; f.st = 'calm'; did(t, 'switch'); leave(e, false); return 'Two men, two hats and two cases on the pavement. {F} accepts an apology and the wrong one of each.'; } halt(e, 'fumbled', { f: f.id, m: t.id }); return ''; } },
        { key: 'let', label: 'Let him walk.', run: () => { e.n.had.missed = 1; leave(e, false); return 'You all go home separately.'; } },
      ];
    },
  },
});
const around2 = (e: Env): Man[] => e.n.men.filter((m) => m.st === 'in' || m.st === 'car');

// ---------------------------------------------------------------- asking and answering

/** The trouble as it stands, with the man, the stranger and the room it is about put where the words can find them. */
export function atStop(e: Env): { t: Trouble; st: Stop } | undefined {
  const st = e.n.stop;
  const t = st && T[st.k];
  if (!st || !t) return undefined;
  e.m = st.m !== undefined ? e.n.men.find((m) => m.id === st.m) : undefined;
  e.f = st.f !== undefined ? e.n.folk.find((f) => f.id === st.f) : undefined;
  e.r = st.r;
  return { t, st };
}
/** The same night with its own copy of the dice, for looking at a card without disturbing anything. */
export const peek = (e: Env): Env => ({ ...e, rng: new Rng([...e.n.rng] as typeof e.n.rng) });
/** What is on the card: read as often as anybody likes, and always the same. */
export function cardOf(e: Env): { k: string; title: string; text: string; opts: TOpt[] } | undefined {
  const a = peek(e), b = peek(e);
  const at = atStop(a), as = atStop(b);
  if (!at || !as) return undefined;
  const title = typeof at.t.title === 'string' ? at.t.title : at.t.title(a);
  return { k: at.st.k, title, text: at.t.text(a, at.st), opts: as.t.opts(b, as.st).map((o) => ({ ...o, label: fmt(b, o.label) })) };
}
bindReady((e, k) => { const t = T[k]; return t && (t.cast ? t.cast(e) : {}); });

/** The player has said what to do. */
export function choose(e: Env, key: string): boolean {
  const at = atStop(e);
  if (!at) { e.n.stop = undefined; return false; }
  const o = at.t.opts(e, at.st).find((x) => x.key === key);
  if (!o || o.off) return false;
  at.t.text(e, at.st); spend(e);
  const before = e.m;
  e.m = o.who ?? e.m;
  const ok = o.p === undefined || at.st.k === 'box' || at.st.k === 'jam' ? true : e.rng.chance(o.p);
  e.n.stop = undefined;
  const said = o.run(ok);
  if (said) { const s = fmt(e, said, { m: o.who ?? before }); e.n.word = { s, ok: o.p === undefined ? undefined : ok, at: e.n.t }; say(e, s, o.p === undefined ? undefined : ok ? 'good' : 'bad'); } else e.n.word = undefined;
  // a man who cannot walk is a question of his own
  const down = e.n.men.find((m) => m.st === 'in' && m.hurt >= 2 && !m.did.carried && !m.did.left);
  if (!e.n.stop && !e.n.over && down) halt(e, 'downed', { m: down.id });
  e.m = undefined; e.f = undefined; e.r = undefined;
  return true;
}
export { beside, send, sendFolk, lookout };
