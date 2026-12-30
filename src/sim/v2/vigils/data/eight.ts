// Eight at one table. Ten months of being tried together, with the same seven people and sixteen sandwiches a day, and one of the seven is
// making a deal. Which one is settled on the first day, by who really has a reason to (`rat`, `why`), and everything that's seen of him is
// true. One other friend fits nearly all of it (`double`), because he has a secret of his own (`secret`), and the cold in March is what tells
// them apart: the one who's dealing caught it from the government.
// There are three evenings when he can go up to one of them, in October, January and April. Whatever he writes down counts: the car won't take
// a name that his own notebook doesn't bear out, and it reads the line to him (`suspects`, `drive`).
// Nobody says how they feel about you in here. The better they like you the ruder they are, and when they're very kind it's nearly over.
import '../../../cards/family/card';
import { Bond, Esteem, Health, Heat, Name, Owes, Slight, Standing, Works, Wound } from '../../../cards/results';
import type { Stage } from '../../../cards/stage';
import { Later, NotePart, PersonPart, SumPart } from '../../../directors/parts';
import { stepAside } from '../../../family';
import { pressure } from '../../../informants';
import { jail } from '../../../prison';
import { leaveLife } from '../../../scenekit';
import type { Cast } from '../../../director';
import { members } from '../../../outfits';
import { feel, hatred } from '../../../world';
import { era, free, has, list, lim, me, mine, P, type Ctx, type Person } from '../../kit';
import { ageOf, matters, SEATS, sits, thinCase } from '../../scenes/eightfacts';
import { arrival, by } from '../../scenes/cast';
import { runOf, said, tellings } from '../../scenes/kit';
import { Ends, Gets, Keeps, Moves, Passes, Tally, To, Vigil, type Play, type VigilAnswer } from '../kit';
import { TESTIMONY } from './eight.court';
import { HABITS } from './eight.habits';

type Answers = Record<string, VigilAnswer>;
const ids = (s: Play, k: string) => String(s.x[k] ?? '').split(',').filter(Boolean).map(Number);
const row = (s: Play) => ids(s, 'row');
const habit = (s: Play, id: number) => HABITS[String(s.x[`h${id}`])];
const rat = (s: Play) => s.n('rat'), isRat = (s: Play, id: number) => id === rat(s), isDouble = (s: Play, id: number) => id === s.n('double');
const names = (s: Play, who: number[]) => list(who.map((id) => s.person(id)!.first));
const still = (s: Play) => s.x.state === undefined || s.x.state === '', known = (s: Play) => s.x.knows === 'yes', right = (s: Play) => known(s) && s.n('told') === rat(s);
/** Nobody has been to say what came of a lie. When somebody has, it's told before anything else that month. */
const quiet = (s: Stage) => !s.x.heard;
const each = (s: Stage, who: number[], ...what: { run(s: Stage): void }[]) => { const had = s.x.one; for (const id of who) { s.x.one = id; for (const r of what) r.run(s); } if (had === undefined) delete s.x.one; else s.x.one = had; };

// ---------------------------------------------------------------- the notebook, and what can be worked out from it

/** A line that could be about any of these, and about nobody else at the table. */
const points = (s: Play, who: number[]) => { s.x.pools = [s.x.pools, who.join(',')].filter(Boolean).join(';'); };
/** A line that lets somebody off, or that says who it is. The words are kept, because somebody will read them out. */
const clears = (s: Play, id: number, line: string) => { s.note(line, id); s.x.clear = [s.x.clear, id].filter(Boolean).join(','); s.x[`c${id}`] = s.say(line, id); };
const proves = (s: Play, line: string) => { s.note(line, rat(s)); points(s, [rat(s)]); s.x.proofT = s.say(line, rat(s)); };
/** Whoever it could still be, from what he has written down and nothing else. */
export function suspects(s: Play): number[] {
  const off = ids(s, 'clear'); let left = row(s).filter((id) => !off.includes(id));
  for (const pool of String(s.x.pools ?? '').split(';').filter(Boolean)) { const some = pool.split(',').map(Number), x = left.filter((id) => some.includes(id)); if (x.length) left = x; }
  return left;
}

const seat = () => new PersonPart({ age: [24, 84], also: sits, better: matters });
/** Nobody in the box or on the jury has the same name as somebody at the table. */
const stranger = (p: Person, { w }: Ctx, so: Cast) => p.houseId !== me(w).houseId && p.last !== me(w).last && !SEATS.some((k) => P(w, Number(so[k] ?? -1))?.last === p.last);
const honest = (...roles: string[]) => new PersonPart({ optional: true, life: false, age: [26, 74], roles, also: stranger });
export const EIGHT_CAST = {
  s1: seat(), s2: seat(), s3: seat(), s4: seat(), s5: seat(), s6: seat(), s7: seat(),
  counsel: new PersonPart({ optional: true, age: [30, 74], roles: ['lawyer'], life: false, also: stranger }),
  chief: new PersonPart({ optional: true, age: [32, 64], roles: ['prosecutor'], also: stranger }),
  w1: honest('shopkeeper', 'baker'), w2: honest('homemaker', 'clerk', 'retired', 'idle'),
  juror: new PersonPart({ optional: true, sex: 'f', life: false, age: [48, 80], also: stranger }),
};
const nothing = () => new NotePart(() => 'nothing');

/** Why he'd do it. It's true of him already, and he says it with the taps running. */
const WHY: Record<string, { n: (s: Play, p: Person) => number; t: string }> = {
  child: { n: (s, p) => ((p.children ?? []).some((c) => { const q = P(s.w, c); return !!q && q.died === undefined && ageOf(s.w, q) < 17; }) ? 3 : 0), t: `"They had it worked out on a piece of paper," {rat.he} says. "How old everybody at home would be. It was only sums. They let me keep the paper."` },
  old: { n: (s, p) => (ageOf(s.w, p) > 61 || (p.health ?? 100) < 55 ? 3 : 0), t: `"Thirty years," {rat.he} says. "I'm {rat.age}. I asked them who they thought was going to do it."` },
  again: { n: (_s, p) => (has(p, 'didtime') ? 3 : 0), t: `"There's a noise that it makes at night," {rat.he} says, "when they do all the doors. I can't hear it again. I sat there and I thought, I'd tell them anything."` },
  grudge: { n: (s, p) => (hatred(s.w, p.id, s.you.id) > 12 ? 5 : 0), t: `"I'd like to say that it was the thirty years," {rat.he} says. "It was you, mostly. They asked me about you first, and I found that I didn't mind."` },
  alone: { n: (s, p) => (!P(s.w, p.spouse) && !(p.children ?? []).length ? 2 : 0), t: `"They kept asking me who'd be waiting," {rat.he} says. "Everybody at that table's got somebody who'll be waiting. I said I'd have to get back to them."` },
  scared: { n: (_s, p) => (has(p, 'coward') || p.fear === 'prison' ? 3 : 0.6), t: `"I'm frightened," {rat.he} says. "That's all it is. I've looked for something better to tell you. I've been looking since the autumn."` },
};
/** What the other one is hiding. It has nothing to do with anybody else, and he'd sooner be taken for a rat. `busy` is what happens if he's asked for
 *  an evening: everybody else at that table would have had one to spare. */
const SECRET: Record<string, { n: (s: Play, p: Person, h: string) => number; busy: string; note: string; wash: string }> = {
  reads: { n: (_s, p, h) => (has(p, 'bookish') || has(p, 'collegeman') || ['law', 'odds', 'photos'].includes(h) ? 0 : 2),
    busy: `"Not this week," says {who}. {who.He} says it to the radiator. When {who.he} picks up {who.his} coat something slides out of it on to the floor, and you both look at it. It's a child's reading book, with a cat on the front. "That isn't mine," {who.he} says.`, note: `{one} couldn't spare an evening. There was a child's reading book in {one.his} coat.`,
    wash: `{double.He} takes the indictment out of {double.his} coat, and opens it, and puts {double.his} finger under a line. It takes {double.him} a while. "The. United. States," {double.he} reads. {double.He} goes on until {double.he} comes to {double.his} own name. "There's a lady at the library," {double.he} says. "I've been going in the lunch hour. I've been holding this thing the right way up since February."` },
  ill: { n: (s, p) => ((p.health ?? 100) < 75 || ageOf(s.w, p) > 56 ? 3 : 0),
    busy: `"Not this week," says {who}. {who.He} says it to the radiator. When {who.he} picks up {who.his} coat a card slides out of it on to the floor. It's from the hospital on the hill, and it has eleven dates on it, and some of them have been crossed off. {who.He} puts {who.his} foot on it. "It's for the parking," {who.he} says.`, note: `{one} couldn't spare an evening. There was a hospital card in {one.his} coat, with eleven dates on it.`,
    wash: `{double.He} pushes back a cuff. There's a paper band round {double.his} wrist, with a number on it. "If the judge sees that, I go home," {double.he} says. "They'd have me out of here in a morning. And then there's seven of you." {double.He} pulls the cuff down again, and buttons it.` },
  bread: { n: (_s, p) => (p.wealth < 4000 ? 3 : 0.3),
    busy: `"Not this week," says {who}. {who.He} says it to the radiator. "I'm up early." You've never known {who.him} up before eleven. When {who.he} picks up {who.his} coat there's flour all down the lining, and a hairnet hanging out of the pocket.`, note: `{one} couldn't spare an evening. {one.He} gets up early, and there was flour in {one.his} coat.`,
    wash: `{double.He} looks at the floor. "Who do you think makes them?" {double.he} says. "The sandwiches. I've been up at four every morning since the lawyers. I'm there till it's light, and then I put a tie on and come here and eat one." {double.He} says that if you tell the others about it, {double.he}'ll kill you.[hd:food?  "And it is ham," {double.he} says.|]` },
};
/** Three things that he can say to somebody that aren't true: who else is in it, what the government does if it hears, and what a month looks like if it hasn't. */
const TALES: Record<string, { say: string; hint: (s: Play) => string; heard: string; note: string; none: string }> = {
  floor: { say: `There's something under the floor of {w1}'s shop.`, hint: (s) => (s.at > 2 ? `{w1} swore to a thing about you in November. This would be one way of saying so.` : `{w1} has never done anything to you.`), note: `the floor of {w1}'s shop`, none: `{w1} has had {w1.his} floor waxed.`, heard: `They've had {w1}'s floor up. It took nine of them two days, with a drill, and they found a drain. {w1.He} came to work and could see the people in the basement having their breakfast.` },
  trip: { say: `{mid} won't be coming back from the holidays.`, hint: () => `{mid} is on bail, like all of you. They might want {mid.him} where they could see {mid.him}.`, note: `{mid} going away`, none: `Nobody has been round to see if {mid} was in.`, heard: `They came for {mid} on a Friday night, at the table, with {mid.his} napkin in, and kept {mid.him} until the Monday. A judge had been told that {mid.he} was going on a boat. {mid} gets sick on a bus.` },
  stand: { say: `You're going to get up and swear that you were in a hospital that night.`, hint: () => `It's you that they'd come for. They'd be at every hospital in New Harrow.`, note: `you and a hospital`, none: `Nobody has rung a hospital.`, heard: `{chief} has eleven doctors in the corridor, to say that they've never seen you in their lives. Two of them have.` },
};
const lawful = (n: number) => (q: Stage) => { const s = q as Play; s.add('jury', n); s.x.wool = `${s.x.wool ?? ''}${n > 0 ? 'r' : 'g'}`; if (n > 0) s.x.reds = 'yes'; };

// ---------------------------------------------------------------- the two witnesses

