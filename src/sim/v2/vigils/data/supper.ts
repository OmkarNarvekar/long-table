// The Grandfathers' supper. Three old ones have asked three young ones to eat with them, and each side is waiting for the same moment, when
// the fish is carried in and everybody looks at it. There are three pairs. The eldest and the young one who wants his chair have each
// arranged, by themselves, to spare the other, and can't say so. The second pair really do hate each other, and would start it. The third
// have come for supper. So each side has a lock with three keys: get the one who'd start it out of his chair, take the weapon away, or show
// whoever leads it what the other one has done for him (four cups that are being kept warm, and a pair of slippers in a car).
import '../../../cards/family/card';
import { Bond, Health, Owes } from '../../../cards/results';
import type { Stage } from '../../../cards/stage';
import { dayOf } from '../../../calendar';
import type { Cast } from '../../../director';
import { Later, NotePart, PersonPart, PlacePart, SumPart } from '../../../directors/parts';
import { die } from '../../../life';
import { age, chron, closeKin, feel, hatred, isAlive, remember } from '../../../world';
import { era, free, me, P, type Person, type World } from '../../kit';
import { by, DeadPart } from '../../scenes/cast';
import { Ends, Keeps, Moves, To, Vigil, type Play, type VigilAnswer } from '../kit';

const play = (s: Stage) => s as Play;
const GUESTS = ['olda', 'oldb', 'newa', 'newb'] as const;
type Guest = (typeof GUESTS)[number];
const old = (k: string) => k.startsWith('old');

// ---------------------------------------------------------------- who sits down

const RANKS = ['boss', 'underboss', 'consigliere', 'capo', 'soldier'];
const years = (w: World, p: Person) => age(w, p);
const strange = (w: World, p: Person) => p.houseId !== me(w).houseId && !closeKin(w, me(w)).includes(p) && hatred(w, p.id, me(w).id) < 10;
const elder = (w: World, p: Person) => p.outfitId !== null && RANKS.includes(p.rank) && years(w, p) >= 56 && strange(w, p);
const younger = (w: World, p: Person) => p.outfitId !== null && RANKS.slice(1).includes(p.rank) && years(w, p) >= 21 && years(w, p) < 42 && strange(w, p);
const heat = (w: World, a: Person, b: Person) => hatred(w, a.id, b.id) + hatred(w, b.id, a.id) * 0.7;
const warm = (w: World, a: Person, b: Person) => feel(w, a.id, b.id).affection + feel(w, b.id, a.id).affection;
/** Everybody young who came in with him: of his own outfit, and not of his house. */
const juniors = (w: World, p: Person) => Object.values(w.people).filter((q) => q.outfitId === p.outfitId && q.houseId !== p.houseId && free(w, q) && younger(w, q));
/** Seven people at one table, and no two of them with the same name. */
const named = (w: World, p: Person, so: Cast) => p.first !== me(w).first && !Object.entries(so).some(([, v]) => { const q = P(w, Number(v)); return !!q && q.id !== p.id && q.first === p.first; });
const outfits = (so: Cast, w: World, ...keys: string[]) => keys.map((k) => P(w, Number(so[k] ?? -1))?.outfitId);
const place = (w: World, id: number) => { const at = (w.killings ?? []).filter((k) => k.victim === id).pop()?.place; return at && at.length > 3 ? at : 'on the way home'; };
const buried = (from: number, to: number) => new DeadPart((p, { w }) => !!p.killer && p.outfitId !== null && p.houseId !== me(w).houseId && w.day - p.died! < 3300 && (p.died! - p.born) / 365 >= from && (p.died! - p.born) / 365 < to, { better: (p, { w }) => 4 - (w.day - p.died!) / 1000 });

// ---------------------------------------------------------------- what gets somebody out of a chair

interface Hook { is: (w: World, p: Person) => boolean; tell: string; speaks: string; say: string; hint: string; goes: string; stays: string; alibi: string; stirs: number }
const has = (p: Person, ...ts: string[]) => ts.some((t) => p.traits.includes(t));
export const HOOKS: Record<string, Hook> = {
  bet: { is: (_w, p) => has(p, 'gambler'), stirs: 4, tell: `There's a racing paper folded under {facing.his} plate, and {facing.he} has been giving prices on which of the dishes gets dropped.`, speaks: `Two to one that he drops the soup.`,
    say: `"{stake} says you can't get to the river and back before the fish."`, hint: `It's eleven streets. {one.He}'d have to go now.`,
    goes: `{one.first} looks at the clock over the door. {one.He} puts {stake} under {one.his} glass, and the street door's still swinging when somebody says that it has never been done.`, stays: `"What would I want with the river?" says {one.first}.`, alibi: `"The river and back. There's {stake} on it."` },
  faith: { is: (_w, p) => has(p, 'devout'), stirs: 7, tell: `{facing.He} shut {facing.his} eyes over the plate before {facing.he} picked up a fork. Nobody else at this end of the table did.`, speaks: `Did anybody say something over this?`,
    say: `"{clergy.one}'s at the side door. He won't come in where there's wine."`, hint: `You couldn't leave a person like that standing in an alley. Some people couldn't.`,
    goes: `{one.first} goes out by the side door with {one.his} hat in {one.his} hand. There's nobody there. {one.He} goes all the way to the {church.one}, to say that {one.he}'s sorry to have been so long.`, stays: `"I've given," says {one.first}. "Tell him that I've given."`, alibi: `"{clergy.gone} wanted {gone.him}."` },
  cask: { is: (_w, p) => has(p, 'drinker', 'addict'), stirs: 4, tell: `{facing.He} smells {facing.his} wine before every mouthful, and puts it down, and has a look at the cellar door.`, speaks: `What do they call this?`,
    say: `"The good stuff's in the cellar. They're shy about it."`, hint: `There are fourteen steps, and a cask at the bottom of them.`,
    goes: `{one.first} goes down to have a look at the label. After a time you can hear {one.him} through the floor, telling somebody about {one.his} mother. There's nobody down there.`, stays: `"I'm all right with this," says {one.first}, who has had one mouthful of it in an hour.`, alibi: `"Down in the cellar. Listen."` },
  lady: { is: (_w, p) => has(p, 'philanderer', 'handsome'), stirs: 5, tell: `{facing.He} has looked at {facing.self} in the back of a spoon, and done something to {facing.his} hair, and looked again.`, speaks: `Is there a mirror out there?`,
    say: `"There's somebody in the side street, asking for you. A grey coat. No name."`, hint: `It's a dark street, and there's a good lamp at the end of it.`,
    goes: `{one.first} wets {one.his} comb in the water jug. {one.He} tells nobody where {one.he}'s going, and everybody knows. There's a cat in the side street. {one.He} walks to the end, in case, and round the corner, in case.`, stays: `"Then it isn't for me," says {one.first}. "They always leave a name."`, alibi: `"Somebody was asking for {gone.him}. In a grey coat."` },
  fear: { is: (_w, p) => has(p, 'coward', 'paranoid'), stirs: 9, tell: `{facing.He} has moved {facing.his} chair until there's a wall behind it, and {facing.he} doesn't eat anything that somebody else hasn't eaten first.`, speaks: `Is there a way out through there?`,
    say: `"I wouldn't have the fish, if I were you."`, hint: `You'd say it quietly, and you wouldn't say why.`,
    goes: `{one.first} goes the colour of the cloth. "I don't feel well," {one.he} tells the whole table, and nobody who looks at {one.him} could doubt it. {one.He} leaves by the washroom window. {one.His} coat's still on its peg.`, stays: `"I like fish," says {one.first}.`, alibi: `"{gone.He} doesn't feel well. You saw the colour of {gone.him}."` },
  debt: { is: (_w, p) => has(p, 'greedy', 'cheap'), stirs: 6, tell: `{facing.He} is working out what all this cost. You can see {facing.his} lips move, and {facing.he} has turned a fork over to see if it's silver.`, speaks: `What do you think this is costing?`,
    say: `"There's a fellow at the side door with money for you. He won't leave it with me."`, hint: `{one.He} wouldn't ask who. {one.He}'d ask how much.`,
    goes: `"How much?" says {one.first}, and {one.he}'s up before you've had to think of a number. {one.He} stands at that side door for twenty minutes with {one.his} hand half out, and then {one.he} goes to look for whoever it was.`, stays: `"Let him keep it till Friday," says {one.first}. You've never heard anybody say that before.`, alibi: `"Somebody had money for {gone.him}."` },
  soft: { is: (_w, p) => has(p, 'generous', 'merciful'), stirs: 6, tell: `{facing.He} has wrapped half of what's on {facing.his} plate in a napkin, for whoever washes the pots.`, speaks: `Does anybody want the end of that?`,
    say: `"There's an old woman out on the step. She's lost."`, hint: `Somebody would have to see her home.`,
    goes: `There isn't an old woman on the step. {one.first} finds one. It takes {one.him} two streets, and she didn't know that she was lost, and {one.he} sees her home all the same.`, stays: `"Then tell her where she is," says {one.first}.`, alibi: `"Seeing an old woman home."` },
  home: { is: (w, p) => { const q = P(w, p.spouse); return p.sex === 'm' && isAlive(q) && q.sex === 'f' && years(w, q) >= 18 && years(w, q) < 41; }, stirs: 5, tell: `There's yellow paint under {facing.his} thumbnail. Somebody has been painting a cot.`, speaks: `What time does this finish?`,
    say: `"They've rung from home. It's started."`, hint: `It'd only work on somebody who was expecting to hear it.`,
    goes: `{one.first} stands up with the napkin still in {one.his} collar. {one.He} shakes hands with the two people nearest to {one.him}, and kisses the cook, and somebody else's hat goes past the window at a run.`, stays: `"What has?" says {one.first}, and goes on with {one.his} plate.`, alibi: `"Home. They rang. It's started."` },
  seat: { is: (_w, p) => has(p, 'proud', 'hotblooded', 'vindictive'), stirs: 2, tell: `{facing.He} has counted the chairs between {facing.his} own and the head of the table. You watched {facing.him} do it twice.`, speaks: `Who did the chairs?`,
    say: `"I thought they'd have put you further up."`, hint: `Somebody who has counted them already would want to hear it said.`,
    goes: `{one.first} folds {one.his} napkin, and lays it over the plate like something that had died there. "I've eaten better than this," {one.he} tells the whole table, "and higher up." The street door shuts so hard that a picture comes down.`, stays: `"I like it here," says {one.first}. "It's near the bread."`, alibi: `"You heard {gone.him}. {gone.He} didn't care for the chair."` },
  car: { is: (w, p) => years(w, p) < 42, stirs: 5, tell: `{facing.He} has put the keys of a new car beside {facing.his} plate, where the spoon goes, and {facing.he} keeps moving them so that they'll catch the light.`, speaks: `You can see it from here, if you lean.`,
    say: `"There are some boys sitting on your car."`, hint: `It'll be under a lamp, where people can look at it.`,
    goes: `{one.first} goes through the passage with {one.his} mouth full. There aren't any boys. There's a cat on the roof, and some marks. {one.He} drives it round to a better street, and then, since {one.he}'s in it, {one.he} goes on driving.`, stays: `"I walked," says {one.first}.`, alibi: `"Seeing to {gone.his} car."` },
  health: { is: () => true, stirs: 10, tell: `{facing.He} has three little bottles in a row beside {facing.his} fork, and {facing.he} takes something out of each of them between mouthfuls.`, speaks: `Feel that. Is that fast?`,
    say: `"Are you all right? You've gone a bad colour."`, hint: `Some go straight to bed. Their own side would want to know who said it.`,
    goes: `"Have I?" says {one.first}. {one.He} puts two fingers on {one.his} own wrist, and looks at the clock. Then {one.he} asks for {one.his} coat in a very small voice, and goes home to bed, and sends for the doctor.`, stays: `"It's the lamp," says {one.first}.`, alibi: `"Home to bed. {gone.He} had a bad colour."` },
};
/** Each of the four has one that's his own, and nobody has another's. */
const hooked = (s: Play) => { const got = new Set<string>(); for (const k of GUESTS) { const p = s.p(k)!, own = Object.keys(HOOKS).find((h) => !got.has(h) && HOOKS[h].is(s.w, p)) ?? ['seat', 'cask', 'debt', 'soft'].find((h) => !got.has(h))!; got.add(own); s.x[`own${k}`] = own; } };

