// The parrot. It was on the next chair when somebody was shot, and it has begun to talk: the dead man's question, the quiet voice that answered
// it with a gun, and an advertisement for corn plasters. It's a real killing, and the quiet voice is whoever really did it. The question is
// about something that's true of only one of the people who've come to buy the bird, so it can be worked out. The voice may be the player's own.
import { Bond, Dread, Gain, Heat, Learns, Marker, Name, OutfitHeat, Secret, Slight, Standing, Wound, type Does } from '../../../../cards/results';
import '../../../../cards/family/card';
import { speak } from '../../../../cards/say';
import type { Stage } from '../../../../cards/stage';
import type { Cast, Ref } from '../../../../director';
import { Close, RING } from '../../../../directors/close';
import { NotePart, PersonPart, SumPart } from '../../../../directors/parts';
import { he, his } from '../../../../text';
import { befell, makeThing, thing } from '../../../../things';
import type { Killing } from '../../../../types';
import { chron, isAlive, kinWord, tieWord } from '../../../../world';
import { free, me, mine, P, yearOf, type Ctx, type Person, type World } from '../../../kit';
import { by, DeadPart, notIn, sum } from '../../cast';
import { Marks, said, Story, Then } from '../../kit';
import { Jailed, Talk } from '../../results';

const YEAR = 365;
/** The sort of room where there'd have been a cup of coffee, and a chair to put a cage on. */
const ROOMS: readonly [RegExp, (p: Person) => string][] = [
  [/kitchen at home/, (p) => `in ${his(p)} own kitchen`], [/in a diner/, () => 'in a diner'], [/lunch counter/, () => 'at a lunch counter'], [/back room of a bakery/, () => 'in the back room of a bakery'], [/in a candy store/, () => 'in a candy store'],
];
const room = (k: Killing | undefined, p: Person) => ROOMS.find(([re]) => re.test(k?.place ?? ''))?.[1](p);
const killing = (w: World, p: Person | undefined): Killing | undefined => (p ? (w.killings ?? []).find((k) => k.victim === p.id && k.kind === 'murder' && k.killer !== undefined && k.killer !== p.id && w.day - k.day > 200 && w.day - k.day < 16 * YEAR) : undefined);
const of = (w: World, so: Cast) => killing(w, w.people[Number(so.dead)]);
const widowed = (w: World, p: Person) => [P(w, p.spouse)];
const heirs = [widowed, RING.children, RING.siblings, RING.parents, RING.cousins];
const near = (w: World, dead: Person) => (q: Person | undefined): q is Person => isAlive(q) && free(w, q) && q.outfitId === null && w.day - q.born > 18 * YEAR && q.id !== me(w).id && !kinWord(w, me(w), q) && q.id !== killing(w, dead)?.killer;
const ready = (w: World, p: Person) => { const k = killing(w, p), h = k && P(w, k.killer); return !!k && !!room(k, p) && isAlive(h) && (h.id === me(w).id || free(w, h)) && !kinWord(w, p, h) && p.id !== me(w).id && heirs.some((ring) => ring(w, p).some(near(w, p))); };
/** Whoever really did it. */
class Hand extends PersonPart {
  constructor() { super({ you: true, anywhere: true, age: [0, 120] }); }
  fits(c: Ctx, so: Cast): [Ref, number][] { const id = of(c.w, so)?.killer; return id !== undefined && isAlive(P(c.w, id)) ? [[id, 1]] : []; }
  holds(c: Ctx, who: Ref) { return isAlive(P(c.w, Number(who))); }
}

// ---------------------------------------------------------------- what the parrot asks, and who it could be asking

