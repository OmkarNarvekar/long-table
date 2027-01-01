// What comes of a line having a name: somebody wants to write about it, somebody builds one like it, somebody sings about it, and an old man
// says that it was his idea.
import { EVENT } from '../formula';
import { Bond, Gain, Heat, Name } from '../results';
import { askedFor, scenes } from '../scene';
import { Elder, ItsName, Near, named, OfTheirs, Receives, Renown, Sends, Sore, Wears } from './kit';

const scene = scenes({ stamp: 'THE LINE', art: 'truck', needs: ['a supply line'] });

const reporter = scene('supply_reporter', {
  mood: 'plain', size: 0.45, every: 50, weight: 2.2, formula: EVENT, art: 'table',
  cast: { from: new Sends(named(0)), to: new Receives(), name: new ItsName(), cost: askedFor(180) },
  title: 'Four hundred words, by Friday',
  words: `There's a reporter at the bar of {to} with a soft hat and a hard pencil. Somebody's cousin has been talking, and now four hundred words are wanted by Friday about a thing called {name}. The reporter has most of it right, and has drawn a map. On the map {from} is in the river. "I don't need names," the reporter says. "I've got a name. It's a lovely name. I just want to know if it's true."`,
  answers: {
    talk: {
      say: `Buy a drink, and talk about the old days.`, hint: `Everybody will have heard of {name}, and that is 6 months towards a bigger name. Everybody includes the police.`,
      does: [new Renown(6), new Heat(8)],
      ends: `It ran on page five, under a hat sale. You were "a figure in a good coat". Three people have cut it out and sent it to you, and one of them wanted it signed.`,
    },
    wrong: {
      say: `Tell the whole story, and get all of it wrong.`, hint: `It goes by how cunning you are. If it works, they'll be watching the wrong street.`,
      goes: [
        { odds: (s) => 0.25 + s.you.skills.cunning * 0.035, does: [new Renown(3), new Heat(-8), new Name('cunning', 3)], ends: `It said that {name} goes by night, in milk churns, through a tunnel under the cathedral. There have been policemen in the crypt since Tuesday. The bishop has given them a key.` },
        { does: [new Heat(10)], ends: `The reporter wrote all of it down, and then read it back to you, and then asked which milk. It ran on page one. It said that sources close to {name} were nervous.` },
      ],
    },
    dull: {
      say: `Pay for the hat sale to be bigger.`, cost: 'cost', hint: `{cost}, to the one who sells the space. There won't be room for anything else.`,
      does: [new Heat(-3)],
      ends: `On Friday the whole of page five was hats. The reporter has gone to do four hundred words about a horse, and says that the horse was easier to talk to.`,
    },
  },
  auto: 'dull',
});

const copied = scene('supply_copied', {
  mood: 'light', size: 0.45, every: 54, weight: 2.2, formula: EVENT, art: 'street',
  cast: { from: new Sends(named(0)), to: new Receives(), name: new ItsName(), them: new Near(), man: new OfTheirs(), some: askedFor(420) },
  title: 'They have got one too',
  words: `{them} have been round to have a look at {name}, and they've gone home and made one. It has the same places in the same order. {man.full} is in charge of it. {man.He} has even got somebody to stand where yours stands, in the same sort of cap. It doesn't work. Things go in at one end, and on Thursdays they come out again at the same end. {man} would like to know, between friends, what the trick is.`,
  answers: {
    sell: {
      say: `Sell {man.him} the trick.`, hint: `{some}, and {them} will think better of you. There'll be two of them now, and that is 4 months off the name.`,
      does: [new Gain('some'), new Sore(-8), new Renown(-4)],
      ends: `{man} paid {some}, and wrote down everything you said on the back of a menu. You told {man.him} most of it. Theirs works now, on and off. They call it {name} as well, which is the part you ought to have charged for.`,
    },
    cap: {
      say: `"It's the cap."`, hint: `Free. People will laugh, and that is 3 months towards a bigger name. {them} won't be among them.`,
      does: [new Renown(3), new Sore(5)],
      ends: `They've bought nine more caps. You can see them from the tram. Nothing has come out at the other end yet, but everybody agrees that it has never looked better.`,
    },
    help: {
      say: `Lend {man.him} somebody for a week, for nothing.`, hint: `{them} will owe you for it. Yours will be 2 months less worn in.`,
      does: [new Sore(-14), new Wears(-2), new Name('generosity', 3)],
      ends: `It took four days. They'd had the second place upside down. {man} came to say thank you, and cried a little, and took the cap off to do it.`,
    },
  },
  auto: 'cap',
});

