// The Director's side of the bargain, for whoever comes to work for it. A made-up sub-director is hired in a real city and tries what a
// new mechanic needs: parts that lean on each other, papers that last, somebody added half way through, nobody in two scenes at once, a
// big night that buys some quiet, a word called out to the others, and a scene whose people have died while it waited.
//   npm run check:director   (npx tsx src/headless/director.ts [seed=4242])
import { newWorld } from '../sim/gen';
import { Director, Fact, Pace, Scene, SubDirector, type Cast, type Pitch, type Word } from '../sim/director';
import { BestOffer, InTurn } from '../sim/director/chooser';
import { notes } from '../sim/director/pace';
import { HOUSE, PACE, TASTE } from '../sim/directors/house';
import { PersonPart, PlacePart, ReasonPart, ThingPart } from '../sim/directors/parts';
import { atOdds, Close, kinTo, outranks, RING } from '../sim/directors/close';
import { befell, destroy, makeThing, thing } from '../sim/things';
import { die } from '../sim/life';
import { beginLife } from '../sim/paths';
import { ctxOf, isAlive, P, rel } from '../sim/world';
import { wire } from '../sim/wire';

const seed = Number(process.argv[2] ?? 4242);
wire();
let failures = 0;
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };

const w = newWorld({ seed }), c = ctxOf(w);
beginLife(c, { path: 'street', heritage: 'italian', firstName: 'Tester' });
w.pending = []; w.director = undefined;

const opened: { id: string; cast: Cast }[] = [], alone: string[] = [];
/** A case with a witness, the paper that proves the witness wrong, the shop it is about, and why the witness lied. */
class Hearing extends Scene {
  parts = {
    witness: new PersonPart({ age: [25, 60], life: false, also: (p, { w }) => !!w.things?.some((t) => t.owner === p.id && t.gone === undefined) }),
    paper: new ThingPart({ kind: 'ticket', also: (t, _c, so) => t.owner === so.witness }),
    shop: new PlacePart(),
    why: new ReasonPart({ family: ({ w }, so) => !!P(w, w.people[Number(so.witness)].spouse), money: ({ w }, so) => w.people[Number(so.witness)].wealth < 1e6 }),
  };
  get waits() { return 20; }
  get runs() { return true; }
  alone() { alone.push(this.id); }
  open(_c: unknown, cast: Cast) { opened.push({ id: this.id, cast }); return true; }
}
class Errand extends Scene {
  constructor(id: string, readonly days?: number, needs: Fact[] = []) { super(id); this.needs = needs; }
  parts = { friend: new PersonPart({ age: [25, 60], life: false }), extra: new PersonPart({ roles: ['no such trade'], optional: true }) };
  get waits() { return this.days; }
  alone() { alone.push(this.id); }
  open(_c: unknown, cast: Cast) { opened.push({ id: this.id, cast }); return true; }
}
const never = new Fact('something nobody has', () => false), hearing = new Hearing('hearing'), errand = new Errand('errand', 30), refused = new Errand('refused', 30, [never]);
class Court extends SubDirector {
  readonly name = 'court'; on = true; took: string[] = [];
  scenes() { return [hearing, refused]; }
  ready() { return this.on; }
  pitches(): Pitch[] { return [{ scene: refused, weight: 1000 }, { scene: hearing, weight: 1 }]; }
  chosen(_c: unknown, p: Pitch) { this.took.push(p.scene.id); }
}
let boss: Director;
class Street extends SubDirector {
  readonly name = 'street'; heard = 0;
  scenes() { return [errand]; }
  hears(cc: typeof c, word: Word) { this.heard++; if (boss.callOut(cc, { what: 'and you?' }).length) say(false, 'an answer called out in its turn'); return word.what === 'bail' ? { shop: w.venues[0].id } : undefined; }
}
const court = new Court(), street = new Street();
const pace = new Pace({ ...PACE.rules, afterBig: 20, steer: 100, round: 1 });
boss = new Director().open({ house: HOUSE, pace, chooser: new InTurn() });
boss.hire(court, street); boss.hire(court);
say(boss.names().length === 3 && !boss.clashes.length, 'scenes are added once, when their sub-director is hired');

// nothing to cast it with
boss.askRound(c);
say(opened.length === 0, 'a scene with a part that nobody suits is not played');