interface Tell { kind: string; ask: string; reply: string; seen: readonly string[]; shy?: readonly string[] }
/** Somebody who's married. Whoever did it only says "my wife", and the others say her name, so it can be worked out by who's left over. */
const wed = (s: Person, x: string) => [` has brought a cake, and says that it was ${x}'s idea`, ` can't stay long, because ${x} is waiting downstairs`, s.sex === 'f' ? `'s wearing a cardigan that ${x} knitted` : `'s wearing a hat that ${x} chose`];
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen'];
/** What anybody who has been in the same room with somebody would know about them. It has to have been so on the day of the killing as well. */
function tells(w: World, p: Person, day: number): Tell[] {
  const s = P(w, p.spouse), m = P(w, p.mother), kids = p.children.map((k) => w.people[k]).filter((q) => !!q), out: Tell[] = [];
  if (isAlive(s) && (p.wedOn ?? 0) < day) out.push({ kind: `mate ${s.first}`, ask: `How's ${s.first}?`, reply: '"Very well, thank you,"', seen: wed(s, `${his(p)} ${s.sex === 'f' ? 'wife' : 'husband'} ${s.first}`), shy: wed(s, `${his(p)} ${s.sex === 'f' ? 'wife' : 'husband'}`) });
  if (isAlive(m)) out.push({ kind: 'mother', ask: 'How\'s your mother?', reply: '"Much the same, thank you,"', seen: [` has to be home by six, to give ${his(p)} mother her drops`, ` has brought a jar of something from ${his(p)} mother`, ` keeps looking at the clock, because ${his(p)} mother worries`] });
  if (kids.length > 2 && kids.length < 13 && kids.every((q) => isAlive(q) && q.born < day)) out.push({ kind: 'kids', ask: `How are all ${COUNT[kids.length]} of the children?`, reply: '"Growing, thank you,"', seen: [` has shown everybody the photographs of ${his(p)} ${COUNT[kids.length]} children`, ` has got ${COUNT[kids.length]} children at home who'd love a parrot`, ` has ${COUNT[kids.length]} children, and looks it`] });
  return out;
}
const BACK: Tell = { kind: 'back', ask: 'How\'s the back?', reply: '"It comes and goes, thank you,"', seen: [' has brought a cushion, for a bad back', ' has asked for a hard chair, on account of a bad back', ' gets out of a chair in three stages, holding a bad back'] };
interface Seats { ask: string; reply: string; text: string; names: string[]; at: string; cop: string }
/** The three who've come, in some order, each with something about them that anybody could see. Only one of them could be asked that question. */
function seats(w: World, so: Cast): Seats {
  const k = of(w, so), day = k?.day ?? 0, dead = w.people[Number(so.dead)], [hand, other, det] = ['hand', 'other', 'det'].map((q) => w.people[Number(so[q])]);
  const all = tells(w, hand, day), mark = all.length ? all[day % all.length] : BACK, taken = [mark.kind], turn = day % 3;
  const shown = (p: Person) => { const t = tells(w, p, day).find((x) => !taken.includes(x.kind)) ?? (taken.includes('back') ? undefined : BACK); if (t) taken.push(t.kind); return t; };
  const sight = (p: Person, t: Tell | undefined, n: number) => ((p === hand ? t?.shy : undefined) ?? t?.seen)?.[n % 3] ?? ` has brought ${his(p)} own cup`;
  // one of them may be the player's own, and he'd know that
  const y = me(w), kin = (p: Person) => kinWord(w, y, p), ours = (p: Person) => (kin(p) ? ` is your ${kin(p)}, and` : p.outfitId !== null && p.outfitId === mine(w)?.id ? ' is one of yours, and' : '');
  const who = (p: Person) => `${ours(p)}${p === det ? ` is a detective, and has always been fond of birds, ${he(p)} says` : p === other ? (k?.said === p.id ? ' has been blamed for it by the whole street ever since' : p.outfitId !== null && p.outfitId === k?.victimOutfit ? ` used to work with ${dead.first}` : ` used to live near ${dead.first}`) : ` hardly knew ${dead.first}, ${he(p)} says`}`;
  const list = [hand, other, det].map((_, i) => [hand, other, det][(i + turn) % 3]);
  const text = list.map((p, i) => `${p.first} ${p.last}${who(p)}. ${p.sex === 'f' ? 'She' : 'He'}${sight(p, p === hand ? mark : shown(p), i)}.`).join(' ');
  return { ask: mark.ask, reply: mark.reply, text, names: list.map((p) => `${p.first} ${p.last}`), at: String(list.indexOf(hand) + 1), cop: String(list.indexOf(det) + 1) };
}
const seat = (f: (x: Seats) => string) => new NotePart(({ w }, so) => f(seats(w, so)));

// ---------------------------------------------------------------- what comes of it