/** What somebody in the box says, who isn't {wit} to the rest of the room until he has asked them something. */
const inBox = (s: Play, n: number, t: string) => { const had = s.x.wit; s.x.wit = s.n(`w${n}`); try { return s.say(t); } finally { if (had === undefined) delete s.x.wit; else s.x.wit = had; } };
const box = (s: Play, n: 1 | 2): Answers => {
  const t = TESTIMONY[String(s.x[`t${n}`])], on = n === 1 ? 'chairs' : 'hub';
  return Object.fromEntries([...Object.entries(t.says).map(([k, q]) => [k, t.right.includes(k)
    ? { say: `"${inBox(s, n, q)}"`, does: [new Keeps('wit', s.n(`w${n}`)), new To(n === 1 ? 'carry' : 'blinds')], ends: n === 1 ? `That can't be so, if the rest of it is. You write it on the paper off a sandwich, and fold it twice.` : `There. It goes past everybody in the room, at walking pace, and nobody else has turned round to look.` }
    : { say: `"${inBox(s, n, q)}"`, does: [lawful(-4), new To(on)], ends: inBox(s, n, t.replies[k]) }] as const), ['pass', { say: `Let it go by.`, hint: `You're tired, and it's only one witness.`, does: [new Moves('nerve', 6), lawful(-2), new To(on)], ends: n === 1 ? `{counsel} has no questions. Number six counts her stitches.` : `{counsel} moves the cough drop from one side to the other, and has no questions.` }] as const]);
};
/** It has to get to the other end of the room. Whoever takes it will have read it. */
const carry = (s: Play): Answers => {
  const t = TESTIMONY[String(s.x.t1)], got = `{one} carried your note to {counsel}, and it got there, and the witness never saw it coming.`, lost = `{one} carried your note to {counsel}, and the witness had an answer ready in the morning.`;
  return { ...Object.fromEntries(row(s).map((id) => [`p${id}`, { say: `Give it to {one}.`, hint: habit(s, id).hand, of: id, blind: true, does: [(q) => { const p = q as Play, bad = isRat(p, id); lawful(bad ? -5 : 13)(p); p.add('table', 3); if (bad) { proves(p, lost); p.x.noted = 'yes'; } else clears(p, id, got); }, new To('chairs')], ends: isRat(s, id) ? t.ready : t.falls }])),
    self: { say: `Get up, and take it yourself.`, hint: `The jury would see you do it, and so would seven people who hadn't been asked. You'd learn nothing about them.`, does: [lawful(10), new Moves('table', -9), new To('chairs')], ends: t.falls } };
};

// ---------------------------------------------------------------- an evening

/** Three evenings, in October, January and April. */
const SEASON = (s: Play) => (s.at < 3 ? 0 : s.at < 6 ? 1 : 2);
const HOME = [
  { say: `Go home to bed.`, hint: `You'd sleep, and you'd be no wiser.`, ends: `You sleep for eleven hours, and dream that you're being cross-examined by a sandwich.` },
  { say: `Go home. It's dark, and it's cold.`, hint: `You could shut the door on all of them until Monday.`, ends: `You're in bed by eight, with the light on, looking at the ceiling. This one hasn't got tiles.` },
  { say: `Walk home, the long way.`, hint: `It's light until seven, and nobody else is going that way.`, ends: `You go round by the river. A man selling papers has got the eight of you on the front, and holds one up beside your face, and gives it to you for nothing.` },
];
const people = (s: Play): Answers => ({
  ...Object.fromEntries(row(s).map((id) => [`p${id}`, { say: `{one.name}`, hint: known(s) && s.n('told') === id ? `Has got the good chair. Everybody's very kind to {one.him}.` : isRat(s, id) && ['door', 'spared'].includes(String(s.x.state)) ? `Hasn't looked at you since. Your coat's always been hung up for you.` : isRat(s, id) && s.x.state === 'stays' ? `Keeps scratching.` : habit(s, id).months[SEASON(s)], of: id, spot: `p${id}`,
    does: [(q) => { const p = q as Play; p.x.who = id; p.x.eveT = p.seen(`eve:${id}`) ? '' : p.say(habit(p, id).eve); p.v.seen.push(`eve:${id}`); }, new To('one')] } satisfies VigilAnswer])),
  counsel: { say: `Ask {counsel} who's on their list.`, hint: `{counsel.He} has read it. It's what you pay {counsel.him} for.`, if: () => s.at === 1, does: [(q) => (q as Play).note(`The government's list has forty names on it, and then a line with nothing after it.`), new Moves('nerve', -4), new Passes()], ends: `"Forty names," says {counsel}, "and then there's forty-one, and it's blank. It has been blank since the first of the month." {counsel.He} has a drink of your coffee. "It'll be somebody that you'd be upset about," {counsel.he} says.` },
  ill: { say: `Be ill tomorrow, and see who sits in your chair.`, hint: `From where you sit you can read {counsel}'s yellow pad.`, if: () => s.at === 4 && still(s) && !known(s), does: [(q) => { const p = q as Play, o = row(p).find((id) => !isRat(p, id) && !isDouble(p, id) && !ids(p, 'clear').includes(id))!; clears(p, o, `When you were ill {one} had your chair for the whole of an afternoon, and was sick in your hat.`); proves(p, `When you were ill {one} had your chair in the morning, and copied out {counsel}'s yellow pad.`); s.x.oneT = p.person(o)!.first; p.add('nerve', 12); p.add('jury', -3); }, new Passes()], ends: `You lie on the sofa with nothing the matter with you, which is harder than it sounds. {counsel} rings at six. "You've been very popular," {counsel.he} says. "I had {rat} in your chair all the morning, being interested in my writing. After lunch it was {oneT}, and I'm sorry about your hat."` },
  ring: { say: `Ring the number on the card.`, needs: 'card', hint: `There's room for one. You'd have to be first.`, if: () => s.at === 7, hard: true, sure: `All seven of them. Ring it?`, noise: 'phone', does: [new Ends('deal')] },
  home: { say: HOME[SEASON(s)].say, hint: HOME[SEASON(s)].hint, does: [new Moves('nerve', 20), new Passes()], ends: HOME[SEASON(s)].ends },
});
const one = (s: Play): Answers => {
  const id = s.n('who'), h = habit(s, id), bad = isRat(s, id), two = isDouble(s, id), sec = SECRET[String(s.x.secret)], met = bad && !still(s);
  return {
    ...(met ? { sit: { say: `Sit down next to {who.him}.`, hint: `You couldn't talk about it. There's a wire going round.`, does: [new Bond('who', 'v2_eight_taps', 5), new Moves('nerve', 10), new Passes()], ends: `{who.He}'s good company. {who.He} remembers everything that the two of you ever did together, and is careful not to say what it was. Every so often {who.he} taps {who.his} chest, twice, to remind you.` } } : {
      offer: { say: h.offer.say, hint: h.offer.hint, if: () => !s.seen(`offer:${id}`) && !(known(s) && s.n('told') === id), noise: h.offer.noise, does: [(q) => { const p = q as Play; p.v.seen.push(`offer:${id}`); p.add('table', 8); if (bad) { proves(p, h.offer.proof); p.x.seen = 'yes'; } else if (two) p.note(sec.note, id); else clears(p, id, h.offer.clear); }, new Passes()], ends: bad ? h.offer.bad : two ? sec.busy : h.offer.fine } satisfies VigilAnswer,
    }),
    tale: { say: `Tell {who} something that isn't true.`, hint: `Nobody else would have been told it. Then you'd see if anybody came.`, if: () => !known(s) && still(s) && s.at < 6 && Object.keys(TALES).some((k) => !s.seen(`tale:${k}`)), does: [new Keeps('teller', id), new To('tale')] },
    safe: { say: `Tell {who} that the real books are in the old safe at the club.`, hint: `There's no such thing as the real books. If you've got the wrong person, nobody will come.`, if: () => s.at === 7 && still(s) && !known(s), hard: true, sure: `You can only say it once. Is it {who}?`, does: [new Keeps('teller', id), new To('fills')] },
    wash: { say: `Follow {who} into the washroom, and ask.`, hint: `You couldn't take it back.`, if: () => s.at > 2 && still(s) && !s.seen(`asked:${id}`), hard: true, sure: `Ask {who}, to {who.his} face?`, noise: 'shut', does: [(q) => { const p = q as Play; p.v.seen.push(`asked:${id}`); p.x.hurtT = p.say(h.hurt, id); p.to(bad ? 'taps' : 'hurt'); }] },
    tell: { say: `Tell the others that it's {who}.`, hint: `There are six of them, and they've been waiting for somebody to say a name.`, if: () => !known(s) && still(s) && s.at > 2 && !s.seen(`car:${id}`), hard: true, sure: `They'll want to see your notebook. Is it {who}?`, does: [(q) => drive(q as Play, id)] },
    back: { say: `Say good night.`, hint: `There are six more of them.`, does: [(q) => { q.x.back = (q as Play).at; }, new To('hub')] },
  };
};
/** Six people in a car, and they can all read. What they make of the name that he has given them, by what he has written down himself. */
function drive(s: Play, id: number) {
  const left = suspects(s), pools = String(s.x.pools ?? '').split(';').filter(Boolean), one = left[0]; s.v.seen.push(`car:${id}`);
  s.x.proven = one; s.x.other = left.find((q) => q !== id) ?? one; const not = [id, one, s.n('other')]; s.x.voice = [s.n('mid'), ...row(s)].find((q) => !not.includes(q) && !isRat(s, q))!; s.x.clearT = s.x[`c${id}`] ?? '';
  s.x.car = left.includes(id) ? (left.length === 1 ? 'sure' : pools.length ? 'two' : 'blank') : left.length === 1 ? (s.x.proofT ? 'proof' : 'crosses') : s.x.clearT ? 'cleared' : 'fewer';
  s.to('told');
}
const name = (who: 'who' | 'proven') => [(s: Stage) => { s.x.told = s.x[who]; s.x.accused = s.x[who]; s.x.knows = 'yes'; }];
const CUSHION = `In the morning {told} finds a cushion on {told.his} chair, and a cigar on the cushion. "What's this for?" {told.he} says, all along the row. {told.He}'s so pleased.`;

// ---------------------------------------------------------------- how it comes out

/** The jury has it. Who goes, and for how long: never more than four of the eight, and he's only one of them if it has gone badly. */
const verdict = (s: Play) => { const j = s.g('jury') + s.rng.int(-4, 4), thin = s.x.thin === 'yes', n = j >= 58 ? 0 : j >= 44 ? 2 : j >= 30 ? 3 : 4, you = n > 0 && (thin ? j < 26 : j < 40) && s.x.state !== 'stays' && s.x.mine !== 'yes'; goes(s, you ? n - 1 : n); s.x.you = you ? 'guilty' : 'free'; s.x.all = n === 0 ? 'yes' : 'no'; };
/** So many of the others. The ones that the story still wants to talk to are let go. */
const goes = (s: Play, n: number) => { const stay = [rat(s), s.n('mid'), s.n('told'), s.n('spared')], down = s.rng.shuffle(row(s).filter((id) => !stay.includes(id))).sort((a, b) => (s.person(b)!.heat ?? 0) - (s.person(a)!.heat ?? 0)).slice(0, Math.max(0, n)); s.x.down = down.join(','); s.x.downN = down.length ? names(s, down) : 'nobody'; };
const sentences = (s: Play) => { const down = ids(s, 'down'), years = Number(s.x.years ?? 0); for (const id of down) { const p = s.person(id); if (p) jail(s.c, p, years || s.rng.int(3, 9), 'the Enterprise Act'); } if (down.length) s.mark(`${names(s, down)} went out by the other door, with ${down.length > 1 ? 'coats' : 'a coat'} over their hands.`); };
/** He'll be gone for so long, and whatever is left of the story waits until he's home. */
const away = (s: Play, years: number) => { jail(s.c, s.you, years, 'the Enterprise Act'); const r = runOf(s.w, s.x.run); if (r) r.day = s.w.day + Math.round(years * 365) + 40; };
const byThen = (s: Play): string => {
  if (s.x.you === 'guilty') return 'guilty';
  if (known(s) && s.x.fled !== 'yes') return right(s) ? 'named' : 'wrong';
  if (s.x.state === 'stays') return 'eight'; if (s.x.state === 'spared') return 'gone';
  return s.x.all === 'yes' ? 'cake' : 'home';
};
/** What they'd take for it, by how they think that it's going. */
const OFFER = (s: Play): [n: number, years: number] => { const j = s.g('jury'); return j >= 58 ? [1, 1] : j >= 44 ? [2, 2] : j >= 30 ? [3, 3] : [4, 4]; };
const WORD = ['nobody', 'one', 'two', 'three', 'four'];
const coldShoulder = (s: Play) => { if (s.x.hurt !== undefined && s.n('hurt') !== s.n('told')) s.mark(`{one} still holds the door for you, and doesn't come through it with you any more.`, s.n('hurt')); };
/** One question, before the judge stops it. {rat} has just sworn that they first met last week. */
const crossings = (s: Play): Answers => {
  const q = (say: string, hint: string, by: number, ends: string): VigilAnswer => ({ say, hint, does: [lawful(by), new Passes()], ends });
  return {
    chairs: q(`"Where were you, the day that there were three of them?"`, `November. The young one's chair was empty, and so was {rat}'s.`, 14, `{rat} says that {rat.he} had trouble at home. {counsel} asks what sort. {rat} looks at the jury, and then at the ceiling, and can't remember which {rat.he} said.`),
    cold: q(`"Who did you catch your cold from?"`, `March. It began at the government's table, and got to yours by way of somebody.`, 30, `"From the young," says {rat}, and stops. The young one with the boxes has gone red to the ears. A cold goes from one person to another, in a small room, with the windows shut, and that was in March. {rat} has just sworn that they first met last week. Number six has put her needles down.`),
    ...(s.x.noted === 'yes' ? { note: q(`"What did you do with the note?"`, `November again. You gave it to {rat}, folded twice, and the witness knew it by the morning.`, 26, `"What note?" says {rat}. {counsel} has it in a plastic bag. It has come back from the government's own boxes, and there's butter on it, and a thumb.`) } : {}),
    ...(s.x.caught === 'yes' ? { floor: q(`"Who did you tell about {heardN}?"`, `There was only ever one person that you'd said it to.`, 34, `{rat} says that {rat.he} can't have been the only one who knew. {counsel} calls you. You're on your feet for the first time in nine months, and all that you say is, "Yes. {rat.He} was." It takes the jury a moment, and then it goes along both rows.`) } : {}),
    ...(s.x.seen === 'yes' ? { seen: q(`Have {counsel} read out a page of the notebook.`, `The evening that you had with {rat}.`, 18, `"{proofT}" {counsel} reads it twice, and asks {rat} if that's so. {rat} looks at you, because there's only one way that anybody could know, and {rat.he} doesn't answer. It's a full minute by number six's needles.`) } : {}),
    dear: { say: `Ask about home.`, hint: `It would hurt, and the jury would be looking at you while it did.`, hard: true, sure: `In front of everybody?`, does: [lawful(-7), new Wound('rat', 'v2_eight_home', 14), new Keeps('last', 'home'), new Passes()], ends: `{rat} answers it. {rat.He} answers all of it, very quietly, with {rat.his} hands on the rail. When {rat.he} has done, two of the jury are crying, and it isn't for you.` },
    none: { say: `"No questions."`, hint: `You've known {rat.him} for a long time.`, does: [new Moves('nerve', 8), new Moves('table', -4), new Keeps('last', 'mercy'), new Passes()], ends: `{counsel} asks you twice if you're sure. {rat} gets down. {rat.He} has to pass the end of the table to get out, and {rat.he} goes by with {rat.his} eyes on the carpet.` },
  };
};