// ---------------------------------------------------------------- the room

const sits = (s: Stage, k: string) => play(s).v.people.includes(s.n(k)) && isAlive(s.p(k));
/** Several ways of saying how the table is. He comes back to it all evening, and it's never the same twice running. */
const lines = (when: (s: Play) => boolean, say: string[]): [(s: Stage) => boolean, string][] => say.map((l, i) => [(s) => { const t = play(s); return t.times('table') % say.length === i && when(t); }, l]);
const left = (s: Play) => GUESTS.filter((k) => sits(s, k));
const keyOf = (s: Play, id: number): Guest | undefined => GUESTS.find((k) => s.n(k) === id);
const looks = (s: Play) => { for (const k of GUESTS) s.x[`in${k}`] = sits(s, k) ? 'yes' : 'no'; };
/** How the table takes it that there's one more empty chair: his own side a little, and the others more, and more each time. */
function rises(s: Play, k: string, by_: number) { const n = GUESTS.length - left(s).length, sung = s.x.sung === s.at; if (sung) return; s.add(old(k) ? 'news' : 'olds', by_ + n * 4); s.add(old(k) ? 'olds' : 'news', Math.round(by_ * 0.6)); }
/** How many things can be done in a course. A fish of that size takes twenty minutes. */
const NEED = [1, 2, 2, 2, 3, 99, 99];
/** That was one of them. Somebody who had been called to the telephone comes back, and somebody who'd run to the river may have as well. */
function tick(s: Stage) {
  const q = play(s); q.x.done = q.n('done') + 1; q.x.all = q.n('all') + 1;
  if (q.x.phoned !== undefined && q.n('all') > q.n('since')) { const id = q.n('phoned'); delete q.x.phoned; q.comes(id); looks(q); }
  // while there are two people at it who've come for their supper, nobody else can quite begin
  const calm = (q.x.inoldb === 'yes' ? 1 : 0) + (q.x.innewb === 'yes' ? 1 : 0), up = [6, 3, 0][calm]; q.add('olds', up); q.add('news', up);
  if (q.n('done') >= NEED[q.at] + q.n('slow')) { q.x.done = 0; q.x.slow = 0; q.pass(1); }
}
const Act = [tick] as const;
const goes = (k: string) => (s: Stage) => { s.x.spot = k; };
const oldOn = (s: Play) => sits(s, 'olda') && s.x.waits === 'yes' && s.x.slip !== 'yes';
const newOn = (s: Play) => sits(s, 'newa') && s.x.loaf === 'guns' && s.x.cup !== 'yes';
const gone = (s: Play, id: number, how: string) => { const k = keyOf(s, id)!; s.leaves(id); s.x.gone = id; s.x.how = how; s.x[`how${k}`] = how; s.x.out ??= id; looks(s); if (how === 'late') { s.add('olds', 12); s.add('news', 12); } if (how === 'health') s.add(old(k) ? 'olds' : 'news', 12); if (how === 'bet') { s.x.runs = id; s.x.runat = s.at; } };

/** The four things that could be said tonight, in this person's ear. Each of them can only be said once: the table has heard it. */
function whispers(s: Play): Record<string, VigilAnswer> {
  const id = s.n('facing'), k = keyOf(s, id), out: Record<string, VigilAnswer> = {}; if (!k) return out; const side = old(k) ? 'olds' : 'news', hard = k === 'olda' || k === 'newa';
  for (const g of GUESTS) {
    const h = String(s.x[`own${g}`]), hook = HOOKS[h]; if (s.x[`spent${h}`] === 'yes') continue; const right = s.x[`own${k}`] === h;
    out[h] = { say: hook.say, hint: hook.hint, of: id, blind: true, does: [new Keeps(`spent${h}`, 'yes')], goes: [
      { odds: (q) => (right ? Math.min(0.97, by('cunning', hard ? 0.62 : 0.85, 0.97)(q) - (hard ? play(q).g(side) * 0.002 : 0)) : hard ? 0.05 : 0.14), does: [(q) => { gone(play(q), id, h); rises(play(q), k, hook.stirs); }, ...Act], ends: hook.goes },
      { does: [new Moves(side, 11), new Moves(old(k) ? 'news' : 'olds', 4), ...Act], ends: hook.stays },
    ] };
  }
  const turn = (h: string) => (h.charCodeAt(0) * 5 + h.charCodeAt(h.length - 1) * 3 + id) % 11, mixed = Object.entries(out).sort(([a], [b]) => turn(a) - turn(b)); for (const [h] of mixed) delete out[h]; Object.assign(out, Object.fromEntries(mixed));
  const mate = k === 'oldb' ? 'newb' : 'oldb', both = !hard && sits(s, mate);
  if (!s.seen(`face:truth${k}`)) out[`truth${k}`] = hard
    ? { say: `Tell {one.him} what's coming in with the fish.`, hint: `You'd find out what {one.he} knew.`, of: id, does: [new Moves(side, 15), new Moves(old(k) ? 'news' : 'olds', 6), (q) => play(q).note(`{one.name} is in it. {one.He} said so.`, id), ...Act], ends: `{one.first} goes on chewing. "I know," {one.he} says. "Sit back a bit."` }
    : { say: `Tell {one.him} what's coming in with the fish.`, hint: both ? `{one.He} wouldn't go without ${k === 'oldb' ? '{newb.first}' : '{oldb.first}'}. {one.He} might say afterwards who told {one.him}.` : `It's an odd thing to be told over a plate. {one.He} might pass it on.`, of: id, why: 'How far your word goes with {one}: your presence, and what {one.he} thinks of you.', goes: [
      { odds: (q) => Math.min(0.9, by('presence', 0.4)(q) + feel(q.w, id, q.you.id).trust * 0.004), does: [(q) => { const t = play(q); if (both) gone(t, t.n(mate), 'truth'); gone(t, id, 'truth'); t.x.told = 'yes'; t.x.teller = id; t.x.toldat = t.at; t.x.lead = t.n(old(k) ? 'olda' : 'newa'); rises(t, k, 9); remember(t.w, id, t.you.id, { kind: 'debt', act: 'v2_supper_told', w: 34 }); }, ...Act],
        ends: both ? `{one.first} puts {one.his} spoon down very carefully. Then {one.he} laughs out loud, and gets hold of ${k === 'oldb' ? '{newb.first}' : '{oldb.first}'} by the arm. "Come out and look at the moon," {one.he} says. They go through the passage arm in arm, and neither of them stops for a hat.` : `{one.first} puts {one.his} spoon down very carefully. "I'll just see what that dog wants," {one.he} says to the table. Nobody else has heard a dog.` },
      { does: [new Moves(side, 10), new Moves(old(k) ? 'news' : 'olds', 6), ...Act], ends: `"At a supper?" says {one.first}, in {one.his} ordinary voice. Two people look round. "Who'd do that at a supper?"` },
    ] };
  if (k === 'newa' && s.has('bread') && s.x.loaf === 'guns' && s.x.loafat === 'newa') out.swap = { say: `Change the loaves, while you're bending down.`, hint: `They're the same size. They don't weigh the same.`, of: id, why: 'Your cunning, and whether anybody\'s listening to something else.', goes: [
    { odds: (q) => Math.min(0.92, by('cunning', 0.36)(q) + (q.x.sung === play(q).at ? 0.3 : 0)), does: [(q) => { q.x.loaf = 'bread'; play(q).uses('bread'); play(q).note('That\'s an honest loaf at {newa}\'s elbow. The other one\'s in the flour barrel.'); }, ...Act], ends: `You drop a fork, and pick it up again. {one.first}'s hand comes back to the loaf and pats it. {one.He} doesn't look at it. Who looks at a loaf?` },
    { does: [new Moves('news', 26), ...Act], ends: `{one.first}'s hand comes down on yours before you've got it off the cloth. "That one's for after," {one.he} says.` },
  ] };
  out.leave = { say: `"Nothing. Enjoy it."`, does: [new To('table')] };
  return out;
}

// ---------------------------------------------------------------- how it comes out

/** Who's found at the table afterwards. `dark`: somebody has put the lamp out. */
function settles(s: Play, o: boolean, n: boolean) {
  const { w, rng } = s, dark = s.x.last === 'lamp', saved = s.n('pulled'), dead: number[] = [];
  const risk: [string, number][] = [...(o ? [['newa', 0.9], ['young', s.x.cup === 'yes' ? 0.8 : 0.5], ['newb', 0.4]] as [string, number][] : []), ...(n ? [['olda', 0.9], ['eldest', s.x.slip === 'yes' ? 0.85 : 0.6], ['oldb', 0.4]] as [string, number][] : []), ...(o && n ? [['waiter', 0.45]] as [string, number][] : [])];
  for (const [k, p] of risk) { const id = s.n(k); if (id !== saved && isAlive(s.p(k)) && (['eldest', 'young', 'waiter'].includes(k) || sits(s, k)) && rng.chance(dark ? p * 0.6 : p)) dead.push(id); }
  // somebody who came to do it did it: it's never nobody
  if (!dead.length) { const k = n ? (sits(s, 'olda') && s.n('olda') !== saved ? 'olda' : 'eldest') : sits(s, 'newa') && s.n('newa') !== saved ? 'newa' : 'young'; dead.push(s.n(k)); }
  const names = dead.map((id) => w.people[id]), at = s.say('at the long table in {place}');
  chron(w, { kind: 'murder', head: `${names.length === 1 ? 'One' : names.length === 2 ? 'Two' : names.length === 3 ? 'Three' : 'Four or more'} dead at a supper`, text: `${names.map((p) => `${p.first} ${p.last}`).join(', ')}: found ${at}, with the fish still on it. The police would like to hear from anybody who had the soup.`, people: dead, houses: names.map((p) => p.houseId), weight: 5, public: true });
  for (const id of dead) die(s.c, w.people[id], 'murder', undefined, { place: at });
  // somebody thinks that they know, and they're nearly right
  const blame = (k: string, by_: string) => { const p = s.p(k), q = s.p(by_); if (p?.died !== undefined && isAlive(q)) for (const r of closeKin(w, p).filter((t) => isAlive(t) && t.id !== s.you.id).slice(0, 2)) remember(w, r.id, q.id, { kind: 'wound', act: 'killed_kin', w: 30, victim: p.id }); };
  blame('olda', 'newa'); blame('eldest', 'newa'); blame('newa', 'olda'); blame('young', 'olda'); blame('oldb', 'newa'); blame('newb', 'olda');
  s.x.dead = dead.length; s.x.fell = 'yes'; const oldest = ['eldest', 'olda', 'oldb'].find((k) => dead.includes(s.n(k))), youngest = ['young', 'newa', 'newb'].find((k) => dead.includes(s.n(k)));
  if (oldest) s.x.deadold = s.n(oldest); if (youngest) s.x.deadnew = s.n(youngest);
  for (const p of names) s.mark(`{one.name}, {one.age}, ${p.outfitId === null ? 'of {one.hood}' : 'of {one.outfit}'}, was found at the table.`, p.id);
}
/** The fish is on the table. */
function serves(s: Play) {
  const o = oldOn(s), n = newOn(s);
  if (!o && !n) { s.end(s.x.cup === 'yes' && s.x.slip === 'yes' ? 'coffees' : s.x.loaf === 'bread' || s.x.waits === 'no' ? 'bread' : 'fish'); return; }
  const alone = n && !o && !sits(s, 'olda') && !sits(s, 'oldb'); if (alone) { s.x.pulled = -1; }
  settles(s, o, n); s.end(alone ? 'table' : o && n ? 'both' : o ? 'old' : 'new');
}
/** Too soon, and nobody was ready: the ones who meant it, and whoever was in the way. */
function early(s: Play) { const o = sits(s, 'olda') && s.x.waits === 'yes', n = s.x.loaf === 'guns' && sits(s, 'newa'); settles(s, o || !n, n); s.end('early'); }
/** Whoever got up because of him, and is still about. */
const thanks = (s: Stage) => { const t = play(s); for (const k of GUESTS) if (t.x[`how${k}`] !== undefined && isAlive(t.p(k)) && !sits(t, k)) t.mark(`{one.name} got up from that table, because of something that you said.`, t.n(k)); };