const gets: Does = (s) => { const d = s.p('dead')!, t = makeThing(s.w, 'parrot', 'A grey parrot', { owner: s.you }); befell(s.w, t, `It was ${d.first} ${d.last}'s, and it does ${d.first} very well.`); s.x.bird = t.id; };
const learns = (text: string): Does => (s) => { const t = (s.w.things ?? []).filter((q) => q.kind === 'parrot' && q.owner === s.you.id && q.gone === undefined).pop() ?? thing(s.w, s.x.bird as number); if (t) befell(s.w, t, text); };
const goes = (who: string, text: string): Does => (s) => { const t = (s.w.things ?? []).filter((q) => q.kind === 'parrot' && q.owner === s.you.id && q.gone === undefined).pop(), p = s.p(who); if (t && p) befell(s.w, t, text, p); };
/** It's flown away, and everybody in the city can hear about it. Nobody can hear whose it was. */
const loose = (line: string): Does => (s) => chron(s.w, { kind: 'life', text: speak(s, line), people: [], houses: [], weight: 1, public: true });
/** He knows now who did it, and could use it. */
const knows: Does = (s) => { if (s.p('hand')?.id !== s.you.id) new Secret('hand', { kind: 'body', about: s.n('dead'), severity: 3 }).run(s); };
const yours = (s: Stage) => s.x.whose === 'yours';
/** They've found out that it was he who sent one of his own away. */
const own: Does = (s) => { if (yours(s)) { new OutfitHeat(8).run(s); new Standing(-6).run(s); } };
const right = [new Then('owed', [15, 30]), new Dread('hand', 'v2_parrot_passage', 24), knows, new Name('cunning', 5), new Learns('you', 'cunning', 0.6)] as const;
const pick = (n: 1 | 2 | 3) => ({ say: `{n${n}}.`, goes: [
  { when: `at:${n}`, does: right, ends: `{hand} looks at the coats for some time. "{dead} always asked," {hand.he} says. "Every time, before anything else. You don't meet many people with manners like that."\n\n"What do you want?" {hand.he} says. "Not in here." {hand.He} goes back in, and pays for the bird, and carries it down the stairs {hand.self}.` },
  { when: `cop:${n}`, does: [new Heat(10), new Learns('you', 'discretion', 0.4)], ends: `"That bird does you very well," you say. "Does it?" says {det}, very kindly, and gets out a notebook. "Does me very well at what?"\n\nIt takes you half an hour to get back into the front room. {hand.name} has paid for the bird and gone.` },
  { does: [new Slight('other', 'v2_parrot_wrong', 10), knows], ends: `"I was at the dentist's," says {other}. {other.He} has said it before, you can tell, to a good many people. {other.He} had come to find out who it was.\n\nWhen the two of you get back into the front room, {hand.name} has paid for the bird and gone. So now you both know.` },
] });

