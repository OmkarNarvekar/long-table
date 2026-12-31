// Bond: a relation inside the family that is built, or lost, one scene at a time. A favour asked, a confidence given, a
// quarrel, a test of what you will stand for, and, a good while later, what he does when it counts. Each step writes real memories
// between the two, so the dossier tells the same story the Threads page does.
//
// What a turn is about is a thing from a table: a favour, a secret, a cause, a trouble, a way that it ends. Each has the people that it suits
// (`so`), how it's told and what comes of every answer. The thing is chosen when the turn is first put together, and kept in the thread (`settle`):
// `fav` and `gave`, `secret` and `told`, `cause`, `trouble` and `stood`, `way` and `end`. So a quarrel can be about the favour, and the end about the trouble.
import type { Person, Thread, World } from '../types';
import { age, has, isAlive, isJailed, kinLabel, loyalty, parents, remember, siblings, skill, type Ctx } from '../world';
import { Cap, first, He, he, him, His, his, man, nm, numberWord, theirs } from '../text';
import { schemesAgainst } from '../schemes';
import { addHeat } from '../law';
import { asked, askedOf, bond, bossOf, capoOf, esteem, inLife, mark, owes, price, slight, spouseOf, wound } from '../scenekit';
import { dateOf, MONTHS } from '../calendar';
import { anew } from '../again';
import { bump, close, free, go, live, me, news, num, openThread, per, registerArc, threadsOf, type Arc, type TAct, type TOpt } from './kit';

const pct = (x: number) => Math.round(Math.max(0.12, Math.min(0.92, x)) * 100);
const dice = (c: Ctx, p: number) => c.rng.chance(p / 100);
const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const KIN = new Set(['brother', 'sister', 'cousin', 'nephew', 'niece', 'son', 'daughter', 'father', 'mother', 'uncle', 'aunt']);
const MASS = new Set(['italian', 'irish', 'puertorican', 'dominican', 'colombian']), SAINT = new Set(['italian', 'puertorican', 'dominican', 'colombian']);
const HOME = new Set(['homemaker', 'child', 'student', 'retired', 'idle']), NO_SCHOOL = new Set(['homemaker', 'dockworker', 'laborer', 'factory', 'teamster', 'mechanic', 'carpenter', 'bricklayer', 'watchman', 'cook', 'maid', 'seamstress', 'baker', 'enforcer', 'retired', 'idle']);
const warm = (t: Thread) => num(t, 'warm');
/** A number in words, as far as anybody's age goes. */
const count = (n: number) => (n <= 20 ? numberWord(n) : n > 99 ? String(n) : `${['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'][Math.floor(n / 10) - 2]}${n % 10 ? `-${numberWord(n % 10)}` : ''}`);

// ---------------------------------------------------------------- the two of them

/** What is known of the relative, and of you. Everything that is told here is written out of it. */
interface Kin {
  c: Ctx; w: World; t: Thread; p: Person; b: Person; kin: string; age: number; y: number; m: number; f: boolean;
  elder: boolean; parent: boolean; sib: boolean; child: boolean;
  /** He's in the life; in your outfit; you're in it yourself; at the head of it; in a gang of boys on a corner. */
  life: boolean; same: boolean; mine: boolean; lead: boolean; small: boolean;
  /** The captain that he answers to, if it isn't you. The boss over you, if it isn't him. */
  capo?: Person; chief?: Person;
  /** His wife, or her husband. Yours. */
  mate?: Person; wife?: Person;
  /** Your mother is living, and this isn't her. */
  ma: boolean;
  /** A parent that the two of you have buried, and how many days ago. */
  lost?: { who: 'father' | 'mother'; days: number };
  mass: boolean; rich: boolean; big: boolean;
  /** What a favour costs, and what trouble costs. How things stand between you. */
  sum: number; need: number; warm: number;
  /** The words that go in the gaps. {B} is his name, or "your mother", {BK} "your brother Sal", and {k} "your brother", or "she" when it's a parent who has just been named. */
  s: Record<string, string>;
}
type Say = string | ((k: Kin) => string | false | undefined);

