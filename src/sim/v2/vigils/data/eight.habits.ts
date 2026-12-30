// What each of the seven is like at a table. Whoever really sits there gets one of these by what they're like (`fits`), and keeps it for ten
// months: a line for the notebook on the first day, a sound that the tape has got and the transcript can't put a name to, the week in February
// when they aren't themselves, what they'd do if they could begin again, and a line for every month from October to May.
import { ageOf } from '../../scenes/eightfacts';
import { has, type Person, type World } from '../../kit';

export interface Habit {
  fits: (p: Person, w: World) => number;
  /** For the notebook, in September. {one} is whoever it is. */
  note: string;
  /** What can be heard on the tape, as the government has typed it. */
  tape: string;
  /** February. It's true of the one who's dealing, and of one other, who has a reason of his own. */
  off: string;
  dream: string;
  /** What they do when you've asked them, by themselves, if it's them. It isn't. */
  hurt: string;
  gift: string; pleased: string;
  /** October to May. */
  months: readonly string[];
}
const t = (p: Person, ...ks: string[]) => ks.filter((k) => has(p, k)).length * 6;
export const HABITS: Record<string, Habit> = {
  food: {
    fits: (p) => 1 + t(p, 'greedy', 'proud', 'glutton'), note: `{one} says that it isn't ham.`, tape: `somebody who says "You call that a meatball?"`,
    off: `{one} has eaten eleven lunches running, and hasn't said a word about the ham.`, dream: `"A place with eight tables," says {one}, "and I'd throw people out of it."`,
    hurt: `{one.He} puts down half a sandwich on the edge of the basin. You've never seen {one.him} leave half of anything. "I thought you'd come in here about the ham," {one.he} says.`,
    gift: `a whole ham, on the bone`, pleased: `{one.He} carries it about for a day and a half like a christening, and at the end of it {one.he} says that it's a bit salty.`,
    months: [`Has written to the caterer. Has had no answer.`, `Says that turkey is what they give you when they've given up.`, `Has opened a mince pie and is showing the inside of it to a marshal.`, `Has asked the judge, through a lawyer, whether soup is a privilege.`, `Says the bread's from Tuesday. It's Wednesday.`, `Can't taste anything, and is furious about it.`, `Is holding a slice up to the window. You can see the flag through it.`, `Says there's a fly in the mustard, and that it's the best thing in there.`],
  },
  sleep: {
    fits: (p, w) => 1 + t(p, 'patient', 'drinker', 'slow') + (ageOf(w, p) > 60 ? 6 : 0), note: `{one} sleeps with both eyes open.`, tape: `somebody snoring`,
    off: `{one} has been awake since the end of January.`, dream: `"I'd have a bed by a window," says {one}, "and I'd never once look out of it."`,
    hurt: `{one.He} rubs {one.his} eyes with the heels of both hands. "Ask me again," {one.he} says. "I want to be sure I'm awake."`,
    gift: `a cushion, a good one, with feathers in it`, pleased: `{one.He} sits on it once, and gets up, and walks round it, and after that nobody else is allowed to touch it.`,
    months: [`Asleep since ten. Nodded twice, in the right places.`, `Asleep. Somebody has put a hat on {one.him}, so that it looks like thinking.`, `Asleep, under some tinsel.`, `Asleep with the headphones on. They aren't plugged in.`, `Awake for the lawyers' bills. Asleep again now.`, `Snoring worse, with that cold. The stenographer has stopped and looked up.`, `Asleep. A bar of sun has been going across {one.his} face since two.`, `Asleep. There's a fly walking on {one.his} glasses.`],
  },
  law: {
    fits: (p) => 1 + t(p, 'bookish', 'sharp', 'collegeman', 'clever', 'paranoid'), note: `{one} is reading the whole of the Enterprise Act, and tells people about it.`, tape: `somebody who says "Actually, that's a misdemeanour"`,
    off: `{one} has shut the Act and put it on the window sill, and stands a cup on it.`, dream: `"I'd sit the bar," says {one}. "Don't laugh. I'm on page nine hundred."`,
    hurt: `"There's a word for what you've just said to me," {one.he} says. "It's on page three hundred and six." {one.He} can't remember it. {one.He} stands there trying to.`,
    gift: `a proper pair of reading glasses`, pleased: `{one.He} reads you the small print on the back of a parking ticket, from the other side of the room, twice.`,
    months: [`Page ninety. Has found a comma that could get everybody off.`, `Has explained the comma to {counsel}, who had to go and lie down.`, `Page two hundred. Wants to know what "enterprise" means, really means.`, `Has corrected the judge. Under {one.his} breath, but the judge has good ears.`, `Page four hundred. Says that nobody at this table has done half of this.`, `Is blowing {one.his} nose on Title Nine.`, `Page seven hundred. It turns out about the comma that it's a crumb.`, `Is on the index. Says it's the best part.`],
  },
  birds: {
    fits: (p) => 1 + t(p, 'shy', 'patient', 'kind', 'crafty', 'humble', 'veteran'), note: `{one} folds birds out of the government's exhibits.`, tape: `somebody folding paper`,
    off: `{one} hasn't folded a bird for a fortnight. There's a flat sheet of Exhibit 212 in front of {one.him}.`, dream: `"I'd like to see one," says {one}. "A crane. I've only ever done them off a tea packet."`,
    hurt: `{one.He} takes a bird out of {one.his} top pocket. It's a good one, with feet. {one.He} says that it was for your birthday, and stands it on the basin, and it falls over in the wet.`,
    gift: `a hundred sheets of coloured paper`, pleased: `There's a red one on your chair in the morning, and a green one on the judge's, and nobody knows how that was done.`,
    months: [`Nine birds, all from the telephone records.`, `Twenty. The youngest marshal has asked for one for a child.`, `Has hung them along the radiator, and they turn round when it's hot.`, `Forty-one. The government has asked for Exhibit 88 back.`, `Has done the Clarion's drawing of all of you as one very large swan.`, `Folded one round a cough drop. It was for you.`, `Seventy. A cleaner has been dusting them, one at a time.`, `There's a bird on the sill, with a real one looking at it.`],
  },
  pray: {
    fits: (p) => 1 + t(p, 'devout', 'superstitious', 'oldschool') + (has(p, 'godless') ? -9 : 0), note: `{one} says grace over the sandwiches, by name.`, tape: `somebody saying grace, at some length`,
    off: `{one} has eaten without saying grace, four days out of the five.`, dream: `"I'd be the one who does the flowers," says {one}. "On Saturdays. When there's nobody in."`,
    hurt: `"I've prayed for you every day since September," {one.he} says. "By name. I had to tell Him which one." Then {one.he} dries {one.his} hands, finger by finger, and goes out and holds the door for you.`,
    gift: `a candle as long as your arm`, pleased: `It's lit on the Sunday, and {one.he} tells you how far down it has burned, every morning, until it's gone.`,
    months: [`Praying for the jury, one at a time. Has got to number five.`, `Has asked for a blessing on the caterer. {one.He} said that it was the least that they could do.`, `Has made a crib out of evidence tags. The donkey's very good.`, `Giving something up for the New Year, and won't say what.`, `Has prayed for the judge's back. The judge's back is better, and he's in all day now.`, `Praying for {one.his} own nose.`, `Has got through the jury and started on the government.`, `Praying with {one.his} eyes open, because of the flies.`],
  },
  odds: {
    fits: (p) => 1 + t(p, 'gambler', 'sharp') + (p.role === 'bookmaker' ? 9 : 0), note: `{one} is making a book on what number six is knitting.`, tape: `somebody laying three to one that he chokes on it`,
    off: `{one} won't take a bet on anything after the middle of May.`, dream: `"I'd have a horse," says {one}. "A slow one. I'd never have to know."`,
    hurt: `"What price did you have me at?" {one.he} says. {one.He} really wants to know. You tell {one.him}. {one.He} thinks about it, and says that it was short.`,
    gift: `a silver pencil, for the book`, pleased: `By the evening {one.he} has written down eleven bets with it, and seven of them are about you.`,
    months: [`Number six: two to one a sock, five to one a scarf, a hundred to one a noose.`, `Socks have gone out to eights. It's too long for a sock.`, `Is taking money from the government's side, through a marshal.`, `Offering evens that the judge falls asleep before {one.he} does.`, `Has laid off half the book with the jury's own bus driver.`, `Evens on who sneezes next. {one.He} lost.`, `Has got number six down as a tent.`, `Ten to one on the fly.`],
  },
  pills: {
    fits: (p, w) => 1 + t(p, 'sickly', 'coward', 'nervous', 'addict') + ((p.health ?? 100) < 70 ? 6 : 0) + (ageOf(w, p) > 64 ? 3 : 0), note: `{one} lays {one.his} pills out in a row before lunch, by size.`, tape: `somebody coughing, and then somebody asking whether that sounded wet`,
    off: `{one} has left {one.his} pills in their bottle since Candlemas, and says {one.he} feels fine.`, dream: `"Somewhere dry," says {one}. "I'd sit on a bench and tell people what I used to have."`,
    hurt: `{one.He} takes {one.his} own pulse. {one.He} does it for the whole of a minute, looking at you over the top of {one.his} wrist, and then {one.he} says, "Well, you nearly did it."`,
    gift: `a box for pills, with a drawer for each day`, pleased: `{one.He} fills it at the table in front of everybody, and by Thursday {one.he} has two days left over, and thinks that {one.he} may be cured.`,
    months: [`Eleven pills. Says that the dust in here is Roman.`, `Thirteen. There's a new one, and it's the size of a bean.`, `Has a scarf on indoors, and is looking at number six's with interest.`, `Won't share headphones.`, `Has asked for the window shut, and then for it to be opened.`, `Has never been so happy. Everybody's asking.`, `Nine pills. Says that it's the spring, and that it won't last.`, `Has read that a fly carries forty diseases, and is ticking them off.`],
  },
  photos: {
    fits: (p) => ((p.children?.length ?? 0) > 0 ? 2 : -99) + t(p, 'familyman', 'generous', 'warm'), note: `{one} has photographs of the children, and has shown them to a marshal.`, tape: `somebody who says "That's her in the bath"`,
    off: `{one} hasn't had the photographs out since Christmas. You asked. {one.He} said that they were in the other coat.`, dream: `"What I've got," says {one}. "Only I'd get home for supper."`,
    hurt: `{one.He} gets the photographs out, and goes through them until {one.he} comes to one that you're in. {one.He} doesn't show it to you. {one.He} was only looking to see if it was there.`,
    gift: `a leather frame that folds, for two`, pleased: `It stands open on the table from then on, with its back to the government.`,
    months: [`Has shown the bath one to the stenographer.`, `Has a school report with {one.him}, and is reading out the good half.`, `Has a drawing of all of you, done in crayon. You're the big one.`, `There's a tooth in an envelope. {one.He} says you can hold it.`, `The government's young one has been shown the photographs. {one.He} got as far as the donkey.`, `They've all got it at home as well. {one.He} caught it from them, or they did from {one.him}.`, `Has a new one, on a bicycle.`, `Is counting the days to the end of school, on the calendar, with everybody else's pencil.`],
  },
  temper: {
    fits: (p) => 1 + t(p, 'hotblooded', 'cruel', 'violent', 'vindictive'), note: `{one} has broken four pencils, and it isn't noon.`, tape: `something breaking`,
    off: `{one} has said "thank you" to a witness.`, dream: `"I'd do the same," says {one}, "only I'd do it louder."`,
    hurt: `You wait for the towel rail to come off the wall. {one.He} doesn't touch it. "Go on back in," {one.he} says. "I'll be a minute." You've known {one.him} for years, and you'd sooner have had the rail.`,
    gift: `a gross of pencils`, pleased: `{one.He} laughs until {one.he} has to sit down. Then {one.he} breaks one, to see, and says that they're better than the government's.`,
    months: [`Eleven pencils. Two lawyers sit on that side now.`, `Has been asked by the judge to leave the chair alone.`, `Threw a mince pie. It was a good shot, and the government has it in a bag.`, `Is wearing the headphones round the wrong way, and daring somebody to say it.`, `Has called the bank's man a word that had to be read back.`, `Sneezes like a car crash. Number nine has moved.`, `Has been walked round the block by {counsel}, twice.`, `Is waiting for the fly, with Title Nine.`],
  },
  tie: {
    fits: (p) => 1 + t(p, 'vain', 'handsome', 'philanderer', 'proud', 'spendthrift'), note: `{one} has a new tie every day, and asks the artist how it's coming out.`, tape: `somebody asking if it's the tie`,
    off: `{one} has worn the brown tie since a week last Monday.`, dream: `"I'd have a mirror with lights round it," says {one}. "Never mind what for."`,
    hurt: `{one.He} looks at you in the mirror, and not at {one.himself}, which has never happened before in there. "Is it something I've got on?" {one.he} says.`,
    gift: `a silk tie, the blue of a good car`, pleased: `The artist has to go out for another blue. It's in the Clarion on the Friday, and so is {one.he}, from {one.his} good side.`,
    months: [`Thirty ties so far. The artist has asked for a quieter one.`, `Has paid the artist to leave out a chin.`, `Has a tie with holly on it, and it plays something if it's pressed.`, `Can't get the headphones on without spoiling the hair. Is holding one to {one.his} ear, like a shell.`, `Sixty ties. Has begun again from the other end of the rail.`, `Won't be drawn with that nose. Has turned the chair round.`, `A hundred. Linen, because of the sun.`, `Has swatted a fly with silk, and is in mourning for the silk.`],
  },
};