export const PARROT = new Story('v2_s_parrot', {
  name: 'The parrot', about: 'It was in the room when it happened, and it has begun to talk.', small: true,
  years: [1926, 2019], rests: 50, first: 'begin',
  arranges: ({ w }) => {
    const dead = Object.values(w.people).filter((p) => p.died !== undefined); if (dead.some((p) => ready(w, p))) return;
    for (const p of dead) { const k = killing(w, p); if (!k || room(k, p)) continue; const was = k.place; k.place = 'in the kitchen at home'; if (ready(w, p)) { if (p.death) p.death.place = k.place; return; } k.place = was; }
  },
  cast: {
    dead: new DeadPart((p, { w }) => ready(w, p), { better: (p, { w }) => { const h = P(w, killing(w, p)?.killer); return h?.id === me(w).id ? 9 : h && h.outfitId !== null && h.outfitId === mine(w)?.id ? 4 : 1; } }),
    hand: new Hand(),
    holder: new Close(heirs, { to: 'dead', life: false, age: [18, 97], never: [], also: (p, c, so) => near(c.w, c.w.people[Number(so.dead)])(p) }),
    other: new PersonPart({ life: true, age: [20, 80], also: (p, c, so) => notIn('hand', 'holder')(p, c, so) && ![me(c.w), c.w.people[Number(so.dead)]].some((q) => kinWord(c.w, q, p)), better: (p, { w }, so) => { const k = of(w, so); return k?.said === p.id ? 4000 : p.outfitId === k?.victimOutfit ? 60 : 1; } }),
    det: new PersonPart({ life: false, roles: ['detective'], age: [26, 66], also: notIn('hand', 'holder', 'other') }),
    whose: new NotePart(({ w }, so) => { const h = w.people[Number(so.hand)], y = me(w); return h.id === y.id ? 'you' : h.houseId === y.houseId || (h.outfitId !== null && h.outfitId === mine(w)?.id) ? 'yours' : 'theirs'; }),
  },
  later: {
    yr: new NotePart(({ w }, so) => yearOf(of(w, so)?.day ?? w.day)), where: new NotePart(({ w }, so) => room(of(w, so), w.people[Number(so.dead)]) ?? 'in the kitchen'),
    since: new NotePart(({ w }, so) => { const n = (w.day - (of(w, so)?.day ?? w.day) - 30) / YEAR; return n < 1 ? 'months' : n < 2 ? 'a year' : `${COUNT[Math.floor(n)] ?? 'a good many'} years`; }),
    tie: new NotePart(({ w }, so) => { const d = w.people[Number(so.dead)], h = w.people[Number(so.holder)]; return d.spouse === h.id ? (h.sex === 'm' ? 'widower' : 'widow') : tieWord(w, d, h); }),
    ask: seat((x) => x.ask), reply: seat((x) => x.reply), chairs: seat((x) => x.text), n1: seat((x) => x.names[0]), n2: seat((x) => x.names[1]), n3: seat((x) => x.names[2]), at: seat((x) => x.at), cop: seat((x) => x.cop),
    price: sum(110), purse: sum(400), fee: new SumPart(({ w }, so) => (Number(so.price) || 100 + 0 * w.day) * 3),
  },
  doors: { begin: (s) => (s.x.whose === 'you' ? 'mine' : 'tea') },
  chapters: {
    tea: {
      stamp: 'A FRONT ROOM', art: 'table', mood: 'tense', size: 0.5, with: ['holder', 'hand', 'other', 'det'], broken: 'sold', title: ['It does both of them', '"Finish your coffee"'],
      words: [
        `{dead.name} was shot {where} in {yr}, over a cup of coffee, and nobody has ever been tried for it. The only witness was {dead.his} parrot. It was on the next chair, and it didn't say a word for {since}. Last month it began. All that it needs is the sound of a spoon in a cup.\n\n{holder.name}, who's {dead}'s {tie}, stirs {holder.his} tea to show you. "Sit down, sit down!" says {dead}'s voice, out of the cage. "{ask}" Then there's somebody else's voice, a quiet one, with nice manners. "Don't get up," it says. "Finish your coffee." Then it does the shot. {holder} stops stirring.\n\nIt also does an advertisement for corn plasters. {holder.He} can't live with it, and it's to be sold here on Saturday. Three people have been to ask about it, and not one of them asked what it eats. "You'd know about people like that," says {holder}. "What would you do?"`,
        `"Sit down, sit down!" says {dead.name}, out of a cage. "{ask}" {dead.He} has been dead since {yr}.\n\nIt's {dead.his} parrot. Somebody shot {dead} {where}, over a cup of coffee, and nobody has ever been tried for it. The parrot was on the next chair. It didn't say a word for {since}, and now it does the whole thing, whenever {holder.name} stirs {holder.his} tea. First it's {dead}. Then it's somebody quiet, with nice manners, who says, "Don't get up. Finish your coffee." Then it's the shot. Apart from that it does an advertisement for corn plasters.\n\n{holder} is {dead}'s {tie}, and can't live with it. It's to be sold here on Saturday. Three people have been to ask about it, and not one of them asked what it eats. "You'd know about people like that," says {holder}. "What would you do?"`,
      ],
      answers: {
        listen: { say: `Stay for another cup, and hear it again.`, hint: `You'd go in on Saturday knowing more than the other three. {holder.He}'d have to sit through it again.`, does: [new Marks('heard', 'yes'), new Learns('you', 'cunning', 0.4), new Slight('holder', 'v2_parrot_again', 5), new Then('sale', [3, 6])], ends: `{holder} stirs, four times, and looks at the wall. After the question there's a gap, always the same, just long enough for somebody to answer. So somebody did. Whoever it was knew {dead} well enough to be asked.\n\nWhen you go, {holder} doesn't get up.` },
        come: { say: `Say that you'll be there on Saturday.`, hint: `You'd see for yourself who's so fond of birds.`, does: [new Then('sale', [3, 6])], ends: `"Will you look at their faces for me?" says {holder}. "I only ever look at the bird."` },
        buy: { say: `Buy it yourself, today.`, cost: 'price', booked: 'a parrot', hint: `You'd have the only witness at home. Three people would want to know where it had gone, and one of them would mind.`, does: [gets, new Bond('holder', 'v2_parrot_bought', 10), new Then('home', [25, 45])], ends: `You carry it home under a tablecloth. On the way it tells a policeman to sit down.` },
        window: { say: `Tell {holder.him} to open the window.`, hint: `It'd be over, for {holder.him} and for whoever it was. Nobody would ever be tried for it then.`, does: [new Bond('holder', 'v2_parrot_window', 6), new Name('honour', -2), loose('There is a parrot living on the roof of the library. It asks people about their corns.')], ends: `It sits on the sill for a while and looks at the two of you. "Don't get up," it says, and goes.\n\nIt's been heard since then from the roof of the library, asking people about their corns.` },
      },
    },
    sale: {
      stamp: 'SATURDAY', art: 'table', mood: 'tense', size: 0.6, with: ['holder', 'hand', 'other', 'det'], broken: 'sold', opens: [new Marks('sat', 'yes')], title: 'Everybody is fond of birds',
      words: `Three people have come to {holder.name}'s front room to buy a parrot. {chairs}\n\nYou think that one of the three shot {dead.name} {where} in {yr}. Whoever it was would like to have the bird before it says so. It's on the piano. So far it has only done the corn plasters, and they all laughed for much too long. {holder} is pouring the tea. Nobody has picked up a spoon yet, and you're the only guest who knows what it does when somebody stirs. It'll ask one of them, in {dead}'s voice, "{ask}"`,
      answers: {
        stir: { say: `Stir your tea.`, hint: [['heard:yes', `There's a gap after that question, and one of them is used to filling it. It'd be in front of a detective[whose:yours? , and one of your own|].`], `You'd all hear it, and you could watch their faces. There's a detective in the room[whose:yours? , and one of your own|].`], does: [new Jailed('hand', 14, 'murder'), new Wound('hand', 'v2_parrot_stirred', 24), own, new Bond('holder', 'v2_parrot_stirred', 30), new Name('cunning', 6), new Talk(4, 0)], ends: `"Sit down, sit down!" says {dead}. "{ask}"\n\n{reply} says {hand.name}.\n\nThen it's very quiet. You take the spoon out and lay it in the saucer. {det} gets up and goes and stands in front of the door. "Don't get up," says the parrot. [whose:yours? {hand} isn't looking at the parrot. {hand.He}'s looking at your spoon.|{hand} has still got {hand.his} cup in {hand.his} hand.]\n\nYou can't swear in a parrot, and nobody has to. {hand} starts explaining about {dead} before {det} has asked, and doesn't stop until {hand.he}'s signed it. They give {hand.him} fourteen years.[whose:yours? By Monday it's all round whose spoon it was. Your own people drink up when you sit down.|]` },
        aside: { say: `Take one of the three out into the passage.`, hint: `You'd say, "It does you very well." If you'd picked the right one, you'd have somebody who couldn't say no to you.`, does: [new Then('passage')], ends: `You say that you'd like a word with somebody about seed.` },
        bid: { say: `Outbid them.`, cost: 'price', booked: 'a parrot', hint: `It'd be yours, and you'd have it at home. Sooner or later somebody would have to come and see you about it.`, does: [gets, new Bond('holder', 'v2_parrot_bought', 8), new Then('home', [25, 45])], ends: `It's gone to you, says {holder}. Two of them clap. One doesn't, but you were counting the money, and by the time you look up they're all putting their coats on.` },
        leave: { say: `Drink your tea, and see who wants it most.`, hint: `You'd know who it was by the end. It'd be a bad day for the parrot.`, does: [knows, new Learns('you', 'cunning', 0.4)], ends: `{hand.name} pays eleven times what anybody ought to give for a parrot, and carries it down the stairs {hand.self}.\n\nOn the Monday there's an empty cage on the rubbish at the corner. It has been washed.` },
      },
    },
    passage: {
      stamp: 'BY THE COATS', art: 'door', mood: 'tense', size: 0.6, with: ['holder', 'hand', 'other', 'det'], broken: 'sold', title: '"It does you very well"',
      words: `You've got as long as it takes {holder} to fill the pot. One of them shot {dead.name}, and you're going to say so, quietly, to one of them, next to the coats. If it's the right one you'll have somebody for good. If it's a wrong one, the right one will be in there alone with the bird. So go through them again.\n\n{chairs}\n\nWhen somebody stirs, the parrot will say "{ask}" It's what {dead} said to whoever it was, before anything else. So which of them would {dead.he} have asked?`,
      answers: { one: pick(1), two: pick(2), three: pick(3) },
    },

    // -------------------------------------------------------------- what being right is worth
    owed: {
      stamp: 'A PARKED CAR', art: 'car', mood: 'tense', size: 0.6, with: ['hand'], title: '"Say a number"',
      words: `{hand.name} has a car at your door, with the engine off, and would like you to sit in it.\n\n"I can't have it like this," {hand.he} says. "You say good morning. I say good morning. Then I lie there." {hand.He} has both hands on the wheel. "You've got {dead} on me. So what is it? Say a thing and I'll do it, or say a number and I'll pay it, and we're finished."`,
      answers: {
        keep: { say: `"Nothing yet."`, hint: `{hand.He}'d owe you until you said what. Somebody who can't sleep for owing may do something about it.`, does: [new Marker('hand', 'large', 'something that a parrot said'), new Wound('hand', 'v2_parrot_held', 27), new Name('cunning', 3)], ends: `{hand} nods several times. "Yet," {hand.he} says, and leans across and opens your door.\n\nYou've seen the car since, outside the grocer's. Once it was across from your own window, with the lights off.` },
        number: { say: `Say a number.`, hint: `It'd be real money. Once you've taken it, you're in this with {hand.him}.`, does: [new Gain('purse'), new Heat(8), new Name('honour', -4)], ends: `{hand} pays it without an argument, so you were low. "Now there's two of us," {hand.he} says.\n\n[holder? When you meet {holder} in the street, you're the first to look away.|You don't care to pass the house any more.]` },
        tell: { say: `"Tell {det} yourself. That's the thing."`, if: 'det', hint: `There'd be an answer at last for {dead}'s family. {hand.He} asked for a thing to do. {hand.He} may not care for this one.`, goes: [
          { odds: by('presence', 0.35, 0.85), does: [new Jailed('hand', 14, 'murder'), own, new Bond('holder', 'v2_parrot_told', 30), new Name('honour', 6)], ends: `{hand} sits for half an hour. Then {hand.he} starts the engine, drives you both to the precinct, gives you the keys and goes in.\n\nThey give {hand.him} fourteen years. You can't think what to do with the car.[whose:yours? It gets round who sent {hand.him} in there, and your own people drink up when you sit down.|]` },
          { does: [new Wound('hand', 'v2_parrot_held', 40), new Heat(6)], ends: `"That isn't a thing," says {hand}. "That's my life." You get out without being asked. {hand.He} watches you all the way to your step.` },
        ] },
      },
    },

    // -------------------------------------------------------------- it's his own voice
    mine: {
      stamp: 'A FRONT ROOM', art: 'table', mood: 'dark', size: 0.7, with: ['holder', 'other', 'det'], broken: 'sold', title: 'It was on the next chair',
      words: `"Listen to this," says {holder.name}, and stirs {holder.his} tea. "Sit down, sit down!" says {dead.name}'s voice, out of a cage. It's {dead.his} parrot. {dead} was shot {where}, in {yr}, and nobody has ever been tried for it, and the parrot was on the next chair. It didn't say a word for {since}.\n\nThen it does the other voice. "Don't get up," it says, very quietly. "Finish your coffee." It's good. It has even got the little breath before "coffee". It's you.\n\n{holder} is {dead}'s {tie}. {holder.He} can't place it, {holder.he} says, except that it's somebody who was nicely brought up. {holder.He}'s selling the bird on Saturday, here, and one of the people who've asked about it is a detective. You haven't opened your mouth since you came in. {holder.He}'s waiting for you to say something.`,
      answers: {
        buy: { say: `Nod, and get your money out.`, cost: 'price', booked: 'a parrot', hint: `You'd have it at home, where it might have learnt it from anybody. {holder.He} might wonder, later, why you never said a word.`, does: [gets, new Bond('holder', 'v2_parrot_bought', 8), new Then('home', [25, 45])], ends: `{holder.He} says that it's too much, and you shake your head. You carry it home under a tablecloth, by the back streets, and it talks the whole way. You'd no idea that you'd got such a nice voice.` },
        mind: { say: `Cough, and write down that you'll look after it until Saturday.`, hint: `You'd have six days to teach it something else. It'd have six days with you, too, and it picks things up.`, goes: [
          { odds: by('cunning', 0.25, 0.75), does: [new Name('cunning', 6), new Learns('you', 'discretion', 0.6), new Bond('holder', 'v2_parrot_minded', 8)], ends: `You don't get much sleep. On Saturday it's the detective who stirs. "Sit down, sit down!" says {dead}. "Don't get up," say you. "Are you a martyr to your corns?" It does it every time, and by the third time {holder} is laughing so much that {holder.he} has to be given a chair.\n\n{holder.He} has decided to keep it. {holder.He} can live with that.` },
          { does: [new Marks('worse', 'yes'), new Then('hush', [5, 7])], ends: `It sits and looks at you for six days and doesn't make a sound. On the Friday night, when you've put the cloth over it, it says, "Say something else, damn you," in your voice. It goes on saying it.` },
        ] },
        come: { say: `Nod, and go. You'll be here on Saturday.`, hint: `You'd be in a room with that voice and a detective. But if you stayed away, somebody might ask why.`, does: [new Then('hush', [3, 6])], ends: `"Have you got a cold?" says {holder}, at the door. You nod. {holder.He} gives you a lemon.` },
        window: { say: `Go to the window, and open it.`, hint: `Nobody could buy it. It'd still be able to talk.`, does: [new Slight('holder', 'v2_parrot_gone', 10), loose('There is a parrot loose in {holder.hood}, and it tells people not to get up.')], ends: `It goes straight out, and sits in the tree across the street. {holder} runs down after it, with a biscuit.\n\n"Don't get up," you hear yourself say, from over there, to a woman with a pram. It's there most evenings. People have begun to say good night to it.` },
      },
    },
    hush: {
      stamp: 'SATURDAY', art: 'table', mood: 'dark', size: 0.8, with: ['holder', 'other', 'det'], broken: 'sold', title: 'You\'re the only one who hasn\'t said a word',
      words: `{other.name} has come to {holder.name}'s front room to buy a parrot, and so has {det.name}, who's a detective. You're at the back, with a scarf round your throat. Everybody has been very nice about birds.\n\nThen somebody stirs. "Sit down, sit down!" says {dead.name}'s voice, and after it comes yours: "Don't get up. Finish your coffee." [worse:yes? Then it says, "Say something else, damn you," and that's you as well.|]\n\n"I know that voice," says {det}. {det.He} makes them do it again. {det.He} shuts {det.his} eyes. "I've talked to that one," {det.he} says, "and not so long ago." Then {det.he} opens them, and looks round, and one after another they all look at you, because everybody else in the room has said something.`,
      answers: {
        aloud: { say: `Say it yourself, out loud, and better than the bird does.`, hint: `If they laughed, it'd be a game, and everybody would have a try. If nobody laughed, you'd have said it in front of a detective.`, goes: [
          { odds: by('nerve', 0.25, 0.8), does: [new Name('cunning', 7), new Heat(12, 'other'), new Learns('you', 'nerve', 0.6), new Talk(2, 0)], ends: `"Don't get up," you say. "Finish your coffee."\n\n"That's not bad," says {other}, and has a try. Then they've all got to have a try. {other}'s is much the best. {det} doesn't laugh as much as the others, and all through the sandwiches {det.he} keeps looking at {other}.` },
          { does: [new Heat(26), new Wound('holder', 'v2_parrot_knew', 40)], ends: `"Don't get up," you say. "Finish your coffee."\n\nNobody laughs.` },
        ] },
        throat: { say: `Point to your throat, and shake your head.`, hint: `You've got a bad cold. It'd go by how well you can lie without opening your mouth.`, goes: [
          { odds: by('presence', 0.35, 0.85), does: [new Learns('you', 'presence', 0.5)], ends: `{holder} goes and fetches you some honey. It's {det} who gets the bird, for the office. It's on the filing cabinet, next to the telephone. You've never rung {det.him} up since. When {det.he} wants to know something, you write.` },
          { does: [new Heat(18), new Wound('holder', 'v2_parrot_knew', 40)], ends: `"Just say 'coffee'," says {det}.\n\nYou don't say it. {det} hasn't got anything that {det.he} could take to a judge, and {det.he} knows that. But {holder} has put down the teapot, and is looking at you.` },
        ] },
        finger: { say: `Hold up a finger, and buy it.`, cost: 'price', booked: 'a parrot', hint: `You'd have it. They'd have seen how much you wanted it.`, does: [gets, new Heat(6), new Then('home', [25, 45])], ends: `Nobody goes any higher. {det} holds the door for you. "Say good night, then," {det.he} says.\n\n"Don't get up," says the bird.` },
        let: { say: `Look at your shoes, and let {det} have it.`, hint: `{det.He}'d go on listening to it, and {det.he}'d go on trying to remember.`, does: [new Heat(12)], ends: `It lives in {det.his} office, on the filing cabinet. {det.He} has people in to talk to it, one at a time, to see if it knows them. You've been asked for Thursday.` },
      },
    },

    // -------------------------------------------------------------- it lives with him
    home: {
      stamp: 'YOUR KITCHEN', art: 'table', mood: 'light', size: 0.5, with: ['holder', 'hand', 'other', 'det'], broken: 'alone', title: 'It has learnt the doorbell',
      words: `You've had the parrot for a month. Nobody can stir anything in your house. It has learnt the doorbell, and it has learnt you: whenever anybody comes in, it says "Who wants to know?" in your voice. [whose:you? It still tells people not to get up. That's all right now. Everybody knows that a parrot sounds like whoever it lives with.|It still does {dead.name}, and the quiet one, and the shot.]\n\nTwo things have come in the same week. {holder.name} would like to know if {holder.he} could come and see it on Sundays. {holder.He}'d bring {holder.his} own spoon. And a boy has been at the door with an envelope. Somebody wants to buy the bird, for {fee}, which is three times what you gave for it. The boy isn't to say who.`,
      answers: {
        sundays: { say: `Let {holder.him} come on Sundays.`, hint: [['whose:you', `{holder.He}'d be sitting in your kitchen, listening to you. You'd have to be there, or find a reason not to be.`], `{holder.He} couldn't live with it. An hour might be different.`], does: [new Bond('holder', 'v2_parrot_sundays', 26), new Name('honour', 3), learns('Somebody comes to see it on Sundays, at three.')], ends: `{holder.He} comes at three, and sits down, and stirs. "Sit down, sit down!" says {dead}.\n\n"I am sitting down," says {holder}. {holder.He} always gets the spoon out in time, before the other one. [whose:you? You go and see to something in the yard.|]` },
        sell: { say: `Take the envelope.`, hint: `It'd be a good price for a parrot. You'd find out who wanted it when it was too late to matter.`, does: [new Gain('fee')], goes: [
          { when: 'whose:you', does: [goes('other', 'Sold, for three times what it cost.')], ends: `It turns out to be {other.name}, who says that it's for the company. Going past in the evening you can hear yourself through the window, telling {other.him} not to get up.` },
          { does: [knows, goes('hand', 'Sold, for three times what it cost, to somebody in a car.')], ends: `The boy carries it down to a car. It's {hand.name}'s. [sat:yes? {hand.He} hardly knew {dead}, {hand.he} told you.|You'd never heard that {hand.he} knew {dead}.] {hand.He} doesn't look up. You can hear {dead} asking {hand.him} to sit down, and then somebody shuts the door.` },
        ] },
        wait: { say: `Send the boy back. Whoever it is can come in person.`, hint: `You'd find out who wants it. Have the kettle on, and a cup with a spoon in it.`, goes: [
          { when: 'whose:you', does: [new Bond('other', 'v2_parrot_wasnt', 6), learns('It says that it wasn\'t me.')], ends: `It's {other.name}. Half the street has always thought that it was {other.him} who did it, {other.he} says. {other.He} doesn't want the bird, only an hour with it. {other.He} sits in front of the cage and says, "It wasn't me," very slowly and clearly, over and over.\n\nIt has learnt it. It says it in your voice.` },
          { does: [new Then('owed', [15, 30]), new Dread('hand', 'v2_parrot_passage', 20), knows, new Name('cunning', 4)], ends: `{hand.name} comes on the Thursday. {hand.He} hardly knew {dead}, {hand.he} says, but {hand.he}'s fond of birds. You put a cup in front of {hand.him}, and {hand.he} stirs it.\n\n"Sit down, sit down!" says {dead}. "{ask}"\n\n{reply} says {hand}. The two of you look at the spoon. "What do you want for it?" {hand.he} says, and {hand.he} doesn't mean the parrot.` },
        ] },
        teach: { say: `Keep it, and teach it something useful.`, hint: `It'd take months, and it never forgets the old ones. It'd be your parrot, though.`, does: [new Learns('you', 'discretion', 0.6), new Heat(-6), learns('It says that you\'ve just gone out.')], ends: `It takes you ten weeks. Now when anybody knocks it says, in your voice, that you've just gone out. Two policemen have believed it.` },
      },
    },
    alone: {
      stamp: 'YOUR KITCHEN', art: 'table', mood: 'light', size: 0.3, title: 'It has learnt the doorbell',
      words: `You've had the parrot for a month. Nobody can stir anything in your house. It has learnt the doorbell, and it has learnt you: whenever anybody comes in, it says "Who wants to know?" in your voice.\n\nNobody has come about it. It was going to be sold to one of three people, and for some weeks you kept a cup and a spoon ready. It still does {dead.name}, but only when it's by itself.`,
      answers: { keep: { say: `Put the cloth over it, and go to bed.`, does: [learns('It does two voices, and yours.')], ends: `"Sit down," says {dead}, from under the cloth. You were on your way out of the door.` } },
    },
    sold: {
      stamp: 'A FRONT ROOM', art: 'door', mood: 'dark', size: 0.2, title: 'The bird is sold',
      words: `There won't be a sale. There's a card on the door to say so. Somebody came about the parrot on the Thursday, and paid in cash, and carried it out to a car. It was somebody with very nice manners, by all accounts, and there isn't a name.`,
      answers: { ok: { say: `Go home.`, ends: `It's a quiet street. You listen, all the way to the corner.` } },
    },
  },
  memories: {
    v2_parrot_again: '{who} had {you} stir {your} tea four times in {yr}, to hear a parrot do it again.',
    v2_parrot_bought: '{who} bought a parrot from {you} in {yr}, and didn\'t say why.',
    v2_parrot_window: '{who} told {you} in {yr} to open the window, and {you} did.',
    v2_parrot_stirred: '{who} stirred a cup of tea in {yr}, in front of {you} and a parrot and a detective.',
    v2_parrot_passage: '{who} knows what the parrot said, and who it was saying it to. That was in {yr}.',
    v2_parrot_wrong: '{who} took {you} out into a passage in {yr}, and said that a parrot did {you} very well.',
    v2_parrot_minded: '{who} looked after a parrot for {you} for six days in {yr}, and it came home with corns.',
    v2_parrot_gone: '{who} opened a window in {your} front room in {yr}, and wouldn\'t say why.',
    v2_parrot_knew: '{you} heard a parrot in {yr}, and then heard {who}.',
    v2_parrot_sundays: '{who} has had a chair for {you} on Sundays since {yr}, and a cup.',
    v2_parrot_held: '{who} has known since {yr} what {you} did, and {you} can\'t sleep for it.',
    v2_parrot_told: '{who} saw to it in {yr} that {you} had an answer about who it was.',
    v2_parrot_wasnt: '{who} let {you} have an hour alone with a parrot in {yr}.',
  },
  after: (s) => (s.x.whose === 'you' ? undefined
    : s.holds(said('sale:stir')) ? 'A parrot once asked a question at a sale, in a dead man\'s voice, and somebody was polite enough to answer it. It was {you} who had stirred the tea.'
      : s.holds(said('home')) ? 'For years {you} kept a parrot that did a dead man, and a doorbell, and {you}.'
        : s.holds(said('tea:window')) ? 'There used to be a parrot on the roof of the library that asked people about their corns, and it was {you} who had said to open the window.' : undefined),
});