export const SUPPER_NIGHT = new Vigil('supper', {
  name: 'The supper', about: 'Three old ones, three young ones, and a fish that both sides are waiting for. You\'re the only one at the table whom all of them believe.',
  cast: {
    eldest: new PersonPart({ life: true, age: [60, 95], also: (p, { w }) => elder(w, p) && p.rank !== 'soldier' && juniors(w, p).length > 0, better: (p, { w }) => (p.rank === 'boss' ? 5 : p.rank === 'capo' ? 1 : 3) * (p.outfitId === me(w).outfitId ? 4 : 1) * (1 + Math.max(0, ...juniors(w, p).map((q) => warm(w, p, q))) / 40) }),
    young: new PersonPart({ life: true, age: [21, 41], also: (p, { w }, so) => younger(w, p) && named(w, p, so) && p.outfitId === outfits(so, w, 'eldest')[0] && p.houseId !== P(w, Number(so.eldest))?.houseId, better: (p, { w }, so) => Math.max(1, 20 + warm(w, P(w, Number(so.eldest))!, p) + (['chair', 'rise'].includes(p.ambition.kind) ? 25 : 0) + (p.rank === 'soldier' ? 0 : 20)) }),
    olda: new PersonPart({ life: true, age: [54, 95], also: (p, { w }, so) => elder(w, p) && named(w, p, so) && !outfits(so, w, 'eldest').includes(p.outfitId) && juniors(w, p).length > 0 && p.born >= P(w, Number(so.eldest))!.born, better: (p, { w }) => 1 + Math.max(0, ...juniors(w, p).map((q) => heat(w, p, q))) }),
    newa: new PersonPart({ life: true, age: [21, 41], also: (p, { w }, so) => younger(w, p) && named(w, p, so) && p.outfitId === outfits(so, w, 'olda')[0] && p.houseId !== P(w, Number(so.olda))?.houseId, better: (p, { w }, so) => 1 + heat(w, P(w, Number(so.olda))!, p) ** 1.5 }),
    oldb: new PersonPart({ life: true, age: [54, 95], also: (p, { w }, so) => elder(w, p) && named(w, p, so) && !outfits(so, w, 'eldest', 'olda').includes(p.outfitId) && juniors(w, p).length > 0 && p.born >= P(w, Number(so.eldest))!.born, better: (p, { w }) => 1 + Math.max(0, ...juniors(w, p).map((q) => warm(w, p, q))) }),
    newb: new PersonPart({ life: true, age: [21, 41], also: (p, { w }, so) => younger(w, p) && named(w, p, so) && p.outfitId === outfits(so, w, 'oldb')[0] && p.houseId !== P(w, Number(so.oldb))?.houseId, better: (p, { w }, so) => Math.max(1, warm(w, P(w, Number(so.oldb))!, p) + 5) }),
    place: new PlacePart({ also: (v, { w }, so) => v.kind === 'restaurant' && free(w, P(w, v.proprietor)) && years(w, P(w, v.proprietor)!) >= 24 && !Object.values(so).includes(v.proprietor!), better: (v, { w }) => (v.hood === me(w).hood ? 6 : 1) }),
    cook: new PersonPart({ age: [24, 90], also: (p, { w }, so) => w.venues.find((v) => v.id === Number(so.place))?.proprietor === p.id }),
    waiter: new PersonPart({ life: true, age: [19, 52], also: (p, { w }, so) => p.outfitId === outfits(so, w, 'eldest')[0] && ['soldier', 'associate'].includes(p.rank) && p.houseId !== me(w).houseId && named(w, p, so), better: (p) => 1 + p.skills.nerve }),
    graveold: buried(50, 95), graveyoung: buried(18, 36),
    whereold: new NotePart(({ w }, so) => place(w, Number(so.graveold))), whereyoung: new NotePart(({ w }, so) => place(w, Number(so.graveyoung))),
    stake: new SumPart(({ w }) => era(w, 20)),
  },
  later: { teller: new Later(), lead: new Later(), facing: new Later(), gone: new Later(), runs: new Later(), phoned: new Later(), caller: new Later(), pulled: new Later(), deadold: new Later(), deadnew: new Later(), out: new Later() },
  title: `The supper`, where: `{place}, in {place.hood}: {now}`,
  clock: (s) => ['Wine', 'Antipasto', 'Soup', 'Pasta', 'The fish', s.x.sent === 'yes' || s.x.from ? 'The fish again' : 'Salad', 'Coffee'], clockTip: 'The courses. There\'s time for about two things in each of them, and looking at somebody costs nothing.',
  gauges: {
    olds: { label: 'The old ones', tip: 'How the old side of the table feels. An empty chair opposite, a lie that didn\'t work or somebody who keeps getting up will make it worse. A glass, a song and people who are enjoying their food make it better. When they\'ve had enough of waiting they won\'t wait for the fish.', start: (s) => (s.x.from ? 46 : 22), words: [[24, 'eating'], [49, 'looking at the chairs'], [74, 'counting heads'], [99, 'hands off the table'], [100, 'now']], red: ['above', 72] },
    news: { label: 'The young ones', tip: 'How the young side of the table feels. The same things move it, and an old one who leaves in a hurry moves it most.', start: (s) => (s.x.from ? 46 : 22), words: [[24, 'eating'], [49, 'looking at the chairs'], [74, 'counting heads'], [99, 'hands off the table'], [100, 'now']], red: ['above', 72] },
  },
  things: {
    cup: { label: 'A coffee cup, warm', tip: 'It\'s one of four that were ordered afterwards, by somebody who came back alone. There\'s a person at the table who thinks that there were only ever three.' },
    slipper: { label: 'One slipper', tip: 'It was on the back seat of a car, with another one like it and a rug. It belongs to somebody at the table.' },
    bread: { label: 'A loaf, under your jacket', tip: 'It\'s the same size as the one on the table that nobody has cut. This one\'s bread.' },
  },
  sets: (s) => {
    for (const k of ['eldest', 'olda', 'oldb', 'young', 'newa', 'newb']) s.comes(s.n(k));
    const y = s.p('young')!, rings = [P(s.w, y.spouse), P(s.w, y.mother)].find((p) => free(s.w, p)); if (rings) s.x.caller ??= rings.id;
    // put on by itself, from the Back Room or the check, it begins in any of the ways that the story can begin it
    if (s.v.run === undefined && s.x.from === undefined) { s.x.from = s.rng.pick(['', '', '', 'table', 'kerb']); if (s.x.from === 'kerb') s.x.drives = 'yes'; s.x.knows ??= s.rng.pick(['', '', 'cups', 'slippers']); }
    hooked(s); looks(s); s.x.waits = 'yes'; s.x.loaf = 'guns'; s.x.loafat = 'newa'; s.x.plan = s.rng.pick(['chairs', 'chairs', 'cups', 'kitchen']); s.x.spot = 'table'; s.x.done = 0; s.x.slow = 0; s.x.all = 0;
    if (s.x.late !== undefined) { const id = s.n('late'); if (keyOf(s, id)) { gone(s, id, 'late'); } }
    if (s.x.knows === 'cups' || s.x.peek === 'cups') s.x.cupknown = 'yes'; if (s.x.knows === 'slippers' || s.x.peek === 'slippers' || s.x.from === 'kerb') s.x.slipknown = 'yes';
    if (s.x.cupknown === 'yes') s.note('{eldest} came back on {eldest.his} own, after the market, and ordered four more coffees.', s.n('eldest'));
    if (s.x.list === 'yes') s.note('You\'d swear that nobody has told {oldb} and {newb}. Those two have come for their supper.');
    if (s.x.slipknown === 'yes') s.note('There\'s a rug in the back of {young}\'s car, and a pair of old slippers. They aren\'t {young.his} size.', s.n('young'));
    if (s.x.from) { s.v.at = 4; s.x.sent = 'yes'; if (s.x.from === 'kerb') s.gets('slipper'); s.to(s.x.from === 'kerb' ? 'kerb' : 'raw'); }
    else if (sits(s, 'olda') && sits(s, 'newa')) s.note('{olda} is waiting for the fish, and so is {newa}. Neither of them knows about the other.');
  },
  first: 'start', hub: (s) => String(s.x.spot ?? 'table'),
  beats: {
    start: {
      words: `They've put one long table down the middle of {place}, and turned the key in the street door. {eldest.name} is at the head, with {young.first} at {eldest.his} right hand. The rest of the old ones are down one side and the young ones are down the other, and everybody has been put across from whoever they came with. You're at the foot. The kitchen's on your left, and the passage is on your right, and nobody can look at a door without looking past you.`,
      says: { who: 'eldest', t: `Nobody talks business until the coffee.` }, who: 'eldest', mood: 'respect',
      answers: {
        napkin: { say: `Put your napkin on your knee.`, hint: `You've sat down. That's a promise, in some houses.`, does: Act },
        count: { say: `Look at the jackets.`, hint: `It's warm, with the oven going. People take things off to eat.`, does: [(q) => play(q).note('There\'s bread for everybody, and there\'s one round loaf at {newa}\'s elbow that came in a box of its own. Nobody has cut it.', q.n('newa')), new Moves('news', 3), ...Act], ends: `[inoldb:yes? {oldb.first} is in shirtsleeves.|The oven is making the wall sweat.][innewb:yes?  {newb.first} has hung {newb.his} jacket on the chair.|] Everybody else is buttoned up to eat soup. On the cloth in front of {newa.first} there's a round loaf that came in a box of its own.` },
        grace: { say: `"Would somebody say something over it first?"`, hint: `They'd all have to look at their plates at once.`, does: [new Moves('olds', -8), new Moves('news', -8), ...Act], ends: `{oldb.first} says it, and goes on for some time, and thanks everybody by name, with the dead ones as well. Five people have a good look at each other from under their eyebrows.` },
      },
    },
    raw: {
      words: `You've had the antipasto and the soup and two helpings of the macaroni, and you were thinking how well it had all gone. Then the kitchen door opens, and {waiter.first} comes out with the fish, and you happen to be looking at the table instead.\n\n[inoldb:yes? {oldb.first} is looking at the fish.|][innewb:yes?  So is {newb.first}.|] [inolda:yes? {olda.first} is looking at {eldest.first}'s chin.|] [innewa:yes? {newa.first} has put a hand flat on a round loaf that nobody has cut all night.|] And {waiter.first} has a twelve-pound bass on one arm, because the other hand's under the cloth.\n\nIt goes on for about as long as a sneeze.`,
      says: { who: 'eldest', t: `That's raw. Take it back.` }, who: 'eldest', mood: 'hard',
      answers: {
        look: { say: `Look at {eldest}.`, hint: `{eldest.He} hasn't so much as put a fork in it.`, does: [(q) => play(q).note('{eldest} sent the fish back without tasting it.', q.n('eldest')), new To('table')], ends: `{eldest.first}'s looking at you already. "Twenty minutes," {eldest.he} says. "For one that size." Then {eldest.he} asks somebody for the salt.` },
        hands: { say: `Look at everybody's hands.`, hint: `They're all coming back onto the table, one at a time.`, does: [(q) => play(q).note('{olda} is waiting for the fish, and so is {newa}. So is the waiter.'), new To('table')], ends: `[innewa:yes? {newa.first} takes {newa.his} off the loaf, and wipes it.|][inolda:yes?  {olda.first}'s had a napkin in it.|][inoldb:yes?  {oldb.first} is holding both of {oldb.his} out, about so far apart, to show the size of a fish that got away.|] {waiter.first}'s are under the cloth and the bass.` },
        drink: { say: `Drink your wine.`, hint: `Nobody has seen you see it.`, does: [new Moves('olds', -8), new Moves('news', -8), new To('table')], ends: `You drink it. It's not bad. You find that you've counted the steps to the kitchen, and the steps to the street, and that they come to the same.` },
      },
    },
    kerb: {
      words: `You've been sitting in {young.first}'s car since the soup, with the engine running. You put a hand behind you for the rug, and there's a pair of slippers in it. They're old ones, with the backs trodden down, and they aren't {young.first}'s size. They've been fetched from somebody's house.\n\nThrough the window you can see the whole table, and {waiter.first} coming out of the kitchen with a fish on one arm. The other hand's under the cloth. [innewa:yes? {newa.first} has {newa.his} hand on a loaf.|] At the head, {eldest.name} looks at the fish, and says something, and it goes back in. There's an empty chair at the foot.`,
      who: undefined,
      answers: {
        in: { say: `Take one of the slippers, and go in.`, hint: `That chair was for you. They've laid a place.`, does: [new Moves('news', 10), new To('table')], ends: `"You're late," says {eldest.first}, very pleased. {young.first} looks at you, and at the street, where there's nobody in {young.his} car.` },
        round: { say: `Go round by the kitchen.`, hint: `There's a yard, and a door with a light over it.`, does: [goes('kitchen'), new To('kitchen')] },
        drive: { say: `Drive home.`, hint: `It's a good car. You'd have to leave it somewhere.`, hard: true, sure: 'Leave them to it?', does: [(q) => { settles(play(q), oldOn(play(q)), newOn(play(q))); }, new Ends('street')] },
      },
    },
    table: {
      words: [
        ...lines((s) => s.g('olds') > 72 || s.g('news') > 72, [
          `Everybody's sitting up very straight. It's like having your photograph taken. You could drop a spoon now, and there'd be people all over the floor before it had finished ringing.`,
          `{eldest.first} has put down {eldest.his} fork. So has {young.first}. They did it at the same moment, and then they each saw that the other one had.`,
          `Somebody's chair creaks, and six people look to see whose. It was yours.`]),
        ...lines((s) => s.at === 0 && s.x.how !== 'late' && s.x.inoldb === 'yes' && s.x.innewb === 'yes', [
          `The wine goes round. {oldb.first} says that it isn't bad, and {newb.first} says that it's terrible, and they both have some more. In front of everybody else there's a full glass.`,
          `{eldest.first} is asking after people's mothers. Everybody's mother is very well. It takes some time to get round the table.`]),
        ...lines((s) => s.at === 0, [
          `"It'll be a puncture," somebody says, about the empty chair. They all think about punctures. {eldest.first} asks {waiter.first} to pour the wine, and nobody drinks it.`,
          `{eldest.first} is asking after people's mothers. Everybody's mother is very well. Nobody asks about the empty chair.`]),
        ...lines((s) => s.at === 1 && sits(s, 'olda'), [
          `Peppers, and anchovies, and something with beans in it. {waiter.first} puts {olda.first}'s plate down from the wrong side. In any other place in the city {olda.first} would have said something about that.`,
          `They're talking about the price of ice. It's the sort of thing that people talk about on a stair, when there's a coffin coming down it.`,
          `There's one anchovy left on the big dish. Everybody has offered it to everybody else. It's in the middle of the table, and nobody's going to be the first to put out a hand.`]),
        ...lines((s) => s.at === 1, [
          `They're talking about the price of ice. It's the sort of thing that people talk about on a stair, when there's a coffin coming down it.`,
          `There's one anchovy left on the big dish. Everybody has offered it to everybody else. It's in the middle of the table, and nobody's going to be the first to put out a hand.`]),
        ...lines((s) => s.at === 2 && s.x.waits === 'yes', [
          `The soup's very hot. {waiter.first} stands behind {eldest.first}'s chair and waits, and {eldest.first} asks {waiter.him} for the salt.`,
          `{young.first} has cooled {eldest.first}'s soup for {eldest.him} before {young.he} blew on {young.his} own. Then {young.he} looks round, to see if anybody noticed.`,
          `{waiter.first} is behind {eldest.first}'s chair again. {eldest.first} would like some more salt. It's next to {eldest.his} plate.`]),
        ...lines((s) => s.at === 2, [
          `There's no noise in {place} but spoons. [inolda:yes? {olda.first}|{eldest.first}] looks round for {waiter.first}, and looks round again.`,
          `{young.first} has cooled {eldest.first}'s soup for {eldest.him} before {young.he} blew on {young.his} own. Then {young.he} looks round, to see if anybody noticed.`]),
        ...lines((s) => s.at === 3 && s.x.inoldb === 'yes', [
          `The macaroni. {oldb.first} has a second helping, and sends a message to the kitchen about it. {young.first} is moving {young.his} from one side of the plate to the other.`,
          `{eldest.first} wants a lemon. {eldest.He} wants a clean fork, and that window shut, and then {eldest.he} wants it open. {eldest.He} has never asked anybody for so much in {eldest.his} life.`,
          `Everybody stops talking at the same time. "Angel going over," says {oldb.first}, as people do. Nobody else looks up.`]),
        ...lines((s) => s.at === 3, [
          `{eldest.first} wants a lemon. {eldest.He} wants a clean fork, and that window shut, and then {eldest.he} wants it open. {eldest.He} has never asked anybody for so much in {eldest.his} life.`,
          `It's good macaroni, and it's going cold on every plate but one. {cook.first} has looked round the door twice to see what's the matter with it.`]),
        ...lines((s) => s.x.inoldb === 'yes' && s.x.innewb === 'yes', [
          `Nobody's talking but {oldb.first} and {newb.first}. Everybody else is listening to the pan.`,
          `"How's the car?" {eldest.first} asks {young.first}. {young.first} says that it's running very well. It's the longest conversation that they've had in a year.`,
          `{oldb.first} wants to know who's having the head. {oldb.He} asks each of them in turn. Each of them says that {oldb.he} can have it.`]),
        ...lines(() => true, [
          `Nobody's talking. You can hear the fish in the pan, and the clock, and somebody's chair.`,
          `"How's the car?" {eldest.first} asks {young.first}. {young.first} says that it's running very well. It's the longest conversation that they've had in a year.`,
          `{cook.first} has started to sing in the kitchen, very low. It's what people do when they've been told not to come out.`]),
      ],
      answers: (s) => {
        const out: Record<string, VigilAnswer> = {};
        for (const k of left(s)) out[k] = { say: `{one.name}.`, hint: old(k) ? `{one.age}, of {one.outfit}.` : `{one.age}, of {one.outfit}. The hair has just been cut.`, of: s.n(k), spot: `seat${k}`, does: [new Keeps('facing', s.n(k)), new To('face')] };
        out.eldest = { say: `{eldest.name}, at the head.`, hint: `{eldest.He} asked you to come. {eldest.He} hasn't said why again.`, spot: 'seateldest', does: [new To('eldest')] };
        out.young = { say: `{young.name}, at {eldest.his} right hand.`, hint: `{young.He} asked you as well.`, spot: 'seatyoung', does: [new To('young')] };
        out.up = { say: `Get up.`, hint: `The kitchen's on your left, and there's a telephone in the passage.`, spot: 'door', does: [new To('up')] };
        out.glass = { say: `Tap your glass with a fork.`, hint: `They'd all stop, and look at you.`, spot: 'glass', does: [new To('glass')] };
        out.eat = { say: `Eat.`, hint: `It's good, and somebody ought to.`, spot: 'dish', does: [new Moves('olds', -6), new Moves('news', -6), ...Act], ends: [
          [(q) => play(q).at <= 1, `You eat. The peppers are very good. People watch you do it, and one or two of them try a bit of theirs.`], [(q) => play(q).at === 2, `You finish it, and wipe round the plate with bread. {cook.first} sees that, from the door, and goes away happier.`], [(q) => play(q).at === 3, `You have some more. "You see?" says {eldest.first} to {young.first}. "There's somebody with nothing on {you.his} mind."`], `There's only bread left to eat. You eat it. It gives everybody something to look at.`] };
        return out;
      },
    },
    face: {
      words: (() => { const lines: [(s: Stage) => boolean, string][] = []; const STANCE: Record<Guest, string> = {
        olda: `{facing.He} hasn't touched the wine. [waits:yes? Each time that the kitchen door opens, {facing.he} looks to see what {waiter.first} has got in {waiter.his} hands.|{facing.He} keeps looking at the kitchen door, and {waiter.first} keeps not coming through it.]`,
        newa: `{facing.He} has cut everything up small and eaten none of it. [loafat:newa? One of {facing.his} hands stays beside a round loaf that nobody has cut.|{facing.He} keeps feeling about on the cloth, for a loaf that isn't there any more.]`,
        oldb: `{facing.He}'s on {facing.his} second helping, and {facing.he} wants to know if you're leaving that.[innewb:yes?  {facing.He} has told {newb.first} twice how they used to do it at home.|]`,
        newb: `{facing.He}'s laughing at something with {facing.his} mouth full.[inoldb:yes?  It's something that {oldb.first} said.|]` };
        for (const k of GUESTS) for (const h of Object.keys(HOOKS)) lines.push([(s) => s.x.facing === s.x[k] && s.x[`own${k}`] === h, `{facing.name} is {facing.age}. ${HOOKS[h].tell}\n\n${STANCE[k]}`]); return lines; })(),
      says: { who: 'facing', t: Object.keys(HOOKS).map((h) => [(s: Stage) => { const k = keyOf(play(s), s.n('facing')); return !!k && s.x[`own${k}`] === h; }, HOOKS[h].speaks] as const) },
      who: 'facing', mood: (s) => { const k = keyOf(s, s.n('facing')); return k === 'olda' ? 'hard' : k === 'newa' ? 'wary' : 'warm'; },
      answers: whispers,
    },
    eldest: {
      words: [
        [(s) => s.x.waits === 'yes' && s.x.slip !== 'yes', `{eldest.name} is {eldest.age}. {eldest.He} eats what's put in front of {eldest.him}, all of it, like somebody whose mother is watching. The salt's next to {eldest.his} plate, and {eldest.he} has sent {waiter.first} for it three times.`],
        [(s) => s.x.waits !== 'yes' && s.x.slip !== 'yes', `{eldest.name} has looked round twice for {waiter.first}, who isn't there. {eldest.He} doesn't look sorry about it. {eldest.He} looks like somebody who has put down a heavy bag.`],
        [(s) => s.x.slip === 'yes', `{eldest.name} has something in {eldest.his} lap, under the napkin, and {eldest.he} has got one hand on it. {eldest.He} has started to eat as if {eldest.he} liked it.`],
      ],
      says: { who: 'eldest', t: [[(s) => s.x.slip !== 'yes', `Eat. It's paid for.`], [(s) => s.x.slip === 'yes', `They were my wife's idea, the slippers.`]] }, who: 'eldest', mood: (s) => (s.x.slip === 'yes' ? 'warm' : 'respect'),
      answers: {
        salt: { say: `"You've asked for the salt three times."`, if: (s) => s.x.waits === 'yes', once: true, hint: `You'd say it to your plate.`, does: [(q) => play(q).note('{eldest} isn\'t going to give the word. {eldest.He} sends {waiter} for things so that {waiter.he} can\'t do anything else.', q.n('eldest')), ...Act], ends: `"As long as I'm asking {waiter.him} for the salt," {eldest.first} says to {eldest.his} own plate, "{waiter.he} can't be doing anything else. {waiter.He} goes by me. I've only to nod." {eldest.He} moves {eldest.his} head about in {eldest.his} collar. "At my age the neck gets stiff."` },
        up: { say: `"Come outside with me and have a cigar."`, once: true, hint: `If {eldest.he} wasn't in the chair, there'd be nobody to wait for.`, does: [(q) => { play(q).x.saidold = 'yes'; play(q).note('"If I get up, {olda} does it for me." {eldest} said that.', q.n('eldest')); }, ...Act], ends: `"If I get up," says {eldest.first}, "{olda.first} does it for me."` },
        four: { say: `"There are four more cups in the oven."`, once: true, if: (s) => s.x.cupknown === 'yes', hint: `{eldest.He} never said a word to you about those.`, does: [(q) => play(q).note('{young} ought to see one of those cups. {young.He} wouldn\'t believe it from {eldest}.', q.n('young')), ...Act], ends: `{eldest.first} stops with the glass halfway. "I said three because {olda.first} was carrying the parcels," {eldest.he} says. "I read it out twice, and I looked at you. What more could I do?" {eldest.He} looks sideways at {young.first}. "{young.He}'d never believe it from me."` },
        slipper: { say: `Put the slipper down beside {eldest.his} plate.`, needs: 'slipper', hint: `They look like somebody's size.`, does: [new Keeps('slip', 'yes'), new Moves('olds', -24), (q) => { play(q).uses('slipper'); q.x.waits = 'no'; play(q).note('{eldest} has seen the slipper, and sent {waiter} home.', q.n('eldest')); }, ...Act], ends: `{eldest.first} looks at it for so long that you think {eldest.he} hasn't understood. "{young.He}'s been to my house," {eldest.he} says. "{young.He} went to my house and asked for my slippers." It goes into {eldest.his} lap, under the napkin. Then {eldest.he} turns round. "Go home, {waiter.first}," {eldest.he} says. "Somebody else can carry the fish."` },
        leave: { say: `"It's very good."`, does: [new To('table')] },
      },
    },
    young: {
      words: [
        [(s) => s.x.cup !== 'yes', `{young.name} is where {young.he} can hear {eldest.first} breathing. {young.He} fills {eldest.his} glass, and takes the bones out of an anchovy and puts it on {eldest.his} plate, and {young.he} doesn't look at {eldest.him} while {young.he}'s doing it.`],
        [(s) => s.x.cup === 'yes', `{young.name} is turning a coffee cup round by the handle. {young.He} has pulled that loaf across the cloth until it's in front of {young.him}, and {young.he} has put {young.his} elbow on it.`],
      ],
      says: { who: 'young', t: [[(s) => s.x.cup !== 'yes' && s.x.drives === 'yes', `You said that you'd be outside.`], [(s) => s.x.cup !== 'yes' && s.x.drives !== 'yes', `You're not eating.`], [(s) => s.x.cup === 'yes', `Is it good coffee, here?`]] }, who: 'young', mood: (s) => (s.x.cup === 'yes' ? 'grief' : 'wary'),
      answers: {
        three: { say: `"What was that about the coffee?"`, once: true, hint: `"We won't be stopping for the coffee." You've been thinking about it ever since.`, does: [(q) => play(q).note('The young ones know that {eldest} ordered three coffees. It\'s why they brought the loaf.', q.n('young')), ...Act], ends: `"I know somebody on the market," says {young.first}. {young.He} holds a finger up for each of them, down by the edge of the table, where only you can see. "Seven soups. Three coffees. What would you have done? I went out and bought a loaf of bread."` },
        up: { say: `"Come and show me this car of yours."`, once: true, hint: `It's {young.his} loaf. If {young.he} wasn't there to break it, who would?`, does: [(q) => { play(q).x.saidnew = 'yes'; play(q).note('"{newa} would do it without me." {young} said that.', q.n('young')); }, ...Act], ends: `"And leave {newa.first} alone with my bread?" says {young.first}. "{newa.He} wouldn't wait to be asked."` },
        rug: { say: `"Whose slippers are those, in your car?"`, once: true, if: (s) => s.x.slipknown === 'yes', hint: `{young.He} never said a word to you about those.`, does: [(q) => play(q).note('{young} has told the others that nobody\'s to touch {eldest}. {eldest.He} was going to be driven off somewhere, in the warm. {eldest.He} ought to see one of those slippers.', q.n('eldest')), ...Act], ends: `{young.first} goes red to the ears. "{eldest.He}'s got bad feet," {young.he} says. "I've told them, nobody lays a hand on {eldest.him}. {eldest.He} gets into the car. There's a house with a garden, and {eldest.he} can sit in it and hate me. Why do you think I wanted somebody who drives slowly?"` },
        cup: { say: `Put the cup down in front of {young.him}.`, needs: 'cup', hint: `It's still warm. {young.He} can count.`, does: [new Keeps('cup', 'yes'), new Keeps('loafat', 'young'), new Moves('news', -24), (q) => { play(q).uses('cup'); play(q).note('{young} has seen the cup. {young.He} has got the loaf now, and {young.he} isn\'t giving it back.', q.n('young')); }, ...Act], ends: `"What's this?" says {young.first}.\n\n"It's yours. There's four of them in the oven. {eldest.He} went back by {eldest.self} and ordered them, when {olda.first} had gone home."\n\n{young.first} puts {young.his} hand round it. You can see {young.him} doing the sum: three, and four. Then {young.he} reaches across, and takes the loaf away from {newa.first}'s elbow as you'd take a knife away from a baby.` },
        leave: { say: `"Mind your sleeve."`, does: [new To('table')] },
      },
    },
    up: {
      words: `Six people can count, and they've all just seen you put your napkin on the chair. The door on the left has a round window in it, with somebody's shadow going across. The one on the right is the passage.`,
      answers: {
        kitchen: { say: `"I'll see about that fish."`, hint: `There's {cook.name}, and a very hot oven.`, does: [new Moves('olds', 3), new Moves('news', 2), goes('kitchen'), new To('kitchen')] },
        passage: { say: `"I've got to make a call."`, hint: `A telephone, seven coats, and a door to the street.`, does: [new Moves('olds', 2), new Moves('news', 3), goes('passage'), new To('passage')] },
        sit: { say: `Sit down again.`, hint: `You were only stretching your legs.`, does: [new To('table')] },
      },
    },
    kitchen: {
      words: [
        [(s) => s.x.waits === 'yes', `{cook.first} {cook.last} has scales up to the elbows, and a bass on the board as long as an arm. By the door there's a tray, laid already, with three coffee cups on it. {waiter.first} is leaning on the ice-box with a cloth over one arm. "He's not one of mine," says {cook.first}, not very quietly. "I asked him to chop an onion."`],
        [(s) => s.x.waits !== 'yes', `{cook.first} {cook.last} has scales up to the elbows, and a bass on the board as long as an arm. By the door there's a tray, laid already, with three coffee cups on it. There's nobody leaning on the ice-box.`],
      ],
      who: 'cook', mood: 'uneasy',
      answers: (s) => ({
        cups: { say: `"Only three?"`, once: true, hint: `Somebody has polished them.`, spot: 'tray', does: [new Keeps('cupknown', 'yes'), (q) => { play(q).gets('cup'); play(q).note('{eldest} came back on {eldest.his} own and ordered four more coffees. They\'re to be kept warm, and nobody\'s to say so unless {eldest.he} asks.', q.n('eldest')); }, ...Act], ends: `"Three, that's what I was told," says {cook.first}. "In front of the other one. Then {eldest.he} comes back by {eldest.self}, an hour after, and orders four more. I'm to keep them warm, and say nothing unless {eldest.he} asks. {eldest.He} hopes that {eldest.he}'ll ask." {cook.He} opens the little door over the oven. There they are. You put one in your pocket, and it's like having a bird in there.` },
        loaf: { say: `"Have you got a round loaf? About so big."`, once: true, if: (q) => q.x.loaf === 'guns', hint: `You'd have to get it past seven people.`, does: [(q) => play(q).gets('bread'), ...Act], ends: `{cook.first} has. It's yesterday's. You put it under your jacket, and {cook.he} looks at you, and undoes one of your buttons, and does it up again in the right hole.` },
        cellar: { say: `"{waiter.first}. They want two more bottles up."`, once: true, if: (q) => q.x.waits === 'yes', hint: `The cellar door has a key on the outside.`, why: 'Your presence. A waiter does as he\'s told, if he remembers that he\'s a waiter.', goes: [
          { odds: by('presence', s.x.friend === 'yes' ? 0.6 : 0.38), does: [(q) => { q.x.waits = 'no'; play(q).note('{waiter} is in the cellar, and the key\'s in your pocket.', q.n('waiter')); }, new Moves('olds', 6), ...Act], ends: `{waiter.first} has got to the bottom step before it comes to {waiter.him} that waiters don't take orders from people at the table. You've turned the key by then. {cook.first} gives you a piece of cheese.` },
          { does: [new Moves('olds', 17), ...Act], ends: `"I'm all right here," says {waiter.first}. {waiter.He} moves the cloth along {waiter.his} arm by about an inch.` },
        ] },
        slow: { say: `"How slowly can you cook a fish?"`, hint: `Everybody out there's waiting for it.`, if: (q) => play(q).times('kitchen:slow') < 2, does: [(q) => { q.x.slow = q.n('slow') + (q.x.friend === 'yes' ? 3 : 2); }, new Moves('olds', 5), new Moves('news', 5), ...Act], ends: [[(q) => play(q).times('kitchen:slow') < 2, `{cook.first} looks at the fish, and at you. Then {cook.he} opens the oven door and lets all the heat out into the room. "It's an old oven," {cook.he} says.`], [(q) => play(q).times('kitchen:slow') >= 2, `"They'll think that I can't cook," says {cook.first}. {cook.He} says it as other people would say that they'd be hanged. But {cook.he} opens the oven door.`]] },
        back: { say: `Go back in.`, does: [goes('table'), new To('table')] },
        round: { say: `Go through to the passage.`, does: [goes('passage'), new To('passage')] },
      }),
    },
    passage: {
      words: `There's a telephone on the wall, and a row of pegs, with a hat and a coat on each. {eldest.first}'s is the long black one. You can hear the table from here, but you can't hear what it's saying. At the end is the street door, with {young.first}'s car on the other side of it. The engine's running.`,
      answers: (s) => {
        const out: Record<string, VigilAnswer> = {};
        for (const k of left(s)) if (s.x.rung !== s.at) out[`ring${k}`] = { say: `Have {one.first} wanted on the telephone.`, hint: `The exchange would ring back. {one.He}'d be out of that chair for as long as it takes to say "Who?"`, of: s.n(k), spot: 'phone', noise: 'phone', does: [new Keeps('rung', (q) => q.at), (q) => { const t = play(q); tick(t); if (t.v.end) return; t.leaves(t.n(k)); t.x.phoned = t.n(k); t.x.since = t.n('all'); looks(t); t.add('olds', 4); t.add('news', 4); }], ends: `It rings before you've got back to your chair, and it's for {one.first}. {one.He} goes out to it with {one.his} napkin in {one.his} hand. "Who?" you can hear {one.him} saying. "Who?"` };
        out.coat = { say: `Go through {eldest.first}'s coat.`, once: true, hint: `You'd be going through the pockets of somebody who trusts you.`, spot: 'coat', does: [new Keeps('cupknown', 'yes'), (q) => play(q).note('In {eldest}\'s coat: the order, in pencil. 7 soup, 7 macaroni, 1 fish, 3 coffee. Under it, in the same pencil and a different hurry: 4 more, keep warm.', q.n('eldest')), ...Act], ends: `Peppermints. A clean handkerchief. A piece of fish paper, folded very small, with the order on it. {eldest.He} has written something underneath, afterwards, leaning on a wall.` };
        out.precinct = { say: `Ring the precinct. There's wine on that table.`, once: true, if: (q) => q.w.day < dayOf(1933, 12, 5), hint: `They'd be here by the time that you'd finished your plate. You'd be somebody who rang them.`, hard: true, sure: 'Ring them?', does: [new Keeps('raid', (q) => q.n('all') + 3), ...Act], ends: `You give the address, and you say how many bottles. "Who's speaking?" says the desk. You put it back on its hook, and wipe it, and then you wonder who taught you to do that.` };
        out.street = { say: `Open the street door.`, hint: `You'd get some air.`, spot: 'street', does: [new To('street')] };
        out.back = { say: `Go back in.`, does: [goes('table'), new To('table')] };
        return out;
      },
    },
    street: {
      words: `{young.first}'s car is at the kerb with its engine running[drives:yes? , and nobody at the wheel. You said that it would be you|, and a boy at the wheel who's paid not to look round]. The blind's down on the restaurant window, all but a hand's breadth at the bottom. There's nobody else in the street. That's odd, at this hour. Somebody has told them.`,
      answers: {
        seat: { say: `Look in the back of the car.`, once: true,  hint: `It seats five, {young.he} said, and with a driver there were only four.`, spot: 'car', does: [new Keeps('slipknown', 'yes'), (q) => { play(q).gets('slipper'); play(q).note('There\'s a rug in the back of {young}\'s car, and a pair of old slippers. They aren\'t {young.his} size. They\'ve been fetched from somebody\'s house.', q.n('young')); }, ...Act], ends: `There's a rug, folded, and a hot-water bottle, and a pair of carpet slippers with the backs trodden down. You put one of them in your pocket. You couldn't have said why.` },
        blind: { say: `Bend down, and look under the blind.`, once: true, hint: `From out here you'd see the table from below.`, spot: 'window', does: [(q) => play(q).note('From the street you can see under the cloth. [inolda:yes? {olda} has both hands in {olda.his} lap.|][innewa:yes?  {newa} has both hands in {newa.his} lap.|]'), ...Act], ends: `You can see a great many shoes, and a cat, and everybody's hands. [inolda:yes? {olda.first}'s are under the cloth.|][innewa:yes?  {newa.first}'s are under the cloth.|][inoldb:yes?  {oldb.first}'s are up on top of it, waving about.|]` },
        home: { say: `Go home.`, hint: `It's a quarter of an hour, on foot.`, hard: true, sure: 'Leave them to it?', does: [(q) => { const t = play(q); if (oldOn(t) || newOn(t)) settles(t, oldOn(t), newOn(t)); }, new Ends('street')] },
        back: { say: `Go back in.`, does: [goes('table'), new To('table')] },
      },
    },
    glass: {
      words: `It's surprising how quickly a whole table can stop chewing. They're all looking at you. Both sides of it think that you're about to tell on the other one.`,
      answers: {
        dead: { say: `"To {graveold.name}. And to {graveyoung.name}."`, once: true, hint: `One from each side. Nobody could drink to the one without drinking to the other.`, why: 'Your presence.', goes: [
          { odds: by('presence', 0.5), does: [new Moves('olds', -20), new Moves('news', -20), ...Act], ends: `Nobody moves. Then {eldest.first} gets up, holding on to the table, and {young.first} gets up because {eldest.first} has. They all drink it. {olda.first} says that {graveold.first} was a terrible cook, and somebody laughs who hadn't meant to.` },
          { does: [new Moves('olds', 6), new Moves('news', 6), ...Act], ends: `"Which of them first?" says {newa.first}. It's a fair question. You all drink to both of them at once, and nobody looks at anybody.` },
        ] },
        song: { say: `"{oldb.first}. Give us a song."`, once: true, if: (s) => s.x.inoldb === 'yes', hint: `{oldb.He} has been waiting to be asked. Nobody could hear anything else.`, does: [new Moves('olds', -15), new Moves('news', -15), ...Act, new Keeps('sung', (s) => s.at)], ends: `{oldb.first} wipes {oldb.his} mouth, and shuts {oldb.his} eyes. It has eleven verses, and somebody drowns in most of them. By the fourth {cook.first} is standing in the kitchen door with a spoon. You could move the furniture out and nobody would look round.` },
        cook: { say: `"To the kitchen."`, once: true, hint: `It's true, and it's safe.`, does: [new Moves('olds', -7), new Moves('news', -7), ...Act], ends: `They bang on the table. {cook.first} puts {cook.his} head out, and sees who's clapping, and takes it in again.` },
        say: { say: `Tell them. All of them, out loud.`, hint: `You'd want to be careful which end you started from.`, does: [new To('aloud')] },
        sit: { say: `"Nothing. It's a nice glass."`, does: [new Moves('olds', 3), new Moves('news', 3), new To('table')] },
      },
    },
    aloud: {
      words: `"There's something coming in with the fish," you say.\n\n{oldb.first} asks if it's potatoes.\n\n[inolda:yes? {olda.first} has taken hold of the edge of the cloth.|] [innewa:yes? {newa.first} hasn't moved at all.|] You've got as long as it takes to breathe in. Whichever of them you point at, the others will have heard it first.`,
      answers: (s) => ({
        cloth: { say: `"Lift up that cloth, {waiter.first}."`, if: () => s.x.waits === 'yes', hint: `Then everybody could see what the old ones brought.`, goes: [
          { when: (q) => q.x.loaf === 'guns' && sits(q, 'newa') && q.x.cup !== 'yes', does: [(q) => early(play(q))] }, { does: [new Ends('aloud')] },
        ] },
        loaf: { say: `"Cut that bread, {newa.first}."`, if: () => s.x.loaf === 'guns' && s.x.loafat === 'newa' && sits(s, 'newa'), hint: `Then everybody could see what the young ones brought.`, goes: [
          { when: (q) => q.x.waits === 'yes' && sits(q, 'olda') && q.x.slip !== 'yes', does: [(q) => early(play(q))] }, { does: [new Ends('aloud')] },
        ] },
        both: { say: `Put your hand down flat on the loaf. "Now lift that cloth, {waiter.first}."`, if: () => s.x.waits === 'yes' && s.x.loaf === 'guns' && s.x.loafat === 'newa', hint: `You'd be sitting on the one while you showed them the other.`, why: 'Your nerve. It has to be done in the right order, and slowly.', goes: [
          { odds: by('nerve', 0.52), does: [new Ends('aloud')] }, { does: [new Health('you', -18), (q) => early(play(q))] },
        ] },
        things: { say: `Put the cup and the slipper in the middle of the cloth.`, if: () => s.has('cup') && s.has('slipper'), hint: `It's two people who ought to look, and they're sitting next to each other.`, does: [new Keeps('cup', 'yes'), new Keeps('slip', 'yes'), new Ends('coffees')] },
        potatoes: { say: `"Potatoes," you say. "That's right."`, hint: `You could sit down again.`, does: [new Moves('olds', 14), new Moves('news', 14), ...Act] },
      }),
    },
    bread: {
      at: [1, 3], if: (s) => s.x.inoldb === 'yes' && s.x.innewa === 'yes' && s.x.loaf === 'guns' && s.x.loafat === 'newa' && s.x.ev !== play(s).at && !s.x.sung, words: `"Is anybody going to cut that," says {oldb.first}, "or is it for looking at?"\n\n{oldb.He} means the round loaf at {newa.first}'s elbow. {oldb.He}'s got {oldb.his} knife out, and {oldb.his} other hand's halfway across the cloth. It goes very quiet. {oldb.first} looks round to see who has come in.`,
      who: 'oldb', mood: 'easy',
      answers: {
        cut: { say: `"I'll have it sliced for you."`, hint: `You'd have to pick it up and walk off with it, in front of whoever brought it.`, why: 'Your presence, and how the young ones are feeling.', goes: [
          { odds: (s) => Math.max(0.08, by('presence', 0.42)(s) - play(s).g('news') * 0.003), does: [new Keeps('loaf', 'bread'), new Keeps('loafat', 'none'), new Keeps('ev', (s) => s.at), new Moves('news', 14), (s) => play(s).note('What {newa} brought is in {cook}\'s flour barrel. It\'s an honest loaf that went back.', s.n('newa')), ...Act], ends: `It weighs about nine pounds. Nobody says a word while you carry it out. {cook.first} gets the knife an inch into it, and stops, and puts the whole thing into the flour barrel. You come back with one of {cook.his}, cut up, on a plate. {newa.first} looks at the slices as you'd look at your own hat on somebody else.` },
          { does: [new Moves('news', 12), new Moves('olds', 9), new Keeps('ev', (s) => s.at), ...Act], ends: `{newa.first}'s hand gets there first. "It's for after," {newa.he} says, and smiles at everybody. {olda.first} is looking at that hand.` },
        ] },
        mine: { say: `Give {oldb.him} yours.`, hint: `It's a small one, and you've bitten it.`, does: [new Moves('olds', -8), new Moves('news', -10), new Bond('oldb', 'v2_supper_bread', 8), new Keeps('ev', (s) => s.at), ...Act], ends: `"You see?" {oldb.first} tells {newb.first}. "Manners." People start to breathe again, down one side of the table and then down the other.` },
        stale: { say: `"That one's only for show."`, hint: `It's the truest thing that anybody's said tonight.`, does: [new Moves('news', 5), new Keeps('ev', (s) => s.at), ...Act], ends: `"Bread for show," says {oldb.first}, and puts {oldb.his} knife away. {oldb.He} thinks about it all through the next course. {newa.first} is thinking about it as well, and looking at you.` },
      },
    },
    where: {
      at: [1, 4], if: (s) => s.x.gone !== undefined && s.x.how !== 'late' && s.x.how !== 'truth' && s.x.how !== 'seat' && s.x.asked === undefined && s.x.ev !== play(s).at && (sits(s, 'olda') || sits(s, 'newa')),
      words: `[inolda:yes? {olda.first} puts down {olda.his} fork. "Where's {gone.first} got to?" {olda.he} says.|{newa.first} puts down {newa.his} fork. "Where's {gone.first} got to?" {newa.he} says.]\n\nIt's you that the question's for. People heard some of what you told {gone.him}, and they'd like to hear the same again.`,
      who: (s) => (sits(s, 'olda') ? s.n('olda') : s.n('newa')), mood: 'wary',
      answers: (s) => {
        const how = String(s.x.how), others = Object.keys(HOOKS).filter((h) => h !== how && h !== 'seat'), n = s.n('gone') % others.length, pick = [how, others[n], others[(n + 4) % others.length]].sort((a, b) => ((a.charCodeAt(1) + s.n('gone')) % 7) - ((b.charCodeAt(1) + s.n('gone')) % 7));
        const out: Record<string, VigilAnswer> = {}; for (const h of new Set(pick)) out[`say${h}`] = { say: HOOKS[h].alibi, blind: true, hint: `Is that what you told {gone.him}?`, does: [new Keeps('asked', 'yes'), new Keeps('ev', (q) => q.at), ...(h === how ? [new Moves('olds', -8), new Moves('news', -8)] : [new Moves('olds', 17), new Moves('news', 17)]), ...Act], ends: h === how ? `That's what they'd heard. The forks start again.` : `"That isn't what you told {gone.him}," says somebody further up.` };
        out.know = { say: `"How should I know?"`, hint: `You were the last one to speak to {gone.him}.`, does: [new Keeps('asked', 'yes'), new Keeps('ev', (q) => q.at), new Moves('olds', 7), new Moves('news', 7), ...Act], ends: `Nobody says anything to that. They all look at the chair.` };
        return out;
      },
    },
    word: {
      at: [1, 5], if: (s) => s.x.teller !== undefined && s.x.read === undefined && play(s).at > s.n('toldat') && s.x.ev !== play(s).at && sits(s, old(keyOf(play(s), s.n('teller'))!) ? 'olda' : 'newa'),
      words: `A boy puts his head in at the street door with a page torn off something. "For {lead.first}," he says, to everybody. "From {teller.first}."\n\nIt has to come past you to get there.`,
      who: (s) => s.n(old(keyOf(s, s.n('teller'))!) ? 'olda' : 'newa'), mood: 'wary',
      answers: {
        take: { say: `"That'll be the bill. Give it here."`, hint: `{lead.He}'d have to let you.`, why: 'Your cunning.', goes: [
          { odds: by('cunning', 0.5), does: [new Keeps('read', 'no'), new Keeps('ev', (s) => s.at), ...Act], ends: `It's in your pocket before {lead.he} has got {lead.his} glasses out. It says who told {teller.first} about the fish. You've seen better spelling.` },
          { does: [(q) => { const t = play(q), o = old(keyOf(t, t.n('teller'))!); t.x.read = 'yes'; t.add(o ? 'olds' : 'news', 22); t.add(o ? 'news' : 'olds', 8); remember(t.w, t.n(o ? 'olda' : 'newa'), t.you.id, { kind: 'slight', act: 'v2_supper_passed', w: 14 }); t.note('{lead} has read that you told {teller} about the fish.', t.n('lead')); }, ...Act], ends: `{lead.first}'s hand is there first. {lead.He} reads it, and reads it again, and folds it small, and looks down the table at you without stopping.` },
        ] },
        pass: { say: `Pass it along.`, hint: `It isn't addressed to you.`, does: [(q) => { const t = play(q), o = old(keyOf(t, t.n('teller'))!); t.x.read = 'yes'; t.add(o ? 'olds' : 'news', 18); t.add(o ? 'news' : 'olds', 6); remember(t.w, t.n(o ? 'olda' : 'newa'), t.you.id, { kind: 'slight', act: 'v2_supper_passed', w: 14 }); t.note('{lead} has read that you told {teller} about the fish.', t.n('lead')); }, new Keeps('ev', (s) => s.at), ...Act], ends: `{lead.first} reads it, folds it small, and looks down the table at you without stopping.` },
      },
    },
    back: {
      at: [2, 4], now: true, if: (s) => s.x.runs !== undefined && s.x.again === undefined && play(s).at >= s.n('runat') + 2,
      words: `The street door bangs, and it's {runs.first}, wet to the knees, with {runs.his} collar undone. {runs.He} puts a stone down on the cloth in front of you. It's a river stone. It's still wet as well.\n\nEverybody claps. {runs.He} looks at the clock, and at {runs.his} empty chair, and holds out {runs.his} hand for {stake}.`,
      who: 'runs', mood: 'warm',
      answers: {
        pay: { say: `Pay {runs.him}.`, hint: `{runs.He} won it. {runs.He}'d sit down again.`, cost: 'stake', booked: 'a bet about a river', does: [(q) => { const t = play(q); t.x.again = 'paid'; delete t.x[`how${keyOf(t, t.n('runs'))}`]; t.comes(t.n('runs')); looks(t); }, new Moves('olds', -9), new Moves('news', -9), ...Act], ends: `{runs.first} sits down, and asks what {runs.he} has missed. {runs.He} says that it was easy, and what else have you got.` },
        how: { say: `"How do I know that you got there? That's a stone."`, hint: `{runs.He}'d have to bring you something better.`, does: [new Keeps('again', 'gone'), new Moves('olds', 3), new Moves('news', 3), ...Act], ends: `{runs.first} looks at the stone. {runs.He} looks at you, and at the clock. "A lifebelt," {runs.he} says. "Off the ferry. With the name on it." And {runs.he}'s gone again.` },
      },
    },
    plate: {
      at: [2, 3], if: (s) => s.x.caller !== undefined && s.x.ev !== play(s).at, words: `The telephone, in the passage. It isn't one of yours. You're nearest, so you go.\n\nIt's {caller.name}, and {caller.he} wants to know if {young.first}'s coming home tonight, because there's a plate, and {caller.he} doesn't know whether to leave it out. There's a wireless going behind {caller.him}. {caller.He}'s holding the line.`,
      who: 'caller', mood: 'calm', noise: 'phone',
      answers: {
        home: { say: `"Leave it out. {young.He}'ll be home."`, hint: `You'd have said so.`, does: [new Keeps('plate', 'home'), new Keeps('ev', (s) => s.at), new Moves('news', 3), ...Act], ends: `"Tell {young.him} it's the veal," says {caller.first}.` },
        late: { say: `"I'd put it away."`, hint: `{caller.He}'d know what you meant.`, does: [new Keeps('plate', 'late'), new Keeps('ev', (s) => s.at), new Moves('news', 3), ...Act], ends: `There's nothing on the line for a time but the wireless. "Is it that sort of supper?" says {caller.first}.` },
        fetch: { say: `"I'll get {young.him}."`, hint: `{young.He}'d have to say it.`, does: [new Keeps('plate', 'fetch'), new Keeps('ev', (s) => s.at), new Moves('news', -14), ...Act], ends: `{young.first} is out there for some time. "Leave it out," you hear {young.him} say, and then something that you don't hear. When {young.he} comes back in {young.he} fills {eldest.first}'s glass first.` },
      },
    },
    cigar: {
      at: 3, if: (s) => s.x.slip !== 'yes' && s.x.ev !== play(s).at, words: `{eldest.first} pats {eldest.his} pockets. "I've left my cigars in my coat," {eldest.he} says to you, down the whole length of the table.\n\nYou can see them from here. They're in {eldest.his} top pocket.\n\n"They might take some finding," {eldest.he} says. "I'd look until I found them."`,
      who: 'eldest', mood: 'respect',
      answers: {
        go: { say: `Go and look for them.`, hint: `{eldest.He} wants one person out of the room before the fish.`, does: [new Keeps('ev', (s) => s.at), goes('passage'), (q) => play(q).note('{eldest} tried to send you out of the room before the fish.', q.n('eldest')), new To('passage')] },
        there: { say: `"They're in your top pocket."`, hint: `Everybody would look.`, does: [new Keeps('ev', (s) => s.at), new Moves('olds', 5), new Moves('news', 5), ...Act], ends: `"So they are," says {eldest.first}. {eldest.He} takes them out and looks at them. {eldest.He} has never been so sorry to see a cigar.` },
        smoke: { say: `"I don't smoke. I'll stay."`, hint: `{eldest.He}'d understand it.`, does: [new Keeps('ev', (s) => s.at), new Owes('eldest', 'v2_supper_stayed', 10), ...Act], ends: `{eldest.first} looks at you, and then {eldest.he} pours you some wine, which has to go through four pairs of hands to get to you.` },
      },
    },
    fish: {
      at: 4, now: true, if: (s) => !s.x.sent, words: `The kitchen door opens, and here it is: twelve pounds of it, with a lemon in its mouth. [waits:yes? {waiter.first} has it on one arm. The other hand's under the cloth.|{cook.first} has carried it in, because there's nobody else to do it.]\n\n[inoldb:yes? {oldb.first} says "Ah."|Nobody says anything.] [inolda:yes? {olda.first} is looking at {eldest.first}'s chin.|] [loafat:newa? There's a hand flat on that loaf.|] {eldest.first} looks the fish up and down, from the head to the tail.`,
      says: { who: 'eldest', t: `That's raw. Take it back.` }, who: 'eldest', mood: 'hard',
      answers: {
        breathe: { say: `Breathe.`, hint: `Twenty minutes, for one that size.`, does: [new Keeps('sent', 'yes'), new Keeps('spot', 'table'), new Moves('olds', 9), new Moves('news', 9), (q) => play(q).note('{eldest} sent the fish back without tasting it.', q.n('eldest')), new To('table')], ends: `It goes back. The door swings, and swings, and stops. All the way up the table people are finding something to do with their hands.` },
        take: { say: `"Give it here. I'll carry it back."`, if: 'waits:yes', hint: `It weighs twelve pounds. {waiter.He}'d need both hands to pass it to you.`, does: [new Keeps('sent', 'yes'), new Moves('olds', 12), new Moves('news', 3), goes('kitchen'), new To('kitchen')], ends: `It takes both of {waiter.first}'s hands. What was under the cloth goes into {waiter.his} waistband, and you both see it go. "It's hot," you tell {waiter.him}. "Mind yourself." {waiter.He} has to hold the door open for you.` },
        head: { say: `"I'll have the cheek, when it's done."`, hint: `Somebody has to sound as though there's going to be a later.`, does: [new Keeps('sent', 'yes'), new Keeps('spot', 'table'), new Moves('olds', 3), new Moves('news', 3), (q) => play(q).note('{eldest} sent the fish back without tasting it.', q.n('eldest')), ...Act], ends: `"The cheek's mine," says {eldest.first}. {eldest.He} says it very fast. {eldest.He} hasn't put a fork in that fish. {eldest.He} looks at you, to see if you've noticed, and you have.` },
      },
    },
    last: {
      at: [5, 6], now: true, words: `The kitchen door opens.\n\nThis time it's done. You can smell the butter. It comes up behind the chairs, past you, and somebody moves a glass to make room for it, and it goes down in the middle of the table. {eldest.first} looks at it. {eldest.He} hasn't got anything left to ask for.`,
      noise: 'heart',
      answers: (s) => ({
        ...Object.fromEntries((['olda', 'newa', 'oldb', 'newb'] as const).filter((k) => sits(s, k)).slice(0, 4).map((k): [string, VigilAnswer] => [`pull${k}`, { say: `Get {one.first} by the collar, and go under the table.`, hint: `You can reach one of them.`, of: s.n(k), hard: true, sure: 'This one?', does: [new Keeps('pulled', s.n(k)), new Keeps('held', k), (q) => serves(play(q))] }])),
        lamp: { say: `Put the lamp out.`, hint: `Nobody could see. Nobody could see who, either.`, spot: 'lamp', noise: 'glass', does: [new Keeps('last', 'lamp'), (q) => serves(play(q))] },
        still: { say: `Stay where you are, and hold out your plate.`, hint: `Somebody has to have the first piece.`, spot: 'dish', does: [new Keeps('last', 'still'), (q) => serves(play(q))] },
      }),
    },
    early: {
      at: [0, 99], now: true, if: (s) => play(s).g('olds') >= 100 || play(s).g('news') >= 100, noise: 'heart',
      words: [[(s) => play(s).g('olds') >= 100, `{olda.first} has stopped counting. A napkin goes down on the table, a good way before the fish, and a chair goes back.`], [(s) => play(s).g('olds') < 100, `{newa.first} has stopped counting. You hear bread being broken. It's a sound that you've known all your life, and it's the wrong time for it.`]],
      answers: {
        lamp: { say: `Put the lamp out.`, hint: `It's as near as your hand.`, noise: 'glass', does: [new Keeps('last', 'lamp'), (q) => early(play(q))] },
        up: { say: `Stand up, in the way.`, hint: `They'd have to do it through you, and some of it would.`, why: 'Your nerve.', goes: [
          { odds: by('nerve', 0.28), does: [new Health('you', -10), new Ends('aloud')] }, { does: [new Health('you', -26), (q) => early(play(q))] },
        ] },
        down: { say: `Get down.`, hint: `There's a lot of table.`, does: [(q) => early(play(q))] },
      },
    },
  },
  done: (s) => (s.x.raid !== undefined && s.n('all') >= s.n('raid') ? 'raid' : undefined),
  ends: {
    coffees: { word: 'Seven coffees', good: true, does: [thanks, new Owes('eldest', 'v2_supper_cups', 30), new Owes('young', 'v2_supper_cups', 30)], home: 'Finish your coffee',
      words: `Nobody touches the fish. {eldest.first} is looking at {young.first}, and {young.first} is looking at a cup.\n\n"You could have asked me for it," says {eldest.first}.\n\n"I did ask you. Twice."\n\n"Ask me again," says {eldest.first}, and before {young.he} can, {eldest.he} calls out to the kitchen. "Bring the others." {cook.first} comes in with all of them on one tray, and they're hot, and there are seven. Then {eldest.first} cuts up the fish with a spoon and gives {young.first} the cheek of it, which is the best part.\n\nSome of the people at that table never knew that there was anything the matter. [inoldb:yes? {oldb.first} asked for the recipe.|]` },
    fish: { word: 'Fish', good: true, does: [thanks], home: 'Go home',
      words: `{eldest.first} waits. {young.first} waits. There's nobody left who'd begin, and each of these two has only now noticed that the other one isn't going to. After a while {young.first} picks up the spoon, and gives {eldest.first} a piece off the back, with no bones in it.\n\nIt's very good fish. They eat all of it. They talk about the price of ice. Nothing has been settled, and everybody goes home, and in the morning there'll be people at both their doors who want to know why.` },
    bread: { word: 'Bread', good: true, does: [thanks], home: 'Have a slice',
      words: `[loaf:bread? {newa.first}, or {young.first}, or both of them at once: anyhow, somebody takes hold of that loaf and breaks it open across the table, with a face like the end of the world.\n\nIt's bread.\n\nEverybody looks at it.|{eldest.first} puts a napkin down on the table. The old ones all look at the kitchen door, and nobody comes out of it.]\n\n"I'll have a piece of that," says {eldest.first}, after a time, "if it's going."\n\nThey pass it down. There's nothing else that they can do with it. Then they start to look round the table, one after another, and work out who has been getting up and down all night, and they get to you.` },
    old: { word: 'Three coffees', does: [thanks], home: 'Walk home',
      words: `[held:olda? {olda.first} has a napkin down on the cloth before you've got {olda.him} by the collar.|{olda.first} doesn't wait for {eldest.first}. A napkin goes down on the cloth.] It's all from the one side of the table. It's all done before the fish has stopped steaming.\n\n[cup:yes? {young.first} had both hands round that cup. {young.He} never even looked at the bread.|{eldest.first} is on {eldest.his} feet. Nobody has ever seen {eldest.him} move like that. {eldest.He} has got hold of {young.first}'s sleeve, and {eldest.he} doesn't seem to know what to do with it.]\n\nAfterwards {cook.first} comes in with the tray, because nobody has told {cook.him} not to. There are three cups on it. {olda.first} drinks one of them. {eldest.first} tells {cook.him} to take the others back.` },
    new: { word: 'No coffee', does: [thanks], home: 'Walk home',
      words: `[held:newa? You've got {newa.first} by the collar, and {newa.he} has that loaf open already.|{newa.first} doesn't wait for {young.first}. You hear the loaf go.] It's all from the one side of the table.\n\n[slip:yes? {eldest.first} had {eldest.his} hand in {eldest.his} lap, under the napkin, on that slipper. {eldest.He} had sent the only gun on {eldest.his} side home.|{young.first} is shouting at somebody to leave {eldest.first} alone, and {young.he} has got {eldest.his} coat, and is trying to put it round {eldest.him}.]\n\nThey don't stop for the coffee. {cook.first} comes in with it when the car has gone. [last:still? You're still sitting at the foot of the table, with your plate held out.|{cook.He} asks you if you take sugar.]` },
    both: { word: 'Half of each', does: [thanks], home: 'Walk home',
      words: `They both had the same idea, and they'd both picked the same second for it. That's what you'll remember: that for about as long as it takes to put down a fork, both sides looked surprised.\n\nThen it's loud, and then it isn't. The lamp's swinging. Somebody has fallen across the fish. There are people going out through the kitchen and people going out by the street, and they're not looking at who's beside them.\n\n{cook.first} puts {cook.his} head round the door. "How many for coffee?" {cook.he} says. {cook.He}'d been told to ask.` },
    table: { word: 'At a table', does: [thanks], home: 'Walk home',
      words: `The others have all been got up out of their chairs, one way or another, down {eldest.first}'s side. There's only {eldest.him}. You can still get to {eldest.him}, and you do, and you tell {eldest.him} to get up.\n\n"I'm {eldest.age}," {eldest.he} says. "If nobody's found here, they'll only do it again on Sunday." {eldest.He} straightens {eldest.his} knife. "I'd sooner it was a table. Have you seen where they put you, when you do it in bed?"\n\n{newa.first} breaks the loaf. {young.first} gets there too late to stop it. {young.He} had a rug for {eldest.him}, in the car.` },
    early: { word: 'Too soon', does: [thanks], home: 'Walk home',
      words: `Nobody was ready. Half of them had their mouths full. It goes off all over the room, at the wrong time and in the wrong order, and most of it goes into the wall, and into a picture of a lake.\n\nWhen you look up, there's soup on the ceiling. {cook.first} is standing in the kitchen door, holding a very large fish, and it's perfectly done.` },
    aloud: { word: 'Said', good: true, does: [thanks], home: 'Pick up your hat',
      words: `So there it all is, on the cloth, where everybody can look at it. Nobody would mind so much, if they hadn't both had the same idea.\n\nThey get up. They do it one at a time, an old one and then a young one, and each of them waits for the last one's door to shut. They go out backwards. {eldest.first} stops at your chair. {eldest.He} looks as if {eldest.he}'d like to thank you, and as if {eldest.he}'d like to hit you, and {eldest.he} pats you on the shoulder, rather hard.\n\nThe hats are all still on the pegs when you go out. Nobody has stopped for one.` },
    raid: { word: 'Under arrest', good: true, does: [thanks, (s) => { for (const k of ['cook'] as const) remember(s.w, s.n(k), s.you.id, { kind: 'slight', act: 'v2_supper_raid', w: 8 }); }], home: 'Go quietly',
      words: `Whistles, at the front and the back together. A sergeant comes in through the kitchen with his gun out, and looks at the wine, and at the people, and then he takes his hat off. He knows most of them. He knows the ones that he pays, and he knows the ones who pay him.\n\n{newa.first} has put {newa.his} loaf on the floor, and pushed it under somebody else's chair. {waiter.first} has never held a tray so straight.\n\nThey all go in the one wagon, old and young, on two benches, with their knees touching. {eldest.first} asks if anybody has brought the fish.` },
    street: { word: 'Outside', does: [thanks], home: 'Keep walking',
      words: `[fell:yes? You've got as far as the corner when you hear it. It sounds like somebody dropping plates, and then like somebody dropping all of them. You stand there with your hand on a wall. A tram goes by with people on it. One of them waves to you.|You've got as far as the corner, and you stand there and wait to hear it, and you don't. After a time they come out, one by one, with toothpicks. {eldest.first} looks up and down the street, and lifts {eldest.his} hat to you, a long way off.]\n\nYou were asked to be there, by both of them. You're the one who was late.` },
  },
  seats: (s) => ['eldest', 'olda', 'oldb', 'young', 'newa', 'newb'].map((k) => { const id = s.n(k), p = s.p(k), there = s.v.people.includes(id); return { id, note: p?.died !== undefined ? 'dead' : there ? '' : s.x.phoned === id ? 'on the telephone' : 'gone', ...(there ? {} : { gone: true }), mood: k === 'olda' ? 'hard' as const : k === 'newa' ? 'wary' as const : k === 'oldb' || k === 'newb' ? 'warm' as const : s.g('olds') > 60 ? 'uneasy' as const : 'calm' as const }; }),
  drawn: (s) => ({ at: s.at, half: s.n('done') > 0, spot: String(s.x.spot ?? 'table'), sides: { eldest: s.n('eldest'), young: s.n('young'), olda: s.n('olda'), oldb: s.n('oldb'), newa: s.n('newa'), newb: s.n('newb') }, loaf: String(s.x.loafat), late: s.x.how === 'late', dark: s.x.last === 'lamp' }),
  sense: (s, open) => {
    const can = (k: string) => open.includes(k), k = keyOf(s, s.n('facing')), own = k ? String(s.x[`own${k}`]) : '';
    if (s.v.beat === 'face') return s.has('bread') && can('swap') ? 'swap' : can(own) ? own : can('leave') ? 'leave' : open[0];
    const plan = String(s.x.plan), cups = plan === 'cups', cook = plan === 'kitchen', high = Math.max(s.g('olds'), s.g('news')), safe = (g: Guest) => (g === 'olda' ? !oldOn(s) : g === 'newa' ? !newOn(s) : false);
    if (s.v.beat === 'table') {
      if (s.has('cup') && can('young')) return 'young'; if (s.has('slipper') && can('eldest')) return 'eldest'; if (s.has('bread') && can('newa') && newOn(s) && !s.seen('face:swap')) return 'newa';
      if (high > 66) return s.seen('glass:dead') ? 'eat' : 'glass'; if (s.at >= 1 && ((cups && !(s.seen('kitchen:cups') && s.seen('street:seat'))) || (cook && !(s.seen('kitchen:cellar') && s.seen('kitchen:loaf'))))) return 'up';
      const who = left(s).find((g) => (g === 'olda' || g === 'newa') && !safe(g) && s.x[`spent${String(s.x[`own${g}`])}`] !== 'yes') ?? (s.v.dice % 2 ? left(s).find((g) => (g === 'oldb' || g === 'newb') && s.x[`spent${String(s.x[`own${g}`])}`] !== 'yes') : undefined);
      return who && can(who) ? who : s.at >= 4 && !s.seen('kitchen:cups') ? 'up' : 'eat';
    }
    if (s.v.beat === 'up') return cups && s.seen('kitchen:cups') && !s.seen('street:seat') ? 'passage' : s.seen('kitchen:cups') && !cook ? 'sit' : 'kitchen';
    if (s.v.beat === 'kitchen') return cook && can('cellar') && !s.seen('kitchen:cellar') ? 'cellar' : cook && can('loaf') ? 'loaf' : can('cups') && !cook ? 'cups' : cups && !s.seen('street:seat') ? 'round' : 'back';
    if (s.v.beat === 'passage') return s.seen('street:seat') ? 'back' : 'street';
    if (s.v.beat === 'street') return can('seat') ? 'seat' : 'back';
    if (s.v.beat === 'glass') return can('dead') ? 'dead' : 'sit';
    if (s.v.beat === 'eldest') return can('slipper') ? 'slipper' : 'leave';
    if (s.v.beat === 'young') return can('cup') ? 'cup' : 'leave';
    if (s.v.beat === 'where') return open.find((q) => q === `say${String(s.x.how)}`) ?? 'know';
    if (s.v.beat === 'aloud') return can('things') ? 'things' : can('both') ? 'both' : 'potatoes';
    const DO: Record<string, string> = { start: 'count', word: 'take', raw: 'hands', kerb: 'in', bread: 'mine', back: 'how', plate: 'fetch', cigar: 'smoke', fish: 'breathe', last: 'still', early: 'lamp' };
    return DO[s.v.beat] ?? open[0];
  },
  leave: 'Eat what you\'re given, and let them get on with it', walk: { end: 'street', tip: 'You could be the one who was late. Whatever happens in there will happen without you.', sure: 'Get up, and go home?' },
  tune: 'room', gives: ['out', 'how', 'cup', 'slip', 'loaf', 'dead', 'deadold', 'deadnew', 'plate', 'caller', 'howolda', 'howoldb', 'hownewa', 'hownewb', 'runs', 'waits', 'cupknown', 'slipknown'],
  memories: {
    v2_supper_passed: '{who} warned people away from a supper in {yr}, and {you} had it in writing.',
    v2_supper_told: '{who} told {you} at a supper in {yr} not to wait for the fish. {you} went out to look at the moon.',
    v2_supper_bread: '{who} gave {you} the bread off a plate in {yr}, at a table where there was a bigger loaf.',
    v2_supper_stayed: '{you} told {who} to go and look for some cigars in {yr}, and {who} stayed.',
    v2_supper_cups: '{who} put a coffee cup and an old slipper on a table in {yr}, and {you} drank the coffee.',
    v2_supper_raid: '{who} was at {your} best table on the night in {yr} when the police came through the kitchen.',
  },
});
