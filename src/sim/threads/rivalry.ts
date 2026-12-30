// Rivalry: two men of the same outfit who cannot stand each other, or cannot stop competing. A thing is said, the crew
// divides, the capo steps in, and it ends in a handshake, a beating, a transfer or a long cold silence. Most of them are
// between other men and the player hears of them; the ones in his own crew ask him to take a side; the ones he is in are his.
//
// What they fell out over is a `Spark`. It's taken from what is true of the two of them where it can be (a wife, a sister, a chair at the
// same man's table, a job they were both on), it's kept in `t.vars` with what it was about, and everything that is said later in the same
// quarrel goes back to it. The same two never fall out twice over the same thing.
import type { Outfit, Person, Thread, World } from '../types';
import { age, getRel, has, hatred, isAlive, isJailed, kinLabel, loyalty, remember, siblings, skill, type Ctx } from '../world';
import { first, he, He, him, his, nm, numberWord } from '../text';
import { beating, reconcile } from '../acts';
import { startScheme } from '../schemes';
import { members } from '../outfits';
import { bond, esteem, fmtMonth, kids, price, slight, spouseOf, year } from '../scenekit';
import { anew } from '../again';
import { bump, close, go, heatBy, isMe, live, me, news, num, openThread, per, registerArc, S, say, between, threadsOf, vary, type Arc, type Beat, type TAct, type TOpt } from './kit';

const pct = (x: number) => Math.round(Math.max(0.12, Math.min(0.92, x)) * 100);
const dice = (c: Ctx, p: number) => c.rng.chance(p / 100);

/** A quarrel as its words need it. The two of them are always men (see `seed`); the man over them and the reader may be women. */
interface Q {
  a: Person; b: Person;
  /** What they are called for short (by the last name, when both have the same first one), and in full. */
  A: string; B: string; AA: string; BB: string;
  /** Who it was about: a wife, a sister, a child. */
  x?: Person; X: string;
  /** Where, what piece of work, how much, and a word that goes with it (what she is to him, what was on the bill). And the year it is now. */
  v: string; job: string; n: string; more: string; word: string; y: number;
  /** The man over them: in full, for short, and he, his and him. When that's the reader, it's "you" and "your", and `mine` is set. */
  k?: Person; mine: boolean; K: string; K1: string; he: string; He: string; his: string; him: string;
  /** The reader is the boss of the outfit. */
  top: boolean;
  /** What it was about, in a word or three: "a dog". */
  was: string;
}
type Line = (q: Q) => string;

interface Spark {
  key: string; act: string; kind: 'slight' | 'humiliation' | 'wound';
  /** What the memory weighs. */
  w: number;
  /** How likely it is, against whatever else could be true of these two, and what they'd have to be like for it to be twice as likely. */
  p: number; like?: [a: string[], b: string[]];
  title: string; was: string;
  /** Can it be true of these two? What has to be kept of it, if it can. */
  so?: (c: Ctx, a: Person, b: Person, o: Outfit) => Record<string, number | string> | undefined;
  third: Line; second: Line;
  /** What has come of it since: when it's other men's, and when it's the player's own. */
  since: Line; still: Line;
}