const song = scene('supply_song', {
  mood: 'warm', size: 0.35, every: 60, weight: 2, formula: EVENT, art: 'stage',
  cast: { from: new Sends(named(1)), to: new Receives(), name: new ItsName(), them: new Near(), cost: askedFor(240) },
  title: 'It has eleven verses',
  words: `There's a song about {name}. It's in three bars already, and somebody was humming it at a funeral. It goes along with it from {from} to {to}, one place to a verse, and people bang the table at the joints. It's very hard to get out of your head. The trouble is the ninth verse, which has your address in it, because it rhymes.`,
  answers: {
    sing: {
      say: `Stand up, and sing the ninth one yourself.`, hint: `That is 5 months towards a bigger name. You'll never be able to say that you hadn't heard of it.`,
      does: [new Renown(5), new Heat(7)],
      ends: `You were flat, and it didn't matter. They carried on for an hour. There's a twelfth verse now, and it's about how you sing.`,
    },
    rhyme: {
      say: `Pay for a better rhyme.`, cost: 'cost', hint: `{cost}. The ninth verse will have somebody else's address in it, and that is 2 months towards a bigger name.`,
      does: [new Renown(2), new Sore(5), new Heat(-3)],
      ends: `It's the address of {them} now. It doesn't rhyme as well, so people sing it louder to make up for it.`,
    },
    stop: {
      say: `"Not in any place of mine."`, hint: `Free. Some of them will stop, and that is 3 months off the name.`,
      does: [new Renown(-3), new Heat(-5)],
      ends: `Nobody sings it at {from}, and nobody sings it at {to}. They hum. When you come in, they all stop humming at the same place.`,
    },
  },
  auto: 'rhyme',
});

const idea = scene('supply_idea', {
  mood: 'warm', size: 0.35, every: 80, weight: 2, formula: EVENT, art: 'door',
  cast: { from: new Sends(named(2)), to: new Receives(), name: new ItsName(), who: new Elder(), cost: askedFor(300) },
  title: '{who} thought of it first',
  words: `{who.full} is {who.age}, and sits on a box outside {from}, telling people that {name} was {who.his} idea. {who.He} thought of it in the barber's, {who.he} says, years before you did, and told the barber. {who.He} does it every afternoon, and there's a crowd. {who.He} has you in it, running errands. {who.He}'s very good on the details, and hardly any of them are wrong, and nobody can work out how.`,
  answers: {
    pension: {
      say: `Give {who.him} a chair, and something every month.`, cost: 'cost', hint: `{cost}. {who.He}'ll tell it better sitting down, and that is 6 months towards keeping the name.`,
      does: [new Renown(6), new Name('generosity', 3), new Bond('who', 'was_there', 6)],
      ends: `{who} has the chair from the front room of {from}, and a rug. {who.He} has promoted you. You carry the money now, in the story, and once a week you save {who.his} life.`,
    },
    barber: {
      say: `Go and ask the barber.`, hint: `Free. The barber might remember something useful.`,
      goes: [
        { odds: 0.5, does: [new Wears(4)], ends: `The barber remembered every word. There was a part that you'd never thought of, about the back door of {to}, and it's a great deal better that way. You shook {who}'s hand, and {who.he} said that it was about time.` },
        { does: [new Renown(2)], ends: `The barber has had eleven people in that chair who thought of {name}, and one of them was a bishop. There's a small sign up about it now.` },
      ],
    },
    box: {
      say: `Have {who.him} taken home, and the box as well.`, hint: `Free. It'll be quieter.`,
      does: [new Heat(-4), new Renown(-2)],
      ends: `{who}'s people said thank you. It's quiet outside {from}. Somebody has put another box there, in case, and at four o'clock a few of them still come and stand round it.`,
    },
  },
  auto: 'pension',
});

export const NAMED_CARDS = [reporter, copied, song, idea];
