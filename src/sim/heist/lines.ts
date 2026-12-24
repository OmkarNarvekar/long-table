// The words of the night that are not a question: what the crew sees and says while the clock runs. A line is a template.
// {m} is the man it is about ("Lou", or "you"), {f} the stranger ("the watchman", or his name when it is known), {r} the room.
// {has|have} picks the verb that goes with {m}; {fhas|fhave} is never needed, because a stranger is never "you".
import { inside, type Env } from './env';
import type { Folk, Man, NightLine } from './types';

const cap = (s: string) => s.replace(/^(["']?)([a-z])/, (_, q, c) => q + c.toUpperCase());

export const manName = (m: Man) => (m.you ? 'you' : m.n);
export const folkName = (e: Env, f: Folk) => (f.name && e.s.known.who ? f.name : f.n);

/** How they leave: with something, or without. */
export const armful = (e: Env): string => (inside(e).some((m) => m.load > 0) ? 'with your arms full' : e.n.car.v ? 'with your hands empty and the car half full' : 'with nothing in your hands');
export function fmt(e: Env, s: string, who: { m?: Man; f?: Folk; r?: string; o?: Man; x?: Record<string, string | number> } = {}): string {
  const m = who.m ?? e.m, f = who.f ?? e.f;
  const room = who.r ?? e.r ?? m?.r;
  const word = (k: string): string | undefined => {
    switch (k) {
      case 'm': return m ? manName(m) : 'somebody';
      case 'ms': return m ? (m.you ? 'your' : `${m.n}'s`) : "somebody's";
      case 'o': return who.o ? manName(who.o) : 'one of the others';
      case 'he': return m?.you ? 'you' : m?.sex === 'f' ? 'she' : 'he';
      case 'him': return m?.you ? 'you' : m?.sex === 'f' ? 'her' : 'him';
      case 'his': return m?.you ? 'your' : m?.sex === 'f' ? 'her' : 'his';
      case 'f': return f ? folkName(e, f) : 'the man';
      case 'fhe': return f?.sex === 'f' ? 'she' : 'he';
      case 'fhim': return f?.sex === 'f' ? 'her' : 'him';
      case 'fhis': return f?.sex === 'f' ? 'her' : 'his';
      case 'fman': return f?.sex === 'f' ? 'woman' : 'man';
      case 'r': return e.p.rooms.find((q) => q.id === room)?.say ?? 'the place';
      case 'street': return e.s.street;
      default: return who.x && k in who.x ? String(who.x[k]) : undefined;
    }
  };
  const out = s.replace(/\{([^{}]+)\}/g, (all, k: string) => {
    if (k.includes('|')) { const [s1, s2] = k.split('|'); return m?.you ? s2 : s1; }
    const key = k[0].toLowerCase() + k.slice(1);
    const got = word(key);
    return got === undefined ? all : key === k ? got : cap(got);
  });
  // a capital after a full stop, whichever name came to stand there
  return cap(out).replace(/([.?!]\s+)([a-z])/g, (_, a, b) => a + b.toUpperCase());
}

/** Write a line in the log of the night. */
export function say(e: Env, s: string, k?: NightLine['k'], who: Parameters<typeof fmt>[2] = {}) {
  e.n.log.push({ t: e.n.t, s: fmt(e, s, who), ...(k ? { k } : {}) });
  if (e.n.log.length > 60) e.n.log.splice(0, e.n.log.length - 60);
}

/** One of several ways of saying it, not the same one twice in a night while there are others. */
export function pickLine(e: Env, key: string, bank: readonly string[]): string {
  const used = (e.n.said ??= {})[key] ?? [];
  const left = bank.map((_, i) => i).filter((i) => !used.includes(i));
  const i = left.length ? e.rng.pick(left) : e.rng.int(0, bank.length - 1);
  e.n.said[key] = left.length ? [...used, i] : [i];
  return bank[i];
}
const mark = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return `t_${h.toString(36)}`; };
/** One of several ways of putting a thing on a card, and not one that has been used tonight. Looking at a card uses nothing up; answering it does. */
export function fresh(e: Env, bank: readonly string[]): string {
  const left = bank.filter((s) => !e.n.had[mark(s)]);
  return (e.said = e.rng.pick(left.length ? left : bank));
}
export function spend(e: Env) { if (e.said) e.n.had[mark(e.said)] = 1; e.said = undefined; }
export function tell(e: Env, key: keyof typeof LINES, k?: NightLine['k'], who: Parameters<typeof fmt>[2] = {}) {
  say(e, pickLine(e, key, LINES[key]), k, who);
}

export const LINES = {
  // ---------------------------------------------------------- getting in
  picked: ['{M} {has|have} {on} open. It took longer than {he} said it would.', 'The lock gives. {M} {puts|put} the pick back in its cloth.', '{On} opens without a sound, and nobody says well done.', '{M} {has|have} it. One pin at a time, with {his} eyes shut.'],
  pick_bad: ['{M} {drops|drop} a pick, and the whole crew listens to where it went.', 'The lock slips back. {M} {starts|start} again from the first pin.', '{M} {swears|swear} at {on} in a whisper.', '{M} {wipes|wipe} {his} hands and {tries|try} it again.'],
  forced: ['{On} comes away from its frame with a crack like a dropped plank.', '{M} {puts|put} the bar in and {leans|lean}. {On} gives all at once.', 'Wood splits. {On} is open, and it will never shut again.'],
  cutters: ['{M} {puts|put} the cutters to {on} and {leans|lean}. It gives with a crack like a knuckle.', 'One bite, and another. {On} hangs open.'],
  glass: ['{M} {cuts|cut} a round out of the glass and {lifts|lift} it away on a sucker.', 'The pane comes out whole. {M} {sets|set} it down like a tray of eggs.'],
  paper: ['The pane comes away in one piece, stuck to a sheet of brown paper. {M} {has|have} treacle to the elbows.', 'There is a sound like a biscuit. {M} {peels|peel} the window out of its frame on the paper.'],
  paper_bad: ['The paper gives, and most of the window goes in without it.', 'It comes away beautifully, except for one piece, which falls three floors of silence onto a tin tray.'],
  smashed: ['The glass goes. It goes on going for what feels like a minute.', 'Glass all over the floor, and under everybody\'s shoes.'],
  walked: ['{On} is on the latch, as promised.', '{On} opens to the hand.'],
  wire: ['{M} {bridges|bridge} the wire and {cuts|cut} behind it. The needle on the box does not move.', '{M} {takes|take} the cover off the alarm box, {looks|look} for a long minute, and {cuts|cut} one wire out of five.'],
  wire_bad: ['{M} {has|have} the cover off and {is|are} counting wires. There is one more than there should be.', '{M} {finds|find} a second pair of wires under the first, and {starts|start} again.'],
  // ---------------------------------------------------------- the box
  dial: ['{M} {has|have} {his} ear to the door and two fingers on the dial.', '{M} {starts|start} on the dial. Nobody is allowed to walk about.'],
  drill: ['The drill bites. It sounds like a dentist two floors down.', '{M} {leans|lean} on the drill, and the brass starts to come out in curls.'],
  peel: ['{M} {starts|start} on the back of the box with a chisel and a hammer wrapped in a sock.', '{M} {gets|get} the bar under a corner of the plate.'],
  soup: ['{M} {soaps|soap} the crack of the door, {pours|pour}, and {tells|tell} everybody to stand somewhere else.', '{M} {hangs|hang} the wet blankets over the box and {asks|ask} for quiet, which is a strange thing to ask for now.'],
  bang: ['It goes with a thump that everybody feels in the teeth. The door hangs on one hinge.', 'A flat, heavy bang, and then plaster coming down for a while.'],
  boxed: ['{On} is open. {M} {holds|hold} the light, and nobody speaks.', 'The handle turns. {M} {stands|stand} back so the others can see.', '{On} swings, heavy and quiet.'],
  // ---------------------------------------------------------- the goods
  bagging: ['{M} {starts|start} on {on}.', '{M} {fills|fill} a sack from {on} and {does|do} not stop to look.'],
  // the same, with people looking on who must not know it is being done
  bagging_covert: ['{M} {turns|turn} {his} back to the room, and {on} gets lighter.', '{M} {drops|drop} a glove beside {on}, and {takes|take} some time picking it up.', '{M} {stands|stand} at {on} with a raincoat over {his} arm.'],
  bagging_paint: ['{M} {is|are} admiring {on}, from closer than people do.', '{M} {has|have} a coat over one arm, and {is|are} standing between {on} and everybody else.'],
  palm: ['{M} {leans|lean} on {on} with both elbows, and the catch gives under {his} sleeve.', '{On} is open by an inch, and only {m} {knows|know} it.'],
  palm_bad: ['The catch clicks. {M} {coughs|cough}, a second too late.', '{Ms} cuff link is caught in {on}. It takes some time, and two people help.'],
  found: ['There is more here than anybody said: {on}.', '{M} {has|have} found {on}.'],
  // ---------------------------------------------------------- the round
  hears: ['{F} has stopped to listen.', '{F} puts down {fhis} cup and turns {fhis} head.', '{F} says, "Who\'s there?" in the voice of a man who hopes nobody is.'],
  back_round: ['{F} goes back to {fhis} round.', '{F} decides it was the pipes.', '{F} shines the lamp about once more and goes.'],
  passed: ['{F} looks in, shows the lamp to all four corners, and goes on.', '{F} goes by close enough to smell the tobacco on {fhim}.', '{F} stands in the doorway, coughs, and moves off.', '{F} tries the handle, as {fhe} does every night, and walks on.'],
  settles: ['{F} sits down again. The chair complains.', '{F} is back in {fhis} chair with the paper.'],
  snores: ['{F} is asleep with {fhis} mouth open.', '{F} turns over in the chair and goes on sleeping.'],
  wakes: ['{F} is awake.', '{F} has woken up, and is looking for {fhis} shoes.'],
  finds: ['{F} has seen {sign}. {Fhe} is not shouting. {Fhe} is walking quickly.', '{F} stands looking at {sign}, and then turns round and hurries.'],
  phoned: ['{F} has got to the telephone.', 'Somewhere in the building a receiver is lifted.'],
  runs_in: ['{F} is running for the telephone.'],
  cop_by: ['The patrolman goes by the end, trying door handles.', 'The patrolman passes, whistling through his teeth.', 'A torch goes along the wall and away. It is only the beat man.'],
  // ---------------------------------------------------------- the law
  bell: ['The bell goes, on the outside wall, loud enough for three streets.', 'The alarm bell starts up and does not stop.'],
  eta: ['Give them {min} minutes.', 'They have {min} minutes to come from the precinct, and they will use fewer.'],
  cars: ['Two cars at the end of the street, with their lights off.', 'Tyres outside, and doors, and somebody giving orders.'],
  // ---------------------------------------------------------- guns out
  in_open: ['{M} {says|say} it once, not loudly. Everybody down, hands where they can be seen.', '{M} {shows|show} the gun and {tells|tell} them all to look at the floor.'],
  held: ['{F} has {fhis} hands up.', '{F} gets down, slowly, minding {fhis} clothes.'],
  sweeps: ['{M} {brings|bring} {f} out of {r} by the collar.', '{M} {finds|find} {f} in {r} and {sits|sit} {fhim} down.'],
  tills: ['{M} {goes|go} along the drawers.', '{M} {is|are} over the counter.'],
  // ---------------------------------------------------------- waiting
  waiting: ['{M} {reads|read} the same line of a newspaper for the fourth time.', '{M} {looks|look} at {his} watch, and then {looks|look} again because {he} did not see it.', 'A woman asks {m} for the time and {gets|get} it.', 'The driver keeps the engine turning over.'],
  in_place: ['Everybody is where they said they would be.'],
  mark_in: ['{F} has come round the corner.', 'There {fhe} is.'],
  missed: ['{F} goes in at the door, and that is that for today.', '{F} has gone. You all stand about for a moment like men who have missed a train.'],
  // ---------------------------------------------------------- leaving
  out: ['Everybody out.', 'That is enough. Everybody out.'],
  in_car: ['{M} {is|are} in the car.', '{M} {gets|get} in and {pulls|pull} the door shut without slamming it.'],
  away: ['The car pulls out at the speed of a man going home.', 'The car goes, and the street is only a street again.'],
} as const satisfies Record<string, readonly string[]>;

/** What a man says when nothing is happening to him, by the kind of man he is. Used once or twice in a night. */
export const TALK: { t?: string; not?: string; mode?: string[]; s: string }[] = [
  { t: 'hotblooded', s: '"What are we waiting for?" says {m}. Nobody answers.' },
  { t: 'hotblooded', s: '{M} has started to whisper loudly.' },
  { t: 'patient', s: '"Slow," says {m}. "Slow gets home."' },
  { t: 'veteran', s: '{M} has gone very quiet and very tidy. The army did that.' },
  { t: 'drinker', s: '{M} has had two to steady himself, and smells of three.' },
  { t: 'gambler', s: '"Five dollars says it is empty," says {m}. Nobody takes it.' },
  { t: 'paranoid', s: '"There was a car at the corner when we came," says {m}, for the second time.' },
  { t: 'superstitious', s: '{M} touches the doorframe before going through it.' },
  { t: 'familyman', s: '"My girl has a tooth coming," says {m}, to nobody.' },
  { t: 'greedy', s: '{M} is adding it up. You can see his lips move.' },
  { t: 'proud', s: '"They told me this could not be done," says {m}.' },
  { t: 'addict', s: '{M} is sweating, and it is not warm.' },
  { t: 'sickly', s: '{M} swallows a cough until his eyes run.' },
  { t: 'honest', s: '"Somebody pays for this, you know," says {m}. "Some insurance man."' },
  { t: 'generous', s: '{M} has brought sandwiches. Nobody can eat one.' },
  { t: 'cruel', s: '{M} would like somebody to walk in. You can tell.' },
  { t: 'excop', s: '"They change shifts on the hour," says {m}. "Nobody comes out at ten to."' },
  { t: 'didtime', s: '{M} looks at every door twice. Prison teaches you doors.' },
  { t: 'collegeman', s: '{M} says it is a question of pressure per square inch, and is asked to stop.' },
  { t: 'trusting', s: '"It is going well," says {m}, and three people tell him to be quiet.' },
];