/** A round sum the way a man says it: a hundred and forty dollars. */
function sum(n: number): string {
  if (n >= 1000 || n % 10) return `$${Math.round(n).toLocaleString('en-US')}`;
  const TENS = ['', 'ten', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'], h = Math.floor(n / 100), r = TENS[(n % 100) / 10];
  return `${h ? `${h === 1 ? 'a' : numberWord(h)} hundred${r ? ' and ' : ''}` : ''}${r} dollars`;
}
/** The last piece of work they were both on, if it's one that can be talked about over supper. */
const shared = (w: World, a: Person, b: Person) => [...(w.work ?? [])].reverse().find((x) => x.men.includes(a.id) && x.men.includes(b.id) && w.day - x.day < 700 && !/\b(killing|hit|body|bomb|witness|jury)\b/i.test(x.what))?.what;
/** A place that one of them runs, of a kind where there's a bill. */
const runs = (w: World, p: Person, ...kinds: string[]) => w.venues.find((v) => v.manager === p.id && kinds.includes(v.kind));
const FONT = ['italian', 'irish', 'puertorican', 'dominican', 'colombian', 'black', 'anglo', 'russian'];
const stands = (p: Person) => ['none', 'associate', 'soldier', 'capo', 'consigliere', 'underboss', 'boss'].indexOf(p.rank) * 100 + p.standing;

const SPARKS: Spark[] = [
  { key: 'split', act: 'short_split', kind: 'slight', w: 9, p: 7, like: [['greedy'], ['greedy']], title: 'Short on the split', was: 'a split',
    so: ({ w }, a, b) => ({ n: price(w, 100), job: shared(w, a, b) ?? '' }),
    third: (q) => `${q.AA} says ${q.BB} shorted him ${q.n} on the split${q.job && ` after ${q.job}`}. ${q.B} says the count was the count and ${q.A} can't add. They've both done the sum again, on the same tablecloth, and got four answers.`,
    second: (q) => `You were ${q.n} light on the split${q.job && ` after ${q.job}`}. ${q.BB} did the counting. He says the count was the count, and has offered to lend you the difference.`,
    since: (q) => `${q.A} wants ${q.more} for that split now. He's added interest. ${q.B} sent him a dollar in an envelope, to be going on with.`,
    still: (q) => `${q.B} paid you a dollar off that split last week, in front of people, and asked for a receipt.` },
  { key: 'words', act: 'called_out', kind: 'humiliation', w: 7, p: 7, like: [['proud'], ['hotblooded', 'cruel']], title: 'A name at the club', was: 'a name',
    third: (q) => `${q.BB} called ${q.AA} a name in front of the whole club, and ${q.A} just stood there with his glass. The barber has it that he's still standing there.`,
    second: (q) => `${q.BB} called you a name in front of the whole club, and you didn't answer. You were too busy deciding which of his teeth to start with.`,
    since: (q) => `The name that ${q.B} called ${q.A} has stuck. The boy who brings the coffee used it to his face on Monday, meaning nothing by it, and asked if he wanted sugar.`,
    still: () => `The name has stuck. The boy who brings the coffee used it to your face on Monday, meaning nothing by it, and asked if you wanted sugar.` },
  { key: 'job', act: 'took_his_job', kind: 'slight', w: 10, p: 7, like: [['ambitious', 'envious'], ['ambitious']], title: 'Meant for somebody else', was: 'a job',
    third: (q) => `The job that was meant for ${q.AA} went to ${q.BB}. Nobody will say whose doing it was. Everybody's got an idea${q.top ? ', and they stop having it when you come in' : ''}.`,
    second: (q) => `The job that was meant for you went to ${q.BB}. Nobody will say whose doing it was. You've got an idea.`,
    since: (q) => `${q.B} did the job that was meant for ${q.A}, and did it well, and has explained to him since how it was done. There was a diagram.`,
    still: (q) => `${q.B} did your job and did it well. He came over specially to show you how, with a diagram.` },
  { key: 'girl', act: 'courted_his_girl', kind: 'slight', w: 12, p: 9, like: [['hotblooded'], ['philanderer', 'handsome']], title: 'Twice round the floor', was: 'a dance',
    so: ({ w }, a) => (spouseOf(w, a) ? undefined : {}),
    third: (q) => `${q.BB} danced twice with the girl ${q.AA} has been ${q.y < 1955 ? 'walking out with' : 'seeing'}, at the Elks hall, and she laughed at everything he said. Twice is the number people remember.`,
    second: (q) => `There was a girl at the Elks hall that you were going to ask to dance. You'd got as far as standing up when ${q.BB} asked her. Then he asked her again.`,
    since: (q) => `The girl from the Elks hall is engaged to a dentist. That ought to have finished it. ${q.A} says there'd have been no dentist if ${q.B} had kept his feet to himself.`,
    still: (q) => `The girl from the Elks hall is engaged to a dentist. ${q.B} says that's your fault, and you say it's his, and the dentist, by all accounts, can't dance at all.` },
  { key: 'wife', act: 'sent_her_flowers', kind: 'slight', w: 9, p: 12, like: [['paranoid', 'proud'], ['philanderer', 'handsome']], title: 'Flowers', was: 'a bunch of flowers',
    so: ({ w }, a) => { const x = spouseOf(w, a); return x && { who: x.id }; },
    third: (q) => `${q.AA}'s wife, ${q.X}, had a cold, and ${q.BB} sent her flowers. ${q.A} hadn't known that she had a cold.`,
    second: (q) => `Your wife had a cold, and ${q.BB} sent her flowers. You hadn't known that she had a cold. ${q.X} said that she'd mentioned it.`,
    since: (q) => (isAlive(q.x) ? `Since the flowers, ${q.A} has taken to asking his wife how she is, three times a day, and ${q.X} would like it to stop. ${q.B} asked after her again on Tuesday.` : `${q.A} still has ${q.B}'s flowers in the house. They're brown by now, and he won't have them moved.`),
    still: (q) => (isAlive(q.x) ? `${q.B} asked after your wife on Tuesday. He asked after everybody's wife, going round the table, and stopped longest at you.` : `You found the card from ${q.B}'s flowers in a drawer. It has a verse on it.`) },
  { key: 'sister', act: 'walked_her_home', kind: 'slight', w: 10, p: 14, like: [['oldschool', 'familyman'], ['philanderer', 'handsome']], title: 'A walk home', was: 'a walk home',
    so: ({ w }, a, b) => {
      if (spouseOf(w, b)) return undefined;
      const x = [...siblings(w, a), ...kids(w, a)].find((q) => isAlive(q) && q.sex === 'f' && !spouseOf(w, q) && !isJailed(w, q) && age(w, q) >= 17 && age(w, q) <= 38 && Math.abs(age(w, q) - age(w, b)) <= 15 && !kinLabel(w, b, q));
      return x && { who: x.id, word: kinLabel(w, a, x) === 'daughter' ? 'daughter' : 'sister' };
    },
    third: (q) => `The butcher asked ${q.AA} when the wedding was. That's how he heard that ${q.BB} has been walking his ${q.word} ${q.X} home from the ${q.y < 1950 ? 'pictures' : 'movies'}.`,
    second: (q) => `${q.BB} has been walking your ${q.word} ${q.X} home from the ${q.y < 1950 ? 'pictures' : 'movies'}. You had it from the butcher, who'd thought you knew. There's a way of asking about a man's ${q.word}, and nobody had asked.`,
    since: (q) => `${q.B} passes ${q.A}'s house most evenings, on his way to places that aren't in that direction. ${q.A} has taken to sitting on the step.${isAlive(q.x) ? ` His ${q.word} has taken to using the back.` : ''}`,
    still: (q) => `${q.B} still passes your house on his way to places that aren't in that direction.${isAlive(q.x) ? ` ${q.X} says she's old enough to look out of a window.` : ''}` },
  { key: 'loan', act: 'ducked_a_debt', kind: 'slight', w: 8, p: 7, like: [['greedy'], ['gambler', 'spendthrift']], title: 'Across the street', was: 'a loan',
    so: ({ w }) => ({ n: price(w, 300) }),
    third: (q) => `${q.BB} owes ${q.AA} ${q.n} and has taken to crossing the street. He crosses it so often the cop on the corner has started to wave.`,
    second: (q) => `${q.BB} owes you ${q.n} and has taken to crossing the street when he sees you. The man has legs like a deer.`,
    since: (q) => `${q.B}, who still owes ${q.A} ${q.n}, turned up on Sunday in a new coat. ${q.A} priced the coat from across the room. He made it ${q.n}, with the buttons.`,
    still: (q) => `${q.B} turned up on Sunday in a new coat. You'd put it at ${q.n}, with the buttons, and that's what he owes you.` },
  { key: 'boss', act: 'went_over_head', kind: 'slight', w: 10, p: 8, like: [['oldschool', 'proud'], ['ambitious']], title: 'Two at a time', was: 'a flight of stairs',
    so: ({ w }, a, b, o) => (isAlive(per(w, o.boss)) && o.boss !== a.id && o.boss !== b.id ? {} : undefined),
    third: (q) => `Something that should have gone through ${q.AA} went straight to ${q.top ? 'you' : 'the boss'}. It was ${q.BB} who took it up. ${q.top ? 'You remember the grin.' : 'He went up the stairs two at a time, they say, grinning.'}`,
    second: (q) => `${q.BB} took something straight to the boss that should have gone through you first. He was seen on the stairs. He was seen grinning.`,
    since: (q) => (q.top ? `You'd forgotten what it was that ${q.B} brought up to you. ${q.A} hasn't. He told you the date, and what you'd said, and that you'd laughed.` : `The boss was pleased with what ${q.B} took up the stairs, and sent him down a box of cigars. He's been offering them round. ${q.A} says that he doesn't smoke, which was news to everybody.`),
    still: (q) => (q.top ? `${q.B} still goes up the stairs two at a time. You're at the top of them now.` : `The boss sent ${q.B} down a box of cigars for it. He's been offering them round. He held the box out to you twice.`) },
  { key: 'cards', act: 'dealt_from_the_bottom', kind: 'slight', w: 9, p: 7, like: [['gambler'], ['gambler']], title: 'From the bottom', was: 'a card',
    so: ({ w }) => ({ n: price(w, 60) }),
    third: (q) => `“Off the bottom,” said ${q.AA}, across the table, with the money still down and a room full of people. ${q.BB} was dealing. Nobody has touched a card since.`,
    second: (q) => `You saw ${q.BB} deal from the bottom, and you said so across the table with the money still down. You were right, and it was the wrong night to be right. Nobody has forgotten.`,
    since: (q) => `There's a new pack at the club, and a rule that ${q.B} doesn't deal. He won ${q.n} under the new rule, and thanked ${q.A} for it by name.`,
    still: (q) => `They've made a rule at the club that ${q.B} doesn't deal. He won ${q.n} under it on Friday, and thanked you for it by name.` },
  { key: 'mother', act: 'insulted', kind: 'humiliation', w: 7, p: 6, like: [['familyman', 'devout'], ['cruel', 'godless']], title: 'With the priest standing there', was: 'a remark',
    so: (_c, a, b) => (FONT.includes(a.heritage) && FONT.includes(b.heritage) ? {} : undefined),
    third: (q) => `At a christening, with the priest standing there holding the baby, ${q.BB} made a remark about ${q.AA}'s mother. It was a short remark. People have had no trouble remembering it.`,
    second: (q) => `${q.BB} made a remark about your mother at a christening. The priest heard it. The baby heard it. The baby, you hear, cried.`,
    since: (q) => `${q.B} says now that it was the christening cake he meant, and not ${q.A}'s mother. People have tried the words on a cake, and they don't fit.`,
    still: (q) => `${q.B} says now that he was talking about the christening cake. You've tried the words on a cake, and they don't fit.` },
  { key: 'dog', act: 'dog_bit_him', kind: 'slight', w: 8, p: 8, title: 'The dog', was: 'a dog',
    third: (q) => `${q.BB}'s dog bit ${q.AA} outside the club. ${q.B} took the dog to be looked at, in case it had caught something.`,
    second: (q) => `${q.BB}'s dog bit you outside the club. He took the dog to be looked at, in case it had caught something.`,
    since: (q) => `The dog that bit ${q.A} has a new collar, with a brass plate on it, and the plate says “${q.A}”. ${q.B} says that was always its name.`,
    still: (q) => `${q.B} has had a brass plate put on the dog's collar. It has your name on it. He says that was always its name.` },
  { key: 'coat', act: 'borrowed_his_coat', kind: 'slight', w: 7, p: 8, like: [['generous', 'trusting'], ['philanderer', 'spendthrift']], title: 'The good overcoat', was: 'an overcoat',
    so: ({ w }, a) => ({ who: spouseOf(w, a)?.id ?? -1 }),
    third: (q) => `It was a good overcoat, and ${q.AA} lent it to ${q.BB} for a funeral. It came back eleven weeks later with a burn on the cuff and a lady's glove in the pocket. ${q.x ? `${q.A}'s wife found the glove.` : `${q.A} has been trying the glove on people.`}`,
    second: (q) => `You lent ${q.BB} your good overcoat, for a funeral. It came back eleven weeks later with a burn on the cuff and a lady's glove in the pocket. ${q.x ? `${q.X} found the glove.` : 'It fits nobody you know.'}`,
    since: (q) => `A lady came for the glove that was in ${q.A}'s overcoat. She asked for ${q.B} and got ${q.A}, who'd kept it in a drawer and now can't explain the drawer.`,
    still: (q) => `${q.B} has asked for the glove back. He hasn't said anything about the cuff.` },
  { key: 'horse', act: 'gave_him_a_horse', kind: 'slight', w: 8, p: 8, like: [['gambler'], ['gambler']], title: 'Nine to one', was: 'a horse',
    third: (q) => `“It can't lose,” ${q.BB} told ${q.AA}, at nine to one. It came in behind the ambulance. ${q.B}, it turns out, had backed something else.`,
    second: (q) => `${q.BB} gave you a horse at nine to one and said that it couldn't lose. You didn't bet much. The four people you'd told about it did. ${q.B}, it turns out, had backed something else.`,
    since: (q) => `The horse that couldn't lose has won, on a wet Wednesday, with nobody's money on it. ${q.B} came round specially to say that he'd told ${q.A} so.`,
    still: (q) => `The horse that couldn't lose has won, on a wet Wednesday, with nobody's money on it. ${q.B} came round specially to say that he'd told you so.` },
  { key: 'seat', act: 'had_his_seat', kind: 'slight', w: 8, p: 8, like: [['proud'], ['ambitious']], title: `The children's table`, was: 'a seat at a wedding',
    third: (q) => `Somebody moved the place cards at a wedding. ${q.AA} ate his dinner at the children's table with his knees up, and ${q.BB} had his seat, next to ${q.k ? q.K : `the bride's father`}. ${q.B} says he sat where he was put.`,
    second: (q) => `Somebody moved the place cards at a wedding. You ate your dinner at the children's table, beside a boy of six who wanted to know what you did for a living. ${q.BB} had your seat, next to ${q.k ? q.K : `the bride's father`}.`,
    since: (q) => `There was another wedding on Sunday. ${q.A} and ${q.B} both got there an hour early to see to the place cards, and neither would leave the room first, and the caterer had them laying out forks.`,
    still: (q) => `There was another wedding on Sunday. ${q.B} sent you over a plate of the children's ices, with a small spoon.` },
  { key: 'chair', act: 'took_his_chair', kind: 'slight', w: 9, p: 12, like: [['proud', 'oldschool'], ['ambitious']], title: 'The chair on the right', was: 'a chair',
    so: ({ w }, a, b, o) => { const k = per(w, a.capo ?? o.boss); return isAlive(k) && !isJailed(w, k) && k.id !== a.id && k.id !== b.id && (b.capo ?? o.boss) === k.id ? {} : undefined; },
    third: (q) => `There's a chair on ${q.mine ? 'your' : `${q.K}'s`} right that ${q.AA} has always had. On Thursday ${q.BB} got in early and was sitting in it, with his coat over the back. ${q.mine ? `You'd passed him the bread before you noticed.` : `${q.K1} passed him the bread.`}`,
    second: (q) => `There's a chair on ${q.K}'s right that has always been yours. On Thursday ${q.BB} got in early and was sitting in it, with his coat over the back. ${q.K1} passed him the bread.`,
    since: (q) => `${q.A} and ${q.B} have been getting to ${q.mine ? 'your' : `${q.K1}'s`} table earlier and earlier, for the sake of the one chair. Last week they were both there before lunch, for a supper at eight.`,
    still: (q) => `${q.B} was there at four last Thursday for a supper at eight, on account of the chair. ${q.k ? `${q.K1} asked him if he was feeling all right, and he` : 'He'} said he'd never sat better.` },
  { key: 'tab', act: 'sent_him_the_bill', kind: 'slight', w: 8, p: 13, like: [['proud', 'greedy'], ['greedy']], title: 'The bill', was: 'a bill',
    so: ({ w }, _a, b) => { const v = runs(w, b, 'restaurant', 'bar', 'nightclub', 'bakery', 'candy_store'); return v && { v: v.name, word: v.kind === 'restaurant' ? 'bread' : v.kind === 'bakery' ? 'paper bag' : v.kind === 'candy_store' ? 'straw' : 'ice' }; },
    third: (q) => `${q.AA} stopped in at ${q.v}, which ${q.BB} runs, and had a bill brought to him. It was itemised. It had the ${q.word} on it.`,
    second: (q) => `You stopped in at ${q.v}, which ${q.BB} runs, and had a bill brought to you. It was itemised. It had the ${q.word} on it.`,
    since: (q) => `${q.A} hasn't paid ${q.B}'s bill. ${q.B} has had it framed. He brings it to supper, and stands it where ${q.A} can see it.`,
    still: (q) => `You haven't paid ${q.B}'s bill. He has had it framed. He brings it to supper, and stands it where you can see it.` },
  { key: 'guest', act: 'ate_on_his_tab', kind: 'slight', w: 8, p: 13, like: [['generous', 'greedy'], ['greedy', 'spendthrift']], title: 'Signed for', was: 'a signature',
    so: ({ w }, a) => { const v = runs(w, a, 'restaurant', 'bar', 'nightclub'); return v && { v: v.name, word: v.kind === 'bar' ? 'drinking' : 'eating' }; },
    third: (q) => `Four nights a week ${q.BB} has been ${q.word} at ${q.v}, which ${q.AA} runs, and signing for it. ${q.A} had a look at the slips. ${q.B} has been signing them “${q.a.first} ${q.a.last}”.`,
    second: (q) => `Four nights a week ${q.BB} has been ${q.word} at ${q.v}, and signing for it, and you run the place, so you had a look at the slips. He's been signing your name.`,
    since: (q) => `${q.A} has told the waiters that ${q.B} pays like anybody else. ${q.B} brings his own sandwiches now, and eats them in the window, in the good seat.`,
    still: (q) => `You told the waiters that ${q.B} pays like anybody else. He brings his own sandwiches now, and eats them in the window, in the good seat.` },
  { key: 'night', act: 'told_it_on_him', kind: 'slight', w: 8, p: 13, like: [['proud'], ['drinker', 'twofaced']], title: 'Two versions', was: 'a story',
    so: ({ w }, a, b) => { const job = shared(w, a, b); return job ? { job } : undefined; },
    third: (q) => `${q.job} is being told two ways. ${q.AA} and ${q.BB} were both on it. The way ${q.A} has it, ${q.B} had the motor running in the wrong street. The way ${q.B} has it, it was the right street, and ${q.A} had gone back for his ${q.y < 1965 ? 'hat' : 'keys'}.`,
    second: (q) => `You and ${q.BB} were both on ${q.job}. He's been telling it round the club, and it gets a laugh, and in his telling you're the one who went back for his ${q.y < 1965 ? 'hat' : 'keys'}.`,
    since: (q) => `There are two versions of ${q.job} going round now, ${q.A}'s and ${q.B}'s, and people have begun to ask for them by name. ${q.B}'s has a part for a nun.`,
    still: (q) => `${q.B} is still telling the story of ${q.job}. It's longer. There's a nun in it now, and you apologise to her.` },
  { key: 'spoon', act: 'chose_another_godfather', kind: 'slight', w: 9, p: 15, like: [['familyman', 'devout'], []], title: 'The spoon', was: 'a silver spoon',
    so: ({ w }, a, b) => { const x = spouseOf(w, b) && FONT.includes(a.heritage) && FONT.includes(b.heritage) ? kids(w, b).find((k) => age(w, k) < 2) : undefined; return x && { who: x.id }; },
    third: (q) => `When ${q.BB} had a ${q.x?.sex === 'f' ? 'girl' : 'boy'}, ${q.X}, everybody took it that ${q.AA} would stand godfather. ${q.A} took it that way himself, and bought a silver spoon. ${q.B} has asked a cousin of his wife's who's in linoleum.`,
    second: (q) => `When ${q.BB} had a ${q.x?.sex === 'f' ? 'girl' : 'boy'}, ${q.X}, everybody took it that you'd stand godfather. You'd taken it that way yourself, and bought a silver spoon. ${q.B} has asked a cousin of his wife's who's in linoleum.`,
    since: (q) => `The godfather gave ${q.B}'s ${q.x?.sex === 'f' ? 'girl' : 'boy'} a roll of linoleum. ${q.A} sent the silver spoon anyway, with the date on it, and ${q.B} has sent it back.`,
    still: (q) => `You sent the spoon anyway. It came back from ${q.B}'s on Monday, in the same box, with a square of linoleum in it, as a sample.` },
  { key: 'errand', act: 'sent_him_out', kind: 'slight', w: 9, p: 8, like: [['proud'], ['proud', 'cruel']], title: 'The wrong ones', was: 'a pack of cigarettes',
    so: (_c, a, b) => (stands(b) > stands(a) ? {} : undefined),
    third: (q) => `${q.BB} held out ${q.y < 1955 ? 'a coin' : q.y < 1985 ? 'a dollar' : 'a ten'} on Friday, in front of the room, and sent ${q.AA} for cigarettes. ${q.A} went. He was gone an hour, and he came back with the wrong ones.`,
    second: (q) => `${q.BB} held out ${q.y < 1955 ? 'a coin' : q.y < 1985 ? 'a dollar' : 'a ten'} on Friday, in front of the room, and sent you for cigarettes. You went. You were gone an hour, and you came back with the wrong ones.`,
    since: (q) => `It was cigarettes to begin with. ${q.B} sends ${q.A} for everything now. Last week it was a fern, and ${q.A} came back with the wrong fern.`,
    still: (q) => `${q.B} sends you for everything now. Last week it was a fern. You got him the wrong fern.` },
  { key: 'trumpet', act: 'took_up_the_trumpet', kind: 'slight', w: 7, p: 10, title: 'One tune', was: 'a trumpet',
    so: (_c, a, b) => (a.hood === b.hood ? {} : undefined),
    third: (q) => `${q.BB} has taken up the trumpet. He lives across the yard from ${q.AA}, and he knows one tune, and he stops before the end of it.`,
    second: (q) => `${q.BB} has taken up the trumpet. He lives across the yard from you, and he knows one tune, and he stops before the end of it.`,
    since: (q) => `${q.B} has learned a second tune on the trumpet. He plays them both at six in the morning, and ${q.A} has been seen in a hardware store, looking at axes.`,
    still: (q) => `${q.B} has learned a second tune, and plays it after the first, at six in the morning. You know how the first one ends now. It wasn't worth it.` },
  { key: 'suit', act: 'wore_his_suit', kind: 'slight', w: 7, p: 7, like: [['proud', 'handsome'], ['proud', 'spendthrift']], title: 'Grey, with a red stripe', was: 'a suit',
    third: (q) => `${q.AA} and ${q.BB} came to the same wake in the same suit, grey with a red stripe, from a tailor who'd sworn to each of them that it was the only one. The widow told ${q.A} that it looked better on ${q.B}.`,
    second: (q) => `You and ${q.BB} came to the same wake in the same suit, grey with a red stripe, from a tailor who'd sworn to each of you that it was the only one. The widow told you that it looked better on him.`,
    since: (q) => `${q.B} has had three more of that suit made, in case the first one wears out. ${q.A} has given his to the man who sweeps the club, who looks better in it than either of them.`,
    still: (q) => `${q.B} has had three more of that suit made. He wears one every day that he's likely to see you.` },
  // a friendly bet that went sour: it's never picked, it comes from the contest
  { key: 'bet', act: 'fudged_the_count', kind: 'slight', w: 8, p: 0, title: 'The count', was: 'a bet',
    third: (q) => `${q.AA} says ${q.BB} fudged the count on their bet. ${q.B} says that's what a loser says.`,
    second: (q) => `You say ${q.BB} fudged the count on the bet. He says that's what a loser says, and he says it loud.`,
    since: (q) => `They had the count on that bet done again, by a third man, to settle it. He made it a draw. ${q.A} and ${q.B} have both stopped speaking to him.`,
    still: () => `The count was done again, by a third man, to settle it. He made it a draw. Nobody's speaking to him.` },
];

// ---------------------------------------------------------------- the letter to somebody who is asked which of them is right
// It opens with what it's about. Then comes how it reached him: there's a set for a man (or a woman) of the same room, and one for whoever is over them.

const ROOM: Line[] = [
  (q) => `At supper on Friday ${q.A} asked you to tell ${q.B} to pass the salt. You were sitting between them, so you passed it yourself. ${q.B} has that down as your vote.`,
  () => `The woman at the bakery kept hold of your change this morning until you'd say which of them you were for. You said that it looked like rain. She says that's no answer, and by now the two of them will have heard so.`,
  (q) => `${q.A} bought you lunch on Monday and told you his side of it. ${q.B} bought you supper and told you the same story with the names changed round. They've both kept the bill.`,
  (q) => `Somebody told ${q.A} that you were with him, and somebody told ${q.B} the same. You hadn't opened your mouth. They've both been round to thank you.`,
  () => `There's a list up by the coats, in two columns, of who's with whom. It has a pencil on a string. Somebody has cut the string to your height.`,
  (q) => `${q.B} held the door for you this morning. ${q.A} asked after your health, and waited for the answer. They're being very kind to whoever hasn't picked a side.`,
  (q) => `You shared a car with them to a wake on Sunday, and nobody spoke. ${q.A} got out first, and ${q.B} leaned over and asked what you thought. Coming home, ${q.B} got out first.`,
  (q) => `You held out your cup on Friday and there were two pots over it, ${q.A}'s and ${q.B}'s. The whole table stopped eating to see which one you'd move it to.`,
];
const STAIRS: Line[] = [
  (q) => `They came up to see you one after the other. ${q.B} was still on the landing when ${q.A} started, and coughed at the parts he didn't agree with.`,
  () => `You had it from four other people first. Then the two of them came, in clean shirts, each saying that he hadn't liked to bother you with it.`,
  () => `You let it alone for a week, to see if it would die. On Monday they got to the same door at the same moment, and eleven people stood out in the rain while neither let go of the handle.`,
  (q) => `You've a thing on Thursday that wants the both of them. ${q.B} would like it in writing which of them is in front.`,
  () => `They're both in the next room. One of them is walking up and down, and the other is sighing, loud enough to be heard through a door.`,
  () => `You said you'd hear them one at a time. Each of them wants to go second. They've been outside since nine, saying “after you”.`,
  (q) => `Even the man who came about the boiler had heard. He's for ${q.A}, he says, and the boiler wants a new valve.`,
  (q) => `${q.A} says he'll go by whatever you decide, and has told you what that'll be. ${q.B} says the same, with a different ending.`,
];
/** The same, some months on, when it has to be settled one way or the other. */
const ROOM_LATER: Line[] = [
  () => `There was a birthday on Saturday with two cakes, because neither of them would eat the other's. You had a slice of each, and it was noticed which you finished.`,
  () => `They each had a side of a coffin on Tuesday, and each of them pulled. It went up the path in a curve. The undertaker has asked if you could speak to them.`,
  (q) => `There's a man by the pier taking bets on the two of them. ${q.A} is at three to one. He won't take yours, because people say that you could settle it.`,
  (q) => `They've each made a list of what the other has done, with dates. ${q.B} read you his off the back of a menu. ${q.A} had his by heart, and it took longer.`,
  (q) => (q.k ? `${q.K} says the next man to bring it up will be counting crates in the rain. Then ${q.he} took you by the sleeve and asked you which of them was right, so as to know whom to send.` : `People have stopped asking what it was about. They ask you how it's going, the way they'd ask after an illness.`),
  () => `The others took a vote on who should speak to the two of them. You'd gone to wash your hands. It was unanimous.`,
  (q) => `${q.A} says that he'd never say a word against ${q.B}. He told you so from nine until half past one. ${q.B} is waiting outside, and he says the same.`,
  () => `They unloaded a truck last night from opposite ends, sooner than touch the same crate. By four in the morning there was only you left in the middle.`,
];
const STAIRS_LATER: Line[] = [
  () => `Somebody put the two of them on one door for a week. They took a side of the street each, and nobody watched the door.`,
  () => `Tuesday's collection was made twice, to spite somebody, and Wednesday's wasn't made at all. The butcher has written to you about Tuesday.`,
  () => `Their friends were sent up to speak for them, two a side. They were very reasonable. They ate all the fruit.`,
  (q) => `You gave them five minutes each. ${q.A} took eleven. ${q.B} used the whole of his on the other six.`,
  () => `Somebody's mother has been up with a cake. She wouldn't say whose mother she was, or which of them you were meant to think of while you ate it.`,
  () => `They've both asked to be moved, in writing. The two letters are in the same hand, and neither of them will say whose.`,
  () => `They were sat down together on Sunday, by people who meant well. There were nineteen minutes of silence, and then they agreed about the weather.`,
  () => `Two other men had words on Friday over which of the two was right, and one of them didn't know what it was about.`,
];
/** What the player said the last time, and what became of it. X is the one he stood with, and the month is when. */
const SIDED = [
  (X: string, Y: string, m: string) => `You said in ${m} that you saw it ${X}'s way. ${Y} has asked you twice since if you'd been feeling well at the time.`,
  (X: string, Y: string, m: string) => `${X} still tells people that you were on his side in ${m}. ${Y} tells them too.`,
  (X: string, Y: string, m: string) => `You stood with ${X} in ${m}. He has been buying your coffee since, and ${Y} has been counting the cups.`,
];
const STAYED = [
  (m: string) => `You stayed out of it in ${m}. It's come and found you.`,
  (m: string) => `You didn't take a side in ${m}. Each of them thinks that you did, and that it was the other one's.`,
  (m: string) => `In ${m} you told them you'd rather not say. They've each been telling people what you meant.`,
];
const TRIED = [
  (m: string) => `You tried to make them shake hands in ${m}. They still talk about it. It's the one thing they agree on.`,
  (m: string) => `You tried to settle it in ${m}. They've both asked you since, kindly, not to do it again.`,
  (m: string) => `In ${m} you told them to make it up. They went away and made up some more of it.`,
];

type Stood = (q: Q, X: string, Y: string) => string;
const STOOD: Stood[] = [
  (q, X, Y) => `You said you saw it the way ${X} saw it. ${Y} looked at you, ${q.y < 1960 ? 'put two fingers in his vest pocket' : 'folded his napkin in four'}, and went back to his drink.`,
  (_q, X, Y) => `“I'm with ${X},” you said. ${Y} nodded, picked up his chair, and carried it to another table. He made a point of carrying it.`,
  (_q, X, Y) => `“${X}'s right,” you said. It was two words, and ${X} had them all round the club by lunch. ${Y} has been told them to his face by nine people, and has thanked each of them.`,
  (_q, X, Y) => `You went and stood next to ${X}. ${Y} counted the people on his side of the room, and then the people on yours. His lips moved.`,
  (_q, X, Y) => `${X} had you say it twice, the second time for the people at the back. Then he sent you over a bottle. ${Y} read the label, and said that it was a good price.`,
  (_q, X, Y) => `${X} shook your hand for so long that people had to walk round you. ${Y} paid for what you'd had, and left.`,
  (_q, X, Y) => `You told ${X} that in his place you'd have been sore as well. He took that for a yes. ${Y} took it for a good deal more.`,
];
const STOOD_LATER: Stood[] = [
  (_q, X, Y) => `You told them both in the one room, so that nobody could improve it on the way. ${X} said thank you. ${Y} went back over everything he'd ever told you, out loud, item by item.`,
  (_q, X, Y) => `You said that it was ${X}. By his count that settles it. By ${Y}'s it's one more to remember.`,
  (_q, X, Y) => `${X} put his arms round you. ${Y} did up every button he had before he went, and there were a lot of buttons.`,
  (_q, X, Y) => `“${X},” you said. ${Y} asked you to spell your name, and took it down.`,
  (_q, X, Y) => `Three more men went over to ${X} as soon as you'd said it. ${Y} finished his soup. He had that end of the table to himself by then.`,
  (_q, X, Y) => `“So that's how it is,” said ${Y}. It was what ${X} had said that he'd say, and there'd been a dollar on it.`,
  (_q, X, Y) => `You came down for ${X}. ${Y} looked at his watch, so as to have the time right.`,
];
const SHOOK: Line[] = [
  (q) => `You put them in the back room with a bottle ${q.y < 1960 ? 'of rye ' : ''}and told them what you thought of the pair of them. When you came back they were arguing about the horses at Belmont.`,
  (q) => `You locked them in the storeroom, and said that the key would come out of your pocket when somebody laughed. That was at ten past two. It was ${q.B}, and it was about ${q.was}.`,
  (q) => `You told ${q.A} what ${q.B} had said about his brains, and ${q.B} what ${q.A} had said about his nerve. None of it was true. They've been very civil since, and each thinks the other's a fine judge of character.`,
  () => `You told each of them that the other was ill and wouldn't say so. They met on the stairs with a jar of soup apiece.`,
  (q) => `You said that the next one to bring it up would buy dinner for fourteen. There was a silence, and people began to say what they'd have. ${q.A} put his hand out, to save the money.`,
  (q) => `You took a hand from each and put one in the other, and held on. They looked at the ceiling. They were still at it when the coffee came, and ${q.B} asked if he could have that one back, for the sugar.`,
];
const NO_SHAKE: Line[] = [
  () => `You tried, and they looked at you the way men look at a priest at a card game. One of them offered you a cigar to shut you up.`,
  () => `You got them into one room and said what you had to say. At the end of it there was one hand held out, and it was yours.`,
  () => `They listened to all of it. Then they agreed, for the first time since it started, that it was none of your business.`,
  (q) => `It went well until you said that it was only ${q.was}. After that you had it from both sides.`,
  (q) => `You got ${q.A} to say that he was sorry. “For what?” said ${q.B}, and ${q.A} told him.`,
  (q) => `You knocked their heads together. ${q.A}'s is the harder. ${q.B} says you did it on purpose.`,
];
const OUT_OF_IT: Line[] = [
  () => `You drank your drink and talked about the weather and the price of veal. Everybody has been wondering about you since.`,
  () => `You said that your eyes weren't what they were. You were asked what that had to do with it, and you said that your ears weren't either.`,
  () => `You went out for some air, and stood in it for twenty minutes. When you came back they'd both kept you a seat.`,
  () => `“I knew a fellow like that once,” you said. They both asked which of them you meant. You said that he'd moved away.`,
  (q) => `You said it was very good soup. ${q.A} asked if that was all you had to say, and you asked for some more.`,
  () => `You said that it wasn't for you to say. By Sunday it was all over the neighbourhood that you'd said so, and in what tone.`,
];
const LEFT_IT: Line[] = [
  () => `You said that you'd think about it. They've each sent somebody up to ask how the thinking is going.`,
  () => `You told them to sort it out between themselves. Each of them is waiting for the other to begin.`,
  (q) => `You looked out of the window until they'd both finished. When you turned round ${q.A} had gone, and ${q.B} was putting the chairs straight.`,
  () => `“I knew a fellow like that once,” you said. They both asked which of them you meant. You said that he'd moved away.`,
  () => `You signed some papers while they talked. There weren't any papers to sign, so you wrote your name eleven times. They thanked you for your time.`,
];

// ---------------------------------------------------------------- the player's own quarrel
const SMALL: Line[] = [
  () => `It's a small thing. Most wars are.`,
  () => `People still stop talking when you come in, to see if today's the day.`,
  () => `When you came in this morning somebody ordered more coffee, so as to be able to stay.`,
  () => `Two men have told you that they've heard nothing about it. They'd come across the room to say so.`,
  () => `You've thought of what you should have said. It came to you on the stairs, a week late, and it was very good.`,
  () => `There's a man at the barber's who does the pair of you, with the voices. People say that he has you very well.`,
];
const SWALLOWED: Line[] = [
  (q) => `You said nothing. ${q.B} nodded like a man who has been handed a free dinner.`,
  () => `You let it go by. It went by slowly, and everybody turned to watch it.`,
  () => `“Is that right,” you said, and went on with your eggs. They were cold by then, and you ate them all.`,
  (q) => `You asked ${q.B} how his people were. He had to think. By the time he'd told you, the room had gone back to its cards.`,
];
const ANSWERED: Line[] = [
  (q) => `You answered in front of the room, loud enough for the back tables. ${q.B} opened his mouth and found nothing in it, and somebody by the door laughed.`,
  (q) => `You told ${q.B} what he was, in eleven words. The man behind the counter has them by heart. ${q.B} is still working on his.`,
  (q) => `You said it quietly, so that everybody had to stop talking to hear it. They all heard it. ${q.B} went to look for his coat, and it was on him.`,
  (q) => `You said it to ${q.B}'s face, with your finger on his second button. When you took the finger away he looked down to see if the button was still there. The room liked that.`,
];
const CRACKED: Line[] = [
  (q) => `You answered, and it came out high and cracked, and ${q.B} smiled with all his teeth. Somebody coughed. That was the worst of it.`,
  (q) => `You had it all ready, and got to the end of it before the beginning. ${q.B} helped you with a word.`,
  () => `You said your piece and went out and slammed the door, and it was the closet. You stood in there for a while, with the coats.`,
  (q) => `You told ${q.B} what you thought of him. He asked you to say it again, for a friend of his who'd been out of the room. The second time it was shorter.`,
];
const HEARD: Line[] = [
  (q) => `${q.K} heard you out and said ${q.he} would see to it. ${q.He} didn't say how. ${q.He} looked at you the way a man looks at his own dog.`,
  (q) => `${q.K} let you finish, and cut you a piece of cheese, and said that ${q.B} would be told. The cheese was the good one.`,
  (q) => `“Leave it with me,” said ${q.K}. ${q.He} says that to everybody. But ${q.he} came down with you as far as the street, and ${q.he} doesn't do that for everybody.`,
];
const UNHEARD: Line[] = [
  (q) => `${q.K} heard you out and said ${q.he} would see to it. You could watch ${q.him} doing the sum: you on one side, the other fellow on the other, and a price on each.`,
  (q) => `${q.K} listened to you with ${q.his} hand over ${q.his} eyes. “He was in yesterday,” ${q.he} said. There was a cake on the table that ${q.B} had brought.`,
  (q) => `${q.K} asked you how old you were. You told ${q.him}. ${q.He} said that ${q.he}'d thought so, and that ${q.he} had somebody waiting.`,
];
const NOTED: Line[] = [
  () => `You said nothing. You'll remember who did it, and what day it was, and what he was wearing, and what the room smelled like.`,
  (q) => `You have a list. It isn't written down. ${q.B} has gone on it below a landlord, and above somebody you were at school with.`,
  (q) => `“Something the matter?” said ${q.B}. “It's Thursday,” you said. You only wanted to be sure of the day.`,
  () => `You said nothing, and went home, and wound the clock. You were some time winding it.`,
];
/** The room picks its seats. The title goes with the telling. */
const SEATS: [string, Line][] = [
  ['The crew divides', (q) => `By the end of the month the whole crew has chosen a side without a word said. Men who used to eat with both of you now eat with one, and carry their plates across the room to prove it. ${q.B} has been buying rounds.`],
  ['Two games', (q) => `There are two card games at the club now, on the same night, at opposite ends of the room. Yours has the better light. ${q.B}'s has sandwiches, and one more chair every week.`],
  ['Icing', (q) => `${q.B} gave himself a birthday party, and nobody told you. You heard who'd been from the icing. It was on four cuffs, and two of them belonged to men you'd have sworn by.`],
  ['Who walks home with whom', (q) => `Men who have gone home by the same street for years have begun to go by different ones. Some of them pass your door, and wave. Some of them pass ${q.B}'s. One has started going by the railway line, and he's the only one who isn't on a side.`],
  ['The end piece', (q) => `You asked the cook who was with whom. He said that he only did the food. Then he gave you the end piece, and told you that ${q.B} had been getting the end piece all week.`],
  ['The bread', (q) => `The bread goes round the table from the left. On Friday it got as far as ${q.B}, and stopped there. It was some time before anybody looked at you, and longer before anybody passed it on.`],
];
const TREATED: Line[] = [
  () => `You bought the room a round and said nothing about anybody, which is the best way to say it. By Friday two men who had been undecided were decided, and one of them sent you a ham.`,
  () => `You stood a round for the end of the bar where nobody talks. They didn't say thank you. One of them moved his coat off the stool beside him.`,
  () => `You paid for the quiet ones and left before they could be embarrassed. On Saturday a chair was pulled out for you that hadn't been pulled out before.`,
  (q) => `You paid for eleven coffees and a tray of whiskey, and asked nobody for anything. The barman says that ${q.B} asked what it had come to, and whistled.`,
];
const COUNTED: Line[] = [
  () => `You asked, and you got answers, and not all of them were the ones you wanted. Two men looked at their shoes and one at the ceiling.`,
  () => `You drew a line across the floor with your shoe and asked them to pick. Most of them picked. One man stood on the line, and asked which side the bar was on.`,
  () => `You went round the table one by one. The first four were with you. The fifth had a train to catch, at midnight, and so had everybody after him.`,
  () => `“Him or me,” you said. It was quiet enough to hear somebody's watch. Then somebody said “Him”, and it was the one you'd been surest of.`,
];
const WORKED: Line[] = [
  () => `You worked, and let the crew make what it wanted of that. Nobody can fault the work. They can fault everything else, and they do, over lunch.`,
  (q) => `You were out before ${q.B} was up, every day but Sunday. By the end of the month there were three men who wanted to know if they could come along.`,
  (q) => `You did your own work and some of his. When ${q.B} got there it was done, and he was given a cup of coffee for his trouble.`,
  () => `You kept your head down and your count right. The envelope went up with the rest of them, and word came back that somebody had said “Hm”.`,
];
/** The two of them are put on one job, on purpose. The title goes with the job. */
const JOBS: [string, Line][] = [
  ['The same car', (q) => `${q.K} has put you and ${q.B} in the same car for the same job. ${q.He} hasn't said why. ${q.He} stood on the sidewalk with a toothpick and watched you both get in.`],
  ['Four flights', (q) => `${q.K} wants a piano brought down four flights, and has asked for you and ${q.B} by name. There's one at the top and one underneath. ${q.He} hasn't said which is which.`],
  ['One pencil', (q) => `${q.K} has the week's takings on a table, and wants them counted by you and ${q.B}. There's one pencil. The door has been locked, so that nobody will disturb you.`],
  ['One doorway', (q) => `${q.K} wants a house watched, from ten at night until it's light. It's a job for one man. ${q.He}'s sending you and ${q.B}, and there's one doorway to stand in, and it isn't deep.`],
  ['Eleven pieces', (q) => `An old lady that ${q.K} thinks a great deal of is moving house, and you and ${q.B} are to carry for her. She has eleven pieces of luggage and a stick. She's been told that the two of you are friends.`],
  ['One ladder', (q) => `${q.K} wants the back room painted by Saturday, by you and ${q.B}. There's one ladder. ${q.He} has seen to that.`],
  ['An oar each', (q) => `${q.K} wants something taken out past the pier at night and dropped, and there's to be no motor, on account of the noise. ${q.He} has asked for you and ${q.B}. It's an oar each.`],
];
const TOGETHER: Line[] = [
  (q) => `You did the job, and so did he, and neither of you talked about anything else. “Good work,” said ${q.B}, when it was over, to a lamp post.`,
  (q) => `You said four words to him and he said three back, and they were all about the work. It was done by the time it was wanted. ${q.K1} looked it over for blood.`,
  (q) => `Round about the middle of it ${q.B} found that he'd come without his lunch. You gave him half of yours. He looked inside it first.`,
  (q) => `It went so smoothly that it worried the both of you. ${q.B} said thank you at the end, by mistake, and you each went home and told nobody.`,
];
const BLAMED: Line[] = [
  (q) => `Something went wrong, and nobody can say it was your doing. ${q.B} took the blame and did not forget who was standing nearest. He's been looking at your hands ever since.`,
  (q) => `It went wrong at the worst moment, and on ${q.B}'s side of it. You said that it could have happened to anybody. You said so to several people.`,
  (q) => `You let ${q.B} do it his way, and told nobody that you'd seen what was the matter with his way. ${q.K1} had him go over it again from the start, slowly.`,
  (q) => `There was one thing that ${q.B} had to remember, and you reminded him of a different one. He's still apologising to ${q.K1}.`,
];
const CAUGHT: Line[] = [
  (q) => `It was seen. ${q.K1} said nothing at the time. At supper ${q.he} said plenty, and your name was in most of it.`,
  (q) => `You were caught with your hand where it had no business, and it was ${q.B} who caught it. He held it up, so that everybody could see whose it was.`,
  (q) => `You'd thought of everything but a boy at a window with a loud voice. ${q.K1} gave him a dollar.`,
  (q) => `What you'd fixed to fall on ${q.B} fell on you. ${q.K1} came to look, and asked what you'd been doing on that side of it.`,
];
const REFUSED: Line[] = [
  (q) => `${q.K1} heard you out, nodded, and sent somebody else. Then ${q.he} wrote something in a little book. You do not like the little book.`,
  (q) => `“Then I'll go with him myself,” said ${q.K1}, and did, in ${q.his} good shoes. ${q.B} has told you all about it.`,
  (q) => `You said that you'd sooner go with a policeman. ${q.K1} didn't laugh, and you'd left a gap for it.`,
  (q) => `${q.K1} asked if you were ill. You said no. ${q.He} said that it would be better if you were, and gave you until noon to come down with something.`,
];
const HOT: [string, Line][] = [
  ['Saturday, at the back', (q) => `It comes out on a Saturday night in the back of the club, the way you knew it would. Somebody says something about ${q.was}. ${q.B} is standing a yard off with his jacket already open${q.y >= 1936 && q.y < 1985 ? ', and the jukebox, of all things, picks that moment to run out of record' : ', and a chair goes over that nobody was near'}.`],
  ['Getting your coat', (q) => `You're getting your coat when ${q.B} says it, not to you, to the man beside him: something about ${q.was}. You turn round. He has taken his ring off and put it in his pocket.`],
  ['Room for one', (q) => `The corridor at the back of the club is wide enough for one. You're coming and ${q.B} is going. First it was ${q.was}, and now it's a corridor. He says that he was here before you, and he's stopped walking.`],
  [`Let's hear it`, (q) => `“Let's hear it, then,” says ${q.B}, “about ${q.was}.” The chairs go back along both walls. The cook comes out of the kitchen to see, and goes back in for his glasses.`],
];
const COLD: [string, Line][] = [
  ['Not speaking', (q) => `It never came to blows with ${q.B}. It won't now. But there's a table in the club where the two of you do not sit, and a corner where you do not stand, and the waiter has learned the map.`],
  ['Past the corner', (q) => `It has worn thin. You tried the other night to be angry with ${q.B} about ${q.was}, walking home, and couldn't keep it up past the corner.`],
  ['Who was asking', (q) => `${q.B} was in bed for a week with his back, and you asked how he was. He's up again, and he has been going round asking who asked.`],
  ['One umbrella', (q) => `It rained at a burial on Tuesday. There was one umbrella, and you and ${q.B} were the two nearest to it. You stood under it for forty minutes. Neither of you has mentioned it.`],
];
const WON: Line[] = [
  (q) => `It did not take long. Two punches, a chair, and then ${q.B} was on the floor looking at the ceiling fan and you were adjusting your tie. The room has a new opinion of both of you.${q.k ? ` ${q.K1} will have a word, and it'll be a long one.` : ''}`,
  (q) => `He swung first, and hit a coat. You didn't hit a coat. They put ${q.B} in a chair with a steak on his eye, and somebody asked the cook what the steak had cost.`,
  (q) => `It was over before the man by the door had got his hands out of his pockets. ${q.B} sat down on the floor and stayed there, going over it.`,
  (q) => `You broke a chair and a knuckle, and ${q.B} broke the table, by landing on it. You've paid for the chair.`,
];
const LOST: Line[] = [
  (q) => `He was bigger, or angrier, or luckier. You woke up under the pool table and somebody had ${q.y < 1962 ? 'put your hat on your chest' : 'taken your shoes off, to be kind'}.`,
  () => `You got one in, and it was a good one, and you were admiring it when his arrived.`,
  () => `You remember starting. The rest you've had from other people, and they don't agree about which chair it was.`,
  (q) => `He had you down among the coats, and he kept you there until you'd said something nice about ${q.was}. He asked you to say it louder.`,
];
const SETTLED: Line[] = [
  (q) => `${q.K} sat you at one end of a table and ${q.B} at the far end, and told you both what ${q.he} thought of you, in detail. Then ${q.he} let you talk. It took an hour and a pot of coffee. You shook hands.`,
  (q) => `${q.K} took ${q.his} watch off and put it on the table, and said that you had half an hour. ${q.B} went first. You shook hands with a minute to spare, and ${q.he} put the watch back on.`,
  (q) => `${q.K} made each of you say what the other had against him. You got ${q.B}'s wrong, and he got yours wrong, and after that it was hard to keep up.`,
  (q) => `“Is that it?” said ${q.K1}, when you'd both finished. It looked small, laid out on a table like that, ${q.was} and the rest of it. You shook hands on the stairs.`,
];
const RULED: Line[] = [
  (q) => `${q.K} heard you both and listened to ${q.B} longer. You left with a ruling you didn't like and a silence you like less.`,
  (q) => `${q.K} asked ${q.B} what he'd settle for. ${q.He} didn't ask you. Somebody handed you your coat.`,
  (q) => `It was going your way until ${q.B} cried. ${q.K1} can't bear that. You've been told to leave the poor man alone.`,
  (q) => `${q.K1} said that you were both right. ${q.B} got a hand on the shoulder. You got some advice.`,
];
const WALKED: Line[] = [
  () => `You got your coat and walked out. Somebody laughed and somebody else shut him up. By Monday the men who like you were saying you were wise. The men who don't were saying a different word.`,
  () => `You walked out past the lot of them. It was eleven steps to the door. The door sticks, and you had to pull it twice.`,
  (q) => `“Another time,” you said. ${q.B} asked what time would suit you, and took out a pencil.`,
  (q) => `You left ${q.B} standing there with his fists up. He had to put them down by himself.`,
];
const LAY: Line[] = [
  () => `It went quiet. The two of you nod across rooms like men passing at a funeral. Nobody is asked to choose any more, and nobody's invited to both weddings.`,
  () => `You let it lie, and it lies there. People step round it, and new men have to be shown where it is.`,
  () => `You let it be. He has begun to say good morning. He says it to your shoes.`,
  (q) => `Nothing more was said by either of you about ${q.was}, or about anything else.`,
];
const TAKEN: Line[] = [
  () => `You bought him a drink. He looked at it, and then at you, and then at the bartender, to see if it was poison. Then he drank it. By midnight you were telling the same story and each claiming the best part.`,
  () => `You held out your hand. He wiped his on his trousers first, which you took as a courtesy. He has a grip like a gate.`,
  (q) => `“I've forgotten what it was about,” you said. “It was ${q.was},” said ${q.B}. “So it was,” you said, and he laughed.`,
  () => `You went round to his house with a bottle. He came to the door in his socks, and looked behind you for the others. There weren't any others. He got two glasses.`,
];
const NOT_TAKEN: Line[] = [
  () => `You held out your hand and he looked at it like a fish somebody had left on the bar. You put it away.`,
  (q) => `You put your hand out, and ${q.B} put a dollar in it. He said that it was for the cab.`,
  (q) => `“What's that for?” said ${q.B}, of the hand. You told him. He asked you to put it in writing.`,
  () => `He shook it. Then he counted his fingers, for the room, and got the biggest laugh of the month.`,
];

// ---------------------------------------------------------------- among other men, when nobody asks the player
const LET_GO: Line[] = [
  (q) => `${q.AA} swallowed it, for now. The crew noticed. The crew notices what a man swallows the way a waiter notices what he leaves.`,
  (q) => `${q.AA} says that it's nothing. He's said so to eleven people, and nine of them hadn't asked.`,
  (q) => `${q.AA} has let it go. He lets it go every day, at the same table, with his jaw working.`,
];
const SAID_BACK: Line[] = [
  (q) => `${q.AA} answered it in the street, in front of the club, with the whole sidewalk watching, and ${q.BB} did not take it well. The crew is picking seats.`,
  (q) => `${q.AA} waited for ${q.BB} outside the barber's and gave him his answer there. ${q.B} had half a shave, and couldn't make his side of it look serious.`,
  (q) => `${q.AA} answered ${q.BB} across two lanes of traffic. A bus stopped to let them finish.`,
];
const WENT_UP: Line[] = [
  (q) => `${q.AA} took it to ${q.K}, which some thought sensible and some thought soft, and everybody said so to somebody.`,
  (q) => `${q.AA} went to see ${q.K} about it, and was in there for twenty minutes. ${q.BB} timed it, from across the street.`,
  (q) => `${q.AA} told ${q.K} about ${q.was}, from the beginning. ${q.K1} asked him if that was all, and it was.`,
];
const SPLIT_ROOM = [
  (q: Q, sa: string, sb: string) => `The crew has divided. It's ${sa} at ${q.A}'s table now, and ${sb} at ${q.B}'s, and the rest eat fast and keep their elbows in.`,
  (q: Q, sa: string, sb: string) => `Men have started to say who they're for before they say good morning. At the last count it was ${sa} for ${q.A} and ${sb} for ${q.B}.`,
  (q: Q, sa: string, sb: string) => `There are two card games on a Thursday now. ${q.A}'s has ${sa} in it besides him, and ${q.B}'s has ${sb}, and neither has enough for a good pot.`,
];
const HUSHED: Line[] = [
  (q) => `${q.K} had a word with both of them separately. The crew went quiet. It is the quiet of a pot with the lid on.`,
  (q) => `${q.K} sent for ${q.A} and then for ${q.B}. Each of them came out and said that he'd won.`,
  (q) => `${q.K} told the pair of them that ${q.he} didn't want to hear another word about ${q.was}. ${q.He} hasn't. ${q.He}'s been hearing about everything else.`,
];
const SAT: Line[] = [
  (q) => `${q.K} sat ${q.AA} and ${q.BB} at one table, with one plate of food, until they said what they had to say. They shook hands. It's put away like good silver.`,
  (q) => `${q.K} kept ${q.AA} and ${q.BB} in the back until it was settled, from four o'clock until the lights were wanted. They came out arguing about whose idea it had been to make up.`,
  (q) => `${q.K} had ${q.AA} and ${q.BB} shake hands over ${q.was}, and looked at ${q.his} watch, and told them what the pair of them had cost ${q.him} that month.`,
];
const SAT_NEWS: Line[] = [
  (q) => `${q.K} sat ${q.AA} and ${q.BB} down at one table, and they left it with a handshake and a list of grievances folded away for later.`,
  (q) => `${q.AA} and ${q.BB} have shaken hands. It began with ${q.was}, and it took ${q.K} to finish it.`,
  (q) => `${q.AA} and ${q.BB} had supper at the same table on Friday, for the first time in months. ${q.K} had sent for the pair of them.`,
];
const MOVED = [
  (q: Q, to: string) => `${q.BB} was moved to ${to}'s crew, out of earshot. He and ${q.A} will see each other at funerals, and not much else.`,
  (q: Q, to: string) => `${q.BB} has been given to ${to}. He took his own cup with him, and left ${q.A} the hook.`,
  (q: Q, to: string) => `${q.BB} works for ${to} now. ${q.AA} has put his coat on the empty chair.`,
];
const KEPT_APART: Line[] = [
  (q) => `${q.AA} and ${q.BB} have been put on different nights. They meet on the stairs, one coming and one going, and they both keep to the wall.`,
  (q) => `${q.K} has given ${q.AA} the north side of the street and ${q.BB} the south. There's a barber in the middle who gets asked about both.`,
];
const FESTERS: Line[] = [
  () => `Nothing was done, and everybody saw that nothing was done. It'll come out in its own time, probably over a bill.`,
  (q) => `Somebody ought to do something about ${q.A} and ${q.B}. Everybody says so, and everybody has said it to somebody else.`,
  (q) => `${q.K} says that ${q.he}'ll get to it. In the meantime ${q.A} and ${q.B} have been getting to it themselves, every night, over ${q.was}.`,
];
type Blows = (q: Q, x: Person, y: Person, hard: boolean, wife: boolean) => string;
const BLOWS: Blows[] = [
  (q, x, y, hard, wife) => `${nm(x)} and ${nm(y)} had it out behind the club on a Saturday, by the garbage cans, in their good suits, over ${q.was}. ${hard ? `${nm(y)} was a week in bed, and ${wife ? 'sent his wife to say' : 'sent word'} he'd had the grippe.` : 'Nobody was much hurt, but the suits will never be the same.'}`,
  (q, x, y, hard) => `It was ${q.was} that did it, in the end. ${nm(x)} and ${nm(y)} went out into the yard to discuss it, and ${hard ? `${first(y)} came back in over somebody's shoulder` : 'came back in with three sleeves between them'}.`,
  (q, x, y, hard) => `${nm(x)} and ${nm(y)} went out to settle ${q.was} like gentlemen. They took their watches off, and a man held the watches. ${hard ? `${first(y)} hasn't been back for his.` : `They both got them back, and ${first(x)}'s had stopped.`}`,
];
const BLOWS_NEWS = [
  (q: Q, x: Person, y: Person) => `${nm(x)} and ${nm(y)} settled it behind the club the old way, and ${q.k ? q.K : 'the boss'} had to hear of it from the man who sells the newspapers.`,
  (q: Q, x: Person, y: Person) => `${nm(x)} and ${nm(y)} have had it out behind the club, over ${q.was}. The cook lent them his yard.`,
  (q: Q, x: Person, y: Person) => `There was a fight behind the club on Saturday between ${nm(x)} and ${nm(y)}. It had been coming since ${q.was}.`,
];
const WENT_COLD: Line[] = [
  (q) => `${q.AA} and ${q.BB} stopped speaking, over ${q.was}. They pass the bread at the table like diplomats, and they do not sit together.`,
  (q) => `${q.AA} and ${q.BB} have nothing to say to each other now. They say it at every funeral, from opposite ends of the same pew.`,
  (q) => `It was ${q.was}, to start with. Now ${q.AA} and ${q.BB} just don't speak, and a man who asked them why was told by both of them at once to mind his own business.`,
];
const PLOTS: Line[] = [
  (q) => `${q.AA} has been asking where ${q.BB} drinks, and what time he leaves, and which way he walks home. Nobody asks that for a handshake.`,
  (q) => `${q.AA} bought a baseball bat on Tuesday. He's never been to a ball game.`,
  (q) => `${q.AA} has stopped talking about ${q.BB}. He stopped all at once, in the middle of a week, and he's been looking at his watch.`,
];

// ---------------------------------------------------------------- a contest between friends. W is the one it goes to, L the other; either may be the player.
const YOU = (you: boolean) => ({ he: you ? 'you' : 'he', his: you ? 'your' : 'his', He: you ? 'You' : 'He', His: you ? 'Your' : 'His', him: you ? 'you' : 'him' });
interface Two { W: string; L: string; w: ReturnType<typeof YOU>; l: ReturnType<typeof YOU>; K: string; they: string }
type Match = (m: Two) => string;
const AHEAD: Match[] = [
  (m) => `${m.W} had the better month and made sure the room knew it. ${m.L} paid for the drinks, which was the bet, and bought the cheap whiskey, which wasn't.`,
  (m) => `${m.W} came out ahead by the price of a hat, and bought the hat. ${m.L} asked what it was keeping the rain off.`,
  (m) => `${m.W} won the month. ${m.w.He} had the figure written out on a card, and left the card lying about. ${m.L} corrected the spelling.`,
];
const LEVEL: Match[] = [
  (m) => `${m.W} and ${m.L} will each swear to having been ahead, and each can name the night. The crew is making book on it, and the book is thick.`,
  (m) => `Nobody can say who was ahead. ${m.L} won't count Sundays, and ${m.W} did ${m.w.his} best work on one.`,
  (m) => `It came out even between ${m.W} and ${m.L}, to the dollar. It was counted again, twice, at the request of both sides.`,
];
const PAID_UP: Match[] = [
  (m) => `${m.W} and ${m.L} settled up on Saturday in front of everybody, and each bought the room a round and a toast to the other's mother. Somebody cried. Nobody will say who.`,
  (m) => `The bet turned out to be for a supper, and the supper turned out to be for everybody. ${m.W} and ${m.L} split the bill, item by item.`,
  (m) => `The loser was to sing. ${m.W} and ${m.L} sang it together in the end, sooner than hear any more about who had lost. Two people left.`,
];
const CHEATED: Match[] = [
  (m) => `${m.W} ${m.w.he === 'you' ? 'say' : 'says'} ${m.L} fudged the count. ${m.L} says that's what a loser says, and a loser says it loud. The crew has stopped laughing and started picking sides.`,
  (m) => `${m.W} kept the count on one wall and ${m.L} kept it on another, and the walls don't agree. The crew has stopped laughing.`,
  (m) => `${m.L} won the count by one. ${m.W} had the book under a lamp for an hour, and ${m.w.he === 'you' ? 'say' : 'says'} that the one is in a different ink.`,
];
const PRIZE: Match[] = [
  (m) => `${m.K ? `${m.K} gave ${m.W} the better piece and said why, at length` : `${m.W} got the better piece, and was told why, at length`}. ${m.L} clapped. ${m.l.He} meant it, mostly. ${m.l.His} face meant it about ninety percent.`,
  (m) => `${m.K ? `${m.K} gave ${m.W} the better piece` : `${m.W} got the better piece`}. ${m.L} was the first to shake ${m.w.his} hand, and shook it hard enough to be remembered.`,
  (m) => `The better piece went to ${m.W}. ${m.K || 'Everybody'} said that it had been close. ${m.L} asked how close, and was told.`,
];
const THIRD: Match[] = [
  (m) => `The prize went to a third man, a cousin nobody had been watching. ${m.W} and ${m.L} are now having a drink together, which is the only thing ${m.they}'ve agreed on all year.`,
  (m) => `It went to somebody else, who hadn't asked. ${m.W} and ${m.L} sent him a cheese between ${m.they === 'you' ? 'you' : 'them'}, with no card.`,
  (m) => `Neither ${m.W} nor ${m.L} got it. They heard at the same moment, from the same waiter, and split the tip.`,
];
/** How a contest begins: only the ones that are true of these two. */
const FRIENDLY: { so?: (c: Ctx, a: Person, b: Person) => boolean; say: (a: string, b: string, you: boolean, q: Q) => string }[] = [
  { so: ({ w }, a, b) => a.hood === b.hood && Math.abs(a.born - b.born) < 6 * 365, say: (a, b, you) => `${a} and ${b} came up together off the same stoop, and neither will let the other out-earn him by a nickel. It started as a joke. It stopped being one around the time ${you ? 'you' : 'they'} bought the same hat.` },
  { say: (a, b, _you, q) => `${a} and ${b} have a bet on everything. The better car, the better tailor, who gets asked to ${q.mine ? 'your' : `${q.K}'s`} table first. Each says he's winning. The crew keeps the book.` },
  { say: (a, b, you, q) => `${b} has told three people that he's having a better year than ${you ? 'you are' : a}. ${you ? `You've` : `${q.A} has`} told five.` },
  { say: (a, b) => `${a} and ${b} can't go up a flight of stairs together without it being a race. The crew has begun to put money on it.` },
  { so: ({ w }, a, b) => !!spouseOf(w, a) && !!spouseOf(w, b), say: (a, b, you) => `It began with whose wife makes the better gravy. Now ${a} and ${b} will bet each other on anything, and the wives have asked ${you ? 'you both' : 'them'} to leave the gravy out of it.` },
];

// ---------------------------------------------------------------- what the player does about it from the page
const KNOWN: Stood[] = [
  (_q, X) => `You let it be known you saw it ${X}'s way. It was known by lunch.`,
  (_q, X) => `You told one man that ${X} was in the right, and asked him to keep it to himself.`,
  (_q, X, Y) => `You took the chair next to ${X} and stayed in it until closing. ${Y} asked the waiter how long you'd been there.`,
];
const STIRRED: Line[] = [
  (q) => `A word to ${q.A} about what ${q.B} said, and a word to ${q.B} about what ${q.A} said. You improved both a little on the way over. Neither will know where it came from.`,
  (q) => `You asked ${q.A}, in all innocence, if it was true. “If what's true?” said ${q.A}. You told him to forget it.`,
  (q) => `You told a barber, in confidence. It had reached ${q.A} before you'd crossed the street.`,
];
const TRACED: Line[] = [
  () => `Somebody traced it back to you. Both men now know who has been talking, and both want a word, and neither wants it with the other present.`,
  (q) => `${q.A} and ${q.B} compared notes. It's the first thing they've done together since it started. Your name was on both sets.`,
  (q) => `“We've been talking about you,” said ${q.A}. ${q.B} was with him.`,
];

const outfitOf = (w: World, t: Thread): Outfit | undefined => (t.outfit !== undefined ? w.outfits[t.outfit] : undefined);
const sparkOf = (t: Thread): Spark => SPARKS.find((s) => s.key === t.vars.cause) ?? SPARKS[0];
const principals = (c: Ctx, t: Thread): [Person, Person] | undefined => { const a = per(c.w, t.a), b = per(c.w, t.b); return a && b && isAlive(a) && isAlive(b) ? [a, b] : undefined; };
/** The man who has to settle it: the capo over them, else the boss. */
const settler = (c: Ctx, t: Thread): Person | undefined => [t.c, outfitOf(c.w, t)?.boss].map((id) => per(c.w, id)).find((x) => isAlive(x) && !isJailed(c.w, x) && x.id !== t.a && x.id !== t.b);
/** Is the player close enough to be asked to take a side: in the crew of one of them, or the man over them? */
function asked(c: Ctx, t: Thread): boolean {
  const p = me(c), pr = principals(c, t);
  if (!p || !pr || isMe(c, pr[0]) || isMe(c, pr[1]) || p.outfitId !== t.outfit || isJailed(c.w, p)) return false;
  const [a, b] = pr;
  if (above(c, t, a, b)) return true;
  return (p.capo !== undefined && (p.capo === a.capo || p.capo === b.capo)) || loyalty(c.w, p.id, a.id) >= 20 || loyalty(c.w, p.id, b.id) >= 20;
}
/** The player is over the two of them: it comes up the stairs to him. */
const above = (c: Ctx, t: Thread, a: Person, b: Person) => { const p = me(c); return p.id === t.c || p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'consigliere' || a.capo === p.id || b.capo === p.id; };
const toneOf = (t: Thread) => String(t.vars.tone ?? 'bitter');
const traitPush = (p: Person, ...ts: string[]) => ts.some((x) => has(p, x)) ? 2 : 0;
/** Everything that the words of this quarrel need to know. */
function quarrel(c: Ctx, t: Thread, a: Person, b: Person): Q {
  const { w } = c, sp = sparkOf(t), k = settler(c, t), mine = isMe(c, k), n = num(t, 'n', price(w, 100));
  const A = a.first !== b.first ? a.first : a.last !== b.last ? a.last : nm(a), B = a.first !== b.first ? b.first : a.last !== b.last ? b.last : nm(b);
  const K = mine ? 'you' : k ? nm(k) : 'the old man', K1 = mine ? 'you' : !k ? K : k.first === A || k.first === B ? k.last : k.first;
  const x = per(w, num(t, 'who', -1));
  return {
    a, b, A, B, AA: nm(a), BB: nm(b), x, X: first(x), v: String(t.vars.v ?? ''), job: String(t.vars.job ?? ''), n: sum(n), more: sum(Math.round(n * 0.14) * 10), word: String(t.vars.word ?? ''), y: year(w),
    k, mine, K, K1, he: mine ? 'you' : k ? he(k) : 'he', He: mine ? 'You' : k ? He(k) : 'He', his: mine ? 'your' : k ? his(k) : 'his', him: mine ? 'you' : k ? him(k) : 'him',
    top: outfitOf(w, t)?.boss === w.player.charId, was: sp.was,
  };
}
/** Blows between two men of one outfit, out the back: a week in bed and a long memory. It is not a deed the whole street answers for,
 *  because the street's own rules for a slap or a beating make a murderous grudge of it, and a quarrel in a crew is not that. */
export function scuffle(c: Ctx, x: Person, y: Person, hard: boolean) {
  y.health = Math.max(5, y.health - c.rng.int(hard ? 8 : 2, hard ? 20 : 6));
  remember(c.w, y.id, x.id, { kind: 'wound', act: 'scuffled', w: hard ? 14 : 8 });
  remember(c.w, x.id, y.id, { kind: 'wound', act: 'scuffled', w: hard ? 6 : 4 });
}

// ---------------------------------------------------------------- who falls out, and over what
/** The quarrels these two have had, the last one first. */
const past = (w: World, a: Person, b: Person) => threadsOf(w).filter((t) => t.kind === 'rivalry' && ((t.a === a.id && t.b === b.id) || (t.a === b.id && t.b === a.id))).sort((x, y) => y.since - x.since);
/** Men who have just been through it leave each other alone for a year and a half: somebody else has his turn. */
const REST = 550;
/** Something for these two to fall out over: true of them, never the same thing twice, and not what the last eight pairs in the outfit had. */
function causeFor(c: Ctx, a: Person, b: Person, o: Outfit): { sp: Spark; kept: Record<string, number | string> } | undefined {
  const { w, rng } = c;
  const had = new Set(past(w, a, b).map((t) => t.vars.cause));
  const acts = new Set([...(getRel(w, a.id, b.id)?.mems ?? []), ...(getRel(w, b.id, a.id)?.mems ?? [])].map((m) => m.act));
  const lately = threadsOf(w).filter((t) => t.kind === 'rivalry' && t.outfit === o.id).sort((x, y) => y.since - x.since).slice(0, 8).map((t) => t.vars.cause);
  const open = SPARKS.flatMap((sp) => { const kept = sp.p && !had.has(sp.key) && !acts.has(sp.act) ? (sp.so ? sp.so(c, a, b, o) : {}) : undefined; return kept ? [{ sp, kept }] : []; });
  const fresh = open.filter((x) => !lately.includes(x.sp.key));
  return rng.weighted(fresh.length ? fresh : open, ({ sp }) => sp.p * (1 + (sp.like?.[0].some((x) => has(a, x)) ? 1 : 0) + (sp.like?.[1].some((x) => has(b, x)) ? 1 : 0)));
}

const rivalry: Arc = {
  kind: 'rivalry', noun: 'A rivalry', cap: 7,
  name: (c, t) => { const pr = principals(c, t); return pr ? (isMe(c, pr[0]) ? `You and ${first(pr[1])}` : isMe(c, pr[1]) ? `You and ${first(pr[0])}` : `${first(pr[0])} and ${first(pr[1])}`) : 'A rivalry'; },
  line: (c, t) => {
    const pr = principals(c, t);
    if (!pr) return 'It has run its course.';
    const q = quarrel(c, t, ...pr), who = isMe(c, q.a) ? `You and ${q.B}` : `${q.A} and ${q.B}`;
    if (toneOf(t) === 'friendly') return `${who} are at it again, and the crew is selling tickets. ${t.stage === 'prize' ? 'Somebody will have to choose.' : 'Neither will give an inch.'}`;
    const sa = num(t, 'sa'), sb = num(t, 'sb');
    const say = {
      spark: [`it's over ${q.was}, and it's still going round the room`, `they aren't speaking, on account of ${q.was}`, `it was ${q.was}, and it gets bigger every time it's told`],
      sides: [`the crew is picking seats${sa + sb ? `, ${sa} and ${sb} of them` : ''}`, `it's about who sits with whom now, and it began with ${q.was}`, `people have begun to say who they're for${sa + sb ? `, and it's ${sa} to ${sb}` : ''}`],
      test: [`${q.mine ? `you've` : `${q.K} has`} heard enough about ${q.was}, and it's going to have to be settled`, `still ${q.was}, and somebody will have to do something`, `it has got past ${q.was}, and it's getting in the way of the work`],
    }[t.stage] ?? ['any day now', `it's coming to a head, over ${q.was}`, `it only wants somebody to say “${q.was}”`];
    return `${who}: ${vary(t, 'line', say)}.`;
  },
  mine: (c, t) => isMe(c, per(c.w, t.a)) || isMe(c, per(c.w, t.b)),
  over: (c, t) => {
    const pr = principals(c, t);
    if (!pr) return 'one of them is gone';
    if (pr.some((x) => x.outfitId !== t.outfit || x.rank === 'none')) return 'one of them left';
    if (t.stage !== 'prize' && pr.some((x) => isJailed(c.w, x))) return undefined;
    return undefined;
  },
  seed: (c) => {
    const { w, rng } = c;
    const p = me(c);
    if (!p || !isAlive(p)) return;
    const live1 = Object.values(w.outfits).filter((o) => !o.dissolved);
    const mine = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
    const picks: Outfit[] = [];
    if (mine && rng.chance(0.4)) picks.push(mine);
    const other = live1.filter((o) => o.id !== mine?.id);
    if (other.length && rng.chance(0.12)) picks.push(rng.pick(other));
    for (const o of picks) {
      const here = live(w, 'rivalry').filter((t) => t.outfit === o.id).length;
      if (here >= (o.id === mine?.id ? 3 : 1)) continue;
      const busy = new Set<number>(); for (const t of live(w, 'rivalry')) { busy.add(t.a); if (t.b !== undefined) busy.add(t.b); }
      const m = members(w, o).filter((q) => q.tier === 'full' && q.sex === 'm' && q.rank !== 'boss' && !isJailed(w, q) && age(w, q) >= 18 && !busy.has(q.id));
      if (m.length < 4) continue;
      const pairs: { a: Person; b: Person; h: number; s: number; fr: number }[] = [];
      for (let i = 0; i < 26; i++) {
        const a = rng.pick(m), b = rng.pick(m);
        if (a.id === b.id || (a.rank !== b.rank && !(a.rank === 'associate' && b.rank === 'soldier') && !(a.rank === 'soldier' && b.rank === 'associate'))) continue;
        if (past(w, a, b).some((t) => w.day - (t.done ?? w.day) < REST)) continue;
        const h = Math.max(hatred(w, a.id, b.id), hatred(w, b.id, a.id));
        const fr = traitPush(a, 'proud', 'ambitious', 'hotblooded') + traitPush(b, 'proud', 'ambitious', 'hotblooded') + (a.capo === b.capo ? 2 : 0) + (Math.abs(a.standing - b.standing) <= 8 ? 2 : 0) + (a.ambition.kind === 'rise' && b.ambition.kind === 'rise' ? 2 : 0);
        pairs.push({ a, b, h, fr, s: 1 + h * 0.8 + fr });
      }
      const pick = rng.weighted(pairs, (x) => x.s);
      if (!pick || between(w, 'rivalry', pick.a.id, pick.b.id)) continue;
      let { a, b } = pick;
      const mutual = (getRel(w, a.id, b.id)?.f.affection ?? 0) >= 12 && (getRel(w, b.id, a.id)?.f.affection ?? 0) >= 12;
      const friendly = pick.h < 8 && rng.chance(mutual ? 0.7 : 0.22);
      // the one who was wronged is a; if the player is one of them, he is a
      if (isMe(c, b) || (!isMe(c, a) && hatred(w, b.id, a.id) > hatred(w, a.id, b.id))) [a, b] = [b, a];
      const cause = friendly ? undefined : causeFor(c, a, b, o);
      if (!friendly && !cause) continue;
      const over = (a.capo !== undefined && w.people[a.capo] && isAlive(w.people[a.capo]) ? a.capo : o.boss);
      const last = past(w, a, b).find((t) => toneOf(t) !== 'friendly');
      const t = openThread(c, 'rivalry', { a: a.id, b: b.id, c: over, outfit: o.id, stage: friendly ? 'contest' : 'spark', wait: [25, 70], heat: friendly ? 6 : 14, vars: { tone: friendly ? 'friendly' : 'bitter', cause: cause?.sp.key ?? 'contest', sa: 0, sb: 0, ...cause?.kept, ...(cause && last ? { prev: sparkOf(last).was } : {}) } });
      const q = quarrel(c, t, a, b);
      if (cause) { const { sp } = cause; remember(w, a.id, b.id, { kind: sp.kind, act: sp.act, w: sp.w, witnesses: sp.kind === 'humiliation' ? 3 : 0 }); say(c, t, isMe(c, a) ? sp.second(q) : sp.third(q)); }
      else { remember(w, a.id, b.id, { kind: 'esteem', act: 'rivalled', w: 6 }); remember(w, b.id, a.id, { kind: 'esteem', act: 'rivalled', w: 6 }); say(c, t, anew(c, 'riv.friends', FRIENDLY.filter((f) => !f.so || f.so(c, a, b)).map((f) => f.say(isMe(c, a) ? 'you' : q.AA, q.BB, isMe(c, a), q)))); }
    }
  },
  beat: (c, t) => {
    const { w } = c;
    const pr = principals(c, t), o = outfitOf(w, t);
    if (!pr || !o) return undefined;
    const [a, b] = pr;
    const boss = settler(c, t);
    const sp = sparkOf(t);
    const you = isMe(c, a);
    const q = quarrel(c, t, a, b);

    // ------------------------------------------------ friendly: a contest the whole crew enjoys
    if (toneOf(t) === 'friendly') {
      const two = (x: Person, y: Person): Two => ({ W: isMe(c, x) ? 'you' : nm(x), L: isMe(c, y) ? 'you' : nm(y), w: YOU(isMe(c, x)), l: YOU(isMe(c, y)), K: q.mine || !q.k ? '' : q.K, they: you ? 'you' : 'they' });
      const mk = (key: string, label: string, wt: number, salt: string, list: Match[], m: Two, f: (c2: Ctx) => void, next: string, wait: [number, number]): TOpt => ({ key, label, w: wt, run: (c2) => { f(c2); go(c2, t, next, wait); return anew(c2, `riv.${salt}`, list)(m); } });
      if (t.stage === 'contest') return { stamp: 'THE CLUB', art: 'cards', title: 'Who is ahead', text: '', opts: [
        mk('a', `${first(a)} had the better month`, 1, 'ahead', AHEAD, two(a, b), () => { esteem(w, b, a, 'out_earned_him', 4); a.standing += 1; }, 'wager', [30, 60]),
        mk('b', `${first(b)} had the better month`, 1, 'ahead', AHEAD, two(b, a), () => { esteem(w, a, b, 'out_earned_him', 4); b.standing += 1; }, 'wager', [30, 60]),
        mk('even', 'Neither will say who was ahead', 1, 'level', LEVEL, two(a, b), () => heatBy(t, 4), 'wager', [30, 60]),
      ] };
      if (t.stage === 'wager') return { stamp: 'THE CLUB', art: 'cards', title: 'The bet', text: '', opts: [
        mk('good', 'It stays a game', 3, 'paid', PAID_UP, two(a, b), () => { bond(w, a, b, 'ran_each_other_hard', 6); bond(w, b, a, 'ran_each_other_hard', 6); }, 'prize', [40, 90]),
        mk('sour', 'Somebody cheats', 1, 'cheat', CHEATED, two(a, b), () => { slight(w, a, b, 'fudged_the_count', 8); heatBy(t, 20); t.vars.tone = 'bitter'; t.vars.cause = 'bet'; }, 'sides', [20, 40]),
      ] };
      return { stamp: 'THE CLUB', art: 'table', title: 'The prize', text: '', opts: [
        mk('a', `The old man notices ${first(a)}`, 1, 'prize', PRIZE, two(a, b), () => { a.standing += 2; esteem(w, b, a, 'earned_it', 6); close(c, t, 'a won', 'It ended well. They are still friends.'); }, 'done', [1, 1]),
        mk('b', `The old man notices ${first(b)}`, 1, 'prize', PRIZE, two(b, a), () => { b.standing += 2; esteem(w, a, b, 'earned_it', 6); close(c, t, 'b won', 'It ended well. They are still friends.'); }, 'done', [1, 1]),
        mk('sour', 'The prize goes to someone else, and they both mind', 1, 'third', THIRD, two(a, b), () => { close(c, t, 'moved on'); }, 'done', [1, 1]),
      ] };
    }

    // ------------------------------------------------ bitter, and the player is in it
    if (you) {
      const nerve = skill(a, 'nerve'), pres = skill(a, 'presence'), cun = skill(a, 'cunning');
      const tell = (c2: Ctx, salt: string, list: Line[]) => anew(c2, `riv.my.${salt}`, list)(q);
      if (t.stage === 'spark') return {
        stamp: 'THE CREW', art: 'bar', me: true, title: sp.title, text: `${sp.second(q)} ${vary(t, 'small', SMALL)(q)}`,
        opts: [
          { key: 'swallow', label: 'Swallow it, for now', hint: 'Nobody can say you started it. A man who swallows is either wise or weak, and the crew decides which.', w: 3,
            run: (c2) => { heatBy(t, 4); go(c2, t, 'sides', [30, 60]); return tell(c2, 'swallow', SWALLOWED); } },
          { key: 'answer', label: 'Answer him then and there', hint: `Nerve ${nerve}. The crew will see what you do, and so will he.`, w: 1, facts: { odds: pct(0.5 + (nerve - 8) * 0.04), basis: `Nerve ${nerve}`, good: 'the crew sees a man who answers', bad: 'you look like a man who has lost his temper' },
            run: (c2) => { const ok = dice(c2, pct(0.5 + (nerve - 8) * 0.04)); slight(c2.w, b, a, 'answered_back', 5); heatBy(t, 16); go(c2, t, 'sides', [20, 45]); a.standing += ok ? 1 : -1; return ok ? tell(c2, 'answer', ANSWERED) : tell(c2, 'crack', CRACKED); } },
          { key: 'capo', label: 'Take it to your capo', hint: 'A man who goes to his capo does not need to go to the street. Some call that sense. Some call it running to mamma.', w: 1,
            run: (c2) => { const s = settler(c2, t), likes = !!s && loyalty(c2.w, s.id, a.id) >= loyalty(c2.w, s.id, b.id); if (s) { if (likes) { esteem(c2.w, s, a, 'came_to_him', 6); heatBy(t, -8); } else { slight(c2.w, s, a, 'complained', 5); heatBy(t, 4); } } go(c2, t, 'sides', [30, 60]); return !s ? 'There was nobody to go to.' : likes ? tell(c2, 'heard', HEARD) : tell(c2, 'unheard', UNHEARD); } },
          { key: 'remember', label: 'Say nothing and remember it', hint: 'It goes in a ledger nobody sees. It comes out when it comes out, and it comes out with interest.', w: 1,
            run: (c2) => { remember(c2.w, a.id, b.id, { kind: 'wound', act: sp.act, w: 10 }); heatBy(t, 6); go(c2, t, 'sides', [30, 60]); return tell(c2, 'noted', NOTED); } },
        ],
      };
      if (t.stage === 'sides') {
        const [title, seats] = vary(t, 'seats', SEATS);
        return { stamp: 'THE CREW', art: 'table', me: true, title, text: seats(q),
          opts: [
            { key: 'court', label: 'Buy the quiet ones a round', hint: 'A hundred and twenty dollars. The quiet ones are the ones who count, and they like a free drink.', w: 2, run: (c2) => { a.wealth = Math.max(0, a.wealth - 120); bump(t, 'sa', 2); heatBy(t, 4); go(c2, t, 'test', [30, 60]); return tell(c2, 'treat', TREATED); } },
            { key: 'loud', label: 'Make them say whose side they are on', hint: 'You will learn who your friends are. You will also make a few enemies, free of charge.', w: 1, run: (c2) => { bump(t, 'sa', 1); bump(t, 'sb', 1); heatBy(t, 14); go(c2, t, 'test', [20, 45]); return tell(c2, 'count', COUNTED); } },
            { key: 'work', label: 'Ignore it and out-work him', hint: 'The oldest answer. It is slow.', w: 2, run: (c2) => { a.standing += 1; heatBy(t, -4); go(c2, t, 'test', [40, 80]); return tell(c2, 'work', WORKED); } },
          ],
        };
      }
      if (t.stage === 'test') {
        const [title, job] = vary(t, 'job', JOBS);
        return { stamp: 'THE CREW', art: 'car', me: true, title, text: `${sp.still(q)} ${job(q)}`,
          opts: [
            { key: 'coop', label: 'Do the job like nothing happened', hint: 'It costs you nothing but the taste in your mouth.', w: 3, run: (c2) => { if (boss) esteem(c2.w, boss, a, 'kept_his_head', 6); bond(c2.w, a, b, 'worked_the_job', 4); heatBy(t, -20); go(c2, t, 'break', [20, 40]); return tell(c2, 'coop', TOGETHER); } },
            { key: 'sabotage', label: 'Make him look bad', hint: `Cunning ${cun}. If you're caught, he'll know, and so will the capo.`, w: 1, facts: { odds: pct(0.5 + (cun - 8) * 0.04), basis: `Cunning ${cun}`, good: 'he looks careless and you look steady', bad: 'you are found out, and the capo sees what you are' },
              run: (c2) => { if (dice(c2, pct(0.5 + (cun - 8) * 0.04))) { b.standing -= 2; heatBy(t, 10); go(c2, t, 'break', [20, 40]); return tell(c2, 'blame', BLAMED); } if (boss) slight(c2.w, boss, a, 'caught_out', 8); a.standing -= 2; heatBy(t, 14); go(c2, t, 'break', [20, 40]); return tell(c2, 'caught', CAUGHT); } },
            { key: 'refuse', label: 'Say you will not work with him', hint: `It says what it says, and it won't be forgotten.`, w: 0.5, run: (c2) => { if (boss) slight(c2.w, boss, a, 'refused_orders', 7); heatBy(t, 12); go(c2, t, 'break', [20, 40]); return tell(c2, 'refuse', REFUSED); } },
          ],
        };
      }
      const hotNow = t.heat >= 55, [title, now] = hotNow ? vary(t, 'hot', HOT) : vary(t, 'cold', COLD);
      const sitOdds = (w2: World) => pct(0.5 + (pres - 8) * 0.03 + (boss ? loyalty(w2, boss.id, a.id) / 80 : 0));
      return {
        stamp: 'THE CREW', art: 'alley', me: true, title, text: now(q),
        opts: hotNow ? [
          { key: 'fight', label: 'Have it out', hint: `Nerve ${nerve}. Somebody gets hurt, and the capo hears before breakfast.`, w: 1, facts: { odds: pct(0.5 + (nerve - skill(b, 'nerve')) * 0.04), basis: `Nerve ${nerve} against his ${skill(b, 'nerve')}`, good: 'he is the one who goes home with it, and the room remembers who was left standing', bad: 'you are' },
            run: (c2) => { const win = dice(c2, pct(0.5 + (nerve - skill(b, 'nerve')) * 0.04)); if (win) beating(c2, a, b); else beating(c2, b, a); bump(t, 'blows', 1); if (win) a.standing += 2; close(c2, t, win ? 'won' : 'lost', win ? 'You won it.' : 'He won it.'); return win ? tell(c2, 'won', WON) : tell(c2, 'lost', LOST); } },
          { key: 'sitdown', label: 'Ask the capo to sit the two of you down', hint: 'Presence, and what the capo thinks of you. It is not weakness if it is done well.', w: 2, facts: { odds: sitOdds(w), basis: `Presence ${pres}, and what ${boss ? first(boss) : 'he'} thinks of you`, good: 'it ends with a handshake and a bad taste', bad: 'he takes a side and it is not yours' },
            run: (c2) => { if (dice(c2, sitOdds(c2.w))) { reconcile(c2, a, b, 'at the capo\'s table'); close(c2, t, 'settled', 'You sat down and shook hands.'); return tell(c2, 'settled', SETTLED); } heatBy(t, 10); if (boss) slight(c2.w, boss, a, 'could_not_settle', 5); close(c2, t, 'cold'); return tell(c2, 'ruled', RULED); } },
          { key: 'walk', label: 'Walk away', hint: 'It ends the night. It does not end it.', w: 1, run: (c2) => { remember(c2.w, a.id, b.id, { kind: 'humiliation', act: 'walked_away', w: has(a, 'proud') ? 12 : 6, witnesses: 8 }); a.standing -= 1; close(c2, t, 'walked'); return tell(c2, 'walk', WALKED); } },
        ] : [
          { key: 'quiet', label: 'Let it lie', hint: 'The quarrel stays between you, cold.', w: 2, run: (c2) => { close(c2, t, 'cold', 'It went quiet. It did not go away.'); return tell(c2, 'lay', LAY); } },
          { key: 'sitdown', label: 'Make the first move and offer your hand', hint: 'Presence. A man who offers his hand first is either big or soft, and it depends on the hand.', w: 1, facts: { odds: pct(0.5 + (pres - 8) * 0.04), basis: `Presence ${pres}`, good: 'it ends, and you are the one who ended it', bad: 'he takes it as weakness' },
            run: (c2) => { if (dice(c2, pct(0.5 + (pres - 8) * 0.04))) { reconcile(c2, a, b, 'over a drink'); esteem(c2.w, b, a, 'offered_his_hand', 8); close(c2, t, 'settled', 'You made the first move.'); return tell(c2, 'taken', TAKEN); } slight(c2.w, b, a, 'took_it_for_weakness', 6); close(c2, t, 'cold'); return tell(c2, 'nottaken', NOT_TAKEN); } },
        ],
      };
    }

    // ------------------------------------------------ bitter, among other men (the player may be asked to take a side)
    const hot = (x: Person) => traitPush(x, 'hotblooded', 'proud', 'vindictive');
    const cool = (x: Person) => traitPush(x, 'cautious', 'forgiving', 'humble', 'merciful');
    if (asked(c, t) && (t.stage === 'spark' || t.stage === 'test')) {
      const p = me(c), first1 = t.stage === 'spark', up = above(c, t, a, b), next = first1 ? 'sides' : 'break';
      const loyA = loyalty(w, p.id, a.id), loyB = loyalty(w, p.id, b.id), pres = skill(p, 'presence');
      const odds = (w2: World) => pct(0.45 + (pres - 8) * 0.035 + (w2.people[p.id].standing - Math.max(a.standing, b.standing)) / 100);
      const side = (c2: Ctx, x: Person, y: Person, k: 'a' | 'b') => {
        const p2 = me(c2)!;
        esteem(c2.w, x, p2, 'took_his_side', 8); slight(c2.w, y, p2, 'took_the_others_side', 6); bump(t, `s${k}`, 2); heatBy(t, 8); go(c2, t, next, [25, 50]); took(c2, t, k);
        return anew(c2, `riv.${first1 ? 'stood' : 'stood2'}`, first1 ? STOOD : STOOD_LATER)(q, k === 'a' ? q.A : q.B, k === 'a' ? q.B : q.A);
      };
      // what he said the last time: it's what they both remember
      const m = fmtMonth(num(t, 'tookAt')).split(' ')[0], X = t.vars.took === 'b' ? q.B : q.A, Y = X === q.A ? q.B : q.A;
      const then = first1 || !t.vars.took ? '' : t.vars.took === 'stay' ? vary(t, 'then', STAYED)(m) : t.vars.took === 'heads' ? vary(t, 'then', TRIED)(m) : vary(t, 'then', SIDED)(X, Y, m);
      const how = vary(t, 'how', first1 ? (up ? STAIRS : ROOM) : up ? STAIRS_LATER : ROOM_LATER)(q);
      return {
        stamp: 'THE CREW', art: 'bar', me: true, title: first1 ? sp.title : vary(t, 'title', [`Still about ${q.was}`, 'The same two', `${q.A} or ${q.B}`, 'It has grown', 'Not settled yet']),
        text: first1 ? `${sp.third(q)}${t.vars.prev ? ` They'd got over ${t.vars.prev} by then, or said they had.` : ''} ${how}` : [sp.since(q), then, how].filter(Boolean).join(' '),
        opts: [
          { key: 'a', label: `Stand with ${q.A}`, hint: `${q.A} won't forget it. Neither will ${q.B}.`, w: loyA >= loyB ? 2 : 1, run: (c2) => side(c2, a, b, 'a') },
          { key: 'b', label: `Stand with ${q.B}`, hint: `${q.B} won't forget it. Neither will ${q.A}.`, w: loyB > loyA ? 2 : 1, run: (c2) => side(c2, b, a, 'b') },
          { key: 'heads', label: 'Knock their heads together', hint: `Presence ${pres}. It works if they respect you. If they don't, you're the third fool in the argument.`, w: 1, facts: { odds: odds(w), basis: `Presence ${pres}, and where you stand with them`, good: 'they shake hands and owe you for it', bad: 'both of them think less of you for trying' },
            run: (c2) => { if (dice(c2, odds(c2.w))) return shake(c2, t, a, b, q); const p2 = me(c2)!; slight(c2.w, a, p2, 'meddled', 4); slight(c2.w, b, p2, 'meddled', 4); heatBy(t, 8); go(c2, t, next, [25, 50]); took(c2, t, 'heads'); return anew(c2, 'riv.noshake', NO_SHAKE)(q); } },
          { key: 'stay', label: 'Stay out of it', hint: 'Nobody can say you took a side. Nobody will say you did not, either.', w: 2, run: (c2) => { heatBy(t, 5); go(c2, t, next, [25, 50]); took(c2, t, 'stay'); return up ? anew(c2, 'riv.left', LEFT_IT)(q) : anew(c2, 'riv.out', OUT_OF_IT)(q); } },
        ],
      };
    }
    // in his own words nobody "steps in" who didn't: when the man over them is the reader, and he wasn't asked, it was somebody else
    const them: Q = q.mine ? { ...q, K: `an uncle of somebody's`, K1: 'the uncle', he: 'he', He: 'He', his: 'his', him: 'him' } : q;
    const mk = (key: string, label: string, wt: number, f: (c2: Ctx) => string, next: string, wait: [number, number]): TOpt => ({ key, label, w: wt, run: (c2) => { const out = f(c2); if (!t.done) go(c2, t, next, wait); return out; } });
    if (t.stage === 'spark') return { stamp: 'THE CREW', art: 'bar', title: 'A thing was said', text: '', opts: [
      mk('swallow', 'He swallows it', 1 + cool(a), (c2) => { heatBy(t, 4); return anew(c2, 'riv.letgo', LET_GO)(them); }, 'sides', [30, 60]),
      mk('answer', 'He answers it in the street', 1 + hot(a), (c2) => { heatBy(t, 18); remember(c2.w, b.id, a.id, { kind: 'slight', act: 'answered_back', w: 5 }); return anew(c2, 'riv.back', SAID_BACK)(them); }, 'sides', [20, 40]),
      mk('capo', 'He goes to the capo', 1 + traitPush(a, 'cautious'), (c2) => { const s = settler(c2, t); heatBy(t, -4); if (s) esteem(c2.w, s, a, 'came_to_him', 4); return anew(c2, 'riv.up', WENT_UP)(them); }, 'sides', [30, 55]),
    ] };
    if (t.stage === 'sides') return { stamp: 'THE CREW', art: 'table', title: 'Sides', text: '', opts: [
      mk('divide', 'The crew divides', 3, (c2) => { bump(t, 'sa', c2.rng.int(1, 3)); bump(t, 'sb', c2.rng.int(1, 3)); heatBy(t, 12); return anew(c2, 'riv.split', SPLIT_ROOM)(them, numberWord(num(t, 'sa')), numberWord(num(t, 'sb'))); }, 'test', [25, 55]),
      mk('hush', 'The capo shuts it down, for now', 1 + cool(b), (c2) => { heatBy(t, -10); return anew(c2, 'riv.hush', HUSHED)(them); }, 'test', [40, 90]),
    ] };
    if (t.stage === 'test') return { stamp: 'THE CREW', art: 'car', title: 'The capo steps in', text: '', opts: [
      mk('sitdown', 'He sits them down', 1 + (boss && loyalty(w, a.id, boss.id) > 10 ? 2 : 0) + (t.heat < 50 ? 2 : 0), (c2) => { reconcile(c2, a, b, 'at the capo\'s table'); close(c2, t, 'settled', 'They shook hands.'); news(c2, t, anew(c2, 'riv.satnews', SAT_NEWS)(them), 1); return anew(c2, 'riv.sat', SAT)(them); }, 'break', [10, 20]),
      mk('split', 'He sends one of them to another crew', 1, (c2) => { const other = members(c2.w, o).filter((x) => x.rank === 'capo' && x.id !== boss?.id && x.id !== b.id)[0]; if (other) b.capo = other.id; close(c2, t, 'parted', other ? 'One of them was moved.' : 'They were kept apart.'); return other ? anew(c2, 'riv.moved', MOVED)(them, S(c2, other)) : anew(c2, 'riv.apart', KEPT_APART)(them); }, 'break', [10, 20]),
      mk('fester', 'Nothing is done, and it festers', 2 + Math.round(t.heat / 25), (c2) => { heatBy(t, 14); return anew(c2, 'riv.fester', FESTERS)(them); }, 'break', [25, 50]),
    ] };
    return { stamp: 'THE CREW', art: 'alley', title: 'It comes to a head', text: '', opts: [
      mk('fight', 'They have it out', 1 + Math.round(t.heat / 20) + hot(a) + hot(b), (c2) => { const x = hot(a) >= hot(b) ? a : b, y = x === a ? b : a; const hard = skill(x, 'nerve') + skill(y, 'nerve') >= 26; scuffle(c2, x, y, hard); close(c2, t, 'blows', 'They came to blows.'); news(c2, t, anew(c2, 'riv.blownews', BLOWS_NEWS)(them, x, y), 2, false, `${nm(x)} and ${nm(y)} settled it behind the club`); return anew(c2, 'riv.blows', BLOWS)(them, x, y, hard, !!spouseOf(c2.w, y)); }, 'done', [1, 1]),
      mk('cold', 'It goes cold', 2 + cool(a) + cool(b), (c2) => { remember(c2.w, a.id, b.id, { kind: 'slight', act: 'cold_shoulder', w: 4 }); close(c2, t, 'cold', 'It went cold.'); return anew(c2, 'riv.cold', WENT_COLD)(them); }, 'done', [1, 1]),
      mk('plot', 'One of them decides to settle it for good', t.heat >= 70 && (has(a, 'ruthless') || has(a, 'vindictive')) && hatred(w, a.id, b.id) >= 40 ? 2 : 0, (c2) => { startScheme(c2, 'beating', a, b, 'the quarrel', { noRecruit: true }); close(c2, t, 'plot', 'One of them decided.'); return anew(c2, 'riv.plot', PLOTS)(them); }, 'done', [1, 1]),
    ] };
  },
  acts: (c, t) => {
    const pr = principals(c, t), p = me(c);
    if (!pr || !p || toneOf(t) === 'friendly' || isMe(c, pr[0]) || isMe(c, pr[1])) return [];
    const [a, b] = pr;
    const q = quarrel(c, t, a, b);
    const near = p.outfitId === t.outfit;
    const pres = skill(p, 'presence'), cun = skill(p, 'cunning');
    const side = (c2: Ctx, x: Person, y: Person, k: 'a' | 'b') => { esteem(c2.w, x, p, 'took_his_side', 8); slight(c2.w, y, p, 'took_the_others_side', 5); bump(t, `s${k}`, 1); heatBy(t, 5); took(c2, t, k); return anew(c2, 'riv.known', KNOWN)(q, k === 'a' ? q.A : q.B, k === 'a' ? q.B : q.A); };
    return [
      { key: 'sa', label: `Stand with ${q.A}`, hint: `${q.A} will remember. ${q.B} will, too. 1h.`, hours: 1, off: !near, req: !near ? 'Not your outfit' : undefined, run: (c2) => side(c2, a, b, 'a') },
      { key: 'sb', label: `Stand with ${q.B}`, hint: `${q.B} will remember. ${q.A} will, too. 1h.`, hours: 1, off: !near, req: !near ? 'Not your outfit' : undefined, run: (c2) => side(c2, b, a, 'b') },
      { key: 'heads', label: 'Sit them down', hint: `Presence ${pres}. It works if they respect you. 2h.`, hours: 2, off: !near, req: !near ? 'Not your outfit' : undefined,
        run: (c2) => { if (dice(c2, pct(0.4 + (pres - 8) * 0.035 + (p.standing - Math.max(a.standing, b.standing)) / 100))) return shake(c2, t, a, b, q); heatBy(t, 8); took(c2, t, 'heads'); return anew(c2, 'riv.noshake', NO_SHAKE)(q); } },
      { key: 'stir', label: 'Feed it', hint: `Cunning ${cun}. A word in the right ear makes a quarrel bigger. If you are found out, both of them will know. 1h.`, hours: 1,
        run: (c2) => { heatBy(t, 12); if (!dice(c2, pct(0.6 + (cun - 8) * 0.03))) { slight(c2.w, a, p, 'stirred_it', 8); slight(c2.w, b, p, 'stirred_it', 8); return anew(c2, 'riv.traced', TRACED)(q); } return anew(c2, 'riv.stirred', STIRRED)(q); } },
    ] satisfies TAct[];
  },
};
/** What the player did about it is kept in the quarrel, with the day: the next letter goes back to it. */
function took(c: Ctx, t: Thread, how: 'a' | 'b' | 'heads' | 'stay') { t.vars.took = how; t.vars.tookAt = c.w.day; }
/** He made them shake hands. */
function shake(c: Ctx, t: Thread, a: Person, b: Person, q: Q): string {
  const p = me(c)!;
  reconcile(c, a, b, 'at your insistence'); esteem(c.w, a, p, 'settled_it', 8); esteem(c.w, b, p, 'settled_it', 8); close(c, t, 'settled', 'You settled it.');
  return anew(c, 'riv.shook', SHOOK)(q);
}
registerArc(rivalry);