const gaps = (k: Kin, s: string) => s.replace(/\{(\w+)\}/g, (all, x: string) => k.s[x] ?? all);
/** {he}, {sum} and the rest, and a capital wherever a sentence begins with one of them. */
const fill = (k: Kin, s: string) => gaps(k, s).replace(/(^|[.!?] "?)([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());
const said = (k: Kin, x: Say) => (typeof x === 'string' ? x : x(k)) || undefined;
const lines = (k: Kin, xs: readonly Say[]) => xs.map((x) => said(k, x)).filter((x): x is string => !!x);
/** What comes of an answer: one of the lines that are true, and not one that he has lately been told. */
const end = (c: Ctx, k: Kin, key: string, xs: readonly Say[]) => { const ls = lines(k, xs); return fill(k, ls.length > 1 ? anew(c, `bond.${key}`, ls) : ls[0] ?? ''); };

function kinOf(c: Ctx, t: Thread): Kin | undefined {
  const { w } = c, p = per(w, t.a), b = per(w, t.b);
  if (!p || !b || !isAlive(p) || !isAlive(b)) return undefined;
  const kin = String(t.vars.kin ?? kinLabel(w, p, b) ?? 'cousin'), { y, m } = dateOf(w.day), f = b.sex === 'f', old = age(w, b);
  const parent = kin === 'father' || kin === 'mother', life = inLife(b), mine = inLife(p), over = capoOf(w, b), top = bossOf(w, p);
  const capo = over?.id === p.id ? undefined : over, chief = top?.id === b.id ? undefined : top, mate = spouseOf(w, b), wife = spouseOf(w, p), sum = askedOf(w, p, 600), need = askedOf(w, p, 1200);
  const dead = (['father', 'mother'] as const).map((who) => ({ who, q: per(w, p[who]) })).find(({ q }) => q?.died !== undefined && [b.father, b.mother, b.spouse].includes(q.id));
  const mates = mate ? (mate.id === p.father ? 'your father' : mate.id === p.mother ? 'your mother' : undefined) : undefined;
  const k: Kin = {
    c, w, t, p, b, kin, age: old, y, m, f, parent, elder: parent || kin === 'uncle' || kin === 'aunt', sib: kin === 'brother' || kin === 'sister', child: kin === 'son' || kin === 'daughter',
    life, mine, same: life && mine && b.outfitId === p.outfitId, lead: p.rank === 'boss', small: p.outfitId !== null && !!w.outfits[p.outfitId]?.small, capo, chief, mate, wife,
    ma: p.mother !== b.id && isAlive(per(w, p.mother)), lost: dead ? { who: dead.who, days: w.day - (dead.q?.died ?? 0) } : undefined,
    mass: MASS.has(b.heritage), rich: b.wealth > price(w, 6000), big: sum >= price(w, 500), sum, need, warm: warm(t),
    s: {
      B: parent ? `your ${kin}` : first(b), BK: parent ? `your ${kin}` : `your ${kin} ${first(b)}`, kin, k: parent ? he(b) : `your ${kin}`, K: parent ? He(b) : `Your ${kin}`, me: kinLabel(w, b, p) ?? 'cousin', age: count(old),
      he: he(b), him: him(b), his: his(b), He: He(b), His: His(b), theirs: theirs(b), self: f ? 'herself' : 'himself', man: man(b), purse: f ? 'purse' : 'wallet', pocket: f ? 'bag' : 'pocket',
      sum: money(sum), half: money(sum / 2), need: money(need), hoard: money(price(w, 400)), earlier: MONTHS[(m + 9) % 12], since: String(y - 9), dogdays: String(y - Math.min(old, age(w, p)) + 8),
      mate: mates ?? (mate ? first(mate) : ''), hismate: mates ?? (mate ? `${his(b)} ${f ? 'husband' : 'wife'} ${first(mate)}` : ''), matehe: mate ? he(mate) : '', matehim: mate ? him(mate) : '', wife: wife ? first(wife) : '',
      capo: capo ? nm(capo) : '', capohe: capo ? he(capo) : '', capohis: capo ? his(capo) : '', chief: chief ? nm(chief) : '', chiefhe: chief ? he(chief) : '',
      ear: chief ? nm(chief) : 'the right person', coin: y < 1960 ? 'a nickel' : 'a dollar', lost: dead?.who ?? 'father', shop: b.role === 'baker' ? 'bakery' : 'shop',
    },
  };
  const fav = FAVOURS.find((x) => x.key === t.vars.fav);
  k.s.what = fav ? gaps(k, said(k, fav.what) ?? '') : t.vars.ask === 'word' ? 'that word' : t.vars.ask === 'cover' ? 'that night' : 'the money';
  return k;
}

/** Something that a turn can be about: whom it suits, what it's called at the top, and the ways to tell it. */
interface Thing { key: string; so: (k: Kin) => unknown; title: string; tell: Say[] }
/** Which of them it is this time. It is chosen when the turn is first put together, and stays as long as it's still true or he has it in front of him.
 *  What this relative has come with before waits until there is nothing else. They come in groups (what the favour costs, say), and each group is as likely as another. */
function settle<T extends Thing>(k: Kin, slot: string, all: readonly T[], group?: (x: T) => string, want?: string): { it: T; text: string } {
  const { c, w, t } = k, desk = t.vars.desk === t.stage, had = all.find((x) => x.key === t.vars[slot]), n = `${slot}N`;
  let it = had && (desk || had.so(k)) ? had : undefined;
  if (!it) {
    const day = (x: T) => w.player.marks?.[`bond:${k.b.id}:${x.key}`] ?? -1, fits = all.filter((x) => x.so(k)), least = Math.min(...fits.map(day));
    let list = fits.filter((x) => day(x) === least);
    if (group) { const groups = [...new Set(list.map(group))], g = want && groups.includes(want) ? want : c.rng.pick(groups); list = list.filter((x) => group(x) === g); }
    const key = anew(c, `bond.${slot}`, list.map((x) => x.key));
    it = list.find((x) => x.key === key)!;
    t.vars[slot] = key; delete t.vars[n];
  }
  let text = said(k, it.tell[num(t, n, -1)] ?? '');
  if (!text) {
    const true1 = it.tell.map((x, i) => (said(k, x) ? String(i) : '')).filter(Boolean), i = Number(true1.length > 1 ? anew(c, `bond.${it.key}`, true1) : true1[0] ?? 0);
    t.vars[n] = i; text = said(k, it.tell[i]) ?? '';
  }
  return { it, text: fill(k, text) };
}
/** It has been dealt with: this relative won't come with it again while there is anything else. */
const done = (k: Kin, x: Thing) => mark(k.w, `bond:${k.b.id}:${x.key}`);

// ---------------------------------------------------------------- a favour

/** What he asks for. It costs money, a word in somebody's ear, or a lie. `what` is what it's called afterwards. */
interface Favour extends Thing { ask: 'money' | 'word' | 'cover'; what: Say; yes?: string; give: Say[]; some: Say[]; no: Say[] }
const BEASTS = (k: Kin) => (k.y < 1966 ? 'chinchillas' : 'worms');
const FAVOURS: Favour[] = [
  { key: 'owes', ask: 'money', so: (k) => k.age >= 17 && k.kin !== 'mother' && !k.rich, title: `{B} and the end of the month`, what: `what {he} owed`, tell: [
    (k) => k.ma && k.b.heritage === 'italian' && k.y < 1965 && `{BK} sat on in the kitchen after supper, turning {his} hat round by the brim. {He} had got through two plates of your mother's macaroni before you had it out of {him}: {sum}, to a man {he} shouldn't owe a nickel, by the end of the month.`,
    `Since Monday a man has sat in a car outside wherever {B} is, eating sunflower seeds. Your {kin} owes his employer {sum}. {He} told you this at the window, holding the curtain to one side, and asked if you knew anybody who ate sunflower seeds.`,
    `It was written on the back of a laundry ticket: {sum}, a name, and the word Friday. {BK} pushed it across the table with one finger and went to look at the stove. Then {he} came back and pushed it an inch further.`],
    give: [`You counted the money out on the kitchen table, bill by bill, with the oilcloth showing between. {B} did not say thank you. {He} put {his} hand on yours for a second and took it away.`,
      `You paid the man yourself and asked for the paper back. {B} keeps it folded small in {his} {purse}, and takes it out now and then to frighten {self}.`],
    some: [`You gave {him} half, and told {him} to sell {his} watch for the rest. {B} pushed up {his} sleeve and showed you where the watch had been.`,
      `Half of it bought {him} until the end of next month. {B} crossed the date off your calendar and wrote it in again further down.`],
    no: [`You told {B} that you couldn't. {He} thanked you for your time, the way you thank a stranger at a bank.`,
      `You said no. {B} asked what time it was, said that it was later than {he}'d thought, and left {his} coffee.`] },
  { key: 'teeth', ask: 'money', so: (k) => k.age >= 35 && !k.rich, title: `{B} keeps a hand over {his} mouth`, what: `the teeth`, tell: [
    (k) => `{BK} laughs with a hand over {his} mouth these days, and on Sunday {he} passed up the nuts. Tonight {he} took the hand away and let you look: four gone on the left and two on their way. ${k.big ? `There's a man uptown who does actors. He wants {sum}, and he wants it first.` : `The dentist wants {sum}. He wants it first, as he knows the family.`}`],
    give: [`It took five Thursdays. After the last one {B} ate an apple in front of you, all of it, down to the pips.`],
    some: [`It paid for the top row. {B} says that the top is what people see. {He} cuts {his} meat very small.`],
    no: [`You said that it would have to wait. {B} nodded, and put the hand back.`] },
  { key: 'stone', ask: 'money', so: (k) => k.lost && k.lost.days > 100 && k.lost.days < 900 && !k.rich, title: `A wooden marker`, what: `the stone`, tell: [
    `There's still a wooden marker on your {lost}'s grave, and it has begun to lean. {BK} has been to see a mason, who wants {sum} and charges for the lettering by the word. {He} has already got him down by taking out "beloved".`],
    give: [`{B} had "beloved" put back. When the stone was up {he} stood you in front of it and had you read it out twice, to be sure that they'd spelled it right.`],
    some: [`It bought the stone and none of the lettering. People who go by take it for somebody who wanted to be left alone.`],
    no: [`You said that the ground would have to settle first. {B} went up there with a pot of black paint and did the name again {self}. It runs downhill.`] },
  { key: 'rent', ask: 'money', so: (k) => k.parent && !k.rich, title: `Behind the flour`, what: `the rent`, tell: [
    `Looking for the sugar in {B}'s kitchen, you found three letters from the landlord behind the flour, all of them opened and put back. {K} took them out of your hand. It comes to {sum}. {He} had been waiting for a good moment to tell you, {he} said, and there hadn't been one since {earlier}.`],
    give: [`The landlord said that there had never been any hurry, and asked to be remembered to {him}. There's tea now where the letters were.`],
    some: [`It settled two of the letters. {B} threw those away and put the third one back behind the flour, further in.`],
    no: [`You put the letters back where you'd found them. {B} asked if you still wanted the sugar.`] },
  { key: 'door', ask: 'money', so: (k) => !k.parent && k.age >= 22 && (k.mate || k.age >= 27) && !k.rich, title: `The landlord has the door`, what: `the door`, tell: [
    `The landlord has taken {B}'s front door. He says that it has gone to be painted, and that it'll be back when he has seen {sum}. Your {kin} told it to you as a funny story, with the landlord's voice and everything, and then {he} stopped being funny.`],
    give: [`The door was back by four o'clock the same day. It hadn't been painted.`],
    some: [`The door came back with one hinge. The landlord is keeping the other until the end of the month.`],
    no: [`{B} has hung a blanket there. People knock on the wall.`] },
  { key: 'truck', ask: 'money', so: (k) => k.age >= 18 && k.age <= 55 && !k.life && !k.rich && k.kin !== 'mother' && (!k.f || k.y >= 1970), title: `Half a truck`, what: `half a truck`, tell: [
    `{BK} drew it for you on a paper bag: a truck, some streets, and an arrow going round them. A man with a bad back wants a partner for the lifting, and it costs {sum} to be the partner. {He} asked if you had any questions. {He} had been hoping that you'd ask about the arrow.`],
    give: [`{He} drove it past your window four times the first morning, with nothing in it, leaning on the horn.`],
    some: [`It bought a quarter of a truck. {B} has it on Mondays, and every other Thursday.`],
    no: [`The truck goes past sometimes with somebody else doing the lifting. {B} always tells you when it does.`] },
  { key: 'bell', ask: 'money', so: (k) => !k.f && k.age <= 40 && !k.elder && !k.big && k.y <= 1965, title: `{sum}, or thirty days`, what: `the bell`, tell: [
    `{BK} and two friends took the brass bell off a fire engine, and that night the engine had to go out without one. The judge says {sum} or thirty days, and the bell back. {He} came to you about the money. The bell is in your cellar, which was the other thing {he} came about.`],
    give: [`You paid it. {B} left the bell on the firehouse steps with a ribbon round it, which the captain thought was going too far.`],
    some: [`You paid half, and the judge forgot the rest when he saw the bell. {B} had carried it back {self}, in a pillowcase, twelve blocks, and it had rung at every kerb.`],
    no: [`The judge let {him} sweep the firehouse for a month instead, evenings. They have {him} do the bell first.`] },
  { key: 'sure', ask: 'money', so: (k) => k.age >= 18 && !!craze(k), title: `{B} is in on something`, what: `the sure thing`, tell: [
    (k) => `It has gone up every day for a month. {BK} is in on ${craze(k)}, through a man who cuts another man's hair, and for {sum} you could be in on it too, or {he} could be in on it for both of you. {He} had the figures on a napkin, and the napkin in tissue paper.`],
    give: [`{B} came round every time it went up, to tell you the number. Then one morning {he} came round and didn't take {his} coat off.`],
    some: [`You gave {him} half, and so {he} lost half. {B} has since worked out for you, on another napkin, how much you saved.`],
    no: [`It went up for nine weeks after that, and {B} told you about every one of them. {He} hasn't mentioned the tenth.`] },
  { key: 'forty', ask: 'money', so: (k) => k.age >= 18 && k.y >= 1938 && k.y <= 1985, title: `Forty by the spring`, what: (k) => `the ${BEASTS(k)}`, tell: [
    (k) => k.y < 1966 && `You put two chinchillas in a cellar, {B} says, and before you know it you've got forty. A man in another state buys them back from you for the fur. Your {kin} has the cellar. What {he} hasn't got is {sum} for the first two.`,
    (k) => k.y >= 1966 && `You put a pound of worms in a box, {B} says, and before you know it you've got forty pounds of worms. A man in another state buys them back from you. Your {kin} has the box. What {he} hasn't got is {sum} for the first pound.`],
    give: [`Before you knew it there were forty. The man in the other state had moved and left no address. {B} would like to know if you've got room for ten.`],
    some: [(k) => (k.y < 1966 ? `Half the money bought one. It's doing very well by itself. {B} has named it after you.` : `That bought half a pound of them. {B} counts them, and has named the biggest after you.`)],
    no: [`{B} got the money somewhere else. When you go to see {him} now you're asked not to open the cellar door.`] },
  { key: 'electricity', ask: 'money', so: (k) => !k.f && k.age <= 26 && !k.life && !k.rich && k.y <= 1960, title: `Electricity by post`, what: `the lessons`, tell: [
    `{BK} wants to learn electricity by post: twenty lessons, a badge and a pair of pliers, {sum}. {He} had already had the first lesson free. While you were reading the leaflet {he} mended your lamp. You found that out when you touched it.`],
    give: [`{B} is up to lesson nine. Your doorbell works now, from the bathroom.`],
    some: [`It paid for ten of the lessons. {He} can do anything up to a toaster.`],
    no: [`You said no, and asked for the lamp back the way it was. {B} said that they didn't do that until lesson twelve.`] },
  { key: 'typing', ask: 'money', so: (k) => k.f && k.age <= 26 && !k.life && !k.rich && k.y <= 1980, title: `Forty words a minute`, what: `the typing`, tell: [
    `{BK} has been typing on a breadboard. {He} drew the keys on it in pencil, and in the evenings {he} does forty words a minute with {his} eyes shut, and none of them come out. The secretarial college wants {sum}, and it has machines.`],
    give: [`The college wrote to say that {B} had come top of the year. {He} had typed the letter {self}, but it was true.`],
    some: [`It bought the evenings without the daytimes. {B} knows all the letters now. They do the numbers in the daytime.`],
    no: [`{B} cuts the bread on it now. {He} cuts it very hard.`] },
  { key: 'coat', ask: 'money', so: (k) => k.f && k.age >= 35 && !k.rich, title: `A coat in a window`, what: `the coat`, tell: [
    (k) => `Four times since Sunday {B} has brought up a coat in a window. The first time it was to say how ugly it was. ${k.big ? `The collar is fur and comes off, so it's really two coats. ` : ''}It's {sum}. {K} wouldn't dream of asking, {he} says. {He} asked if you were going that way on Thursday.`],
    give: [`{He} wore it to the next wedding, and wouldn't take it off for the dancing. It was ninety degrees in there.`],
    some: [`{B} had the old one turned instead, and gave you back what was left with the receipt pinned to it.`],
    no: [`There are hats in the window now. {B} told you so {self}, twice.`] },
  { key: 'burial', ask: 'money', so: (k) => k.age >= 45 && !k.life && !k.rich && k.y <= 1968, title: `A quarter a week`, what: `the man with the book`, tell: [
    `For sixteen years {B} gave a quarter a week to a man with a book, against {his} own funeral. Now the man has died, and it turns out that there was no company. There was him and the book. He had six cars and a choir. Your {kin} needs {sum} to start again with somebody who has an office.`],
    give: [`The new people have a rubber plant, and a paper with a seal on it. They let {him} choose the car. {B} has been in to sit in it.`],
    some: [`It runs to a plain box and one car. {B} tells people so whenever there's company.`],
    no: [`You said that there was no hurry. {B} said that {he} hoped you were right, and went to lie down.`] },
  { key: 'noreason', ask: 'money', so: (k) => k.age >= 17, title: `{B} would rather not say`, what: `whatever it was for`, tell: [
    (k) => !(k.rich && k.mate && k.b.wealth > k.p.wealth) && `{BK} wants {sum}, and would rather not say what for. {He} asked standing up, all in one breath, and then {he} said that it wasn't what you were thinking. You hadn't thought anything yet.`,
    (k) => k.rich && k.mate && k.b.wealth > k.p.wealth && `{BK} could buy and sell you, and would like {sum}. {He} can't take it out of {his} own without {hismate} asking what it's for. You asked what it was for. "You see?" {he} said.`],
    give: [`You gave it and didn't ask. {B} got as far as the street and came all the way up again. {He} had forgotten {his} gloves.`],
    some: [`{B} said that {he}'d tell you half of it, then. It's for a friend.`],
    no: [`You said that you'd want to know. {B} talked about the weather for a quarter of an hour, and has been very nice to you ever since.`] },

  { key: 'passedover', ask: 'word', so: (k) => k.same && (k.b.rank === 'associate' || k.b.rank === 'soldier') && (k.lead || k.capo), title: `{B} says that it's no trouble`, what: `being passed over`, tell: [
    (k) => !k.lead && `{BK} has been passed over again. {He} says that it's no trouble, about once an hour. One sentence from you over a coffee would do it, {he} thinks, in {capo}'s ear. {He} has written the sentence out.`,
    (k) => !k.lead && `Somebody was picked for something on Monday, and it wasn't {B}. Your {kin} has taken it very well. {He} has told you how well, and {he} has told the man at the coffee urn. {He} wonders if you'd say {his} name in front of {capo}, to see if {capohe} knows it.`,
    (k) => k.lead && `{BK} has been passed over again, and you're the one who passed {him} over. {He} didn't say so. {He} said "they". {He}'d be glad if you had a word with them.`],
    give: [(k) => !k.lead && `You said it in a sentence, and by Friday {capo} had asked {B} to sit down. In a chair. {B} has told everybody about the chair.`,
      (k) => !k.lead && `You said the name twice, as if by accident. {capo} has begun to use it. {B} answers before {he}'s been asked anything.`,
      (k) => k.lead && `You had a word with them, which didn't take long. {B} has been given something to look after. {He} locks it up at night and sleeps with the key.`],
    some: [(k) => !k.lead && `You told {capo} that {B} was all right. {B} has heard about the "all right".`, (k) => k.lead && `You said that you'd see what could be done. {B} asked who you'd have to see.`],
    no: [`{B} said that {he} was used to it, and asked to be remembered to whoever it was that had been picked.`] },
  { key: 'start', ask: 'word', so: (k) => !k.life && !k.b.legit && k.mine && !k.small && k.age <= 22 && !k.elder && (!k.f || k.y >= 1975), title: `{B} wants to be useful`, what: `a start at the club`, tell: [
    `Nobody ever gives you a bill for your coffee, and {B} has noticed. Your {kin} is {age}, and thinks that it comes with the coffee. {He} wants a word put in at the club. {He}'d start on Monday. {He} has told {his} friends that {he} starts on Monday.`],
    give: [`{B} sweeps the club now and takes the empties back. {He} says "we" when {he} talks about it.`],
    some: [`They shook {his} hand and said that they'd bear {him} in mind. {B} hasn't washed it.`],
    no: [`You told {him} to learn a trade. {B} said that {he} was trying to.`] },
  { key: 'shape', ask: 'word', so: (k) => k.b.role === 'dockworker' && !k.life && k.y <= 1960, title: `Fourteen mornings`, what: `the hiring boss`, tell: [
    `Every morning at seven the hiring boss on the pier picks his men out of a half circle. For fourteen mornings he has picked the man on {B}'s left and the man on {his} right. Your {kin} came to ask if you could say something to somebody. {He} also wanted to know if you thought that it was {his} coat.`],
    give: [`They call {him} first now, by name, and say good morning. The others are very polite to {him}. {B} says that it has spoiled {his} lunch.`],
    some: [`You got {him} onto the next pier along, where {he} gets picked on Tuesdays.`],
    no: [`You said that you had no friends on the piers. {B} asked again about the coat.`] },
  { key: 'tenth', ask: 'word', so: (k) => !k.f && k.age <= 24 && !k.elder && !k.life, title: `The tenth man of nine`, what: `the team`, tell: [
    `There are nine on the team, and {B} is the tenth. {He} minds the coats. The man who picks them has a hardware shop and has heard of you. Your {kin} only wants the one game. {He} has chosen which.`],
    give: [`{B} had {his} game. {He} dropped two and caught one. The one is on a shelf now with the date on it.`],
    some: [`They let {him} run out to the middle with the water. {B} took {his} time over it.`],
    no: [`{B} minded the coats. One of them was yours.`] },
  { key: 'trombone', ask: 'word', so: (k) => k.age >= 20, title: `The man upstairs`, what: `the trombone`, tell: [
    `The man over {B} has taken up the trombone. He knows the first line of one tune, and plays it until ten. Your {kin} has knocked, and written, and sent up a cake. "Would you speak to him?" {he} asked you. {He} said twice that nobody need be hurt.`],
    give: [(k) => `He practises under the railway bridge now. ${k.mine && !k.small ? `At the club they make the noise when you come in.` : `People on the block make the noise when you go by.`}`],
    some: [`You sent him up some cotton for the end of it. He was touched, and has started on the second line.`],
    no: [`You said that a man was entitled to a trombone. {B} said that you could come and be entitled to it together, then, between eight and ten, and that {he}'d put out a chair.`] },
  { key: 'saint', ask: 'word', so: (k) => !k.f && k.age >= 25 && SAINT.has(k.b.heritage) && !has(k.b, 'godless') && k.m >= 3 && k.m <= 7, title: `The front right corner`, what: `the saint`, tell: [
    `When the saint goes round in the summer {B} gets the back left, behind the hem, where nobody can see who's carrying. {K} would like the front right. Men have died waiting for the front right. {He} thinks that the committee might listen to you.`],
    give: [`{B} had the front right for all twenty blocks. {He} couldn't lift {his} arm for a week afterwards, and told people why.`],
    some: [`They gave {him} the middle. Nobody can see {him} there either, but {he} says that you hear the band.`],
    no: [`The saint went by with {B} at the back left. {He} kept in step, and looked at you the whole way past.`] },
  { key: 'flowers', ask: 'word', so: (k) => k.f && k.age >= 30 && k.mass && !has(k.b, 'godless'), title: `The side chapel`, what: `the altar flowers`, tell: [
    `For nine years {B} has done the flowers for the side chapel, and for nine years another woman has had the altar. {K} has never said a word about it to anybody, except tonight. {He} thinks that the priest might listen to you.`],
    give: [`{B} did the altar in white lilies. The other woman sneezed all the way through the sermon, on purpose, {he} says.`],
    some: [`They take it month about now. The other woman leaves her old stems in the water for {him}.`],
    no: [`{B} did the side chapel in thistles that Sunday.`] },
  { key: 'mouse', ask: 'word', so: (k) => !k.life && (k.b.role === 'shopkeeper' || k.b.role === 'baker'), title: `The same mouse`, what: `the mouse`, tell: [
    `A man from the health department has been to {B}'s {shop} three times this month, and each time he has found a mouse. It's the same mouse, {k} says, and it was dead the first time. {He} thinks that the man brings it with him.`],
    give: [`The man looked under everything, opened his own bag and looked in that, and signed. The mouse hasn't been back.`],
    some: [`You got him to name one price and stick to it. The certificate hangs where he used to find the mouse.`],
    no: [`You told {him} to get a cat. {B} has a cat. It won't touch the mouse.`] },
  { key: 'admirer', ask: 'word', so: (k) => k.f && k.age <= 35 && !k.mate && !k.life && !HOME.has(k.b.role), title: `A man with flowers`, what: `the man with the flowers`, tell: [
    `There's a man outside {B}'s work every evening with flowers, and he walks behind {him} as far as the corner. He has never said a word. Your {kin} wants him spoken to. "Spoken to," {he} said again, and looked at you until you nodded.`],
    give: [`He turned out to be about eighteen, and the flowers were most of his wages. You spoke to him. He asked if you'd give {him} that evening's bunch, and {B} put it in a jug.`],
    some: [`You had somebody stand there as well. The flowers come by post now, without a card.`],
    no: [`{B} said that it didn't matter. {He} goes out by the back now, through the coal yard.`] },
  { key: 'examiner', ask: 'word', so: (k) => k.age >= 17 && k.y >= 1930, title: `Before Thursday`, what: `the driving test`, tell: [
    `{BK} has failed the driving test twice. The first time {he} hit the examiner's own car. The second time {he} put the man out at a corner and finished the test by {self}. {He} wonders if somebody couldn't say something to somebody before Thursday.`],
    give: [`The examiner signed it from the pavement, through the window. {B} drove you home. You walked the last part.`],
    some: [`They gave {him} another examiner. This one got out of his own accord, at the second corner, and {B} says that it isn't the same as failing.`],
    no: [`You told {him} to practise. {B} practises every evening at six, and people on the block have taken to bringing their children in at ten to.`] },
  { key: 'flat', ask: 'word', so: (k) => k.age >= 25 && !k.life && !k.rich, title: `The second floor front`, what: `the second floor front`, tell: [
    `The second floor front is coming empty on the avenue. It has a window on the street and a bath with feet, and {B} is fourth on the agent's list. The list goes by who knows the agent, {k} says. {He} doesn't know the agent. {He} thought that you might.`],
    give: [`The agent reads his list from the bottom for some people. {B} has a chair in the window now, and knows what time everybody on the avenue goes to work, and who doesn't.`],
    some: [`It got {him} the third floor back. There's a tree. {B} brings up the tree whenever you come.`],
    no: [`A couple with a piano got it. {B} went by, just to see, and says that they've hung the curtains inside out.`] },

  { key: 'thursday', ask: 'cover', so: (k) => k.age >= 20 && !k.elder && (!has(k.b, 'familyman') || has(k.b, 'philanderer')), title: `Thursday night`, what: `that Thursday`, yes: `Say {he} was with you`, tell: [
    (k) => `{BK} was somewhere {he} had no business being on Thursday night, and ${k.f ? `a wife is going from door to door with a cast-iron pan` : `a husband is going from door to door with a tyre iron under his coat`}. {He}'d like you to say that {he} was with you. {He} has brought two torn tickets for the pictures, to go with it.`,
    (k) => `Whatever anybody asks you, {B} was with you on Thursday until two. Your {kin} told you so before {he} had sat down. ${k.f ? `It's a wife who is asking, and she has her mother with her.` : `It's a husband who is asking. He's a very big man, and so far he has asked very quietly.`}`],
    give: [(k) => `"Gin, till two," you said, "and {he} lost." ${k.f ? `The wife said that she was sorry to hear it, and put the pan under her other arm.` : `The husband looked at you for some time, tapped his coat once, and went away.`} {B} studied the floor.`,
      (k) => `You both said gin, until two. Asked who had won, you each said the other. The ${k.f ? 'wife' : 'husband'} thought about that all the way down the stairs, and didn't come back up.`],
    some: [(k) => `You said that you couldn't swear to what time it had been. The ${k.f ? 'wife' : 'husband'} wrote that down.`],
    no: [(k) => `You said that you'd been by yourself on Thursday, and that you'd say so. ${k.f ? `{B} has cut {his} hair.` : `{B} is growing a moustache.`}`] },
  { key: 'library', ask: 'cover', so: (k) => k.age >= 22 && k.age <= 60 && k.mate && !k.life && !HOME.has(k.b.role), title: `{B} goes to the library`, what: `the library`, yes: `Say {he} was with you`, tell: [
    `Three weeks ago {B} was let go, and {hismate} doesn't know. Every morning your {kin} leaves at eight with {his} sandwiches and sits in the public library until five. On Tuesday somebody saw {him} in there, asleep on an atlas. {He}'d like to have been with you.`],
    give: [`You said that {he} had been helping you with some figures. {B} found something by the end of the month. {He} had read the encyclopaedia as far as Peru.`],
    some: [`You said that you wouldn't lie to {mate}, and that you wouldn't bring it up. {mate} brought it up. You went to look at something in the street.`],
    no: [`{B} told {mate} that night. {matehe} had known since the second day, when there had been no sandwiches in the bag, and {B} had come home and said how good they were.`] },
  { key: 'cigars', ask: 'cover', so: (k) => !k.f && k.age >= 45 && k.mate, title: `Six in the geranium`, what: `the cigars`, yes: `Say that they're yours`, tell: [
    `The doctor has told {B} no more cigars, and {hismate} has found six of them in the geranium. {K} has said that they're yours. {mate} would like a word with you about it on Sunday, after the soup.`],
    give: [`You said that they were yours and that you were ashamed. {mate} had you smoke one there and then, so as not to waste it. {B} opened the window and stood very close to you.`],
    some: [`You said that you couldn't be sure whose they were. {mate} is keeping them for whoever remembers.`],
    no: [`You said that they weren't yours. Everybody had known about the geranium except the doctor.`] },
  { key: 'sugar', ask: 'cover', so: (k) => k.f && k.age >= 45, title: `The low notes`, what: `the sugar`, yes: `Say that it's yours`, tell: [
    (k) => `The doctor has told {B} to give up sugar, and {he} has, all but a pound of it in the piano. ${k.mate ? `{hismate} has noticed` : `People have noticed`} that the low notes don't work. If anybody asks, it's yours. Nobody would ask you twice, {k} says.`],
    give: [`You said that it was yours. {B} has put four spoons of it in your tea ever since, in front of people, and watched you drink it.`],
    some: [`You took half of it home with you. {He} comes by for it, a spoon at a time.`],
    no: [`You said that you couldn't have it on your conscience. {B} said that {he} hadn't known there was room.`] },
  { key: 'dentist', ask: 'cover', so: (k) => k.f && k.age >= 38 && k.mine && !k.life, title: `What you do for a living`, what: `your being a dentist`, yes: `Be a dentist for one Sunday`, tell: [
    `Somebody asked {B} what you did for a living, and {k} said that you were a dentist. It was the first thing that came to {him}. The woman who asked has had a toothache since {earlier}, and is coming to dinner on Sunday. {B} has put her on your left.`],
    give: [`You looked in the woman's mouth for some time and said that you never did friends. She tells people that you have wonderful hands.`],
    some: [`You said that you'd given up teeth. {B} has until next Sunday to find you something else, and won't tell you what {he}'s considering.`],
    no: [`You told the woman what you did. {B} passed the potatoes. She doesn't come any more, and the tooth is said to be better.`] },
  { key: 'dish', ask: 'cover', so: (k) => k.sib && k.age <= 30 && k.ma, title: `The blue dish`, what: `the blue dish`, yes: `Say that it was you`, tell: [
    `Your grandmother's blue dish is in your mother's oven, in nine pieces, where {B} has hidden it. Your mother wants the oven at four. Somebody must have been careless with it, your {kin} says, and {he} has already told her that it was you.`],
    give: [`You said that it was you. Your mother said that she had always hated that dish, and kissed you. {B} hasn't got over it.`],
    some: [`You said that it was the cat. There is no cat. Your mother put out a saucer of milk and looked from one of you to the other.`],
    no: [`{B} told her {self}, with the pieces in a towel. She glued it that night. It's on the shelf, and nobody is to breathe on it.`] },
  { key: 'letters', ask: 'cover', so: (k) => !k.mate && k.age >= 30 && k.y <= 2000, title: `Letters from Baltimore`, what: `the letters from Baltimore`, yes: `Take them in, and say insurance`, tell: [
    `Somebody in Baltimore is going to write to {B}, care of you. {K} doesn't want it coming through {his} own letterbox, where people look. If you're asked, it's a man about insurance. {He} looked about nineteen when {he} said Baltimore.`],
    give: [`They came on Thursdays, thick ones, for two months. Then there was a Thursday with nothing. You went through the post again in front of {him}, to be sure.`],
    some: [`You said that you'd take them in, and that if you were asked you'd say whose they were. Nobody has asked. {B} finds that the hard part.`],
    no: [`{B} has taken a box at the post office. {He} puts on dark glasses to go to it.`] },
  { key: 'partner', ask: 'cover', so: (k) => !k.mate && k.age >= 19 && k.age <= 35 && !k.life && !k.elder, title: `The firm is in buttons`, what: `the button firm`, yes: `Go along, and be in buttons`, tell: [
    (k) => `{BK} has told ${k.f ? `a young man's mother` : `a girl's father`} that the two of you are in business. The firm is in buttons. ${k.f ? 'She' : 'He'} would like to meet the firm on Sunday at two. All you have to do, {B} says, is know something about buttons.`],
    give: [(k) => `The ${k.f ? 'mother' : 'father'} turned out to have been thirty years in buttons. ${k.f ? `She tells people that she` : `He tells people that he`} never met anybody so sound on horn.`],
    some: [`You sent your regrets and a box of buttons. They've asked {B} twice why the firm's paper has nothing printed at the top.`],
    no: [`{B} told them the truth. {He} was moved to the end of the table and given the neck of the chicken, and {he} thinks that it could have gone worse.`] },
  { key: 'horse', ask: 'cover', so: (k) => k.mate && k.age >= 21, title: `What you owe {B}`, what: `the horse`, yes: `Say that you owe {him} money`, tell: [
    `Some housekeeping money went on a horse, and {hismate} has been told that {B} lent it to you. {K} thought that you ought to know before Sunday, as {mate} has a few things to say to you about it. It'd help if you looked sorry, {he} said.`],
    give: [`You were very sorry. {mate} gave you a talk and a jar of peaches. {B} slips you a dollar a week now, so that you can pay it back.`],
    some: [`You said that you never discussed money on a Sunday, and couldn't look {mate} in the eye. That was taken for an answer.`],
    no: [`You said that you'd never had a cent of it. It was very quiet in there while you went down the stairs, and then it wasn't.`] },
  { key: 'novena', ask: 'cover', so: (k) => k.f && k.age >= 30 && k.mass && !has(k.b, 'devout'), title: `Wednesdays`, what: `Wednesdays`, yes: `Say that you walk {him} there`, tell: [
    `On Wednesdays {B} goes to a novena. There is no novena. There's a room over the hardware shop, and cards for nickels, and {k} is seventeen dollars up since {earlier}. If anybody should ask, you walk {him} there and wait.`],
    give: [`You told people that you wait in the porch and can hear the singing. {B} says that {he} prayed for you last week, with a pair of queens.`],
    some: [`You said that where {he} went on Wednesdays was between {B} and St Jude. {He} has had to buy a St Jude.`],
    no: [`You said that you wouldn't lie about a church. {B} said that everybody had to start somewhere.`] },
  { key: 'glasses', ask: 'cover', so: (k) => k.age >= 45, title: `{B} can't see who it is`, what: `the glasses`, yes: `Stand at {his} elbow and say the names`, tell: [
    `{B} said good morning to a mailbox on Sunday and asked after its mother. {K} can't see across a street any more, and hasn't told a soul. {He} won't have glasses. {He} wants you at {his} elbow at the wedding on Saturday, saying the names as they come up.`],
    give: [`You said the names, low, and {B} asked after everybody's children. {He} was the success of the evening. {He} also had a long talk with a coat stand, but you'd gone for a drink.`],
    some: [`You agreed to weddings and not to funerals. On the Tuesday {B} told the undertaker how sorry {he} was for his loss.`],
    no: [`{B} got the glasses. {He} keeps them in {his} {pocket}, and pats them when {he} can't see.`] },
  { key: 'older', ask: 'cover', so: (k) => k.age <= 19 && !k.life, title: `{B} is twenty-one`, what: `the party you never went to`, yes: `Say that you were at the party`, tell: [
    (k) => `{B} has told a man who hires people that {he} is twenty-one, and that you were at the party. Your {kin} is {age}. ${k.f ? `{He} has put {his} hair up for it, and practised a signature.` : `{He} has been growing a moustache for it since {earlier}, and you had to be told where to look.`}`],
    give: [`You told the man about the cake, the accordion, and the uncle who was sick in a hat. {B} says that {he}'s sorry {he} missed it.`],
    some: [`You said that {he} was old for {his} age. They took {him} on at half a grown-up's wage, as it was half a lie.`],
    no: [(k) => `You said {age}. By the evening {B} was {age} again${k.f ? '' : ', and shaved'}.`] },
  { key: 'umbrella', ask: 'money', so: () => true, title: `A tenth of an umbrella`, what: `a tenth of an umbrella`, tell: [
    `There's a man who has an umbrella that opens by itself. {BK} met him on a train. He's selling it in tenths, and a tenth is {sum}, and a tenth of all the umbrellas in the country is a house with a porch. {B} had borrowed it to show you. It went off in the kitchen.`],
    give: [`The man has gone to see about a factory. {B} has the umbrella, to be going on with. It goes off in the night.`],
    some: [`That's a twentieth, and {B} says that a twentieth is half a house. {He} has picked the half with the porch.`],
    no: [`{B} said that you'd be sorry, and took it home under {his} coat. You heard it open on the stairs.`] },
];
/** What everybody is in on, by the year. */
function craze({ y }: Kin): string | undefined {
  return y >= 1924 && y <= 1929 ? 'radio' : y >= 1954 && y <= 1961 ? 'uranium' : y >= 1981 && y <= 1987 ? 'a computer that fits on a desk' : y >= 1996 && y <= 2000 ? 'dog food, by computer' : y >= 2004 && y <= 2008 ? 'flats in Florida that nobody has built yet' : y >= 2013 ? `a coin that isn't a coin` : undefined;
}

// ---------------------------------------------------------------- a confidence

/** What he tells you. Kept, advised well or badly, used, or laughed at. */
interface Secret extends Thing { keep: Say[]; ok: Say[]; bad: Say[]; use: Say[]; shake: Say[] }
const SECRETS: Secret[] = [
  { key: 'debt', so: (k) => k.age >= 17 && k.kin !== 'mother' && !k.rich, title: `What {B} told you by the water`, tell: [
    `{BK} asked you to walk with {him} on Sunday, as far as the water, which {he} never does. {He} has been losing at cards for a year to people who don't wait. {He} named three figures before {he} got to the real one. Then {he} cried, and asked you to look at the boats.`],
    keep: [`You said that it would go no further. {B} let out a breath that smelled of garlic and relief, and asked if you were hungry.`],
    ok: [`You told {him} to pay the biggest one first, and to do it where the others could see. {B} did it on a Saturday, out loud. The rest have been very patient.`],
    bad: [`You told {him} to go and ask them for time. They gave {him} time. They charged {him} for it.`],
    use: [`You told {ear}, who likes to know who's short. {B} was asked about it the next week, very kindly, by a man {he} hadn't told.`],
    shake: [`You told {him} to stop playing, then. {B} said {he}'d like to know what it was like, being somebody who could think of that.`] },
  { key: 'leave', so: (k) => k.life && k.b.rank !== 'boss' && k.age >= 22, title: `Two rooms over a hardware shop`, tell: [
    `{BK} wants out of the life. {He} said it in a corner at a christening, while the others were singing. There's a town upstate with a hardware shop for sale and two rooms over it, and {he} has been reading the catalogue in bed. {He} knows the price of nails.`],
    keep: [`You said that you hadn't heard it. {B} told you about the town all over again, as you hadn't. There's a mill, and some ducks.`],
    ok: [`You told {him} to have a bad back first, for a year or so. {B} started on the way home. People carry things for {him} now, and nobody asks what {he}'s doing in the spring.`],
    bad: [(k) => (k.same && k.lead ? `You told {him} to give it a year and ask you again. {B} took out a pencil and wrote down the date.` : `You told {him} to go to the top and say it straight. They were very kind to {him}, and asked after {his} family, and gave {him} more to do.`)],
    use: [`You told {ear}. Nobody has said a word about it to {B}. Somebody has bought the hardware shop.`],
    shake: [`You told {him} that {he}'d be bored to death up there in a month. {B} thought about it, and said that it sounded all right.`] },
  { key: 'capo', so: (k) => k.life && !!k.capo, title: `{B} does the voice`, tell: [
    (k) => `Half a bottle of rye in, {B} told you what {he} thinks of {capo}, in order, with dates. {K} did the voice. {He} did the walk as well, as far as the stove and back. ${k.lead && k.same ? `It was you who put {capo} there, and {he} got to that too.` : `If it reached {capo}, {he} said, {he}'d be lucky to be let sweep up.`}`],
    keep: [`Somebody came in, and you both said "baseball" at once. He asked who had won.`],
    ok: [`You told {him} to ask {capo} about {capohis} tomatoes. {B} got two hours of it and a bag to take home. The voice hasn't been heard since.`],
    bad: [`You told {him} to be extra polite for a while. {capo} noticed by Tuesday, and wants to know what {he} has done.`],
    use: [(k) => (k.chief && k.chief.id !== k.capo?.id ? `You told {ear}, and it went from there to {capo}, who has asked {B} to do the voice.` : `You told {capo} yourself. {B} has been asked to do the voice.`)],
    shake: [`You told {him} that whoever was over you was like the weather. {B} said that the weather had never had {him} wash its car.`] },
  { key: 'girl', so: (k) => !k.mate && k.age >= 17 && k.age <= 35 && !k.elder, title: `Furniture`, tell: [
    (k) => `Behind the bakery, with sugar on {his} chin, {B} told you that {he}'s in love, and that it's with a policeman's ${k.f ? 'son' : 'daughter'}. Your {kin} has been to dinner there. The father carved in his uniform trousers, and asked what your family did. {B} said furniture.`],
    keep: [`You said that it was safe with you, and that furniture was good. {B} told you all of it again from the beginning, as {he} had nobody else to tell.`],
    ok: [`You told {him} to take the father fishing and leave work out of it. They've been twice. They talk about bait.`],
    bad: [`You told {him} to break it off before it got serious. {B} broke it off on Tuesday and went back on Wednesday for {his} umbrella. It's on again, and now you're the one who said it.`],
    use: [`You told {ear} that there was a policeman's table with a chair free at it. {B} is going to be asked to ask something, over the soup.`],
    shake: [`You told {him} that there were plenty of others, with fathers in other lines of work. {B} said that {he}'d met them.`] },
  { key: 'lump', so: (k) => k.age >= 38, title: `Thursday at ten`, tell: [
    `Going down the stairs in front of you, so that you couldn't say anything with your face, {B} told you that {he} had found a lump the size of an olive. Nobody at home knows. The doctor is on Thursday at ten. {K} only wanted somebody to know where {he} was on Thursday at ten.`],
    keep: [`You were on the corner at ten with a newspaper, by accident. It was fat. {B} said "fat" all the way home, to you, and then to a man selling gloves.`],
    ok: [`You told {him} to have it out and be done. It took a morning. {B} had already given away {his} good shoes, and has had to ask for them back.`],
    bad: [`You told {him} that it'd be nothing, and to give it a month. {B} gave it a month, and lay awake for all of it. It was nothing.`],
    use: [(k) => (k.same ? `You told {ear}, who has to think about these things. By Wednesday somebody had been in to measure {B}'s chair.` : `You told {ear} why you couldn't come on Thursday, and it was very well taken. By Wednesday {B} had had ten visitors and a priest.`)],
    shake: [`You told {him} that everybody had lumps. It was fat, in the end. You heard that from somebody else.`] },
  { key: 'tin', so: (k) => k.mate && k.age >= 25 && !has(k.b, 'spendthrift'), title: `Under the bedroom floor`, tell: [
    `{B} has {hoard} in a flour tin under the bedroom floor, and {hismate} doesn't know. {K} has been putting it by since {since}. {He} couldn't tell you what for. {He} likes to take it out now and then, {he} said, and feel what it weighs.`],
    keep: [`You said that it was no business of yours. Next time you were there you crossed the room without thinking, and a board creaked, and {B} began to sing.`],
    ok: [`You told {him} to move it. {B} moved it that night, and won't tell you where, which {he} says was your own advice.`],
    bad: [`You told {him} to put it in a bank. The bank wrote to {him} at home to say thank you, and sent a calendar.`],
    use: [`You told {ear}. {B} was asked for a loan the same week, for exactly {hoard}.`],
    shake: [(k) => `You said that it was a poor thing, a secret from ${k.f ? 'a husband' : 'a wife'}. {B} said that {he} wouldn't know, {he} only had the one.`] },
  { key: 'saw', so: (k) => !k.life && k.mine, title: `Four in the morning`, tell: [
    `At four in the morning last Tuesday {B} got up for a glass of water, and saw two men carry something across the street to a car. It was long, and it bent in the middle. {He} knew one of them. {K} would like to know if {he} has told you anything.`],
    keep: [`You said that {he} had told you about a carpet. {B} said that it was a carpet, then, and a very ugly one. {He} has slept since.`],
    ok: [`You told {him} that it had been raining and that {he} hadn't had {his} glasses on. A detective did come. {B} said it in that order, and gave him coffee.`],
    bad: [`You told {him} to keep {his} blinds down. They're the only ones on the street that are down all day, and people have begun to ask what {he} saw.`],
    use: [`You told {ear} that there was a witness, and that it was only {B}. One of the two men says good morning to {him} now, by name, every morning.`],
    shake: [`You told {him} to sleep at night like other people. {B} laughed at that for longer than it was worth.`] },
  { key: 'skims', so: (k) => k.same && (k.b.rank === 'associate' || k.b.rank === 'soldier') && (k.lead || k.capo), title: `Five dollars in a sock`, tell: [
    (k) => `Every week for a year {B} has taken five dollars out of ${k.capo ? `{capo}'s` : 'your'} envelope before it went up. It's all in a sock. {He} hasn't spent any of it. {K} has lost weight, and gets up in the night to see if the sock has got any smaller. ${k.lead ? `It's your envelope, in the end. {He} said that {he} knew that.` : ''}`.trim()],
    keep: [`You said that you'd heard nothing about a sock. {B} has put four pounds back on.`],
    ok: [(k) => `You told {him} to put it back the way that it had come out, five at a time. ${k.capo ? `{capo} has never had such a good year.` : `You've never had such a good year.`}`],
    bad: [(k) => (k.capo ? `You told {him} to hand it all back with a story. {capo} liked the story, and asked to see the sock.` : `You told {him} to hand it all back with a story. You've had to listen to the story, in front of people, and look surprised.`)],
    use: [(k) => (k.lead ? `You read the figure out at the table on Thursday, and the week that it had begun. {B} looked at {his} plate.` : `You told {ear}, who had the figure already and had only been waiting to see who would bring it. You were out by five dollars.`)],
    shake: [`You told {him} to stop it, then. {B} said that stopping it was what {he} had come about.`] },
  { key: 'read', so: (k) => k.age >= 45 && dateOf(k.b.born).y < 1915 && NO_SCHOOL.has(k.b.role) && !k.rich && !has(k.b, 'collegeman'), title: `A government stamp`, tell: [
    `{B} can't read. Every evening for thirty years {k} has held a newspaper up in front of {him} and turned the pages. Today there was a letter with a government stamp. {He} laid it by your plate and said that {he} had left {his} glasses somewhere. Then {he} said that {he} hadn't got any glasses.`],
    keep: [`It was a form about drains. You read it out. {B} said that while you were at it {he}'d always wondered what was in the newspaper.`],
    ok: [`You taught {him} on Sundays, out of the racing page. Last week on the avenue {he} stopped in front of a shop and read you the sign. It said FISH.`],
    bad: [`You found {him} an evening class. They gave {him} a chair made for a child of seven. {B} went once.`],
    use: [`You told {ear}. {B} has been handed two things to sign since then, by people who told {him} not to trouble about reading them.`],
    shake: [`You told {him} that {he} ought to be ashamed, at {his} age. {B} said that {he} was, and took the letter home again.`] },
  { key: 'asked', so: (k) => k.mine, title: `A man in a good overcoat`, tell: [
    `A man in a good overcoat stopped {B} outside the bank and asked about you, by your whole name. He had a card. Your {kin} told him nothing. {He} has now told you all the nothing that {he} told him, a piece at a time: {he} didn't say Fridays, and {he} didn't say the garage.`],
    keep: [`You said that {he} had done very well. {B} burned the card in a saucer in front of you, and then {he} washed the saucer twice.`],
    ok: [`You told {him} to be simple next time, and offer the man cake. He has been back twice. The second time was for the cake.`],
    bad: [`You told {him} to say that {he}'d have to ask you. {B} said it. The man thanked {him}, and wrote it down.`],
    use: [`You told {ear}, who thought that somebody ought to keep an eye on {B}. There's a car across from {his} door now, and it doesn't belong to the law.`],
    shake: [`You told {him} to learn to keep {his} mouth shut. {B} thought about it, and said that {he} had.`] },
  { key: 'suitcase', so: (k) => k.mate && k.age >= 28 && k.age <= 65 && k.y <= 1990, title: `Left luggage`, tell: [
    `There's a suitcase of {B}'s at the railway station, in the left luggage. It has been there since {earlier}. {K} pays for it by the week, and keeps the ticket inside {his} glove. {He} isn't going anywhere, {he} said. {He} only wanted one person to know that {he} could.`],
    keep: [`{B} showed you the ticket, both sides of it, and put it back in the glove. {He} has paid for another month.`],
    ok: [`You told {him} to go for four days and to say so at home. {B} took {mate}. It rained on them at the shore, and there's a photograph of it.`],
    bad: [`You told {him} to bring it home. It's in the hall, where everybody falls over it. {mate} has asked what's in it, and been told shirts.`],
    use: [`You told {ear}, who likes to know who might be leaving town. Somebody else pays for the suitcase now, and has the ticket.`],
    shake: [`You told {him} that {he} was too old for it. {B} felt inside the glove for the ticket, and said that {he} expected so.`] },
  { key: 'poems', so: (k) => !k.f && k.age >= 18, title: `What {B} had in {his} pocket`, tell: [
    `{B} writes poems. {K} had nine of them in {his} inside pocket, in pencil, and put them in front of you face down. One is about a horse {he} saw standing in the rain. {He} sat up very straight while you read it, and watched which line you were on.`],
    keep: [(k) => `You said that you'd liked the horse, and that it would go no further. {B} put them back in {his} inside pocket${k.life ? `, behind the other thing that {he} keeps in there` : ''}.`],
    ok: [`You told {him} to send the horse to the evening paper with no name on it. They printed it. {B} bought forty copies, at four different stands.`],
    bad: [`You told {him} that the third one was weak. The third one was about you.`],
    use: [`You did the horse for {ear}, from memory, and it went down very well. They neigh now when {B} comes in.`],
    shake: [`You told {him} not to go showing that to people. {B} said that {he} never had.`] },
  { key: 'undertaker', so: (k) => !k.life && k.age <= 24 && k.mine && !k.elder, title: `Nice people to work for`, tell: [
    `{B} wants to be an undertaker. {He} has been going in on Saturdays to put out the chairs. It's steady, your {kin} says, and it's quiet, and they've shown {him} how to do the hands. {He} would have told the family, but {he} was afraid that they'd take it as a remark about you.`],
    keep: [`You said that you could keep a thing like that to yourself. {B} shook your hand on it. {He} had the handshake already.`],
    ok: [`You told {him} to ask for a week's trial. {B} drives for them on Saturdays now, in black, at nine miles an hour.`],
    bad: [(k) => `You told {him} to break it gently${k.ma ? ' to your mother' : ' to the rest of them'}. {B} did it over dinner, and got as far as the hands.`],
    use: [`You told {ear}, who could see the use of it. Two people have asked {B} for a price, and one of them wanted to know if a box could be made deeper.`],
    shake: [`You told {him} to find something with more life in it. {B} smiled politely. They've taught {him} that as well.`] },
  { key: 'faith', so: (k) => k.mass && k.age >= 25 && !has(k.b, 'devout') && !has(k.b, 'godless'), title: `The times tables`, tell: [
    `On the church steps, on the way out, {B} told you that {he} hasn't believed a word of it since {since}. {K} goes every Sunday, and kneels when the others kneel, and moves {his} lips. It's the times tables, {he} says. {He} usually gets as far as the twelves.`],
    keep: [`You said that you did batting averages. {B} sits next to you now.`],
    ok: [`You told {him} to go for the singing and let the rest of it go by. {B} has joined the choir. You can pick {him} out.`],
    bad: [`You told {him} to say it to the priest. The priest said that he had weeks like that himself. {B} has stopped worrying about {self}, and worries about the priest.`],
    use: [`You told {ear}, who'd had {B} down to stand up for a child at the font. {B} had already bought the cup.`],
    shake: [`You told {him} that {he} should have said so years ago, or not at all. {B} said that it had been going to be not at all.`] },
  { key: 'proposal', so: (k) => k.f && k.age >= 35 && !k.mate && !k.life, title: `Two pounds of pears`, tell: [
    `The grocer has asked {B} to marry him. He came round the counter to do it, and he took his thumb off the scale first. {He} said that {he}'d think about it, and came home with two pounds of pears that {he} hadn't asked for. {K} hasn't told anybody, and keeps looking at the pears.`],
    keep: [`You said that you hadn't heard a thing, and reached for a pear. {B} said that they needed another day.`],
    ok: [`You told {him} to see what he was like out of the apron. He came on Sunday in a tie, and carried the coal up without being asked. {B} is still thinking. {He} has had {his} hair done.`],
    bad: [`You told {him} to keep him waiting. He's a man who weighs things. The thumb is back on the scale, and {B} walks six blocks for {his} butter.`],
    use: [`You told {ear}, who had been wanting a grocer. He has other people's boxes in his back room now, and he has asked {B} if {he} knew.`],
    shake: [`You told {him} that {he} was {age}. {B} said that {he} had been there for all of it.`] },
  { key: 'ship', so: (k) => !k.f && k.age <= 28 && !k.mate && !k.life && !k.elder && k.y <= 1975, title: `The ninth of the month`, tell: [
    `{B} has signed on a ship. {He} has a paper with an anchor on it, and it sails on the ninth for somewhere that {he} can't read, as the man had bad handwriting. Nobody knows but you. Your {kin} has been practising on the roof, standing with {his} feet apart.`],
    keep: [`On the ninth you walked {him} down there with {his} bag, and neither of you had said a word to anybody. The ship had gone on the eighth. {B} was home in time to lay the table.`],
    ok: [`You told {him} to go over and back on the ferry first, on a windy day. {B} was home by six, the colour of soap, and has given {his} boots away.`],
    bad: [`You told {him} to think what it would do to the family. {B} didn't go. {He} knows the times of the tides, and says them at dinner.`],
    use: [`You told {ear}, who had been wanting to know somebody at the docks. {B} didn't sail. {He} has been asked to mind some boxes until the next one.`],
    shake: [`You told {him} that {he} got sick on the merry-go-round. {B} folded the paper up small, and said that {he} had been eight.`] },
  { key: 'feathers', so: (k) => k.f && k.age <= 30 && !k.elder && !k.life && k.y <= 1965, title: `Third from the left`, tell: [
    `There is no evening class. {B} is third from the left at the Orpheum, six nights and a matinee, in feathers. {He} told you because last night there was a man from the parish in the fourth row. Your {kin} says that {he} has never kicked so high in {his} life.`],
    keep: [`You said that you'd never set foot in the Orpheum. {B} gave you a ticket for a seat behind a pillar, so that it'd still be true.`],
    ok: [`You told {him} to go and see the man before he came to see {him}. He turned out to be the more worried of the two.`],
    bad: [`You told {him} to give it up until things had blown over. The girl who's third from the left now has had her name in the paper.`],
    use: [`You told {ear}, who knows the people who own the Orpheum. {B} has been moved to second from the left, and asked to have supper with somebody.`],
    shake: [`You told {him} that it was no life for anybody in your family. {B} asked which of the others {he} ought to have, then. You're still thinking.`] },
  { key: 'soup', so: (k) => k.f && k.age >= 40, title: `The famous soup`, tell: [
    `Every woman on the street has had the recipe for {B}'s soup, and none of them has ever got it to come out right. Tonight {k} sat you down and told you why. It comes out of a tin. It has come out of a tin since {since}. {He} buries the tins.`],
    keep: [`You gave {him} your word. {B} gave you a bowl of it. It's very good soup.`],
    ok: [`You told {him} to hand out new recipes, with a different mistake in every one. The women on the street have stopped asking {him}, and have started on each other.`],
    bad: [`You told {him} to own up, and they'd laugh. {B} owned up to one of them. She didn't laugh. She told {him} about her pies, and now {he} has that to keep as well.`],
    use: [`You told it to {ear} as a funny story. It turned out that somebody there had a friend in tins. A man has been to see {B} about putting {his} face on a label.`],
    shake: [`You said that it was only soup. {B} took your bowl away.`] },
  { key: 'typed', so: (k) => k.b.role === 'clerk' && !k.life && k.y <= 1985, title: `What {B} typed`, tell: [
    `On Monday {B} typed a letter that says the firm is closing, and that two hundred people will be out by the end of the quarter. None of them know. {He} has had lunch with them every day since. {K} told you about it over a cheese sandwich that {he} couldn't finish.`],
    keep: [`You said that it wasn't {his} letter. {B} has gone on having lunch with them. {He} brings cake.`],
    ok: [`You told {him} to leave the carbon where it'd be found. It was found by ten. Half of them had somewhere else to go by the end of the month, and so had {B}.`],
    bad: [`You told {him} to say nothing and look after {self}. {B} has something else now. {He} crosses the street when {he} sees one of them.`],
    use: [`You told {ear}, and somebody bought the building cheap. {B} typed that letter as well.`],
    shake: [`You told {him} that it was only business. {B} said that it was, and read you some of the names.`] },
  { key: 'avenue', so: (k) => k.mate && k.age >= 27, title: `Not on the way home`, tell: [
    `On Monday {B} saw somebody across the avenue whom {he} had nearly married once, having trouble with an umbrella. {He} crossed over, and then {he} crossed back. {K} has walked home that way every evening since, and it isn't on the way. {He} thought that somebody ought to be told, before {he} was seen.`],
    keep: [`You said that it was a nice walk. {B} said that it was, and went on with it until the weather turned.`],
    ok: [`You told {him} to cross over properly and say good evening. {B} did. It turned out to be somebody else altogether.`],
    bad: [`You told {him} to write a letter and not send it. {mate} found it in a drawer, and thinks that it's for {matehim}. {matehe} has been singing about the house.`],
    use: [`You told {ear}, who knew the name, and whom it had married. {B} has been asked to go on walking that way, and to say how things look.`],
    shake: [(k) => `You told {him} that {he} had a ${k.f ? 'husband' : 'wife'} at home. {B} said yes, {he} knew where {matehe} was.`] },
  { key: 'cobbler', so: (k) => k.age >= 24, title: `Four pairs of shoes`, tell: [
    `In {since} somebody broke a shop window, and a boy was sent away for it. It was {B} who broke it. The boy is a man now, and he's back, and he has opened a shoe repair round the corner. He's very friendly. {B} has had four pairs soled there, and has nothing left to take in.`],
    keep: [`You said nothing about it, and took your own shoes in as well. He did them beautifully.`],
    ok: [`You told {him} to go in there and say it. {B} said it. The man said that he had always known, and charged {him} for the window.`],
    bad: [`You told {him} to leave it alone, after all this time. {B} leaves it alone. {He} has bought new shoes, a size too small, and goes home the long way in them.`],
    use: [`You told {ear}, who has a use for a man with a grievance. Somebody told him whose window it was. He doesn't do {B}'s shoes any more.`],
    shake: [`You told {him} that it was only a window. {B} said yes, a window, and two years.`] },
  { key: 'leftear', so: (k) => k.age >= 28, title: `The left side`, tell: [
    `{B} hasn't heard a thing with {his} left ear since {since}. {He} nods. Last week {he} nodded at something on that side, and the man shook {his} hand and went away very pleased. {K} doesn't know what it was. {He} wonders if you could find out what {he} has agreed to.`],
    keep: [`You sit on {his} left at dinner now, and nothing gets past you. It was a third of a boat.`],
    ok: [`You told {him} to shake {his} head for a week instead, and see who complained. Two people did. {B} has got out of one of them.`],
    bad: [`You told {him} to own up to it. Everybody shouts at {him} now, on both sides.`],
    use: [`You told {ear}. People who want something from {B} have begun to sit on the left.`],
    shake: [`You told {him} that it was only an ear. {B} nodded. You were on the left.`] },
  { key: 'light', so: () => true, title: `With the light on`, tell: [
    `{B} sleeps with the light on. {He} has since {since}, and at home it's supposed to be for reading. {K} told you because there's a wedding upstate on Saturday, and {he} has been put in a room with four others.`],
    keep: [`At bedtime, in front of all of them, you said that you couldn't sleep without a light on. {B} called you a baby.`],
    ok: [`You told {him} to say that it was for reading there as well, and to take a book. {B} read the book. {He} has opinions about it.`],
    bad: [`You told {him} to try it for one night without. {B} tried it on the Saturday. Four people and the night porter know about it now.`],
    use: [`You told {ear}, and got a laugh with it, and you've sat nearer that end of the table since. At the wedding somebody put the lights out, to see.`],
    shake: [`You told {him} that there was nothing there in the dark that wasn't there in the light. {B} said that that was what {he} meant.`] },
];

// ---------------------------------------------------------------- a quarrel

/** What it is about. `own`: it comes of something that you did in this story. `go`: what is said when you go over there first. */
interface Cause extends Thing { own?: true; go: Say[] }
const CAUSES: Cause[] = [
  { key: 'loan', own: true, so: (k) => k.t.vars.ask === 'money' && k.t.vars.gave === 'all', title: `Over a cake`, tell: [
    `Somebody at a christening said what a good coat {B} had on. You said that it ought to be, and {k} put down {his} fork. By the end the two of you were shouting across the cake about {what}, and the priest had moved his chair.`],
    go: [`You went over there, and {B} let you in. {He} had nine dollars of it in an envelope, all in ones, and made you count them. By ten o'clock you were arguing about the ball game.`] },
  { key: 'half', own: true, so: (k) => k.t.vars.gave === 'half', title: `Finger and thumb`, tell: [
    `When people ask {B} about {what}, {he} holds up a finger and thumb, so far apart, to show how much of it was you. {He} did it on Sunday behind your back. {K} hadn't thought about the mirror.`],
    go: [`You asked {him} to show you, with the finger and thumb. {B} did, and it was further apart than you'd been told. You both looked at it. {He} laughed first.`] },
  { key: 'refused', own: true, so: (k) => k.t.vars.gave === 'no', title: `If it isn't too much to ask`, tell: [
    `{B} waited until there were nine people at the table, and then {he} asked you to pass the salt, if it wasn't too much to ask. A minute later it was the bread. {K} hasn't forgotten being told no about {what}, and by the coffee nobody else had either.`],
    go: [`{B} said that {he} had forgotten all about it. {He} told you the date, and what you'd been wearing. Then {he} pulled out a chair for you.`] },
  { key: 'polite', own: true, so: (k) => k.t.vars.told === 'shake', title: `{B} shakes your hand`, tell: [
    `Since you gave {B} a piece of your mind, {he} has been very correct with you. {He} shakes hands. {He} asked how your week had been, and listened to all of it, nodding. On Sunday you told your {kin} to stop it, and it took three people to get the two of you out of the hall.`],
    go: [`You told {him} something of your own, and it was a bad one. {B} heard you out, and told you to grow up, and went to put the kettle on.`] },
  { key: 'imitation', own: true, so: (k) => k.t.vars.told === 'bad', title: `The imaginary cigar`, tell: [
    `{B} does an imitation of you giving advice. There's an imaginary cigar in it. {He} has done it at two weddings and a wake, and last week somebody you'd never met asked you for the end of it. You told your {kin} what you thought of that. {He} moved the cigar to the other side.`],
    go: [`You asked to see it. {B} did it for you, badly to begin with. You told {him} that you never held it in that hand. {He} hasn't done it since.`] },
  { key: 'scissors', own: true, so: (k) => k.warm < 0, title: `Nail scissors`, tell: [
    `{BK} has cut you out of the photograph. It was done with nail scissors, and it's a neat job. One of your hands is still in it, on somebody's shoulder. {He} told you that you hadn't fitted the frame. You told {him} some other things that don't fit.`],
    go: [`You brought {him} a photograph of yourself, two inches high. {B} had kept the glue out.`] },
  { key: 'old', so: (k) => k.sib && k.lost?.who === 'father', title: `A plate, put down carefully`, tell: [
    `{BK} said over dinner that your father had been a fool about money. You said that he'd been a fool about {B}. Somebody put a plate down very, very carefully, and after that nobody in the room could think of anything to say but the two of you.`],
    go: [`You took his old hat over there, as you'd both always wanted it. {B} said that you should have it. You said that {he} should. You told stories about him until two, with the hat on a chair of its own.`] },
  { key: 'barber', so: (k) => k.same && ORDER.indexOf(k.p.rank) > ORDER.indexOf(k.b.rank), title: `Easy for some people`, tell: [
    (k) => `It's easy for some people, {B} says. {He} said it to a cousin, who said it to a barber, who said it to you, as a thing that you'd want to know. It's about who got moved up and who didn't. {K} hasn't said a word of it to your face. ${k.p.sex === 'm' ? `The barber waited until he had put the razor down.` : `The barber sent his wife round with it.`}`],
    go: [`You asked {B} what {he} thought about something that had been settled the week before. {He} thought it over, and said what had been settled. {He} has been easier to sit with since.`] },
  { key: 'seat', so: () => true, title: `Table nineteen`, tell: [
    `At the wedding they put {B} at table nineteen, by the kitchen door, with two priests and the man who had brought the ice. You were at table two. Somebody has told your {kin} that you saw the list beforehand. {He} isn't going to say anything about it. {He} has told everybody so.`],
    go: [`You had {him} to dinner at the head of the table, with {his} name on a card. {B} moved the card an inch to the left. {He} took it home with {him}.`] },
  { key: 'thanks', so: () => true, title: `Everybody by name`, tell: [
    `At the end of the dinner you got up and thanked everybody by name, down to the man who had lent the chairs, and you sat down. It was {B} who had carried the chairs. {K} got up, thanked {self}, made a short speech about it and sat down as well. The two of you finished it in the hall.`],
    go: [`You went over there and thanked {him}. {B} asked if you'd do it again, standing up, and fetched {self} a chair to hear it in.`] },
  { key: 'ladder', so: (k) => !k.child || k.age >= 22, title: `The ladder`, tell: [
    `{B} wants {his} ladder back. You've had it since {since}, {he} says. You say that you took it back in {since}. {K} went round the neighbours to find out what they'd seen, and then you went round them. By Sunday the whole street had an opinion about a ladder, and two houses weren't speaking.`],
    go: [`You bought a ladder and carried it over there. {B} met you at the door with the old one. It had been in {his} own cellar. {He} asked if you could use a ladder.`] },
  { key: 'hearts', so: () => true, title: `Hearts were trumps`, tell: [
    `You and {B} were partners at cards on Saturday, and {he} led the wrong suit. You said so. {K} went back over everything that you had led since about eight o'clock. The other two held on to their cards for an hour, and then they laid them face down and went home.`],
    go: [`{B} had the four hands laid out on the table when you came in, the way that they'd been. {He} had worked out that it would have been lost whatever anybody did. You played it again anyway.`] },
  { key: 'egg', so: (k) => k.sib && k.ma, title: `Whose turn it is`, tell: [
    `It's {B}'s turn to have your mother for the New Year. It's also yours. You both have it written down. You and your {kin} settled it at the tops of your voices, on the landing, outside her door. She came out and said that she'd be no trouble to anybody, and would stop at home with an egg.`],
    go: [`It was done at {his} table, with your chairs, and you both carved. Your mother said that she had been looking forward to the egg.`] },
  { key: 'clock', so: (k) => !k.elder && !k.child, title: `Promised to both of you`, tell: [
    `A great-aunt promised you the clock. She promised it to {B} as well. It doesn't go, and it hadn't gone in the old lady's time either. You and your {kin} have now said things to each other about it that would've been a lot to say about a house.`],
    go: [`You took it to be mended, and {B} was in the shop already, with the key. It came to four dollars. You paid two each, and it still doesn't go.`] },
  { key: 'salt', so: (k) => k.wife && (k.elder || k.kin === 'sister'), title: `A brave soup`, tell: [
    `{B} put salt in {wife}'s soup before {he} had tasted it. Then {he} tasted it, and said that it was a brave soup. {wife} has told you that it's one of them or the other. So has your {kin}. They told you at different times of the day, and used the same words.`],
    go: [`You brought {B} a box of salt with a bow on it. {He} looked at it for some time. On Sunday {he} ate two plates of {wife}'s soup, and asked what was in it, and wrote it down.`] },
  { key: 'gate', so: (k) => k.sib && k.age >= 18 && Math.abs(k.age - age(k.w, k.p)) <= 12 && age(k.w, k.p) >= 18, title: `Who left the gate open`, tell: [
    `In {dogdays} somebody left the gate open and the dog got out. {B} said on Sunday that it was you. You said that it was {B}. It took five minutes to get from the dog to your character, and by then the children had been sent out of the room.`],
    go: [`You went to say that it might have been you after all, and met {B} on the corner, coming to say the same. You had a drink to the dog. You couldn't agree what colour it was.`] },
  { key: 'butcher', so: (k) => !k.elder && k.mine, title: `Somebody's {kin}`, tell: [
    `The tailor asked {B} how you'd liked the grey. The man at the bank asked {him} how you were keeping. On Saturday the butcher made {him} wait while he told a story about you, and it was one of {theirs}. {B} came straight from there to tell you what {he} thought of being your {kin}.`],
    go: [`You took {him} back to the butcher's, and introduced yourself as {B}'s {me}. The butcher said that he hadn't known {he} had one.`] },
  { key: 'sitting', so: (k) => k.elder, title: `With your coat on`, tell: [
    `You always sit with your coat on, {B} says. {K} has timed you. Last Sunday it was twelve minutes, and four of those were on the stairs. {He} hears more about you from the butcher, and {he} was glad to know from him that you were well. You took the coat off to answer that, which was noticed.`],
    go: [`You went on a Tuesday, for no reason. {B} took your coat and hung it a long way from the door. You got it back at ten.`] },
  { key: 'step', so: (k) => !k.life && k.mine, title: `Who looks`, tell: [
    `{B} wants to know why your friends always have to wait in the street. People look, {he} says. You asked who looked. {K} went down the block for you, house by house, with the names, and what each of them had said. You said that some of those people owed you money. {He} said that they'd mentioned it.`],
    go: [`You went on foot, by yourself, in daylight, with a cake. {B} came down to the step and kissed you there, where they could all see.`] },
  { key: 'tentofour', so: (k) => k.child && k.age <= 25, title: `Ten to four`, tell: [
    `{BK} came in at ten to four with {his} shoes in {his} hand. What you said woke the house. {He} said that {he} could count on one hand the nights that you'd been home before four, and held up the hand, and there was a shoe in it. When the door went, a picture came off the wall.`],
    go: [`In the morning you found {him} trying to hang the picture. You held the nail. It's crooked, and neither of you will be told.`] },
  { key: 'tuesdays', so: (k) => (k.sib || k.parent) && k.lost && k.lost.days > 200, title: `On a Tuesday`, tell: [
    `You'd told {B} that you went up to the grave on Tuesdays. {He} went up there on a Tuesday. {He} stayed until they shut the gates, and nobody came except a man with a rake. Your {kin} has left some flowers there from you, with your name on them, and has sent you the bill.`],
    go: [`On Tuesday you went up early. {B} had gone up earlier. The man with the rake asked if you were together, and you said that you were.`] },
  { key: 'goat', so: (k) => k.elder || (k.sib && k.b.born < k.p.born), title: `The one about the goat`, tell: [
    `At the christening {B} told the one about you and the goat. You were nine. {He} tells it well. There were two men there who have to take you seriously, and one of them has sent you a bell. You've told your {kin} what you think, and {he} has told you that you'd no sense of humour then either.`],
    go: [`You went and asked {him} not to tell it any more. {B} said that {he} couldn't see what was wrong with it, and told it to you. You'd forgotten how it ended.`] },
];
const ORDER = ['none', 'associate', 'soldier', 'capo', 'consigliere', 'underboss', 'boss'];
/** The same, when you told what he told you. */
const KNOWS: Cause[] = [
  { key: 'doorway', so: () => true, title: `{B} knows`, tell: [
    `{BK} knows. {He} came to where you were sitting on Friday, and stood in the door, and looked at you in front of everybody. {He} said nothing at all, and left. A man with a gun would have been easier to take.`], go: [] },
  { key: 'receipt', so: () => true, title: `A box of your things`, tell: [
    `A boy brought a box to your door this morning. In it is everything that you ever gave {B}: a scarf, a watch that stopped, a card with your handwriting on it. So your {kin} knows. The boy had been told to wait for a receipt.`], go: [] },
  { key: 'fork', so: () => true, title: `The one about {B}`, tell: [
    `"Tell them the one about me," {B} said to you at a wedding, with eight people listening. {He} waited, with {his} fork in the air, and smiled at you until you said that you didn't know one. That was how you learned that your {kin} had heard.`], go: [] },
  { key: 'potatoes', so: () => true, title: `Behind {his} hand`, tell: [
    `All through dinner on Sunday {B} told you things behind {his} hand. {He} likes potatoes. It looks like rain. {His} shoes are brown. After every one of them {k} asked you to keep it to yourself. So {he} knows.`], go: [] },
  { key: 'hush', so: () => true, title: `They stop talking`, tell: [
    `People in the family stop talking when you come in. You found out why from a child. {B} has told them all that you aren't to be told things, as it's too much for you, and that you can't help it. {K} asked in front of them if you'd like to lie down.`], go: [] },
];
/** You went over there. After a betrayal the door may stay shut. */
const FORGIVEN: Say[] = [
  `{B} let you in, and gave you coffee, and waited until you'd said it. "Now tell me one of yours," {he} said. It took you until midnight to find one that was as good.`,
  `{B} had a wardrobe that wanted moving. You moved it by yourself, to three different walls, while {he} thought about it. Then {he} put the kettle on.`,
  `{He} let you stand on the step until it rained. Then {B} said that people were looking, and that you'd better come in, and that it didn't mean anything.`];
const SHUT: Say[] = [
  `You went to {B}'s door. {He} opened it, stood in it, and closed it. You stood on the step for a while looking at the number.`,
  `You went round with a cake. {B} asked who else had been told about the cake, and shut the door.`,
  `You said that you were sorry through the letterbox, as it was the only part of the door that would open. {B} said that {he}'d keep it to {self}.`];
/** You had it out. */
const OUT: Say[] = [
  `You had it out on the pavement in front of the bakery, both of you shouting, with your hands going. The baker stopped slicing. When it was over {B} laughed, which neither of you had expected.`,
  `You had it out on the stairs, and it went down four floors, with people opening their doors to see it go by. In the street there was nothing left to say. {B} asked if you'd eaten.`,
  `You shouted at each other by the river, where there's room. After an hour {he} had no voice left. {B} wrote down on an envelope where {he} wanted to eat.`,
  `You told {him} everything since {since}. {He} told you everything since before that. In the middle of it, still shouting, {B} reached over and straightened your collar.`,
  (k) => k.y >= 1935 && `You had it out in a parked car with the windows up, until they had steamed over. {B} wrote a word on {his} side with one finger, backwards, so that the street could read it. Then you both had to get out and look.`];
const WORSE: Say[] = [
  `You had it out, and it went somewhere that neither of you could get back from. {B} left without {his} scarf. It's still on your hook.`,
  `It was going well until you said the one thing that you'd been careful all evening not to say. {B} said goodnight to everybody else in the room, by name.`,
  `You said all of it, and {B} agreed with every word. {He} asked if you had finished, and held the door for you.`,
  `You both shouted. Then {he} stopped, and you went on for a while by yourself. By the time that you noticed, {B} had {his} coat buttoned.`,
  `{B} said that {he} was glad to know what you thought. {He} has written it down, with the date, and read it back to you to be sure that {he} had it right.`];
/** You waited, and somebody came. */
const CAME: Say[] = [
  `{B} came on the third Sunday, with a bottle and no excuse, and a loaf under {his} arm. You sat in the kitchen. You both said that it was a good loaf.`,
  `{B} came to bring back a screwdriver that {he} had borrowed. It wasn't yours. You said that you'd been looking for it.`,
  `{B} had only come in out of the rain, {he} said. It hadn't rained since Tuesday. You took {his} coat and hung it by the stove to dry.`,
  `On Saturday {B} went past your window four times with a cake. The fifth time you opened the door.`,
  (k) => k.y >= 1930 && `The telephone rang at seven every evening for a week, and nobody spoke. On the eighth you said that dinner was at eight, and hung up. {B} brought the wine.`];
const NOBODY: Say[] = [
  `{B} did not come. There's a man who goes round telling each of you what the other one said, and he has had two dinners out of it every Sunday since.`,
  `{B} did not come. There was a card on your birthday, signed with {his} last name as well.`,
  `You had {his} place laid for three Sundays. On the fourth somebody put the bread there.`,
  (k) => k.y >= 1935 && `{B} didn't come, and didn't ring. You went down to the drugstore and rang yourself up, to be sure that it was working.`,
  `You met in the street by accident, and both of you stopped to look in a shop window until the other one had gone. It was a shop for trusses.`];
const LET: Say[] = [
  `{B} sends you {his} regards now, by people who don't know. You send yours back.`,
  `You each know which end of the room is yours at weddings. The waiters go round by the wall.`,
  `You let {B} go. You heard from the postman that {he} has painted {his} door green.`,
  `You held the door for {him} on the way out, and {he} thanked you. The neighbours thought that {he} had been selling something.`,
  (k) => k.ma && `You let {him} go. Your mother has you both to dinner, on different Sundays, and tells each of you what the other one ate.`];

// ---------------------------------------------------------------- a trouble

/** What he needs you for. It costs your name with the law, your standing, or money. */
interface Trouble extends Thing { price: 'law' | 'boss' | 'money'; yes?: string; stand: Say[]; help: Say[]; leave: Say[] }
const TROUBLES: Trouble[] = [
  { key: 'cell', price: 'law', so: (k) => !(k.f && k.elder), title: `{B} has one call`, tell: [
    `They gave {B} one call from the precinct, and {he} used it on you instead of on a lawyer. It was a stupid thing. There's a drunk on the bench who keeps telling {him} that it'll be all right. Whoever comes for your {kin} has to sign a book under a bad light, with a policeman reading it upside down.`],
    yes: `Go down there and sign`,
    stand: [`You sat four hours in the room with the bad light, and signed the book. {B} walked at ten. {He} said nothing on the steps. {He} put a hand on your arm and left it there.`],
    help: [`You sent a lawyer, a good one, and he had {him} out by morning. {B} asked him if you were outside. He said that he'd been engaged by letter.`],
    leave: [`You said that you couldn't come. {B} said all right, and hung up softly. The drunk moved along the bench to make room.`] },
  { key: 'handbag', price: 'law', so: (k) => k.f && k.age >= 40, title: `{B} and the policeman`, tell: [
    `{B} has hit a policeman with {his} handbag. There was a tin of peaches in it. He had been moving a man along who sells chestnuts, and {k} has bought chestnuts from that man for years. They've written it down as an assault. {He} read it through at the counter, and corrected the spelling.`],
    yes: `Go down there and sign for {him}`,
    stand: [`You put your name next to {theirs} in the book. {B} took your arm on the steps, and told you to walk on the outside.`],
    help: [`You sent a lawyer with a clean collar. {B} liked him. {He} asked him if he ever saw you, and whether you were eating.`],
    leave: [`{B} paid it off by {self}, at so much a week, on Fridays, to the same policeman. {He} has told him that {he} has a {me}, who is very busy.`] },
  { key: 'wake', price: 'law', so: (k) => !k.f && k.age <= 48, title: `At a wake`, tell: [
    `Somebody spoke well of the dead man at a wake. {B} had known the dead man. The broken nose belongs to a man with two brothers in the police, and they've got your {kin} in a room now, with a brother on each side. Nobody there saw anything, and all of them would sooner not say so in person.`],
    yes: `Go in, and say that you were there`,
    stand: [`You went in and said that you'd been next to {him} all evening, and that the man had walked into the lid. You put your name to it in two places. {B} didn't laugh until you were round the corner.`],
    help: [`You sent the money round with a wreath, as it was a wake. They let {B} out by the back. The card had your name on it, and nothing else.`],
    leave: [`Nobody came. They kept {B} in there until the brothers went off duty. {He} has a nose to match now.`] },
  { key: 'leftshoes', price: 'law', so: (k) => !k.life && k.age >= 18 && k.age <= 60 && k.kin !== 'mother', title: `Two hundred left shoes`, tell: [
    `{B} said that {he}'d look after some boxes for a man. The police have opened the boxes, and there are two hundred shoes in them, all for the left foot. There's nobody else to arrest. Your {kin} needs somebody to go in front of a judge and swear that {he}'s only stupid.`],
    yes: `Swear to it`,
    stand: [`You swore to it. The judge asked for examples, and you were able to give him about an hour. {B} sat there and nodded. {He} was home for supper.`],
    help: [`You sent somebody from an office to say it, and he said it very well. {B} was let off with a fine. {He} asked him if those had been your words.`],
    leave: [`{B} had to swear to it {self}. {He} did it so well that they believe it at work now.`] },
  { key: 'table', price: 'boss', so: (k) => k.same && !k.lead && k.chief && k.b.rank !== 'boss', title: `A chair in the middle of the room`, tell: [
    (k) => `There's a table on Thursday, and it's about {B}. ${k.t.vars.secret === 'skims' ? `It's the sock. ` : ''}Something was said, and it got to {chief}, and now your {kin} has a chair in the middle of the room. {He} has asked if you'd come and say what you know of {him}. You'd be saying it to their faces, and you'd have to go on eating with them.`],
    stand: [`You stood up and said what you knew of {B}, which was all good and mostly true. {chief} asked if you had finished. You said that you had. {B} got {his} hat back, and the rest of {self}.`],
    help: [`You got a word to {chief} beforehand, by way of a man {chiefhe} eats with. The table was a short one. Nobody said whose word it had been. {B} looked round the room for you.`],
    leave: [`{B} went in by {self}, and came out with less than {he}'d had. One of them said to you afterwards that he hadn't known you were related.`] },
  { key: 'tooth', price: 'boss', so: (k) => k.same && k.lead, title: `It's entirely up to you`, tell: [
    `{B} has hit one of your own men in front of the others, and the man has come to you about it with the tooth in a handkerchief. It's entirely up to you, {k} says. {He} says it the way {he} says it about dinner. Whatever you do will be talked about by people who have all their teeth.`],
    stand: [`You said that {B} was your {kin}, and that it ended there. The man put the tooth back in his pocket. They've all been very correct with you since.`],
    help: [`You paid for a gold one, and sent {B} to the country for a week. The man smiles a good deal more than he used to.`],
    leave: [`You said that {he} had it coming like anybody else. It was done on the Tuesday, very fairly. {B} stood up straight for it, and looked at you.`] },
  { key: 'window', price: 'boss', so: (k) => !k.life && k.mine && !k.lead && k.chief && k.age >= 18, title: `A ground floor window`, tell: [
    `A man called on {B} to collect, and {k} put him out of the window. It was the ground floor, but there was a pane in it. {chief} has asked in front of people if that's family of yours. {chiefhe} hasn't said anything else about it, and is still waiting.`],
    stand: [`You said that it was, and that the man should have used the door. {chief} laughed. The others waited to see if it was finished, and then they laughed. {B} doesn't pay anything now, and thinks that it was the window that did it.`],
    help: [`You paid for the glass, and for the man's coat. {B} has been told to say good morning to him. {He} does it through the new pane.`],
    leave: [`You said that you hardly saw {him}. Two of them went round on Friday. {B} pays now, every week, and asks the man how you are.`] },
  { key: 'boiler', price: 'boss', so: () => true, title: `The boiler money`, tell: [
    (k) => `The money for the new boiler has gone from the ${HOUSE[k.b.heritage] ?? 'church'}, box and all, and it was {B} who had the key. Nobody has said anything. They've moved along the bench. {K} is going again this week, and wants to know if you'd come and sit next to {him}.`],
    yes: `Go and sit next to {him}`,
    stand: [`You sat next to {him}, in the middle, and looked at people until they said good morning. The box turned up in the end, behind the old boiler.`],
    help: [`You sent the price of a boiler, with no name on it. Everybody knew whose it was. They took it as settling the matter, and {B} has had to hear that it was very decent of {him} to give it back.`],
    leave: [`You said that it'd blow over. {B} had the bench to {self} for nine weeks. Then they found the box behind the old boiler, and everybody moved back.`] },
  { key: 'water', price: 'money', so: (k) => !k.rich, title: `{B} is in the water`, tell: [
    (k) => `{BK} owes {need} to men who don't take excuses, and {he} has run out of people to ask. ${k.t.vars.secret === 'debt' ? `It's the cards again. ` : ''}{He} didn't come to you {self}. ${k.ma ? `{He} sent word through your mother, which was low, and which worked.` : `{He} sent a boy with a note and had him wait for the answer, which was low, and which worked.`}`],
    stand: [(k) => (k.p.wealth < 5 * k.need ? `You found the money. It took two weeks, three people and a pawned watch. {B} will pay it back or {he} won't.` : `You had it in a hatbox before supper. {B} carried the hatbox down the stairs with both arms round it, looking at {his} feet.`)],
    help: [`You got them to take it in pieces, and you paid the first piece. {B} has the rest of the pieces marked on a calendar in red.`],
    leave: [(k) => (k.ma ? `You said no, and your mother had to take it to {him}. {B} sold everything that had a drawer in it. She helped {him} to carry it down.` : `You sent the boy back with a no. {B} gave him {coin}, and went to see them {self}. {He} does up {his} buttons with the other hand now.`)] },
  { key: 'fire', price: 'money', so: (k) => k.age >= 24 && !k.rich && (k.mate || k.age >= 40), title: `The policy ran out on Friday`, tell: [
    `There was a fire at {B}'s on Saturday. The policy had run out on the Friday. When you got there {k} was in the road in {his} nightclothes, sweeping, with a broom that had burned down to a foot long. It'd take {need} to begin again, {he} said, if anybody were to ask. Nobody had asked yet.`],
    stand: [`It bought beds, a stove, and paper for four walls. {B} keeps the burnt broom inside the front door, and won't have it moved.`],
    help: [`You sent blankets, and a man to see to the roof. {B} wrote to thank you, a proper letter, the sort that people write to a charity.`],
    leave: [`You said that it was a bad time. {B} said yes, it was, wasn't it, and went on sweeping.`] },
  { key: 'jointly', price: 'money', so: (k) => k.age >= 21 && !k.rich, title: `{B} signed for a friend`, tell: [
    `{B} signed a paper for a friend. The friend has a new suit, and is in Chicago in it, and the bank has {B}. {K} brought the paper for you to read, in case there was something in it that {he} had missed. It's {need}. {He} had missed the word "jointly".`],
    stand: [`You paid the bank. After a while there was a postcard from Chicago, to say that the weather was good, and what did {B} think about a restaurant.`],
    help: [`You got the bank to wait, and paid what was owing up to Friday. {B} pays them by the month. {He} reads both sides of everything now, and holds it up to the light.`],
    leave: [`You said that {he} should have read it. {B} said yes. The bank took the furniture and left the paper, as that was {theirs}.`] },
  { key: 'hospital', price: 'money', so: (k) => k.age >= 35 && !k.rich, title: `Monday, if somebody pays on Friday`, tell: [
    `They'll take {B} in on Monday if somebody pays on Friday, and it's {need}. {K} told you about it the way {he}'d tell you about a coat that {he} wasn't going to buy. {He} had asked what it would cost to do nothing. It was a good deal less, {he} said.`],
    stand: [`You paid on Friday. {B} has it in a jar, and brings it to dinner if nobody stops {him}.`],
    help: [`It ran to a bed in the county ward and a basket of fruit. {B} shared out the fruit, forty beds, and told every one of them who had sent it.`],
    leave: [`A student did it in the end, in the county ward, with the others watching. {B} says that they clapped. It has left {him} with a walk.`] },
];
const HOUSE: Partial<Record<Person['heritage'], string>> = { jewish: 'synagogue', chinese: 'temple' };

// ---------------------------------------------------------------- what he does when it counts

/** `own`: it comes of what happened between you. */
interface Last extends Thing { own?: true }
const did = (k: Kin, key: 'secret' | 'trouble', what: string, slot: 'told' | 'stood', ...how: string[]) => k.t.vars[key] === what && how.includes(String(k.t.vars[slot]));
/** Somebody means to kill you, and he comes to say so. */
const WARNS: Last[] = [
  { key: 'sitdown', own: true, so: (k) => did(k, 'trouble', 'cell', 'stood', 'stand'), title: `Four hours in that room`, tell: [
    `"You sat four hours in that room for me," {B} said. "Now sit down." Then {he} told you who it was, and where, and on what day, and how much the man was being paid. {He} had written it out as well, in case {he} was stopped, and eaten the first copy.`] },
  { key: 'boats', own: true, so: (k) => did(k, 'secret', 'debt', 'told', 'keep', 'ok'), title: `As far as the water`, tell: [
    `{B} asked you to walk with {him} as far as the water again. This time {he} told you to look at the boats. Somebody has been paid to see to you, and {k} knew who, and how much, and what day. {He} still sees some of those men.`] },
  { key: 'six', so: () => true, title: `Six in the morning`, tell: [
    (k) => `{B} was at your door at six in the morning ${k.f || k.y >= 1965 ? `in {his} slippers` : `with no hat on`}, which frightened you before {he} had said a word. {He} gave you a name, a place and a day. {K} had it from somebody who talks when he drinks, and had been buying him drinks since nine o'clock the night before.`] },
  { key: 'breadknife', so: () => true, title: `A bread knife`, tell: [
    `You found {B} asleep in a chair against the inside of your front door, with a bread knife in {his} lap. There's a man who means you harm, and your {kin} had the name, and hadn't wanted to wake you. {He} had locked the windows {self}.`] },
  { key: 'secondwash', so: (k) => k.f, title: `{B} asked for a second wash`, tell: [
    `{B} heard it through the wall at the hairdresser's, and asked for a second wash so as to hear the rest: a man's name, a corner, and the time that you go out for your paper. {K} came straight round with {his} hair wet.`] },
  { key: 'lunch', so: () => true, title: `Somebody has been asking`, tell: [
    `Somebody has been asking what time you go out in the morning. {B} noticed, and followed the man who was asking for three days, with {his} lunch in a bag. {He} had his name for you, and his street, and who sends him. {He} had written down what he ate, as well.`] },
];
const SAVED: Say[] = [
  `The man who was coming didn't come, and nobody will say why. {B} was at your table by noon, eating, and has hardly been away from it since.`,
  `You moved first, and that was the end of it. {B} doesn't want it mentioned. {He} mentions it.`,
  `By Friday it was known that you knew, and it went no further. {B} goes through doors in front of you now. You've spoken to {him} about it.`];
/** Nobody means to kill you, and he comes all the same. */
const COMES: Last[] = [
  { key: 'countit', own: true, so: (k) => did(k, 'trouble', 'water', 'stood', 'stand'), title: `"Count it"`, tell: [
    `{B} put it all on your table tonight, what you'd found for {him} when {he} was in the water. "Count it," {he} said. You said that you didn't need to. "Count it," {he} said. It was four dollars over. Then {k} sat down in the chair next to yours, and took {his} coat off.`] },
  { key: 'lastdeck', own: true, so: (k) => did(k, 'secret', 'debt', 'told', 'keep', 'ok'), title: `The last deck`, tell: [
    `{B} hasn't touched a card since the day that you looked at the boats. {He} came to tell you so. {He} put the last deck down in front of you with a rubber band round it, for you to mind, and asked what wanted doing.`] },
  { key: 'liftit', own: true, so: (k) => did(k, 'secret', 'tin', 'told', 'keep', 'ok'), title: `The flour tin`, tell: [
    `You had a bad month, and {B} had heard. {He} put a flour tin on your table. {He} didn't want to know what it was about, {he} said, and {he} didn't want it back by any particular day. {He} only wanted you to lift it. {K} stayed to supper, and stayed the week.`] },
  { key: 'frontpage', own: true, so: (k) => did(k, 'secret', 'read', 'told', 'ok'), title: `The front page, out loud`, tell: [
    `{B} read you the whole of the front page this morning, out loud, with a finger under it. It took until lunch. Then {k} asked who opens your letters for you, as {he} thought that it ought to be somebody in the family.`] },
  { key: 'driver', own: true, so: (k) => did(k, 'secret', 'undertaker', 'told', 'keep', 'ok'), title: `If you ever need anything`, tell: [
    `"If you ever need anything," {B} said, and then {he} heard how it sounded. {He} meant a driver. Your {kin} has a black suit and a sad face, and {he} says that in all that time nobody has ever stopped a hearse.`] },
  { key: 'ownchair', own: true, so: (k) => k.life && did(k, 'secret', 'leave', 'told', 'keep', 'ok'), title: `{B} is staying`, tell: [
    `The hardware shop went to somebody else. {B} told you so without being asked. If {he} was staying, {he} said, then {he} was staying at your end of the table. {K} had brought {his} own chair.`] },
  { key: 'stupid', own: true, so: (k) => did(k, 'trouble', 'leftshoes', 'stood', 'stand'), title: `What you swore to`, tell: [
    `{B} isn't as stupid as you swore {he} was, {he} says, and {he}'d like a chance to prove it. {He} had been outside your door since seven. {He} had swept the step, and there was a pair of boots on it for you, one of each foot. {K} pointed that out.`] },
  { key: 'arm', own: true, so: (k) => did(k, 'trouble', 'handbag', 'stood', 'stand'), title: `The same handbag`, tell: [
    `{B} has taken your arm in the street every day this week. People who had been meaning to have a word with you have said good morning instead. It's the same handbag. {K} has put another tin in it.`] },
  { key: 'goodyears', own: true, so: (k) => did(k, 'trouble', 'hospital', 'stood', 'stand'), title: `{B} has begun on it`, tell: [
    `The doctor has given {B} ten good years, and {he} has worked out that you paid for some of them. {He}'s here to let you have yours. {He} has brought {his} slippers. {K} asked where you keep the big pan, and said that you needn't get up.`] },
  { key: 'sleeves', so: (k) => k.same, title: `A bad week`, tell: [
    (k) => `It was a bad week, and on the Wednesday {B} was next to you with {his} sleeves rolled up. Nobody had sent for {him}. ${k.capo && !k.lead ? `{He} hadn't asked {capo} either.` : `{He} had told the others that you had.`} {K} took the heavy end of everything until Saturday, and didn't bring up the last time.`] },
  { key: 'towels', so: (k) => !k.same, title: `{B} was in your kitchen`, tell: [
    `You had a bad week, and hadn't told anybody. On the Thursday {B} was in your kitchen with {his} coat off, washing up. {K} didn't ask what it was about. {He} asked where you kept the towels.`] },
  { key: 'ninedays', so: (k) => k.elder, title: `Nine days`, tell: [
    `Things were bad, and {B} heard, and came, and stayed nine days. {He} answered your door. People who had come to shout at you were given something to eat. {K} asked every one of them if his mother knew where he was.`] },
  { key: 'twicehissize', so: (k) => !k.elder, title: `A man who came to say sorry`, tell: [
    `{B} had it out with somebody in the street on your account, a man twice {his} size. You didn't hear about it from your {kin}. You heard about it from the man, who had come to say that he was sorry, and who asked if {he} was with you.`] },
];
const KEY: Say[] = [
  `{B} has {his} own key now. {He} had it cut before you offered.`,
  (k) => k.same && k.capo && !k.lead && `{B} comes when you call, and doesn't ask {capo} first. {capo} has been good about it, so far.`,
  `{B} has moved {his} chair round to your side of the table. It makes it hard to carve.`,
  `You didn't ask how long, and {B} didn't say. {He} has brought {his} good shoes.`];
/** He has had enough of you, and somebody asked him. */
const SELLS: Last[] = [
  { key: 'longer', own: true, so: (k) => num(k.t, 'betrayed') === 1, title: `{B} told one of yours`, tell: [
    `{B} has told one of yours. {He} took some time choosing it, and told it to a man who writes things down. "I kept yours longer than you kept mine," {k} said when you asked.`] },
  { key: 'coffee', own: true, so: (k) => k.t.vars.stood === 'leave', title: `A polite man`, tell: [
    `A polite man asked {B} about you, and {k} told him: where you go, and who with, and who pays for it. The man had fetched a chair for {him}, and coffee, and had sat with {him} until it was finished. "It was more than some people did," {he} said.`] },
  { key: 'yes', own: true, so: (k) => k.t.vars.gave === 'no', title: `{B} said yes`, tell: [
    `You said no to {B} once, about {what}. Last week somebody came to your {kin} with some questions about you, and {he} found that {he} could say yes to every one of them.`] },
  { key: 'market', so: (k) => k.elder, title: `He carried {his} bag`, tell: [
    `{B} didn't mean any harm by it, {he} says. The man was so polite. He carried {his} bag all the way from the market, and {k} only told him what a worry you were, and since when, and who with.`] },
  { key: 'figures', so: (k) => k.same && k.chief, title: `With figures`, tell: [
    `{B} didn't come to you about it. {He} went to {chief}, with figures. On Thursday you were asked in front of everybody if the figures were right. Your {kin} sat there and looked at {his} hands. They were right.`] },
  { key: 'faces', so: () => true, title: `Other people's faces`, tell: [
    `{B} said something about you to somebody who writes things down. It was true, and it wasn't necessary. You'll learn the shape of it from other people's faces, over the next week, one at a time. {K} has gone to stay with friends.`] },
];
const SOLD: Say[] = [
  `It cost you standing, and there's a notebook downtown with your street in it. You'll see {B} at the next christening, and you'll both hold a glass.`,
  `You said nothing about it, and people noticed that as well. {B} has sent your key back by post, in a box much too big for it.`,
  `About half of it was true. It's the half that {he} could prove. People have been asking you about the other half.`,
  `Two men that you know crossed the street on Monday so as not to meet you. On Tuesday {B} crossed it the other way, and said good morning.`];
/** Nothing broke, and nothing was built. */
const DRIFTS: Last[] = [
  { key: 'threequestions', so: (k) => !k.elder, title: `The same three questions`, tell: [
    `You and {B} see each other at weddings, and you each ask the same three questions. Last time you both started on the second one at once, and stopped, and neither of you went on. Your {kin} looked well.`] },
  { key: 'plate', so: (k) => k.parent, title: `Sundays`, tell: [
    `You and {B} have got into a way of doing it. You come on Sundays. {He} asks if you're eating, and you say that you are, and {he} gives you a plate to make sure. By the time that it's finished it's time to go.`] },
  { key: 'thirdfuneral', so: (k) => !k.parent, title: `It shouldn't take one of these`, tell: [
    `"It shouldn't take one of these," you said to {B} at a funeral, and {he} said no, it shouldn't. That's the third funeral at which you and your {kin} have said it. You'll both be at the next one.`] },
  { key: 'nineblocks', so: (k) => k.y >= 1948, title: `The first of the month`, tell: [
    `You and {B} are down to the telephone, on the first of the month. {He} tells you what the weather is like where {he} is. Your {kin} lives nine blocks away.`] },
  { key: 'lasttalk', own: true, so: (k) => !!k.t.vars.fav, title: `Nothing else has come up`, tell: [
    `The last time that you and {B} talked, really talked, it was about {what}. Neither of you has brought it up since. {K} hasn't thought of anything else to say, and you haven't either.`] },
  { key: 'samepeople', so: () => true, title: `{B} is very well`, tell: [
    `{B} is very well. You know because people tell you. {He} knows that you're well, from the same people. {K} asked one of them last week what colour your hair was these days.`] },
  { key: 'late', so: () => true, title: `Late for something`, tell: [
    `You passed {B} in the street on Friday, and you both said that you mustn't leave it so long. You were both late for something. You looked back, and {k} was looking in a shop window.`] },
];
const LEFT: Say[] = [
  `You're on good terms, you and {B}. There's nothing that you have to say to each other that couldn't be said at a christening.`,
  `You left it there. {B} has your address, and you have {theirs}.`,
  `There's a card from {B} every New Year. You've begun to think that it's the same card.`,
  `You've been meaning to go round. You have it written down somewhere.`];

// ---------------------------------------------------------------- what you can do on any day

const EVENINGS: Say[] = [
  `You and {B} spent the evening the way that family does. Nothing was settled and nothing was asked, and there was a lot of food. {He} walked you to the corner.`,
  `You and {B} went to the pictures, and disagreed about who had done it. {He} still says that it was the nurse.`,
  (k) => k.m >= 3 && k.m <= 8 && `You took {B} to the ball game. {He} kept the score in pencil, and at the end of it {his} side had won by three more than it had on the board.`,
  `{B} cooked. It had been meant for a stew. You both finished it, out of respect for the animal.`,
  `You and {B} played cards for matches until eleven. {He} owes you two hundred and six matches. You've agreed on terms.`,
  (k) => k.sib && `You and {B} got out the old photographs. {He} says that it's you in the one with the ears. You say that it's {him}.`,
  (k) => k.elder && `{B} told you about the winter of the flood. The water came up to the second landing this time. Last time it was the first.`,
  (k) => k.child && `You and {B} walked the whole length of the avenue and back. {He} told you what was wrong with the world. You bought {him} a sandwich, and {he} left some of it standing.`,
  (k) => (k.m === 11 || k.m <= 1) && `It snowed, and you were stuck at {B}'s until midnight with one chair near the stove. You took turns.`,
  (k) => k.m >= 5 && k.m <= 7 && `It was too hot to be indoors. You and {B} sat out on the step until midnight, with a block of ice in a basin between your feet.`];
const GIFTS: Say[] = [
  `You gave {B} an envelope, and said that it was for the christening. There was no christening.`,
  `You put it in {B}'s coat while {he} was looking for {his} keys. {He} came all the way back to tell you that you'd dropped something.`,
  `You lost it to {B} at cards. It took you most of an hour. {He} is a terrible player.`,
  `You told {B} that you'd found it on the step. It had {his} name on it, in your handwriting.`,
  `{B} said that {he} couldn't possibly. You left it under the sugar bowl. When you'd got to the corner you heard the lid of the sugar bowl.`];

// ---------------------------------------------------------------- the story

/** Everybody close enough: parents, children, brothers and sisters, and the uncles, aunts, cousins, nephews and nieces whom the city follows. */
function family(w: World, p: Person): Person[] {
  const near = [...parents(w, p), ...siblings(w, p), ...p.children.map((id) => w.people[id])], uncles = parents(w, p).flatMap((x) => siblings(w, x));
  const far = [...uncles, ...uncles.flatMap((x) => x.children.map((id) => w.people[id])), ...siblings(w, p).flatMap((x) => x.children.map((id) => w.people[id]))];
  return [...new Set([...near, ...far])].filter((q): q is Person => !!q && q.id !== p.id && q.id !== p.spouse);
}
/** How long ago the last story with this relative ended. */
const since = (w: World, id: number) => Math.min(Infinity, ...threadsOf(w).filter((t) => t.kind === 'bond' && t.b === id && t.done).map((t) => w.day - t.done!));

const bondArc: Arc = {
  kind: 'bond', noun: 'Family', cap: 2,
  name: (c, t) => { const b = per(c.w, t.b); return b ? `You and your ${t.vars.kin ?? 'family'}, ${first(b)}` : 'Family'; },
  line: (c, t) => {
    const k = kinOf(c, t);
    if (!k) return '';
    const x = k.warm, on = t.vars.desk === t.stage;
    const state = x >= 25 ? 'closer than you have been in years' : x >= 8 ? 'on good terms' : x >= -8 ? 'about where you left it' : x >= -25 ? 'cooler than it was, and getting cooler' : 'strained, and everybody at the table can feel it';
    const now: Record<string, string> = {
      favour: `{He} has something to ask.`, confidence: `{He} is sitting on something.`, quarrel: on ? `There was a row, and nobody has apologised.` : `You are both being careful what you say.`,
      pledge: on ? `{He} is in trouble.` : `{He} hasn't been round lately.`, payoff: `Neither of you has asked the other for anything in a good while.`,
    };
    return fill(k, `${first(k.b)}, your {kin}: ${state}. ${now[t.stage] ?? ''}`.trim());
  },
  mine: () => true,
  over: (c, t) => {
    const p = me(c), b = per(c.w, t.b);
    if (!p || p.id !== t.a || !isAlive(p)) return 'passed';
    if (!b || !isAlive(b)) return 'death';
    // a relative who is inside, or overseas, is waited for, and not for ever
    if (!free(c.w, b) && c.w.day - num(t, 'at', t.since) > 540) return 'inside';
    return undefined;
  },
  seed: (c) => {
    const { w, rng } = c;
    const p = me(c);
    if (!p || !isAlive(p) || isJailed(w, p) || !rng.chance(0.2)) return;
    const busy = new Set(live(w, 'bond').map((t) => t.b));
    const cands: { q: Person; kin: string; s: number }[] = [];
    for (const q of family(w, p)) {
      if (!isAlive(q) || busy.has(q.id) || age(w, q) < 16 || q.tier !== 'full' || !free(w, q)) continue;
      const kin = kinLabel(w, p, q), last = since(w, q.id);
      // the same one doesn't start again at once, and after that the others go first for a couple of years
      if (!kin || !KIN.has(kin) || last < 180) continue;
      const s = 1 + Math.max(0, loyalty(w, p.id, q.id)) / 12 + (q.outfitId !== null && q.outfitId === p.outfitId ? 2 : 0) + (kin === 'brother' || kin === 'son' ? 2 : 0);
      cands.push({ q, kin, s: last < 900 ? s * 0.35 : s });
    }
    const pick = rng.weighted(cands, (x) => x.s);
    if (!pick) return;
    openThread(c, 'bond', { a: p.id, b: pick.q.id, outfit: p.outfitId ?? undefined, stage: 'favour', wait: [20, 60], vars: { kin: pick.kin, warm: 0, ask: rng.pick(['money', 'word', 'cover']) } });
  },
  beat: (c, t) => {
    const k = kinOf(c, t);
    if (!k) return undefined;
    const { w } = c, { p, b } = k, desk = t.vars.desk === t.stage;
    // nobody comes to see you from inside, or from over the water
    if (!desk && !free(w, b)) return undefined;
    const opt = (key: string, label: string, hint: string, wt: number, run: (c2: Ctx) => string, extra: Partial<TOpt> = {}): TOpt => ({ key, label: fill(k, label), hint: fill(k, hint), w: wt, ...extra, run });
    const short = (n: number): Partial<TOpt> => (p.wealth < n ? { off: true, req: money(n) } : {});
    const beat = (title: string, text: string, art: string, opts: TOpt[]) => ({ stamp: 'THE FAMILY', art, me: true, title: fill(k, title), text, opts });

    if (t.stage === 'favour') {
      const { it, text } = settle(k, 'fav', FAVOURS, (x) => x.ask, String(t.vars.ask ?? '')), { sum } = k;
      t.vars.ask = it.ask;
      const cash = it.ask === 'money', word = it.ask === 'word';
      const answer = (c2: Ctx, key: 'give' | 'some' | 'no', how: string) => { t.vars.gave = how; done(k, it); go(c2, t, 'confidence', [60, 130]); return end(c2, k, `${it.key}.${key}`, it[key]); };
      return beat(it.title, text, 'door', [
        opt('give', it.yes ?? (cash ? `Pay it, all of it ({sum})` : `Put the word in, and stand behind it`), cash ? `It costs what it costs. {He} won't forget it.` : word ? `It uses up some of your standing. {He} won't forget who said it.` : `It's a lie, and it's yours from now on. {He} won't forget it.`, 2, (c2) => {
          if (cash) p.wealth -= sum; else if (word) p.standing -= 1;
          owes(c2.w, b, p, 'came_through', 14); bump(t, 'warm', 10);
          return answer(c2, 'give', 'all');
        }, cash ? short(sum) : {}),
        opt('some', cash ? `Give {him} part of it ({half})` : `Do a little, and say so`, `Half a favour. It's remembered as a favour, and as a half.`, 1, (c2) => {
          if (cash) p.wealth -= sum / 2;
          owes(c2.w, b, p, 'came_through', 6); bump(t, 'warm', 3);
          return answer(c2, 'some', 'half');
        }, cash ? short(sum / 2) : {}),
        opt('no', `Tell {him} no`, `It costs you nothing today. {He}'ll remember it, and bring it up at a wedding.`, 1, (c2) => { slight(c2.w, b, p, 'turned_him_away', 8); bump(t, 'warm', -10); return answer(c2, 'no', 'no'); }),
      ]);
    }
    if (t.stage === 'confidence') {
      const { it, text } = settle(k, 'secret', SECRETS), cunning = skill(p, 'cunning'), odds = pct(0.5 + (cunning - 8) * 0.04);
      const answer = (c2: Ctx, key: 'keep' | 'ok' | 'bad' | 'use' | 'shake', wait: [number, number] = [60, 120]) => { t.vars.told = key; done(k, it); go(c2, t, 'quarrel', wait); return end(c2, k, `${it.key}.${key}`, it[key]); };
      return beat(it.title, text, 'car', [
        opt('keep', `Keep it, and say so`, `{He}'ll know that {he} can tell you things, and {he} will.`, 3, (c2) => { bond(c2.w, b, p, 'told_him_everything', 14); bond(c2.w, p, b, 'was_trusted', 8); bump(t, 'warm', 10); return answer(c2, 'keep'); }),
        opt('advise', `Tell {him} what you would do`, `Cunning ${cunning}. If it works {he}'ll lean on you. If it doesn't, {he}'ll be polite about it.`, 2, (c2) => {
          if (!dice(c2, odds)) { bump(t, 'warm', 1); return answer(c2, 'bad'); }
          bond(c2.w, b, p, 'took_his_advice', 10); bump(t, 'warm', 8);
          return answer(c2, 'ok');
        }, { facts: { odds, basis: `Cunning ${cunning}`, good: fill(k, '{he} leans on you'), bad: fill(k, '{he} thinks less of your judgement') } }),
        opt('use', `Use it`, `Tell somebody it would help you to tell. It wouldn't help {him}, and {he}'d find out.`, 0.5, (c2) => {
          const boss = bossOf(c2.w, p);
          if (boss && boss.id !== b.id) esteem(c2.w, boss, p, 'brought_him_something', 8);
          p.standing += 1; remember(c2.w, b.id, p.id, { kind: 'betrayal', act: 'told_his_secret', w: 28 }); bump(t, 'warm', -30); t.vars.betrayed = 1;
          return answer(c2, 'use', [30, 70]);
        }),
        opt('shake', k.elder ? `Tell {him} not to be foolish` : `Tell {him} to grow up`, `It might be what {he} needs. It isn't what {he} came for.`, 1, (c2) => { bump(t, 'warm', -5); return answer(c2, 'shake'); }),
      ]);
    }
    if (t.stage === 'quarrel') {
      const betrayed = num(t, 'betrayed') === 1, { it, text } = betrayed ? settle(k, 'cause', KNOWS) : settle(k, 'cause', CAUSES, (x) => (x.own ? 'own' : 'any'));
      const nerve = skill(p, 'nerve'), presence = skill(p, 'presence'), odds = pct(0.5 + (Math.max(nerve, presence) - 8) * 0.04);
      const after = (c2: Ctx, n: number, key: string, xs: readonly Say[]) => { bump(t, 'warm', n); done(k, it); go(c2, t, 'pledge', [60, 120]); return end(c2, k, key, xs); };
      return beat(it.title, text, 'door', [
        opt('go', `Go to {him} first`, betrayed ? `Swallow it, and walk over there. {He} may not open the door.` : `Swallow it, and walk over there. That's all it costs.`, betrayed ? 1 : 3, (c2) => {
          if (betrayed && !dice(c2, 35)) return after(c2, -6, 'shut', SHUT);
          bond(c2.w, b, p, 'made_it_up', 10); bond(c2.w, p, b, 'made_it_up', 8);
          return betrayed ? after(c2, 10, 'forgiven', FORGIVEN) : after(c2, 10, `${it.key}.go`, it.go);
        }),
        opt('wait', `Wait for {him} to come`, `{He} will, if {he}'s the sort. If {he} isn't, it's a long wait, and it gets cooler.`, 1, (c2) => (warm(t) >= 5 && dice(c2, 55) ? after(c2, 6, 'came', CAME) : after(c2, -6, 'nobody', NOBODY))),
        opt('out', `Have it out with {him}`, `Nerve ${nerve}, or presence. Loud, and afterwards you are either closer or not speaking.`, 1, (c2) => {
          if (dice(c2, odds)) { bond(c2.w, p, b, 'cleared_the_air', 8); return after(c2, 6, 'out', OUT); }
          wound(c2.w, b, p, 'said_the_unsayable', 8);
          return after(c2, -12, 'worse', WORSE);
        }, { facts: { odds, basis: `Nerve ${nerve} or presence ${presence}`, good: 'closer afterwards', bad: 'a good deal less' } }),
        opt('let', `Let {him} go`, `Some people are better at a distance of three hundred miles, or across a room.`, 0.5, (c2) => after(c2, -12, 'let', LET)),
      ]);
    }
    if (t.stage === 'pledge') {
      const { it, text } = settle(k, 'trouble', TROUBLES, (x) => x.price), { need } = k, bail = askedOf(w, p, 400), some = askedOf(w, p, 300), { price: cost } = it;
      const answer = (c2: Ctx, key: 'stand' | 'help' | 'leave') => { t.vars.stood = key; done(k, it); go(c2, t, 'payoff', [180, 420]); return end(c2, k, `${it.key}.${key}`, it[key]); };
      return beat(it.title, text, 'bars', [
        opt('stand', cost === 'money' ? `Find all of it (${money(need)})` : it.yes ?? `Stand up for {him}`, cost === 'money' ? `Nothing said about when you'd see it again. {He} won't forget it.` : cost === 'law' ? `${money(bail)}, and your name written down next to {theirs}. {He} won't forget it.` : `It costs you standing. {He} won't forget it.`, 2, (c2) => {
          if (cost === 'law') { addHeat(p, 8); p.wealth -= Math.min(p.wealth, bail); } else if (cost === 'boss') p.standing -= 2; else p.wealth -= Math.min(p.wealth, need);
          owes(c2.w, b, p, 'stood_by_him', 24); bond(c2.w, p, b, 'stood_by_him', 14); bump(t, 'warm', 18); t.vars.sworn = 1;
          return answer(c2, 'stand');
        }, cost === 'money' ? short(need) : {}),
        opt('help', `Help from a distance`, `${money(some)}. A lawyer, an envelope, a word. Not your own neck.`, 2, (c2) => { p.wealth -= Math.min(p.wealth, some); owes(c2.w, b, p, 'helped_him', 8); bump(t, 'warm', 4); return answer(c2, 'help'); }),
        opt('leave', `Leave {him} to it`, `It costs you nothing. {He}'ll remember who didn't come.`, 0.3, (c2) => { remember(c2.w, b.id, p.id, { kind: 'betrayal', act: 'left_him_to_it', w: 22 }); bump(t, 'warm', -22); return answer(c2, 'leave'); }),
      ]);
    }
    // the end of it, and which of the ends it is stays as he read it
    const x = warm(t), way = desk && t.vars.way ? String(t.vars.way) : x >= 18 ? (schemesAgainst(w, p.id).length ? 'warns' : 'comes') : x <= -15 ? 'sells' : 'drifts', own = (z: Last) => (z.own ? 'own' : 'any');
    if (t.vars.way !== way) { t.vars.way = way; delete t.vars.end; }
    if (way === 'warns' || way === 'comes') {
      const { it, text } = settle(k, 'end', way === 'warns' ? WARNS : COMES, own, 'own');
      return beat(it.title, text, 'door', [opt('take', way === 'warns' ? `Thank {him}, and move` : `Take {him} in`, way === 'warns' ? `The plot against you is finished, and {he} stays at your elbow.` : k.same ? `{He} runs with you from now on: somebody you can send.` : `{He}'s at your elbow from now on.`, 1, (c2) => {
        if (way === 'warns') for (const s of schemesAgainst(c2.w, p.id)) { s.done = true; s.exposed = true; }
        const guys = (c2.w.player.guys ??= []);
        if (!guys.includes(b.id)) guys.push(b.id);
        bond(c2.w, p, b, 'saved_his_neck', 18); b.standing += 2; done(k, it);
        close(c2, t, 'sworn', fill(k, `{B} is at your elbow now.`));
        news(c2, t, fill(k, anew(c2, 'bond.news', [`${nm(b)} has been at ${nm(p)}'s elbow ever since, the way a {kin} ought to be and mostly isn't.`, `${nm(b)} has been seen carrying ${nm(p)}'s coat.`, `Anybody who wants a word with ${nm(p)} these days finds ${nm(b)} standing in front of it.`])), 1);
        return end(c2, k, way, way === 'warns' ? SAVED : KEY);
      })]);
    }
    if (way === 'sells') {
      const { it, text } = settle(k, 'end', SELLS, own, 'own');
      return beat(it.title, text, 'telephone', [opt('face', `Take it`, `It costs you standing, and the law has your name again.`, 1, (c2) => {
        addHeat(p, 8); p.standing -= 2;
        const boss = bossOf(c2.w, p);
        if (boss && boss.id !== b.id) slight(c2.w, boss, p, 'talked_about', 6);
        wound(c2.w, p, b, 'sold_him', 16); done(k, it);
        close(c2, t, 'betrayed', fill(k, `{B} turned on you.`));
        return end(c2, k, way, SOLD);
      })]);
    }
    const { it, text } = settle(k, 'end', DRIFTS);
    return beat(it.title, text, 'church', [opt('ok', `Leave it`, `Nothing is broken, and nothing will come of it.`, 1, (c2) => { done(k, it); close(c2, t, 'drifted', fill(k, `You and {B} drifted.`)); return end(c2, k, way, LEFT); })]);
  },
  acts: (c, t) => {
    const k = kinOf(c, t);
    if (!k) return [];
    const { p, b } = k, sum = asked(c.w, p, 250), away = !free(c.w, b), recent = c.w.day - num(t, 'seen', num(t, 'last', -999)) < 45;
    return [
      { key: 'evening', label: fill(k, `Spend an evening with {B}`), hint: 'Dinner, a drive, a ball game. A bond is mostly time.', hours: 3, off: away || recent, req: away ? fill(k, `{He} is away`) : recent ? fill(k, `You saw {him} lately`) : undefined,
        run: (c2) => { t.vars.seen = c2.w.day; bump(t, 'warm', 4); remember(c2.w, p.id, b.id, { kind: 'bond', act: 'long_evenings', w: 5, stack: 120 }); remember(c2.w, b.id, p.id, { kind: 'bond', act: 'long_evenings', w: 5, stack: 120 }); return end(c2, k, 'evening', EVENINGS); } },
      { key: 'gift', label: fill(k, `Put something in {B}'s hand`), hint: 'For no reason. Nobody forgets an envelope from family.', hours: 1, price: sum, off: away || p.wealth < sum, req: away ? fill(k, `{He} is away`) : p.wealth < sum ? money(sum) : undefined,
        run: (c2) => { p.wealth -= sum; bump(t, 'warm', 3); owes(c2.w, b, p, 'came_through', 6); return end(c2, k, 'gift', GIFTS); } },
    ] satisfies TAct[];
  },
};
registerArc(bondArc);