const folk = Object.values(w.people).filter((p) => isAlive(p) && p.outfitId === null && w.day - p.born > 26 * 365 && w.day - p.born < 55 * 365 && p.id !== w.player.charId);
const [a, b] = folk, ticket = makeThing(w, 'ticket', 'a pawn ticket', { owner: a, text: 'Pawned a watch' }), other = makeThing(w, 'ticket', 'a tram ticket', { owner: b });
destroy(w, other, 'Burnt');
boss.askRound(c);
const h = opened[0]?.cast ?? {};
say(opened.length === 1 && court.took.join() === 'hearing', 'the next pitch is taken when the first can\'t be cast');
say(h.witness === a.id && h.paper === ticket.id, 'a part can lean on the one before it, and a burnt paper is not used');
say(typeof h.shop === 'number' && (h.why === 'family' || h.why === 'money'), 'a place and a reason are cast as well');
say(boss.office.free(c, hearing.parts.witness).length === 0 && !boss.office.fill(c, hearing), 'nobody is in two scenes at once');
const late = boss.office.late(c, errand.parts.friend, h);
say(typeof late === 'number' && late !== a.id && w.people[late].tier === 'full', 'somebody can be added while it is being played, and the city keeps him from then on');

// a crisis is told at once, and what can wait is held
const n0 = opened.length;
boss.bring(c, 'errand', { friend: b.id });
say(opened.length === n0 && w.director!.held.length === 1, 'what can wait waits while the last one is fresh');
boss.report(c, 'hearing', h, { ending: 'won', changed: [a.id], size: 1, unfinished: 'a witness with a grudge' });
say(!w.director!.open && w.director!.over?.[0].unfinished === 'a witness with a grudge', 'a scene that is over says how it ended');
say(boss.office.fill(c, hearing)?.witness === a.id, 'and its people are free again');
befell(w, ticket, 'Shown in court', b); w.day += 15; boss.daily(c);
say(opened.length === n0, 'a big one buys some quiet');
say(thing(w, ticket.id)?.owner === b.id && ticket.past.length === 2, 'a paper keeps its past when it changes hands');
w.day += 10; boss.daily(c);
say(opened.length === n0 + 1 && opened[n0].cast.friend === b.id, 'and then what was waiting is told');
boss.bring(c, 'errand', { friend: b.id }); die(c, b, 'a fever'); w.day += 60; boss.daily(c);
say(opened.length === n0 + 1 && !w.director!.held.length, 'nothing is told about somebody who has died while it waited');
w.director!.held.push({ kind: 'gone from the game', ctx: {}, day: w.day, urgency: w.day }); boss.daily(c);
say(!w.director!.held.length, 'a scene from an old save that is no longer in the game does no harm');
(w.director!.open ??= []).push({ kind: 'hearing', ctx: { ...h, witness: b.id } }); boss.tidy(c);
say(!w.director!.open, 'one that never said it was over is let go when its people have gone');

const got = boss.callOut(c, { what: 'bail' });
say(got.length === 1 && got[0].by === street && boss.callOut(c, { what: 'bail' }, street).length === 0, 'a word called out is answered by whoever has something, in one round');
w.player.auto = true; boss.bring(c, 'errand', { friend: a.id }); w.player.auto = false;
say(alone.join() === 'errand' && !w.director!.held.length, 'with nobody playing, a scene settles itself');
boss.add(new Errand('errand')); say(boss.clashes.join() === 'errand', 'two scenes with one name are noticed');
const copy = JSON.parse(JSON.stringify({ d: w.director, t: w.things }));
say(JSON.stringify(copy.d) === JSON.stringify(w.director) && copy.t.length === 2, 'all of it can be saved');