export const TENMONTHS = new Vigil('eight', {
  name: 'Eight at one table', about: 'Ten months in a courtroom, seven friends, and one of them is making a deal.',
  cast: { ...EIGHT_CAST, fee: new SumPart(({ w }) => era(w, 900)), gift: new SumPart(({ w }) => era(w, 22)) },
  later: {
    rat: new Later(), double: new Later(), who: new Later(), mid: new Later(), wit: new Later(), told: new Later(), accused: new Later(), teller: new Later(), second: new Later(), artist: new Later(), hurt: new Later(), spared: new Later(), voice: new Later(), proven: new Later(), other: new Later(),
    list: nothing(), quip: nothing(), chairsT: nothing(), dreams: nothing(), tapeT: nothing(), firstN: nothing(), life: nothing(), box1: nothing(), box2: nothing(), whyT: nothing(), secretT: nothing(), hurtT: nothing(), heardT: nothing(), heardN: nothing(), noneT: nothing(), downN: nothing(), proofT: nothing(), clearT: nothing(), eveT: nothing(), oneT: nothing(), deal: nothing(), term: nothing(),
  },
  title: `Eight at one table`, where: `{now}`,
  clock: ['Sept', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'March', 'April', 'May', 'June'], clockTip: 'The judge said ten weeks. There are three evenings in it, in the autumn, the winter and the spring, when you could catch one of them by himself.',
  gauges: {
    jury: { label: 'Jury', tip: 'Twelve people, and what they think of all eight of you. Over the middle they\'d let you go. Number six is knitting, and she changes her wool on the days that go well.', start: (s) => (s.x.thin === 'yes' ? 48 : 40) + (s.x.look === 'six' ? 4 : 0), words: [[15, 'looking at the flag'], [32, 'looking at their watches'], [48, 'looking at you'], [62, 'looking at the government'], [80, 'one of them smiled'], [100, 'laughing with you']], red: ['below', 34] },
    nerve: { label: 'Nerve', tip: 'You\'ve got to sit there every day. An evening at home is what helps most. When it\'s gone you\'ll do something in front of the jury.', start: (s) => (s.x.how === 'shoes' ? 78 : 68), words: [[12, 'you\'re going to shout'], [30, 'the ceiling has 412 tiles'], [55, 'you\'ve stopped shaving'], [80, 'you can sit still'], [100, 'you\'ve slept']] },
    table: { label: 'Table', tip: 'How the other seven are with you. While they like you they\'re rude to you, and take things off your plate. When they\'re very kind, you should worry.', start: (s) => 50 + Math.min(16, row(s).filter((id) => feel(s.w, id, s.you.id).affection > 10).length * 4) + (s.x.how === 'sit' ? 6 : 0) + (s.x.look === 'row' ? 5 : 0) - (s.x.sought === 'yes' || s.x.priced === 'yes' ? 14 : 0), words: [[12, 'very kind'], [30, 'polite'], [50, 'they pass the mustard'], [72, 'they complain to you'], [100, 'they insult you']] },
  },
  things: { book: { label: 'A small notebook', tip: 'It has a pencil in the back. You write down what you see, and who. If one of them is talking to the government it\'ll be in here before you know that it is, and it\'s what the others will ask to see.' }, card: { label: 'A card, with a number on it', tip: 'It\'s the government\'s. There\'s room for one, and it\'s whoever rings first.' } },
  sets: (s) => {
    const { w, rng } = s, seats = rng.shuffle(SEATS.map((k) => s.n(k)));
    s.x.thin ??= thinCase(w) ? 'yes' : 'no';
    s.x.counsel ??= arrival(s.c, { role: 'lawyer', ages: [38, 62] }); s.x.chief ??= arrival(s.c, { role: 'prosecutor', ages: [34, 50] }); s.x.artist ??= arrival(s.c, { role: 'clerk', ages: [28, 60], sex: 'f' });
    s.x.juror ??= arrival(s.c, { role: 'homemaker', ages: [54, 72], sex: 'f' }); for (const k of ['w1', 'w2']) s.x[k] ??= arrival(s.c, { role: 'shopkeeper', ages: [30, 66] });
    // who's like what, at a table
    const left = Object.keys(HABITS); for (const id of seats) { const p = s.person(id)!, k = rng.weighted(left, (h) => Math.max(0, HABITS[h].fits(p, w))) ?? left[0]; left.splice(left.indexOf(k), 1); s.x[`h${id}`] = k; }
    // who's dealing, by how near he is to it, and why. Then who else it might be: whoever the player would least like it to be
    const reason = (p: Person) => Object.values(WHY).reduce((n, y) => n + y.n(s, p), 0), r = rng.weighted(seats, (id) => Math.max(0.5, 6 + pressure(s.c, s.person(id)!) * 0.15 + reason(s.person(id)!) * 2))!;
    s.x.rat = r; const why = rng.weighted(Object.keys(WHY), (k) => WHY[k].n(s, s.person(r)!))!; s.x.why = why;
    const rest = rng.shuffle(seats.filter((id) => id !== r)), d = rng.weighted(rest, (id) => 1 + Math.max(0, feel(w, id, s.you.id).affection))!; s.x.double = d; s.x.hd = String(s.x[`h${d}`]);
    s.x.secret = rng.weighted(Object.keys(SECRET), (k) => SECRET[k].n(s, s.person(d)!, String(s.x.hd)))!; const [a, b, c, e] = rest.filter((id) => id !== d);
    // the one in the middle, who does the talking, and it's never the one who's dealing
    s.x.mid = e; seats.splice(seats.indexOf(e), 1); seats.splice(3, 0, e); s.x.row = seats.join(',');
    const mix = (...who: number[]) => seats.filter((id) => who.includes(id)); s.x.away = mix(r, d, a).join(','); s.x.voices = mix(r, d, b).join(','); s.x.first = mix(r, c).join(',');
    // and all of it in words
    const say = (t: string, id: number) => s.say(t, id), excuses = rng.shuffle([`{one} has a tooth.`, `{one}'s cellar has flooded.`]);
    s.x.list = seats.map((id) => say(habit(s, id).note, id)).join(' ');
    s.x.chairsT = ids(s, 'away').map((id) => say(id === a ? `{one} has been called for jury duty, and the judge reads that one twice.` : excuses.pop()!, id)).join(' ');
    s.x.dreams = rng.shuffle([say(`"Carpets," says {one}. "Everybody's got a floor. You buy the ends of the rolls, at forty cents on the dollar, and there's nothing to keep cold."`, r), ...[d, c, e].map((id) => say(habit(s, id).dream, id))]).join(' ');
    s.x.tapeT = list(ids(s, 'voices').map((id) => habit(s, id).tape)); s.x.firstN = names(s, ids(s, 'first')); s.x.whyT = s.say(WHY[why].t); s.x.secretT = s.say(SECRET[String(s.x.secret)].wash);
    const past = tellings(w, 'v2_eight'), it = past.length ? rng.pick(past.slice(-4)) : undefined; s.x.life = it ? it.line : s.say(`{you.name} has never in {you.his} life had a job that anybody saw {you.him} at.`);
    s.x.t1 = rng.pick(Object.keys(TESTIMONY).filter((k) => k !== 'dark')); s.x.t2 = 'dark'; for (const n of [1, 2]) s.x[`box${n}`] = inBox(s, n, TESTIMONY[String(s.x[`t${n}`])].opens);
    s.x.wool = 'g'; s.gets('book'); for (const id of seats) s.comes(id);
    if (s.x.warned === 'yes') s.note(`Before it began {counsel} shut a door, and said that you should watch what you said at lunch.`);
    if (s.x.look === 'chief') s.note(`When {chief} knows what the answer's going to be, {chief.he} squares {chief.his} papers before {chief.he} asks.`);
  },
  first: 'lunch', hub: (s) => (s.at >= 9 ? (s.x.state === 'safe' && s.x.teller === s.x.rat ? 'party' : 'june') : 'hub'),
  hour: (s) => {
    s.add('nerve', -6); s.add('table', s.x.thin === 'yes' ? -2 : -1);
    const [n, y] = OFFER(s); s.x.term = y === 1 ? 'A year' : `${WORD[y][0].toUpperCase()}${WORD[y].slice(1)} years`;
    s.x.deal = n === 1 ? `I'll take one of you, for a year. The rest go home tonight.` : `I'll take ${WORD[n]} of you, for ${WORD[y]} years each. The rest go home tonight.`;
  },
  beats: {
    lunch: {
      title: 'Sixteen sandwiches',
      words: `They bring the lunch in on a board at noon, because there isn't another room in the building that will hold you all. It's sixteen sandwiches: eight of them for you, and eight for the lawyers.\n\n{list}\n\nThen somebody asks what you think of the judge, and they all stop chewing, to hear.`,
      answers: {
        key: { say: `"Looks like somebody who's swallowed a key."`, hint: `It'd get a laugh.`, does: [new Keeps('quip', 'somebody who has swallowed a key'), new Moves('table', 5), new Passes()], ends: `They laugh so much that a marshal comes in to look.` },
        bus: { say: `"You'd only meet that by getting on the wrong bus."`, hint: `It'd get a laugh, and it's nearly so.`, does: [new Keeps('quip', 'somebody that you\'d only meet by getting on the wrong bus'), new Moves('table', 5), new Passes()], ends: `It goes along the table from mouth to mouth, and comes back to you improved.` },
        pudding: { say: `"I've sent back better puddings."`, hint: `It isn't kind.`, does: [new Keeps('quip', 'a pudding that somebody ought to have sent back'), new Moves('table', 4), new Passes()], ends: `{mid} has to be hit on the back.` },
        fair: { say: `"I thought the judge was very fair."`, hint: [[said('lawyer:list'), `{counsel} told you to watch what you said at lunch.`], `Nobody could ever hold that against you.`], does: [new Keeps('quip', 'somebody who is very fair, whatever they say at lunch'), new Moves('table', -3), new Passes()], ends: `They look at you, and then at each other. "Fair," says {mid}. Everybody has another sandwich.` },
      },
    },
    leak: {
      at: 1, now: true, title: 'You said that', noise: 'crowd',
      words: `{chief.name} is on {chief.his} feet for the government, being pleasant to a witness. {chief.He} says that we mustn't keep the judge from lunch, and that we've all been very lucky, haven't we, to get {quip}.\n\nSomebody in the jury laughs. The judge doesn't. You said that. You said it at this table, in September, with your mouth full. There were sixteen people there, and eight of them were lawyers.`,
      answers: {
        write: { say: `Write it down, with the date.`, hint: `You've got a small notebook. Nobody minds a person who writes.`, does: [(s) => leaked(s as Play), new Moves('nerve', 4), new To('hub')], ends: `When you look up, all seven of them are looking straight ahead.` },
        laugh: { say: `Laugh. It was a good line.`, hint: `The jury would like you for it. The table would wonder why it's funny.`, does: [(s) => leaked(s as Play), lawful(6), new Moves('table', -5), new To('hub')], ends: `The judge looks at you over a pair of glasses. Number nine nudges number ten. Along the table nobody else is laughing.` },
        look: { say: `Look along the table.`, hint: `You'd see seven people. They'd see you do it.`, does: [(s) => leaked(s as Play), new Moves('table', -2), new To('hub')], ends: `Seven people are looking at the flag. You've never seen anybody so interested in a flag. Then {mid} says, not moving {mid.his} lips, "Who else did you tell that to?"` },
      },
    },
    hub: {
      title: [[(s) => (s as Play).at === 1, 'October, five o\'clock'], [(s) => (s as Play).at === 4, 'January, five o\'clock'], 'April, five o\'clock'],
      words: [
        [(s) => s.x.back === (s as Play).at, `The lift has gone down with half of them in it. The rest are still looking for their gloves.`],
        [(s) => (s as Play).at === 1, `The leaves are coming down outside, and there's a rake going somewhere. Everybody at the table's getting into a coat, and nobody's looking at anybody, and they're all doing it very naturally.\n\nYou could catch one of them, before they lock the doors.`],
        [(s) => (s as Play).at === 4 && s.x.thin === 'yes', `The snow has gone grey, and the jury has been given cushions. Your coffee was poured this morning before you'd sat down, as it has been every morning, and you've never seen who does it.\n\nIt's dark by five. You could catch one of them on the way out.`],
        [(s) => (s as Play).at === 4, `The snow has gone grey, and the jury has been given cushions. You've been counting how old you'd be in thirty years. You do it with the tiles on the ceiling.\n\nIt's dark by five. You could catch one of them on the way out.`],
        `They've turned the radiator off, and it goes on knocking by itself. The government has forty names on its list, and has got through thirty-nine.\n\nThe evenings are light, and you can see right along the table to the end. If there's anything that you want to say to one of them, it'll have to be now.`,
      ], answers: people,
    },
    one: {
      who: 'who', mood: (s) => (known(s) && s.n('told') === s.n('who') ? 'warm' : isRat(s, s.n('who')) && s.at > 5 ? 'easy' : s.g('table') < 30 ? 'warm' : 'calm'),
      words: [
        [(s) => known(s as Play) && s.n('told') === s.n('who'), `{who.name} has got the good chair, and a cushion, and an orange that somebody has peeled for {who.him}. "I don't know what I've done," {who.he} says, "but I ought to have done it years ago."`],
        [(s) => isRat(s as Play, s.n('who')) && ['door', 'spared'].includes(String(s.x.state)), `{who.name} waits until everybody else has gone, as {who.he} does now, and holds your coat for you. You can hear it turning, if you know what to listen for.`],
        [(s) => isRat(s as Play, s.n('who')) && s.x.state === 'stays', `{who.name} is scratching {who.his} chest, through the shirt. "It's coming up in a square," {who.he} says.`],
        [(s) => s.x.hurt !== undefined && s.n('hurt') === s.n('who'), `{who.name} has {who.his} coat on already. "After you," {who.he} says. {who.He} never used to say that. There used to be a race for the door.`],
        [(s) => !!s.x.eveT, `{eveT}`], `{who.name} is still there, doing up a shoe. "What?" {who.he} says.`,
      ],
      answers: one,
    },
    tale: {
      title: 'Something small', who: 'teller', mood: 'calm', words: `It'd have to be something that only {teller} had been told, so that if it ever came back you'd know which way it had come. Whichever it is, there's somebody at the other end of it.`,
      answers: (s): Answers => ({ ...Object.fromEntries(Object.entries(TALES).filter(([k]) => !s.seen(`tale:${k}`) && !(k === 'trip' && s.n('teller') === s.n('mid'))).map(([k, t]) => [k, { say: `"${t.say}"`, hint: t.hint(s), does: [(q) => { const p = q as Play; p.v.seen.push(`tale:${k}`); p.x.tale1 = k; }, new To('tale2')] } satisfies VigilAnswer])), back: { say: `Say good night.`, does: [(q) => { q.x.back = (q as Play).at; }, new To('hub')] } }),
    },
    tale2: {
      title: 'And another one', words: `{teller} says that {teller.he} never heard that. It's what anybody would say.\n\nYou've got a different one ready, and there are still people on the stairs. If you told it to somebody else, you'd see which of the two came back.`,
      answers: (s): Answers => {
        const [k, t] = Object.entries(TALES).find(([q]) => !s.seen(`tale:${q}`)) ?? [], first = TALES[String(s.x.tale1)], a = s.n('teller'), alone = isRat(s, a);
        return { ...(k && t ? Object.fromEntries(row(s).filter((id) => id !== a && !ids(s, 'clear').includes(id) && !(k === 'trip' && id === s.n('mid'))).map((id) => [`p${id}`, { say: `Tell {one}: "${s.say(t.say)}"`, of: id, does: [(q) => { const p = q as Play; p.v.seen.push(`tale:${k}`); p.x.second = id; told(p, a, first); told(p, id, t); p.x.noneT = `${p.say(first.none)} ${p.say(t.none)}`; }, new Passes()],
          ends: alone || isRat(s, id) ? `"I never heard that," says {one}, very seriously. You go home, and wait to see who did.` : `"I never heard that," says {one}, very seriously. You wait for a month. {noneT} Nobody has come about either of them, and you put a line through {teller} and a line through {one}.` } satisfies VigilAnswer])) : {}),
          one: { say: `One's enough.`, does: [(q) => { const p = q as Play; told(p, a, first); p.x.noneT = p.say(first.none); }, new Passes()], ends: alone ? `You go home, and wait to see who comes for it.` : `You go home, and wait for a month. {noneT} You put a line through {teller}.` } };
      },
    },
    heard: {
      at: [1, 9], now: true, again: true, if: (s) => !quiet(s), title: 'Somebody was told', noise: 'slam', words: `{heardT}\n\nYou only ever said that to one person. It's {rat}.`,
      answers: {
        note: { say: `Write it down, with the date.`, hint: `The jury has read about it in the Clarion, and been told not to.`, does: [(s) => came(s as Play), lawful(5)], ends: `Number eleven can't look at {chief} without biting her lip.` },
        sorry: { say: `Send some money round, for the damage.`, hint: `Somebody has been hurt who hadn't done anything.`, cost: 'gift', booked: 'some damage', does: [(s) => came(s as Play), new Moves('table', 6), new Name('honour', 2)], ends: `It's sent back the first time, and kept the second.` },
      },
    },
    wit1: { at: 2, now: true, if: quiet, title: 'The first of forty', words: `{box1}\n\nWhat {w1} says is this, and {w1.he} has sworn to all of it. Two of these can't both be so.`, answers: (s) => box(s, 1), noise: 'ask' },
    carry: {
      title: 'Folded twice', words: `{counsel} is at the other end of the room, by the radiator, and you can't get up while the jury's in. It'd have to go along the table, and {counsel.he}'d use it in the morning.\n\nYou've got it under your palm. Whoever takes it will have read it by the time that it gets there.`, answers: carry,
    },
    chairs: {
      title: 'Three at the other table',
      words: `The next day there are three of them at the government's table, and there have always been four. The young one who carries the boxes isn't in. Nobody says why.\n\nThere are holes in yours as well. The judge reads the reasons into the record. {chairsT}`,
      answers: {
        count: { say: `Count the sandwiches.`, hint: `You've nothing else to do until three.`, does: [(s) => missed(s as Play), new Moves('nerve', 6), new Passes()], ends: `Sixteen. Nobody has told the caterer. The spare ones sit there all afternoon, one in front of each chair, getting smaller.` },
        soup: { say: `Send something hot round to the three of them.`, hint: `They'd be pleased. You could ask what they said.`, cost: 'gift', booked: 'soup, for three people who weren\'t in court', does: [(s) => missed(s as Play), new Moves('table', 9), new Passes()], ends: `Two of them were in, and said thank you. At the third house nobody came to the door, and the boy left it on the step. He can't remember which house it was. He'd had a busy night.` },
        jury: { say: `Tell number six where they all are.`, hint: `You aren't allowed to speak to her. You could do it with your face.`, does: [(s) => missed(s as Play), lawful(6), new Moves('nerve', -4), new Passes()], ends: `You do a tooth, and you do a cellar with water in it up to the knees. By jury duty she has dropped a stitch, and has to put her head down.` },
      },
    },
    carpets: {
      at: 3, now: true, title: 'Everybody\'s got a floor',
      words: `It has been snowing since eight, and the caterer has walked. {mid} wants to know what everybody would do, if they had to begin again somewhere that nobody knew them.\n\n{dreams}\n\nThey throw bread at that. Then they all look at you.`,
      answers: {
        boat: { say: `"A boat. A small one, with a chair in it."`, does: [new Moves('table', 4), new Moves('nerve', 8), new Passes()], ends: `"You can't swim," says {mid}. It hadn't come up before. They talk about it until the judge comes back, and it's agreed that you'd have to wear something.` },
        same: { say: `"This. With better ham."`, does: [new Moves('table', 10), new Passes()], ends: `Nobody throws anything. {mid} pushes the mustard over to you, and then thinks better of it, and takes it back.` },
        ask: { say: `"Who'd be asking?"`, hint: `It's a fair question, this year.`, does: [new Moves('table', -6), (s) => (s as Play).note(`In December {mid} asked what everybody would do, if they had to begin again. Somebody said carpets.`), new Passes()], ends: `It goes quiet. The snow's coming down past the window in lumps. "I was only making conversation," says {mid}.` },
      },
    },
    phones: {
      at: 4, now: true, title: 'Unidentified', noise: 'phone',
      words: `They've given everybody headphones. It's a tape, from under a table that you used to like, and the government has had it typed out, with a name against every voice.\n\nThere are some that it can't put a name to. There's {tapeT}, and each time it says UNIDENTIFIED. It must be the only government in the world that has never had lunch with you.`,
      answers: {
        mouth: { say: `Move your lips to it.`, hint: `The jury would enjoy that.`, does: [(s) => taped(s as Play), lawful(7), new Moves('nerve', -4), new To('hub')], ends: `You do all the voices. By the second side number eight has taken her headphones off, and is just watching you.` },
        write: { say: `Write down which ones it can't name.`, hint: `You'd know them anywhere.`, does: [(s) => taped(s as Play), new Moves('nerve', 3), new To('hub')], ends: `So would everybody else at the table, and nobody says anything about it, all the way down the stairs.` },
        sleep: { say: `Take them off, and shut your eyes.`, hint: `You were there. You know how it ends.`, does: [(s) => taped(s as Play), new Moves('nerve', 12), lawful(-3), new To('hub')], ends: `You can still hear it, very small, out of forty pairs of headphones at once. It sounds like a party in a matchbox.` },
      },
    },
    snow: {
      at: 5, now: true, if: (s) => quiet(s) && s.x.thin === 'yes', title: 'By yourself', who: 'counsel', mood: 'calm',
      words: [
        [(s) => s.x.sought === 'yes', `It's snowing again. {counsel} has a letter from the judge, who has taken five months over it, and it's one line long. You can go. They'd try you by yourself, in a small room, and you'd be at home until then.\n\nDown at the other end the seven of them have stopped talking. They've known since September that you'd asked. There's a cup of coffee by your hand, with one sugar in it.`],
        [said('lawyer:wait'), `"You said to ask you when it was snowing," says {counsel}. {counsel.He} stands next to you at the window, and you both look at it. You could still be tried by yourself, in a small room, and be home before it melts. It'd cost more than it would have in the summer.\n\nDown at the other end the seven of them have stopped talking. There's a cup of coffee on the sill, with one sugar in it.`],
        `It's snowing again, and {counsel} comes and stands next to you at the window. There was never much against you. You could still be tried by yourself, {counsel.he} says, in a small room, and be home before it melts. It'd cost more than it would have in the summer.\n\nDown at the other end the seven of them have stopped talking. There's a cup of coffee on the sill, with one sugar in it.`,
      ],
      answers: {
        go: { say: `"By myself, then."`, hint: `You'd be home. The jury would only have the seven of them to look at.`, cost: ['fee', 0.5], booked: 'a trial of my own', hard: true, sure: `They're all watching you. Say it?`, does: [new Ends('alone')] },
        stay: { say: `"I'll sit where I am."`, hint: `There are seven people over there, not listening.`, does: [new Moves('table', 18), new Name('honour', 3), new Keeps('stayed', 'yes'), new Passes()], ends: `You say it louder than you need to. Nobody turns round. At lunch somebody has eaten the middle out of your sandwich, and put the crusts back.` },
        drink: { say: `Drink the coffee.`, hint: `You wouldn't have to say anything. They'd have to work it out.`, does: [new Moves('table', 8), new Moves('nerve', 10), new Passes()], ends: `It has gone cold, and you drink all of it, and put the cup back on the sill. {counsel} doesn't ask again. At the other end somebody starts to talk about a boxer.` },
      },
    },
    card: {
      at: 5, now: true, if: (s) => quiet(s) && s.x.thin !== 'yes', title: 'Room for one', who: 'chief', mood: 'easy',
      words: `There's a bench in the corridor, and {chief.name} sits down on the other end of it, with an apple. {chief.He} looks at the wall. You look at the wall.\n\n{chief.He} puts a card on the bench between you, face down, and {chief.he} squares it up with the edge.`,
      says: { who: 'chief', t: `There's room for one. I'd sooner that it was you. I've somebody else who's thinking about it.` },
      answers: {
        take: { say: `Put it in your pocket.`, hint: `You wouldn't have to do anything about it. You'd have it.`, does: [new Gets('card'), (s) => (s as Play).note(`{chief} has offered you a deal, and says that somebody else at your table is thinking about it.`), new Moves('table', -4), new Passes()], ends: `When you look round {chief.he} has gone, and there's an apple core on the bench. {mid} is standing at the end of the corridor, doing up a shoe.` },
        who: { say: `"Who?"`, hint: `{chief.He} wouldn't tell you. You'd see what {chief.he} did.`, does: [(s) => (s as Play).note(`{chief} has offered you a deal, and says that somebody else at your table is thinking about it.`), new Moves('nerve', 4), new Passes()], ends: `"You'd laugh," says {chief}, and takes a bite. {chief.He} doesn't sound like somebody who's telling a joke. {chief.He} takes the card with {chief.him}.` },
        eat: { say: `Take the apple out of {chief.his} hand, and bite it.`, hint: `There's a jury coming down that corridor.`, does: [lawful(5), new Moves('table', 9), new Passes()], ends: `You give it back. Number four has seen, and tells number five, and by the time that you're all sitting down again the whole table knows. Somebody bows.` },
      },
    },
    cold: {
      at: 6, now: true, if: quiet, title: 'It goes round',
      words: `On the Monday the government's young one is sneezing over the boxes. On the Thursday {firstN} are sneezing at your end. By the Monday after that it's all of you, and the judge, and nine of the jury, and a marshal has to hold the flag.\n\nIt's everybody but {double}, who has been missing {double.his} lunch, and hasn't been near anybody for a week.`,
      answers: {
        write: { say: `Write down who had it when.`, hint: `A cold comes from somewhere.`, does: [(s) => colds(s as Play), new Moves('table', 3), new Passes()], ends: `You do it on the back of a prescription. It takes three handkerchiefs. {double} brings you a lemon, and puts it down at arm's length.` },
        bed: { say: `Go home, and get under something.`, hint: `The judge would let you. You'd miss a week of the government's accountant.`, does: [(s) => colds(s as Play), new Moves('nerve', 16), new Moves('jury', -3), new Passes()], ends: `You lie there with a towel round your head. Somebody has been to the door and left soup, and no name. It could do with salt.` },
        blow: { say: `Blow your nose whenever {chief} asks a question.`, hint: `It'd need timing.`, does: [(s) => colds(s as Play), lawful(7), new Moves('nerve', -3), new Passes()], ends: `By the Wednesday the rest of the table is doing it too, one after another, from the window to the door. The stenographer has stopped trying to spell it.` },
      },
    },
    wit2: { at: 7, now: true, if: quiet, title: 'The thirty-ninth of forty', words: `{box2}\n\nWhat {w2} says is this. Two of these can't both be so either. {counsel} has a cough drop in, and isn't listening. You are.`, answers: (s) => box(s, 2), noise: 'ask' },
    blinds: {
      title: 'Lights off', who: 'counsel', mood: 'easy',
      words: `{counsel} has read it upside down, before you've finished writing. "I'll ask for the lights off," {counsel.he} says, "so that {w2.he} can show us. You'd have half a minute. If you'd all moved along by one when they came on, {w2.he}'d point at the wrong chair."\n\nThere are eight of you, and nobody can tell anybody. You'd have to get up in the dark, and move, and see if the others had.`,
      answers: {
        move: { say: `Get up, in the dark, and move along.`, hint: `They'd all have to have thought of it as well.`, why: 'What you\'ve been to each other since September: how the table is with you.', noise: 'shut', goes: [
          { odds: (s) => lim((s as Play).g('table') * 0.013, 0.1, 0.94), does: [lawful(16), new Moves('table', 8), new Keeps('dark', 'yes'), new To('hub')], ends: `It's as black as a boot for half a minute.\n\nThe lights come on, and {w2} points straight at your chair. {mid.name} is in it. All eight of you have moved along by one, and nobody had said a word. It's the only thing that this table has ever agreed on.` },
          { does: [lawful(-7), new Moves('table', -3), new To('hub')], ends: `It's as black as a boot for half a minute.\n\nThe lights come on. Seven people are sitting in their own chairs, and you're standing up by yourself, with a hand on {mid}'s head. "That's {you.him}," says {w2}.` } ] },
        still: { say: `Stay where you are.`, hint: `{w2.He} might point anywhere. {w2.He} has told it a good many times.`, why: 'Luck, and it isn\'t on your side.', noise: 'shut', goes: [
          { odds: 0.36, does: [lawful(9), new To('hub')], ends: `The lights come on, and {w2} points at the stenographer.` },
          { does: [lawful(-6), new To('hub')], ends: `The lights come on, and {w2} is pointing at you with the whole of {w2.his} arm.` } ] },
        on: { say: `"Leave the lights on."`, hint: `{counsel} would have to do it with words.`, does: [lawful(4), new To('hub')], ends: `{counsel} asks how {w2} came to see a face in a street with no lamp. "I know what I saw," says {w2}. It doesn't sound as good as it did.` },
      },
    },
    // ---------------------------------------------------------------- the washroom
    hurt: {
      title: 'Four basins', who: 'who', mood: 'uneasy',
      words: [[(s) => isDouble(s as Play, s.n('who')), `It's cold in there, and somebody has left the light on. You say it. You've practised, and it comes out all wrong.\n\n{secretT}`], `It's cold in there, and somebody has left the light on. You say it. You've practised, and it comes out all wrong.\n\n{hurtT}`],
      answers: {
        sorry: { say: `Say that you're sorry.`, hint: `It's a small room to say it in.`, does: [(s) => wronged(s as Play, 10), new Passes()], ends: `{who.He} says that it's all right. {who.He} says it twice, and gives you a paper towel, though it isn't your hands that are wet.` },
        had: { say: `"I had to ask somebody."`, hint: `There were seven of them, and you'd got as far as one.`, does: [(s) => { s.x.clearT = s.x[`c${s.n('who')}`] ?? ''; }, (s) => wronged(s as Play, 15), new Passes()], ends: [[(s) => !!s.x.clearT, `{who.He} holds out a hand for the notebook, and finds {who.his} own page, and reads it to you. "{clearT}" {who.He} gives it back. "So I don't see it," {who.he} says.`], `"Why was I the first?" {who.he} says. You've got an answer to that. It's in a notebook, in your pocket, and it has the dates in it.`] },
        hold: { say: `Stand there, and let {who.him} hit you.`, hint: `{who.He} might. You'd both feel better.`, does: [(s) => wronged(s as Play, 5), new Health('you', -6), new Passes()], ends: `{who.He} thinks about it, and then {who.he} does, once, in the arm, quite hard. Then {who.he} runs the cold tap, and holds your sleeve under it.` },
      },
    },
    taps: {
      title: 'Four basins', who: 'who', mood: 'wary', noise: 'water',
      words: `It's cold in there, and somebody has left the light on. You say {rat.his} name.\n\n{rat} looks at you in the mirror. Then {rat.he} turns on the tap in front of {rat.him}. {rat.He} goes along and turns on the next one, and the two after that, until all four are running as hard as they'll go. {rat.He} opens {rat.his} coat, and shows you what's taped there, going round with its little wheels, and {rat.he} buttons it up again.`,
      says: { who: 'rat', t: `All right. Now say it.` },
      answers: {
        long: { say: `"How long?"`, does: [new To('nearly')], ends: `"October," {rat.he} says. "I gave them that thing that you said about the judge. I thought, that can't hurt anybody."` },
        me: { say: `"What have they got on me?"`, does: [new To('nearly')], ends: [[(s) => s.x.why === 'grudge', `"You were the first thing that I gave them," {rat.he} says. {rat.He} has to say it loudly, because of the water.`], `"Less than they'd like," {rat.he} says. "I say that I can't remember. I've got a terrible memory, for you." {rat.He} has to say it loudly, because of the water.`] },
        ham: { say: `Wash your hands.`, hint: `{rat.He} might want to say it by {rat.self}.`, does: [new Bond('rat', 'v2_eight_taps', 8), new To('nearly')], ends: `You wash your hands, next to each other, for a good while. There's one towel, and {rat.he} gives it to you.` },
      },
    },
    nearly: {
      title: 'With the water running', who: 'rat', mood: 'warm',
      words: `{whyT}\n\n{rat.He} talks for ten minutes. {rat.He} says that the worst of it is lunch, and that the second worst is having nobody to tell. {rat.He} kept thinking that you were the one who'd know what to do.\n\nThen {rat.he} looks at you, with {rat.his} face wet, as pleased as somebody who has had a tooth out, and waits to hear.`,
      says: { who: 'rat', t: `They want me for a day in May. I could forget one of you. Nobody remembers everybody.` },
      answers: (s): Answers => ({
        forget: { say: `"Then forget one."`, hint: `You'd have to say who. It could be you.`, does: [new To('spare')] },
        safe: { say: `"Tell them there's a safe."`, hint: `There'd be nothing in it. {rat.He}'d lose all that they'd promised {rat.him}, and {rat.he}'d know it.`, why: 'What there is between you, and how frightened {rat} is.', if: () => s.at <= 7, goes: [
          { odds: (q) => lim(0.4 + feel(q.w, rat(q as Play), q.you.id).affection * 0.008 + (q.x.why === 'grudge' ? -0.3 : 0.1), 0.1, 0.9), does: [new Keeps('teller', (q) => rat(q)), new Keeps('with', 'yes'), new Owes('rat', 'v2_eight_safe', 14), new To('fills')], ends: `{rat.He} looks at the four taps. "They'll never speak to me again," {rat.he} says. Then {rat.he} begins to laugh, and you have to turn the hand dryer on.` },
          { does: [new Keeps('state', 'door'), new Moves('table', -3), new Passes()], ends: `{rat.He} shakes {rat.his} head. {rat.He}'d like to. {rat.He} turns the taps off, one at a time, and when the last one stops neither of you can say another word.` } ] },
        stay: { say: `"Don't. Come and sit down with the rest of us."`, hint: `It's thirty years that you'd be asking for.`, why: 'What there is between you, and what {rat}\'s afraid of.', goes: [
          { odds: (q) => lim(0.24 + feel(q.w, rat(q as Play), q.you.id).affection * 0.008 + by('presence', 0)(q) * 0.6 - (q.x.why === 'grudge' ? 0.2 : 0), 0.08, 0.8), does: [new Keeps('state', 'stays'), new Bond('rat', 'v2_eight_stays', 26), new Moves('table', 6), new Passes()], ends: `It takes a long time. Then {rat.he} undoes {rat.his} shirt, and pulls it off, tape and all, and a square of skin with it, and holds it under the tap until the wheels stop. "That's government property," {rat.he} says.` },
          { does: [new Keeps('state', 'door'), new Moves('nerve', -8), new Passes()], ends: `"I know," {rat.he} says. "I know I should." {rat.He} puts {rat.his} hand on your neck. It's wet and very cold. Then {rat.he} goes along the basins, and turns them off.` } ] },
        never: { say: `"I was never in here."`, hint: `You'd go back and sit down. {rat.He}'d do what {rat.he}'s going to do.`, does: [new Keeps('state', 'door'), new Esteem('rat', 'v2_eight_never', 18), new Moves('nerve', 6), new Passes()], ends: `{rat.He} nods, and lets you go first. All through the afternoon, every time that you look up, there's a cup of coffee in front of you.` },
      }),
    },
    spare: {
      title: 'Nobody remembers everybody', who: 'rat', mood: 'calm', words: `The water's getting near the top of the third one. {rat} has taken out a pencil, for some reason. {rat.He} says that it can't be two. They'd notice two.`,
      answers: (s): Answers => ({ you: { say: `"Me."`, hint: `Nobody would ever know but the two of you.`, does: [new Keeps('state', 'spared'), new Keeps('mine', 'yes'), new Passes()], ends: `"I'd done that one already," {rat.he} says.` }, ...Object.fromEntries(row(s).filter((id) => id !== rat(s)).slice(0, 4).map((id, i) => [`p${id}`, { say: `"{one}."`, hint: id === s.n('double') ? `You've a soft spot for {one.him}. You've never told anybody.` : ageOf(s.w, s.person(id)!) > 60 ? `{one.He}'s {one.age}.` : [`{one.He}'d never hear of it from you.`, `{rat} wouldn't have thought of {one.him}.`, `You'd see {one.him} every day, and not be able to say.`, `The government has got more about {one.him} than about most.`][i], of: id, does: [new Keeps('state', 'spared'), new Keeps('spared', id), new Name('honour', 3), new Passes()], ends: `{rat} writes it down, and looks at it, and eats it. "Why {one.him}?" {rat.he} says. You tell {rat.him}. It takes about as long as a sandwich.` } satisfies VigilAnswer])) }),
    },
    fills: {
      title: 'What goes in it', words: `It's a big old thing with a brass wheel, in the cellar of the club, and nobody has opened it for thirty years. You go round there by yourself on the Sunday, with the combination on a cigarette card.\n\nThere's nothing in it at all. It seems a pity, if they're going to go to so much trouble.`,
      answers: {
        ham: { say: `A ham sandwich.`, hint: `There were only fifteen on the board, on Friday. There was a good deal of talk about it.`, noise: 'shut', does: [new Keeps('state', 'safe'), new Keeps('fill', 'ham'), new Passes()], ends: `You put it on the middle shelf, on a plate, with a napkin. Then you shut the door and spin the wheel, and go home, and sleep like a child.` },
        clock: { say: `An alarm clock, wound up.`, hint: `It has a very loud tick. They'd remember it, and not all of them fondly.`, noise: 'shut', does: [new Keeps('state', 'safe'), new Keeps('fill', 'clock'), new Heat(8), new Passes()], ends: `You can hear it through the door. You can hear it from the top of the stairs.` },
        photo: { say: `A photograph of the eight of you, waving.`, hint: `There's one from a wedding.`, noise: 'shut', does: [new Keeps('state', 'safe'), new Keeps('fill', 'photo'), new Passes()], ends: `It's a good one. {mid} has cake on {mid.his} chin. You stand it up so that it'll be the first thing that they see.` },
      },
    },
    // ---------------------------------------------------------------- the car
    told: {
      title: 'Six of them, in a car', noise: 'engine',
      words: [
        [(s) => s.x.car === 'proof', `The car's in a garage, with the lights off, and six of them are in it. You say that it's {who}. {voice} holds out a hand for the notebook, and reads it by a match. {voice.He} gets to one line, and stops, and reads that one out.\n\n"{proofT}"\n\nIt's very quiet in there. "That's {proven}," says {voice}. "So what has {who} done?"`],
        [(s) => s.x.car === 'crosses', `The car's in a garage, with the lights off, and six of them are in it. You say that it's {who}. {voice} asks for the notebook, and a pencil, and reads it by a match. {voice.He} puts a cross against everybody for every line that they come into: the three chairs, the voices on the tape, who had the cold first.\n\n"There's only one of us with a cross for all of it," {voice.he} says, "and that's {proven}. So what has {who} done?"`],
        [(s) => s.x.car === 'cleared', `The car's in a garage, with the lights off, and six of them are in it. You say that it's {who}. {voice} holds out a hand for the notebook, and reads it by a match, and finds the line.\n\n"{clearT}"\n\nSomebody in the back begins to laugh, and stops. "And that's who it is?" says {voice}.`],
        [(s) => s.x.car === 'fewer', `The car's in a garage, with the lights off, and six of them are in it. You say that it's {who}. {voice} asks for the notebook, and a pencil, and puts a cross against everybody for every line that they come into. {who} hasn't got as many as some.\n\n"There are people in here that you've written a good deal more about," says {voice}. They're all being careful not to look at one another.`],
        [(s) => s.x.car === 'two', `The car's in a garage, with the lights off, and six of them are in it. You say that it's {who}. {voice} holds out a hand for the notebook, and reads it by a match. "It could be {who}," {voice.he} says. {voice.He} turns back a page. "It could be {other}. There's as much about {other} in here."\n\nThey all look at you. They've been waiting since the autumn, and they'd like it to be somebody.`],
        [(s) => s.x.car === 'blank', `The car's in a garage, with the lights off, and six of them are in it. You say that it's {who}. {voice} holds out a hand for the notebook, and there's nothing in it but what everybody does at lunch.\n\nThey could ask you how you know. Nobody does. They've been waiting since the autumn, and they'd like it to be somebody.`],
        `The car's in a garage, with the lights off, and six of them are in it. You read them what's in the notebook, one line at a time, and nobody interrupts, which has never happened before. When you've done, {voice} says the name before you can.\n\n"Not till it's over," says somebody in the back. "You can't have an empty chair. A jury can count." So {who} has to have a nice time until then.`,
      ],
      answers: (s): Answers => ({
        ...(['proof', 'crosses'].includes(String(s.x.car)) ? { turn: { say: `"Then it's {proven}."`, hint: `It's in your own writing. {proven.He}'d be given a very nice time until June.`, hard: true, sure: `They'll believe it. Is it {proven}?`, does: [...name('proven'), new Moves('table', 6), new Passes()], ends: CUSHION } } : {}),
        ...(['two', 'blank', 'sure'].includes(String(s.x.car)) ? { nod: { say: s.x.car === 'sure' ? `Say that that's fair.` : `"It's {who}."`, hint: s.x.car === 'sure' ? `There are six of them, and it's their thirty years as well.` : `They'd take your word for it. They'd like to take somebody's.`, hard: true, sure: `They'll be very kind to {who.him} until June. Is it {who}?`, does: [...name('who'), new Moves('table', 12), new Passes()], ends: CUSHION } }
          : { hold: { say: `"I know what I wrote. It's {who}."`, hint: `There are six people in that car who can read.`, does: [new Moves('table', -36), new Moves('nerve', -4), new Passes()], ends: `{voice} gives you the notebook back, shut. "That's a funny thing to say," {voice.he} says, "with that in your pocket." They let you out at the corner, and nobody says good night.` } }),
        wait: { say: `"I'm not sure enough."`, hint: `Nobody would be hurt. They'd go home with nothing.`, does: [new Moves('table', -5), new Passes()], ends: `Nobody says anything for a bit. "Then don't get us into a car," says the one who's driving, though nobody's driving.` },
      }),
    },
    // ---------------------------------------------------------------- when it goes wrong
    dozes: {
      at: [1, 8], now: true, again: true, if: (s) => (s as Play).g('nerve') <= 12, title: 'You\'ve been talking', noise: 'gavel',
      words: `You wake up standing. Everybody in the room's looking at you, and from their faces you've been saying something for some time. The stenographer has her hands in the air.\n\n"Is that your answer?" says the judge. You hadn't known that there was a question.`,
      answers: {
        yes: { say: `"Yes, Your Honour."`, does: [(s) => lawful((s as Play).rng.chance(0.4) ? 5 : -7)(s as Play), new Moves('nerve', 34)], ends: `It's read back to you. It was mostly about ham. You're sent home for two days, with a marshal, who makes you an egg.` },
        sit: { say: `Sit down.`, does: [lawful(-3), new Moves('nerve', 30), new Moves('table', 5)], ends: `Seven people move their chairs up, on both sides, until you can't fall off yours. They stay like that until the evening.` },
      },
    },
    kind: {
      at: [1, 8], now: true, if: (s) => (s as Play).g('table') <= 16, title: 'Everybody\'s very kind',
      words: `There's a cushion on your chair. Somebody has cut the crusts off yours. {mid} gets up when you come in, and wants to know if you're warm enough, and whether you're sleeping.\n\nAll seven of them are smiling at you. You've asked them questions, and written it down in a book. You've seen people be as nice as this to somebody before. It was a Thursday, and by the Sunday you were all buying flowers.`,
      answers: {
        book: { say: `Put the notebook on the table, open.`, hint: `They'd read what you've got about them. All of them would.`, does: [new Moves('table', 30), new Moves('nerve', -6)], ends: `It goes along the row. It takes the whole of lunch. "I do not go red," says one of them. "You've spelled my name wrong," says another. Then {mid} eats your sandwich, looking you straight in the eye, and you've never been so glad of anything.` },
        thank: { say: `Thank them, and sit down on the cushion.`, hint: `It's a very soft one.`, does: [new Ends('out')] },
      },
    },
    // ---------------------------------------------------------------- May
    door: {
      at: 8, now: true, if: (s) => !(s.x.state === 'stays' || (s.x.state === 'safe' && s.x.teller === s.x.rat)), title: 'Forty-one', noise: 'crowd', who: 'rat', mood: 'uneasy',
      words: [
        [(s) => known(s as Play) && !right(s as Play), `"The government calls its last witness," says {chief}, and squares {chief.his} papers. The door at the side opens, and it's {rat}, in a suit that somebody else has bought for {rat.him}.\n\nNobody looks at {rat}. Your whole table has turned to look at {told}, who has a cushion, and has had the first pick of the sandwiches since that night in the car. You can see {told.him} going back over it. Then {told.he} gets up, and takes {told.his} chair by the back, and carries it to the other end.\n\nAfter that they look at you.`],
        [(s) => right(s as Play), `"The government calls its last witness," says {chief}, and it's {rat}, who has to get up off {rat.his} cushion to go. Nobody at your table's surprised. They're smiling at {rat.him}, all of them, very warmly.\n\n{rat} gets as far as the rail, and looks back at them, and holds on to it. {rat.He} can't remember. {rat.He} can't remember forty-one times. Then {rat.he}'s brought back to the table, because there's nowhere else to put {rat.him}, and somebody moves the cushion for {rat.him}.`],
        [(s) => s.x.state === 'safe', `Nobody has been to the club. {teller} asks you in the lift, in a whisper, whether it's all right about the books.\n\nThen {chief} says that the government calls its last witness, and the door at the side opens, and it's {rat}, in a suit that somebody else has bought for {rat.him}. {rat.He} says that {rat.he} couldn't sleep. {rat.He} says that {rat.he} went to them last week, of {rat.his} own accord, and that nobody had asked {rat.him}.`],
        [(s) => s.x.state === 'door' || s.x.state === 'spared', `"The government calls its last witness," says {chief}. The door at the side opens, and it's {rat}, in a suit that somebody else has bought for {rat.him}.\n\nThere's a noise along your table like a chair being moved, and nobody has moved a chair. You're the one who isn't staring. {rat} finds you, and gives you the smallest nod that you've ever seen, and swears to tell the truth. {rat.He} says that {rat.he} went to them last week, of {rat.his} own accord.`],
        `"The government calls its last witness," says {chief}, and squares {chief.his} papers. There's a chair empty at your table this morning. Nobody had said anything about it.\n\nThe door at the side opens, and it's {rat}, in a suit that somebody else has bought for {rat.him}. {rat.He} doesn't look at any of you. {rat.He} says that {rat.he} couldn't sleep. {rat.He} says that {rat.he} went to them last week, of {rat.his} own accord, and that nobody had asked {rat.him}.`,
      ],
      answers: (s): Answers => (right(s) ? {
        water: { say: `Pour {rat.him} some water.`, hint: `It's a long time until Sunday.`, does: [new Moves('table', 4), new Passes()], ends: `{rat.He} drinks all of it. "You've been so nice," {rat.he} says, to the whole row. "I don't know what I'd have done."` },
        go: { say: `Tell {rat.him} to go back out by that door. Now.`, hint: `There are two marshals behind it. {mid} would see your lips move.`, does: [new Keeps('fled', 'yes'), new Moves('table', -24), new Owes('rat', 'v2_eight_bank', 40), lawful(-6), new Passes()], ends: `{rat} looks at you, and at the cushion. {rat.He} gets up again, and says that {rat.he} has remembered something, and walks across the whole of that room to the side door, and doesn't run until the last yard. {mid} takes the cushion off the chair, and puts it on yours.` },
      } : {
        ask: { say: `Give {counsel} your notebook.`, hint: `"Last week," {rat.he} says. You've got it all in there, with the dates.`, does: [lawful(-12), new To('cross')], ends: [['mine:yes', `{rat} talks until four, and it's all so, and none of it has your name in it. {counsel} is turning your pages with a wet thumb.`], `{rat} talks until four, and it's all so. "{life}" That's one of the things that {rat.he} tells them, and they turn round to see what sort of a face goes with it. {counsel} is turning your pages with a wet thumb.`] },
        hands: { say: `Look at your hands.`, hint: `They're all doing it.`, does: [lawful(-20), new Moves('table', 4), new Passes()], ends: [['mine:yes', `{rat} talks until four, and it's all so, and none of it has your name in it.`], `{rat} talks until four, and it's all so. "{life}" That's one of the things that {rat.he} tells them, and they turn round to see what sort of a face goes with it.`] },
      }),
    },
    cross: { title: 'One question', who: 'rat', mood: 'afraid', words: `{counsel} stands up with your notebook. "Last week," {counsel.he} says to {rat}, kindly. "You'd never spoken to them before last week." {rat} hadn't.\n\nThen {counsel.he} bends down to you. {counsel.He} thinks that {counsel.he}'ll get one question in, before the judge stops it.`, answers: crossings },
    nobody: {
      at: 8, now: true, if: (s) => s.x.state === 'stays', title: 'Forty-one', noise: 'crowd', who: 'rat', mood: 'easy',
      words: `"The government calls its last witness," says {chief}, and squares {chief.his} papers. The door at the side opens. There's a corridor behind it, and a marshal by himself, who shakes his head.\n\n"The government calls its last witness," says {chief} again. Everybody in the room is looking at that door but {rat}, who is looking at a sandwich. {rat.He} takes the lid off it, and puts it back.`,
      says: { who: 'rat', t: `I don't think that that's ham.` },
      answers: {
        mustard: { say: `Pass {rat.him} the mustard.`, hint: `It'd have to come from the other end.`, does: [lawful(14), new Moves('table', 8), new Passes()], ends: `It goes from hand to hand, all the way along. The government rests. It has nothing left to put in the box but the young one, who has still got that cold.` },
        chief: { say: `Look at {chief}.`, hint: `{chief.He}'s working it out.`, does: [lawful(10), new Moves('nerve', 6), new Passes()], ends: `{chief} looks along the eight of you, one at a time, and gets to {rat}, and stays there. {rat} chews. It's thirty years, that sandwich, and {rat.he} eats the crusts as well.` },
      },
    },
    safe: {
      at: 8, now: true, if: (s) => s.x.state === 'safe' && s.x.teller === s.x.rat, title: 'Exhibit 300', noise: 'slam',
      words: [
        [(s) => s.x.fill === 'clock', `It takes six marshals to bring it in. {chief} wants the jury to see it opened. "The real books," says {chief.he}, and lets that stand. A locksmith kneels down with his ear against the door, and then takes his ear away.\n\n"It's ticking," he says.\n\nThere are eighty people in that room, and in forty seconds there are nine. The judge has gone out of a window. Number six has stayed, to finish her row.`],
        [(s) => s.x.fill === 'photo', `It takes six marshals to bring it in. {chief} wants the jury to see it opened. "The real books," says {chief.he}, and lets that stand. The locksmith's at it for forty minutes. Then the door swings back, and {chief} looks in, and doesn't move.\n\nThe judge has to ask twice. It's passed along the jury. It's the eight of you, at a wedding, waving.`],
        `It takes six marshals to bring it in. {chief} wants the jury to see it opened. "The real books," says {chief.he}, and lets that stand. The locksmith's at it for forty minutes. Number six has stopped knitting. Then the door swings back.\n\nIt's on a plate, with a napkin. "Is that ham?" says the judge.\n\n"It is not," says somebody at your table.`,
      ],
      answers: {
        look: { say: `Look along the table.`, hint: `They're all laughing. The judge is laughing. Number six has got the red wool out.`, does: [lawful(38), new To('laughs')] },
        bow: { say: `Stand up, and take a bow.`, hint: `You'd never get another chance. {chief} would never forgive it.`, does: [lawful(38), new Moves('table', 12), new Heat(14), new Name('menace', 2), new To('laughs')] },
      },
    },
    laughs: {
      title: 'One of them isn\'t', who: 'rat', mood: 'grief',
      words: [[(s) => s.x.with === 'yes', `It goes on for five minutes. The marshals are holding on to each other. {mid} has slid right down off {mid.his} chair.\n\n{rat} is laughing harder than anybody. {rat.He} has tears running down {rat.his} face. {chief} is looking at {rat.him} across the whole of that noise. {chief.He} takes a sheet of paper out of a folder, and tears it across, and squares up the two halves.`], `It goes on for five minutes. The marshals are holding on to each other. {mid} has slid right down off {mid.his} chair. {rat} is laughing as well. {rat.He} has got the tears running down {rat.his} face, like all the rest of them, and {rat.he} is looking at you.\n\nYou only ever told one person. {rat.He} knows who it was, and so does {chief}, who has taken a sheet of paper out of a folder, and is tearing it across.`],
      answers: {
        water: { say: `Pour {rat.him} a glass of water.`, hint: `{rat.His} hands are shaking, and you're the nearest.`, does: [new Bond('rat', 'v2_eight_water', 10), new Passes()], ends: `{rat.He} drinks it. {rat.He} holds the glass in both hands. {rat.His} teeth are knocking on the edge of it, and from the other side of the room it looks like laughing.` },
        away: { say: `Look at the flag.`, hint: `{mid} might turn round to see who you were pouring for.`, does: [new Moves('nerve', 6), new Passes()], ends: `It's a good flag. When you look back, {rat.he} has wiped {rat.his} face, and is folding the handkerchief into four, and then into eight.` },
      },
    },
    // ---------------------------------------------------------------- June
    june: {
      title: 'While they\'re out', noise: 'gavel', who: 'chief', mood: 'calm',
      words: `The jury has been out for two days. The window's wide open, and there are two flies left. The clock over the door says twenty to four, and it is.\n\n{chief.name} comes along the corridor without {chief.his} papers, and sits down on the bench next to you. {chief.He} has come to you because you're the one with the notebook. {chief.He} doesn't mind which of you it is, {chief.he} says, but it'd have to be now.`,
      says: { who: 'chief', t: `{deal}` },
      answers: (s): Answers => {
        const [n, y] = OFFER(s), j = s.g('jury');
        return {
          wait: { say: `"We'll wait for them."`, hint: j >= 62 ? `Number six was putting her needles away when they went out, and she was smiling.` : j >= 40 ? `Number six didn't look at anybody when they went out.` : `Number six looked along all eight of you when they went out, and it was a grey row.`, does: [(q) => verdict(q as Play), new Ends((q) => byThen(q))],
            ends: [[(q) => q.x.all === 'yes', `It takes a quarter of an hour, because there are eight of you, and nineteen counts, and the clerk has a stammer. "Not guilty," says the clerk. "Not guilty." After the fourth one somebody starts to count them out loud. After the sixth, it's the marshals who are counting.`], [(q) => q.x.you === 'guilty', `It takes a quarter of an hour, because there are eight of you, and nineteen counts, and the clerk has a stammer. {downN}, says the clerk, and then the clerk says your name, and takes three tries at the next word. You could have said it for the clerk, and saved everybody the time.`], `It takes a quarter of an hour, because there are eight of you, and nineteen counts, and the clerk has a stammer. You're let go. It's guilty for {downN}, and you hear it one word at a time, with your hand on the back of a chair.`] },
          me: { say: n === 1 ? `"It'll be me."` : `"I'll be one of them."`, hint: n === 1 ? `It's a year. All the rest of them would go home tonight.` : `You'd have to go in there, and ask for ${WORD[n - 1]} more.`, hard: true, sure: n === 1 ? `A year, for all eight. Is it you?` : `{term}, and they'd be yours. Is it you?`, does: [(q) => { const p = q as Play; goes(p, n - 1); p.x.years = y; }, new Ends('plea')], ends: n === 1 ? `{chief} writes your name on the back of an envelope. "I'd have bet on you," {chief.he} says.` : `You go in and tell them, and you say that you're the first. It's quiet, and then ${n === 2 ? '{downN} gets up' : '{downN} get up'}, as people do to go and see about a noise.` },
          them: { say: `"All right. But not me."`, hint: `You'd have to go in there, and tell them. They'd draw for it.`, does: [(q) => { const p = q as Play; goes(p, n); p.x.years = y; p.x.all = 'no'; p.x.you = 'free'; p.x.drew = 'yes'; each(p, ids(p, 'down'), new Slight('one', 'v2_eight_drew', 14)); }, new Name('honour', -8), new Moves('table', -10), new Ends((q) => byThen(q))], ends: `They draw for it, with what's left of the pencils. You hold them, with the points in your hand, and so you don't have to take one. {downN} ${n === 1 ? 'has' : 'have'} the short ${n === 1 ? 'one' : 'ones'}. Nobody says anything about who was holding them.` },
        };
      },
    },
    party: {
      title: 'There\'s a cake', noise: 'glass',
      words: `The jury's out for eleven minutes. "Not guilty," says the clerk, eight times. After the fourth one somebody starts to count them out loud, and after the sixth it's the marshals who are counting.\n\nThe caterer has done a cake, in the shape of a safe, with a brass wheel in yellow icing. {mid} bangs on a glass. "What I want to know," {mid.he} says, "is who told them that there was a safe." It's a joke, and it goes on for a second too long. {rat} is standing by the window, with a plate in {rat.his} hand.`,
      answers: {
        me: { say: `"I did. I rang them up myself."`, hint: `It'd be a lie, and it would be the end of it.`, does: [new Ends('safe')] },
        quiet: { say: `Eat your cake.`, hint: `They'd look round, to see who else wasn't answering.`, does: [new Keeps('hush', 'yes'), new Ends('safe')] },
        name: { say: `"Ask {rat}."`, hint: `There are six of them, and it's a nice evening.`, hard: true, sure: `With the plate in {rat.his} hand?`, does: [(s) => { s.x.told = s.x.rat; s.x.accused = s.x.rat; s.x.knows = 'yes'; }, new Ends('named')] },
      },
    },
  },
  ends: {
    cake: { word: 'Not guilty', good: true, home: 'Go home', words: `The caterer has done a cake. It says NOT GUILTY on it, and there wasn't room, so the last two letters are on the side. There are seven of you round it, and it's cut into eight, and nobody says anything about the one that's over.\n\n{mid} takes the icing off your slice with one finger, and eats it, looking at you.`, does: [(s) => coldShoulder(s as Play), new Esteem('mid', 'v2_eight_year', 14), new Name('cunning', 3), new Tally(`{rat.name} was number forty-one. {rat.He} had been talking to them since October.`)] },
    safe: { word: 'It was ham', good: true, home: 'Go home', words: `[hush:yes? Nobody answers. {mid} looks round, once, and gets as far as the window, and then somebody drops a plate. You've never found out if it was an accident.|They cheer. {mid} says that it's the stupidest thing that {mid.he} has ever heard of, and kisses you on both ears.] When you go to get your coat, {rat} is holding it. {rat.He} helps you on with it, and does up all the buttons, down to the bottom one, as you would for a child.`, does: [(s) => { s.x.all = 'yes'; }, new Owes('rat', 'v2_eight_ham', 40), new Esteem('mid', 'v2_eight_year', 14), new Name('cunning', 6), new Works('chief', 'clerk'), (s) => coldShoulder(s as Play), new Tally(`{rat.name} had been talking to the government since October. Nobody at the table knows it but you.`), new Tally(`{chief.name} knows it too, and has been moved to Weights and Measures.`)] },
    named: { word: 'Sunday', home: 'Go home', words: `They're lovely about it. Somebody fetches {rat} a chair, and somebody holds {rat.his} coat. They're all going out to the lake on Sunday, {mid} says, to celebrate, and {rat} must come. {rat} says that that'd be nice. {rat.He} asks what {rat.he} should bring.`, does: [(s) => { sentences(s as Play); }, new Esteem('mid', 'v2_eight_told', 16), new Name('menace', 5), new Tally(`You were right about {rat.name}.`)] },
    wrong: { word: 'A cushion', good: false, home: 'Go home', words: `{told} is by {told.self} on the steps when you come out, with {told.his} coat on. Somebody goes over to {told.him}, and says something, and comes back. {told} has still got the cigar. {told.He} never lit it.\n\n"I thought it was my birthday," {told.he} says to you. "I thought, they've all remembered."`, does: [(s) => { sentences(s as Play); }, new Wound('told', 'v2_eight_wrong', 24), new Name('honour', -8), new Tally(`It was {rat.name}.`), new Tally(`They'd been going to take {told.name} out to the lake.`)] },
    eight: { word: 'Eight chairs', good: true, home: 'Go home', words: `You go down the steps with {rat} on the one side and {mid} on the other. {rat} has a square of pink skin on {rat.his} chest, where the tape was, and {rat.he} says that it itches. "What happened to you?" says {mid}. {rat} says that it was a mustard plaster, for the cold.`, does: [(s) => { sentences(s as Play); coldShoulder(s as Play); }, new Tally(`{rat.name} could have gone home in May, and didn't.`), new Name('honour', 6)] },
    gone: { word: 'One name short', home: 'Go home', words: `[mine:yes? {rat} was in that box for a day and a half, and never said your name. {counsel} thinks that it's the finest piece of luck that {counsel.he} has seen in thirty years.|{rat} was in that box for a day and a half, and never said {spared}'s name. {spared} can't understand it. {spared.He} says there must have been a page missing.] {rat.He} went out by the side, with two marshals and a suitcase, and at the door {rat.he} washed {rat.his} hands, with no water, for you to see.`, does: [(s) => { const p = s as Play; sentences(p); coldShoulder(p); if (p.x.spared !== undefined) new Bond('spared', 'v2_eight_spared', 4).run(s); }, new Tally(`Nobody knows but the two of you, and one of you has a new name.`)] },
    home: { word: 'Some of you', home: 'Go home', words: `[drew:yes? {downN} went out by the other door. They'd been told that it was fair.|{downN} went out by the other door.] {mid} is on the steps, with nobody to go home with, and you go and stand there. [thin:yes? You could have been home by the spring, and you'd sat there, because they'd have done it for you. One of them wouldn't have.|You'd thought that it would be you. You'd had a bag packed, since the winter.]\n\nThe caterer has brought sixteen.`, does: [(s) => { sentences(s as Play); coldShoulder(s as Play); }, new Esteem('mid', 'v2_eight_year', 16), new Tally(`{rat.name} was number forty-one. {rat.He} had been talking to them since October.`)] },
    guilty: { word: 'Guilty', good: false, home: 'Go with them', words: `They let you shake hands along the row. It takes some time, because everybody wants to say something, and nobody can think what. Number six comes over the rail, which isn't allowed, and puts the thing that she has knitted round your neck. It's a scarf. It's nine feet long, and it's mostly grey.`, does: [(s) => { const p = s as Play; sentences(p); away(p, p.x.thin === 'yes' ? 3 : 6); coldShoulder(p); if (known(p) && !right(p)) { new Wound('told', 'v2_eight_wrong', 24).run(p); p.mark(`It wasn't {told}. It was {rat.name}.`); } else p.mark(`{rat.name} was number forty-one.`); }, new Esteem('mid', 'v2_eight_year', 14), new Tally(`There's a red bit near one end of it, and you can remember what each of the rows was for.`)] },
    plea: { word: 'One of them', good: true, home: 'Go in', words: `{mid} carries your bag as far as the gate. The others are across the road, in the one car, and nobody has told them that they had to come. "You want to say something?" {mid.he} says. You can't think of anything.\n\n{mid.He} has put a sandwich in, on top of the socks. {mid.He} says that you'll never guess.`, does: [(s) => { const p = s as Play, y = Number(p.x.years ?? 1); each(p, row(p).filter((id) => !ids(p, 'down').includes(id) && id !== rat(p) && free(p.w, p.person(id))), new Owes('one', 'v2_eight_went', 32)); sentences(p); away(p, y); }, new Name('honour', 12), new Standing(8), new Tally(`{term}, so that the rest of them could go home. The jury was sent away without being asked.`)] },
    alone: { word: 'By yourself', home: 'Go home', words: `It takes eleven days, in a small room, with a jury that keeps looking round for the rest of you. You're home before the thaw. The first morning, you're up at seven, and shaved, with your coat on, before you remember.\n\nThey still bring sixteen. Somebody puts yours in front of your chair every day, and in the evening somebody takes it away.`, does: [(s) => { const p = s as Play; each(p, row(p).filter((id) => !isRat(p, id)), new Slight('one', 'v2_eight_alone', 9)); goes(p, 3); }, new Name('honour', -6), new Tally(`{mid} had been pouring your coffee. You had that from a marshal.`), new Tally(`The other seven are still there. It'll be June before they know.`)] },
    deal: { word: 'First', good: false, home: 'Go home, wherever it is', words: `You go in by the side door, in a suit that they've bought you. You talk until four, and you know where everybody sat. Six of them are looking at their hands. {rat} is looking at you. {rat.He} has had something taped to {rat.his} chest since October, and has just found out that they won't be needing it.`, does: [(s) => { const p = s as Play; each(p, row(p), new Wound('one', 'v2_eight_deal', 20)); const down = p.rng.shuffle(row(p)).slice(0, 4); for (const id of down) { const q = p.person(id); if (q) jail(p.c, q, p.rng.int(5, 11), 'the Enterprise Act'); } p.mark(`It was guilty for ${names(p, down)}, and thirty years between them.`); p.x.down = down.join(','); p.you.heat = 0; quits(p); }, new Name('honour', -30), new Tally(`{rat.name} would have done the same to you in May. There was only room for one.`)] },
    out: { word: 'Very kind', home: 'Go home', words: `It's a beautiful cushion. All that week you're given the first pick, and somebody carries your coat. On the Friday {counsel} takes you by the elbow, and says that you're going to be ill until it's over, on a doctor's letter, a long way out of town, and that you're going tonight. {counsel.He} has seen the cushion.`, does: [(s) => { const p = s as Play; each(p, row(p), new Slight('one', 'v2_eight_kind', 9)); }, new Name('honour', -5), new Health('you', -8), new Tally(`It wasn't you. It was {rat.name}. They found that out in May, with everybody else.`)] },
  },
  seats: (s) => row(s).map((id) => ({ id })),
  drawn: (s) => { const b = s.v.beat; return { month: s.at, row: row(s).map((id) => ({ id, habit: String(s.x[`h${id}`]), gone: (b === 'chairs' && ids(s, 'away').includes(id)) || (['door', 'cross'].includes(b) && isRat(s, id)), kind: known(s) && s.n('told') === id })), wool: String(s.x.wool ?? ''), wash: ['taps', 'nearly', 'spare', 'hurt'].includes(b), water: ['taps', 'nearly', 'spare'].includes(b), phones: b === 'phones', safe: ['safe', 'laughs'].includes(b) ? String(s.x.fill) : '', cake: b === 'party' || s.v.end === 'safe' ? 'safe' : s.v.end === 'cake' ? 'words' : '', evening: ['hub', 'one', 'tale', 'tale2'].includes(b), lunch: ['lunch', 'carpets', 'chairs', 'nobody'].includes(b), three: b === 'chairs', witness: b === 'wit1' || b === 'carry' ? { id: s.n('w1') } : b === 'wit2' ? { id: s.n('w2') } : undefined, me: { id: s.you.id }, other: ['taps', 'nearly', 'spare'].includes(b) ? { id: rat(s) } : b === 'hurt' ? { id: s.n('who') } : undefined, chief: { id: s.n('chief') } }; },
  sense: (s, open) => {
    const left = suspects(s), take = (...ks: (string | undefined)[]) => ks.find((k) => k !== undefined && open.includes(k)) ?? open[open.length - 1], b = s.v.beat, sure = left.length === 1 ? `p${left[0]}` : undefined, bent = rat(s) % 5;
    const fresh = open.filter((k) => /^p\d/.test(k) && left.includes(Number(k.slice(1))) && !s.seen(`offer:${k.slice(1)}`));
    // what somebody sensible does when he knows depends on who he is, so it isn't always the safe
    if (b === 'hub') return s.at === 7 && sure && still(s) && !known(s) && bent < 4 ? take(sure) : s.g('nerve') < 26 ? 'home' : take(s.at === 4 && bent > 2 ? 'ill' : undefined, fresh[s.v.dice % Math.max(1, fresh.length)], 'home');
    if (b === 'one') return s.at === 7 && sure === `p${s.x.who}` ? take(bent < 2 ? 'safe' : 'wash', 'safe', 'offer', 'back') : take(bent === 1 && s.at === 1 ? 'tale' : undefined, 'offer', 'sit', 'tale', 'back');
    if (b === 'nearly') return take(bent === 2 ? 'stay' : 'forget');
    if (b === 'wit1' || b === 'wit2') return take(...TESTIMONY[String(s.x[`t${b.slice(3)}`])].right);
    if (b === 'carry') return take(...ids(s, 'clear').map((id) => `p${id}`), 'self');
    if (b === 'blinds') return s.g('table') > 42 ? 'move' : 'on';
    if (b === 'cross') return take('floor', 'cold');
    if (b === 'june') return s.g('jury') < 40 && s.x.thin !== 'yes' ? 'me' : 'wait';
    return take('write', 'key', 'count', 'same', 'stay', 'drink', 'who', 'ask', 'note', 'ham', 'look', 'water', 'mustard', 'long', 'you', 'book', 'sit', 'me', 'sorry', 'nod', 'wait', 'floor', 'trip');
  },
  leave: 'Somebody sensible sits through the rest of it for you, writes down what there is to see, and does the best for all eight.',
  arranges: (c) => { const you = me(c.w); if (c.rng.chance(0.5)) you.heat = 70; },
  tune: 'court', gives: ['rat', 'double', 'accused', 'told', 'mid', 'row', 'down', 'downN', 'spared', 'mine', 'secret', 'why', 'thin', 'knows', 'hurt', 'juror', 'artist', 'counsel', 'chief', 'hush', 'all', 'you', 'fill', 'fled', 'last', 'stand', 'years', 'drew', 'stayed', 'mind', 'reds'],
  memories: {
    v2_eight_home: '{who} had {you} asked about home, in front of everybody, in {yr}.', v2_eight_taps: '{who} washed {your} hands with {you} in {yr}, and let {you} say it first.',
    v2_eight_safe: '{who} and {you} told the government about a safe, in {yr}.', v2_eight_stays: '{who} asked {you} to come back and sit down, in {yr}, and {you} did.', v2_eight_never: '{who} knew about {you} in {yr}, and said that they\'d never been in there.',
    v2_eight_water: '{who} poured {you} a glass of water in {yr}, when everybody else was laughing.', v2_eight_year: '{who} sat next to {you} for ten months in {yr}, and never once asked for the mustard.', v2_eight_ham: '{who} knew what {you} had done in {yr}, and told them all that it was somebody else.',
    v2_eight_told: '{who} said the name in {yr}, when nobody else would.', v2_eight_wrong: '{who} told them all that it was {you}, in {yr}. It wasn\'t.', v2_eight_hurt: '{who} asked {you} to {your} face, in {yr}, if it was {you}.', v2_eight_drew: '{who} held the pencils in {yr}, when they drew for who\'d go, and {you} got a short one.', v2_eight_went: '{who} went inside in {yr}, so that {you} could go home.', v2_eight_bank: '{who} wouldn\'t let {you} get into a boat, in {yr}.',
    v2_eight_spared: '{you} was never mentioned in court in {yr}. {who} has never said why.', v2_eight_alone: '{who} got a trial of {who}\'s own in {yr}, and left {you} to it.', v2_eight_deal: '{who} went in by the side door in {yr}, and told them where {you} sat.', v2_eight_kind: '{who} was writing about {you} in a notebook, in {yr}.',
  },
});

