// What each of the seven is like at a table. Whoever really sits there gets one of these by what they're like (`fits`), and keeps it for ten
// months: a line for the notebook on the first day, a sound that the tape has got and the transcript can't put a name to, what they'd do if they
// could begin again, a line for each season, what they're doing when everybody else has gone for their coat, and one thing that nobody else at that
// table could offer you. If they've nothing to hide it goes one way, and if they're the one who's dealing it goes another (`offer`).
import { ageOf } from '../../scenes/eightfacts';
import { has, P, type Person, type World } from '../../kit';

export interface Habit {
  fits: (p: Person, w: World) => number;
  /** For the notebook, in September. {one} is whoever it is. */
  note: string;
  /** What can be heard on the tape, as the government has typed it. */
  tape: string;
  dream: string;
  /** What they do when you've asked them, by themselves, if it's them. It isn't. */
  hurt: string;
  /** October, January, April. */
  months: readonly [string, string, string];
  /** You come up to them in the evening. {who} is whoever it is. */
  eve: string;
  /** The thing that only they can offer, how it goes, and what it leaves in the notebook. */
  offer: { say: string; hint: string; noise?: string; fine: string; clear: string; bad: string; proof: string };
  /** If the note went by way of them. */
  hand: string;
}
const t = (p: Person, ...ks: string[]) => ks.filter((k) => has(p, k)).length * 6;
const small = (p: Person, w: World) => (p.children ?? []).some((c) => { const q = P(w, c); return !!q && q.died === undefined && ageOf(w, q) > 4 && ageOf(w, q) < 13; });
export const HABITS: Record<string, Habit> = {
  food: {
    fits: (p) => 1 + t(p, 'greedy', 'proud', 'glutton'), note: `{one} says that it isn't ham.`, tape: `somebody who says "You call that a meatball?"`,
    dream: `"A place with eight tables," says {one}, "and I'd throw people out of it."`,
    hurt: `{one.He} puts down half a sandwich on the edge of the basin. You've never seen {one.him} leave half of anything. "I thought you'd come in here about the ham," {one.he} says.`,
    months: [`Has written to the caterer. Has had no answer.`, `Has asked the judge, through a lawyer, whether soup is a privilege.`, `Is holding a slice up to the window. You can see the flag through it.`],
    eve: `{who.name} has the board from lunch on {who.his} knee, and is wrapping what's left on it in the Clarion. "You look terrible," {who.he} says.`,
    offer: {
      say: `Go home with {who.him}, and be fed.`, hint: `{who.He} has been asking since the first week. You'd need a belt with some holes in it.`,
      fine: `There's a chair by the stove, and you're put in it. You have some of everything, and then you have it again. They've sold the piano to pay the lawyer. The photographs go all the way up the stairs, and in every one of them somebody's holding a plate.`,
      clear: `At {one}'s house they've sold the piano, and the photographs are all still up.`,
      bad: `It's four courses, and none of them go together: trout, and half of a turkey, and the top off a wedding cake. "We're eating up the freezer," says {who}. There's a nail on the wall over the television, and another one, and another one, all the way up the stairs.`,
      proof: `At {one}'s house they're eating up the freezer, and the photographs have gone off the walls.`,
    },
    hand: `It'd get there with butter on it.`,
  },
  sleep: {
    fits: (p, w) => 1 + t(p, 'patient', 'drinker', 'slow') + (ageOf(w, p) > 60 ? 6 : 0), note: `{one} sleeps with both eyes open.`, tape: `somebody snoring`,
    dream: `"I'd have a bed by a window," says {one}, "and I'd never once look out of it."`,
    hurt: `{one.He} rubs {one.his} eyes with the heels of both hands. "Ask me again," {one.he} says. "I want to be sure I'm awake."`,
    months: [`Asleep since ten. Nodded twice, in the right places.`, `Asleep with the headphones on. They aren't plugged in.`, `Asleep. A bar of sun has been going across {one.his} face since two.`],
    eve: `{who.name} is still in the chair, with a hat on, breathing. The cleaners have gone round. "I can hear you," {who.he} says.`,
    offer: {
      say: `Sit down, and let {who.him} sleep on your shoulder.`, hint: `{who.He} talks.`,
      fine: `{who.He} talks for an hour. It's mostly about a dog, and whether it has been out. Then {who.he} says your name, quite clearly, and tells you to mind the step.`,
      clear: `{one} talks in {one.his} sleep, and told you to mind the step.`,
      bad: `{who.He} talks for an hour. It's all dates. It's the third of June, and who was there, and where they sat, and then it's the eleventh. When {who.he} gets one wrong {who.he} goes back to the beginning, like a child with a poem.`,
      proof: `{one} talks in {one.his} sleep. It's dates, and who sat where, and when {one.he} gets one wrong {one.he} goes back to the beginning.`,
    },
    hand: `{one.He}'s asleep, with one hand open on the cloth. It has been known to close.`,
  },
  law: {
    fits: (p) => 1 + t(p, 'bookish', 'sharp', 'collegeman', 'clever', 'paranoid'), note: `{one} is reading the whole of the Enterprise Act, and tells people about it.`, tape: `somebody who says "Actually, that's a misdemeanour"`,
    dream: `"I'd sit the bar," says {one}. "Don't laugh. I'd be nearly there by now."`,
    hurt: `"There's a word for what you've just said to me," {one.he} says. "It's on page three hundred and six." {one.He} can't remember it. {one.He} stands there trying to.`,
    months: [`Page ninety. Has found a comma that could get everybody off.`, `Has corrected the judge. It was done under {one.his} breath, but the judge has good ears.`, `Page seven hundred. It turns out about the comma that it's a crumb.`],
    eve: `{who.name} has stayed to finish the page. {who.He} holds up a finger, so that you'll wait, and you wait, and then {who.he} turns over on to another one.`,
    offer: {
      say: `Borrow the Act from {who.him} for the night.`, hint: `{who.He}'d want it back by nine. {who.He} has written in it.`, noise: 'page',
      fine: `{who.He} has underlined every word of it, as far as {who.he} has got. In the margin of the first page {who.he} has put, Who is this about? On the next page, in another pencil, it says, us.`,
      clear: `{one} has read enough of the Act to see that it's about all of you.`,
      bad: `{who.He} has underlined every word of it, as far as {who.he} has got. But it falls open by itself a long way after that, at the part about what can be done for a witness, and who pays to move the furniture.`,
      proof: `{one}'s copy of the Act falls open by itself at the part about witnesses, and who pays to move the furniture.`,
    },
    hand: `{one.He} would correct it.`,
  },
  birds: {
    fits: (p) => 1 + t(p, 'shy', 'patient', 'kind', 'crafty', 'humble', 'veteran'), note: `{one} folds birds out of the government's exhibits.`, tape: `somebody folding paper`,
    dream: `"I'd like to see one," says {one}. "A crane. I've only ever done them off a tea packet."`,
    hurt: `{one.He} takes a bird out of {one.his} top pocket. It's a good one, with feet. {one.He} says that it was for your birthday, and stands it on the basin, and it falls over in the wet.`,
    months: [`Nine birds, all from the telephone records.`, `Forty-one. The government has asked for Exhibit 88 back.`, `Seventy. A cleaner has been dusting them, one at a time.`],
    eve: `{who.name} is picking up paper from under the government's table, before the cleaners can get it. {who.He} only wants the good sheets.`,
    offer: {
      say: `Unfold one of the birds.`, hint: `They're made out of whatever {who.he} could get.`, noise: 'page',
      fine: `It's your own telephone bill for the spring, with a beak. You can't get it back the way that it was. {who.He} does it for you without looking, and this time it has feet.`,
      clear: `{one}'s birds are the telephone bills, all the way through.`,
      bad: `It isn't an exhibit. It's typed, with a Q down one side and an A down the other, and a date at the top that was a Sunday. You get as far as "Q. And who else was at the table?" Then it's taken out of your hand, and by the time that you look up it has a beak.`,
      proof: `One of {one}'s birds is typed, with questions down one side and answers down the other. The date on it was a Sunday, and nobody sits on a Sunday.`,
    },
    hand: `It'd get there as a bird.`,
  },
  pray: {
    fits: (p) => (['italian', 'irish', 'puertorican', 'dominican', 'colombian'].includes(p.heritage) ? 1 + t(p, 'devout', 'superstitious', 'oldschool') : -99) + (has(p, 'godless') ? -99 : 0), note: `{one} says grace over the sandwiches, by name.`, tape: `somebody saying grace, at some length`,
    dream: `"I'd be the one who does the flowers," says {one}. "On Saturdays. When there's nobody in."`,
    hurt: `"I've prayed for you every day since September," {one.he} says. "By name. I had to tell Him which one." Then {one.he} dries {one.his} hands, finger by finger, and goes out and holds the door for you.`,
    months: [`Praying for the jury, one at a time. Has got to number five.`, `Giving something up for the New Year, and won't say what.`, `Has got through the jury, and started on the government.`],
    eve: `{who.name} is going along the jury's box, touching the back of every chair. "Seven," {who.he} says. "I can't get anywhere with seven."`,
    offer: {
      say: `Go with {who.him} to confession.`, hint: `Saturday, at four. {who.He}'d go in first, and you'd see how long it took.`, noise: 'shut',
      fine: `Four minutes. {who.He} comes out, and says ten of something for you as well, since you're there. {who.He} lights you a candle, and puts a dime in the box for it, and asks you for the dime.`,
      clear: `{one} was four minutes at confession, and came out owed a dime.`,
      bad: `{who.He}'s in there for fifty minutes. There's a line of old women all down the side aisle, looking at their watches. When {who.he} comes out the priest comes out as well, and looks along the pews until he has found you.`,
      proof: `{one} was fifty minutes at confession, and the priest came out to have a look at you.`,
    },
    hand: `{one.He} has got the right sort of face for it, and keeps both hands together.`,
  },
  odds: {
    fits: (p) => 1 + t(p, 'gambler', 'sharp') + (p.role === 'bookmaker' ? 9 : 0), note: `{one} is making a book on what number six is knitting.`, tape: `somebody laying three to one against the soup`,
    dream: `"I'd have a horse," says {one}. "A slow one. I'd never have to know."`,
    hurt: `"What price did you have me at?" {one.he} says. {one.He} really wants to know. You tell {one.him}. {one.He} thinks about it, and says that it was short.`,
    months: [`Number six: two to one a sock, five to one a scarf, a hundred to one a noose.`, `Offering evens that the judge falls asleep before {one.he} does.`, `Has got number six down as a tent.`],
    eve: `{who.name} is paying out in the corridor, in quarters. "You're eleven to four," {who.he} says. "Don't get a haircut."`,
    offer: {
      say: `Have a look in {who.his} book.`, hint: `{who.He} writes it all down. There'd be a price on you, and on everybody.`, noise: 'page',
      fine: `There's a price on all eight of you to go home. You're eleven to four. {who} has got {who.self} at a hundred to one, and there's only one bet on it, and that's {who.his} own.`,
      clear: `{one} has {one.self} at a hundred to one to go home, and a dollar on it.`,
      bad: `There's a price on all eight of you to go home. The last one on the page has had a line put through it. "Scratched," says {who}, and shuts the book on your thumb. The name was {who.his} own.`,
      proof: `{one} has a price on everybody at the table to go home, except {one.self}. {one.He} says it's been scratched.`,
    },
    hand: `{one.He}'d want to know what it said, and then {one.he}'d give you a price on it.`,
  },
  pills: {
    fits: (p, w) => 1 + t(p, 'sickly', 'coward', 'nervous', 'addict') + ((p.health ?? 100) < 70 ? 6 : 0) + (ageOf(w, p) > 64 ? 3 : 0), note: `{one} lays {one.his} pills out in a row before lunch, by size.`, tape: `somebody asking whether that cough sounded wet`,
    dream: `"Somewhere dry," says {one}. "I'd sit on a bench and tell people what I used to have."`,
    hurt: `{one.He} takes {one.his} own pulse. {one.He} does it for the whole of a minute, looking at you over the top of {one.his} wrist, and then {one.he} says, "Well, you nearly did it."`,
    months: [`Eleven pills. Says that the dust in here is Roman.`, `Won't share headphones.`, `Nine pills. Says that it's the spring, and that it won't last.`],
    eve: `{who.name} has put on the second scarf. {who.He} wants to go down by the stairs, because of the air in the lift, and would like somebody to go first.`,
    offer: {
      say: `Go with {who.him} to the doctor.`, hint: `{who.He} likes somebody to be there when {who.he}'s told.`,
      fine: `There's nothing the matter with {who.him}. The doctor says so to you on the stairs, and asks you to keep it to yourself, because the news would finish {who.him}.`,
      clear: `There's nothing the matter with {one}. The doctor has asked you not to say so.`,
      bad: `The nurse has the whole of {who.his} file out on the desk, thirty years of it, tied up with string. "And where's it to be sent?" she says. {who} says that {who.he}'ll let her know. {who.He} tells you on the stairs that it's for a second opinion.`,
      proof: `{one}'s doctor has tied up the whole of {one.his} file with string, to be sent on. {one} couldn't say where to.`,
    },
    hand: `{one.He}'d hold it by the corner.`,
  },
  photos: {
    fits: (p, w) => (small(p, w) ? 3 : -99) + t(p, 'familyman', 'generous', 'warm'), note: `{one} has photographs from home, and has shown them to a marshal.`, tape: `somebody who says "That's the bath one"`,
    dream: `"What I've got," says {one}. "Only I'd get home for supper."`,
    hurt: `{one.He} gets the photographs out, and goes through them until {one.he} comes to one that you're in. {one.He} doesn't show it to you. {one.He} was only looking to see if it was there.`,
    months: [`Has shown the bath one to the stenographer.`, `There's a tooth in an envelope. {one.He} says that you can hold it.`, `Has a new one, on a bicycle.`],
    eve: `{who.name} is showing the lift man the one with the donkey. The lift has been standing there with its doors open since five.`,
    offer: {
      say: `Go with {who.him} to the school concert.`, hint: `There's a recorder in it. There are thirty recorders.`,
      fine: `You sit on a chair that was made for somebody of six. One of the trees waves at {who}. {who.He} waves back, until they're both told to stop.`,
      clear: `{one} waved at a tree for an hour, at a school concert.`,
      bad: `You sit on a chair that was made for somebody of six. Afterwards the teacher comes over, and says how sorry they'll all be, and is it true that there's a pool? {who} says that she must be thinking of another family. The teacher looks at one of the trees, and then at {who}.`,
      proof: `The teacher said how sorry they'd be to lose {one}'s family, and asked about a pool. {one} told her that it was somebody else.`,
    },
    hand: `It'd go in with the photographs. No marshal has ever asked to see those twice.`,
  },
  temper: {
    fits: (p) => 1 + t(p, 'hotblooded', 'cruel', 'violent', 'vindictive'), note: `{one} has broken four pencils, and it isn't noon.`, tape: `something breaking`,
    dream: `"I'd do the same," says {one}, "only I'd do it louder."`,
    hurt: `You wait for the towel rail to come off the wall. {one.He} doesn't touch it. "Go on back in," {one.he} says. "I'll be a minute." You'd sooner have had the rail.`,
    months: [`Eleven pencils. Two lawyers sit on that side now.`, `Is wearing the headphones round the wrong way, and daring somebody to say it.`, `Has been walked round the block by {counsel}, twice.`],
    eve: `{who.name} is trying to get an arm into a sleeve. The sleeve's inside out, and it's going to lose.`,
    offer: {
      say: `Be sitting in {who.his} chair in the morning.`, hint: `Nobody has ever tried it. You'd want to hold on to something.`,
      fine: `{who.He} picks up the chair with you in it. {who.He} puts it down in the corridor, and goes back in, and sits on yours.`,
      clear: `You took {one}'s chair, and were put out in the corridor in it.`,
      bad: `You've got hold of both arms of it. {who.He} stands there, and looks at you, and says that it's all right. There's a draught by the door, and {who.he} doesn't mind a draught. Would you like a cushion?`,
      proof: `You took {one}'s chair, and {one.he} let you have it, and asked if you'd like a cushion.`,
    },
    hand: `Nobody has ever tried to take anything out of that hand.`,
  },
  tie: {
    fits: (p) => (p.sex === 'm' ? 1 : -99) + t(p, 'vain', 'handsome', 'philanderer', 'proud', 'spendthrift'), note: `{one} has a new tie every day, and asks the artist how it's coming out.`, tape: `somebody asking if it's the tie`,
    dream: `"I'd have a mirror with lights round it," says {one}. "Never mind what for."`,
    hurt: `{one.He} looks at you in the mirror, and not at {one.self}, which has never happened before in there. "Is it something I've got on?" {one.he} says.`,
    months: [`Thirty ties so far. The artist has asked for a quieter one.`, `Can't get the headphones on without spoiling the hair. Is holding one to {one.his} ear, like a shell.`, `A hundred. Linen, because of the sun.`],
    eve: `{who.name} is at the glass of the door, which is as good as a mirror. {who.He} sees you in it, and moves over, so that there'll be less of you.`,
    offer: {
      say: `Go with {who.him} to the tailor.`, hint: `{who.He} likes somebody to look at {who.him} from behind.`,
      fine: `It's the suit for the verdict, and there are two of it. One's for walking out in. The other has an elastic waist, and a very good lining, and nothing in it that could be taken off you.`,
      clear: `{one} is having two suits made for the verdict, and one of them has an elastic waist.`,
      bad: `{who.He} tries on a brown suit. Then {who.he} tries on another brown suit. "It makes you disappear," says the tailor, who's an old man, and nearly crying. "Good," says {who}, and has three of them.`,
      proof: `{one} has bought three brown suits. The tailor said that they made {one.him} disappear, and {one.he} said good.`,
    },
    hand: `There's a pocket inside {one.his} jacket that you can't see from the front. {one.He} has told everybody about it.`,
  },
};