// which one it takes, when it has a choice: the one that suits the story, nearly always, but the dice still have a say
class Tale extends Errand { constructor(id: string, private readonly t: number, private readonly s: number, private readonly l: string[]) { super(id, 30); } get tone() { return this.t; } get size() { return this.s; } get like() { return this.l; } }
const joke = new Tale('joke', 0.8, 0.2, ['the bar']), grave = new Tale('grave', -0.9, 0.8, ['the church']), again = new Tale('again', -0.9, 0.8, ['the yard']);
class Tales extends SubDirector { readonly name = 'tales'; moved: number[] = []; due = 0; scenes() { return [joke, grave, again]; } ready() { return true; } pitches(): Pitch[] { return [joke, grave, again].map((scene) => ({ scene, weight: 1 })); } brewing() { return [{ what: 'a quarrel', day: this.due, size: 0.6, move: (_c: unknown, day: number) => { this.moved.push(day); } }]; } }
const tales = new Tales(), taste = new BestOffer({ ...TASTE, pace }), took = () => { const n: Record<string, number> = { joke: 0, grave: 0, again: 0 }; for (let i = 0; i < 300; i++) n[taste.choose(c, [tales], () => ({}))!.pitch.scene.id]++; return n; };
w.director = undefined; const d = notes(w), told = (days: number, tone: number, size: number, like: string[]) => ({ kind: 'x', day: w.day - days, tone, size, like });
d.since = w.day - 2000; d.told = [told(900, 0.8, 0.2, ['the bar']), told(800, 0.7, 0.2, ['the bar'])];
let n = took(); say(n.joke < n.grave / 2 && n.joke > 0, 'after years of small things it is ready for a big one', JSON.stringify(n));
d.told = [told(40, -0.9, 0.9, ['the yard']), told(20, -0.9, 0.9, ['the yard']), told(5, -0.9, 0.9, ['the yard'])];
n = took(); say(n.joke > n.grave * 2 && n.grave > n.again, 'after three bad ones it looks for something small and light, and for anything but more of the same', JSON.stringify(n));
const second = new Director().open({ house: HOUSE, pace, chooser: taste }); second.hire(tales);
w.pending = []; tales.due = w.day + 8; second.askRound(c);
say(tales.moved.length === 1 && tales.moved[0] > w.day + 30, 'what is coming is held back when there has been too much');
d.told = []; d.moved = undefined; d.quietSince = w.day - 200; d.held = []; tales.due = w.day + 80; second.askRound(c);
say(tales.moved.length === 2 && tales.moved[1] < w.day + 12, 'and hurried along when the years are flat');
second.askRound(c); say(tales.moved.length === 2, 'but not twice running');
w.director = undefined; w.pending = [];

// somebody close: a made-up family, one relative at a time. You are the boss, and your consigliere tells you that somebody let a man in
const folks = Object.values(w.people).filter((p) => isAlive(p) && p.outfitId === null && w.day - p.born > 26 * 365 && w.day - p.born < 55 * 365 && !p.spouse && !p.children.length && !p.father && !p.mother && p.sex === 'm' && p.id !== w.player.charId);
const take = () => folks.shift()!;
const pa = take(), you = take(), sis = take(), teller = take(), nephew = take(), friend = take();
sis.sex = 'f';
for (const p of [you, sis]) { p.father = pa.id; pa.children.push(p.id); }
w.player.charId = you.id;
const o = w.outfits[Number(Object.keys(w.outfits)[0])], join = (p: typeof you, rank: typeof you.rank) => { p.outfitId = o.id; p.rank = rank; };
join(you, 'boss'); join(teller, 'consigliere');
const traitor = new Close([RING.siblingsMates, RING.nephews, RING.friends], { sex: 'm', never: [outranks, atOdds, kinTo('teller')] });
const who = () => { const x = traitor.fits(c, { teller: teller.id }); return x.length === 1 ? Number(x[0][0]) : x.length ? -1 : undefined; };
say(who() === undefined, 'nobody close: the part stays empty, and nobody is made up');
rel(w, you.id, friend.id).f.affection = 60; rel(w, friend.id, you.id).f.affection = 60;
say(who() === friend.id && traitor.say(c, friend.id, 'kin', { teller: teller.id }) === 'friend', 'with no family left it is a friend');
nephew.mother = sis.id; sis.children.push(nephew.id);
say(who() === nephew.id && traitor.say(c, nephew.id, 'kin') === 'nephew', 'a nephew comes before a friend');
const husband = take(); sis.spouse = husband.id; husband.spouse = sis.id;
say(who() === husband.id && traitor.say(c, husband.id, 'kin') === "sister's husband", "your sister's husband comes before a nephew");
join(husband, 'boss'); you.rank = 'capo';
say(who() === nephew.id, 'but not when he is your boss'); husband.outfitId = null; husband.rank = 'none'; you.rank = 'boss';
sis.spouse = teller.id; teller.spouse = sis.id; husband.spouse = undefined;
say(who() === nephew.id, 'and not when he is the one who is telling you');
nephew.father = teller.id; teller.children.push(nephew.id);
say(who() === friend.id, 'nor is it his own son');

console.log(failures ? `${failures} failures` : 'director: as agreed');
process.exit(failures ? 1 : 0);