/** What is seen by everybody goes into the notebook, whoever he is and whatever he does about it. */
function leaked(s: Play) { s.note(`In October {chief} said a thing in court that you'd only ever said at lunch, in September.`); }
function missed(s: Play) { points(s, ids(s, 'away')); s.note(`On the day in November that the government's young one wasn't there, nor were ${names(s, ids(s, 'away'))}.`); }
function taped(s: Play) { points(s, ids(s, 'voices')); s.note(`The transcript can't put a name to ${s.x.tapeT}. You could.`); }
function colds(s: Play) { points(s, ids(s, 'first')); s.note(`The government's young one had the cold first. {firstN} had it three days later, before anybody else at your table.`); clears(s, s.n('double'), `{one} never had the cold, and hadn't been near anybody.`); }
/** A lie that only one of them has been told. If it was the one who's dealing there'll be somebody at a door by the end of the month, and if it wasn't there won't. */
function told(s: Play, id: number, t: (typeof TALES)[string]) { if (isRat(s, id)) { s.note(`You told {one}, and nobody else, about ${s.say(t.note)}.`, id); s.x.heardN = s.say(t.note); s.x.heardT = s.say(t.heard); s.x.heard = 'yes'; } else clears(s, id, `You told {one}, and nobody else, about ${s.say(t.note)}. A month went by, and nobody came.`); }
function came(s: Play) { proves(s, `The government came about ${s.x.heardN}, and you'd only ever told {one}.`); s.x.heard = ''; s.x.caught = 'yes'; }
/** It wasn't them. They won't say anything to the others about it, which is worse. */
function wronged(s: Play, n: number) { s.x.hurt = s.n('who'); s.x.accused = s.n('who'); s.add('table', -10); new Wound('who', 'v2_eight_hurt', n).run(s); clears(s, s.n('who'), isDouble(s, s.n('who')) ? `You asked {one}, and it isn't. {one.He} was hiding something else.` : `You asked {one}, and it isn't.`); }
/** Whoever has talked is out of the life by the time that he's home. If it was his outfit, somebody else has the chair. */
function quits(s: Play) { const o = mine(s.w), heir = o && members(s.w, o).filter((p) => p.id !== s.you.id && free(s.w, p)).sort((a, b) => b.standing - a.standing)[0]; if (o && o.boss === s.you.id) { if (!heir) return; stepAside(s.c, o, s.you, heir); } leaveLife(s.c, s.you, false); }
