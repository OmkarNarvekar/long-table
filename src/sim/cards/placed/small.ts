// What goes on between the player and the people he has put inside the system, in the years between one list and the next.
import { Close, RING } from '../../directors/close';
import { blockFor, full } from '../../placed/climb';
import { placedAs, yearsAt, yours } from '../../placed/kit';
import { isInside } from '../../world';
import { EVENT, Offer, Plea } from '../formula';
import { Mates, Rival } from '../people';
import { Bond, Esteem, Heat, Name, OutfitHeat, Slight, Wound } from '../results';
import { pinch } from '../../force/kit';
import { addOutfitHeat } from '../../law';
import { askedFor, scenes } from '../scene';
import { Follows, Inside, isYours, Leaves, Moves, Strangers } from './kit';

const scene = scenes({ stamp: 'YOUR PEOPLE', art: 'table', needs: ['somebody of his inside the system'] });

const quiet = scene('placed_quiet', {
  mood: 'plain', size: 0.4, every: 60, weight: 2.2, formula: EVENT, art: 'door',
  cast: { who: new Inside({ rung: 2, so: (w, m) => m.talk >= 14 }) },
  title: 'The other door',
  words: `{who.name} asks if you'd mind using the other door. There's one at the side, by the bins. It's only that people see you come up the steps, {who.he} says, and then they look at {who.him}, and then they look at each other. {who.He} has thought about it for weeks. You can see that {who.he} has, because {who.he} has swept round the bins.`,
  answers: {
    side: {
      say: `"The side door's nearer."`, hint: `People stop remarking on it. {who} will be grateful, and a bit ashamed.`,
      does: [new Moves({ talk: -15, tie: 3 }, 'You began to use the side door.')],
      ends: `There's a mat there now, and a light. {who} hasn't said anything more about it. Last time there was a chair as well, and an ashtray on the chair, and it's turning into the better door.`,
    },
    front: {
      say: `"Who was it that got you a door?"`, hint: `It goes by your presence. {who.He}'ll remember it, one way or the other.`,
      goes: [
        { odds: (s) => 0.28 + s.you.skills.presence * 0.035, does: [new Moves({ tie: 9, talk: 5 }, 'Was reminded about the door.')], ends: `{who} went the colour of brick. Then {who.he} opened it, the front one, as wide as it goes, and stood there in the cold holding it until you'd come all the way in. Three people were going by. {who.He} wished them a good evening.` },
        { does: [new Moves({ tie: -11, talk: 5 }, 'Was reminded about the door, and didn’t like it.'), new Slight('who', 'talked_down_to', 6)], ends: `"You did," {who.he} said. "I know you did. I know it every morning." {who.He} opened it. It was a short visit, and {who} looked at the clock for most of it.` },
      ],
    },
    phone: {
      is: 'leave', say: `"I'll telephone."`, hint: `Free. It's sensible, and it's how people stop knowing each other.`,
      does: [new Moves({ talk: -18, tie: -6 }), new Strangers(150)],
      ends: `You've telephoned twice. Both times {who} said that it was a good line, and you said yes, it was. Neither of you likes the thing. You could hear {who.him} breathing, and looking for something to say.`,
    },
  },
  auto: 'side',
});

const cousin = scene('placed_cousin', {
  mood: 'warm', size: 0.4, every: 30, weight: 3.4, formula: new Plea('who', undefined, 7),
  cast: {
    who: new Inside({ so: (w) => !full(w) }),
    kid: new Close([RING.siblings, RING.cousins, RING.nephews, RING.children], { to: 'who', age: [18, 32], life: false, never: [], also: (p, { w }, so) => { const m = placedAs(w, so.who); return !!m && !placedAs(w, p.id) && !isInside(w, p) && p.id !== w.player.charId && !blockFor(w, p, m.path); } }),
  },
  title: `{kid} can read and write`,
  words: `{who.name} has brought {kid.name} to meet you. {kid.He}'s {who.his} {kid.kin}, {kid.age}, and {kid.he} has had {kid.his} hair cut for this, and the cut is still itching. {who} says that there's a place going where {who.he} works. {who.He} could put in a word. But {who.he} wouldn't do it without asking, since it was your door first.\n\n"{kid.He} can read and write," {who.he} says. {kid} looks as if {kid.he} might be asked to prove it.`,
  answers: {
    in: {
      is: 'help', say: `"Then what are we standing here for?"`, hint: `{kid} goes in at the bottom, and {who} holds the door. That's two of them, and they'll know whose they are.`,
      does: [new Follows('kid'), new Moves({ tie: 6, talk: 3 })],
      ends: `{kid} shook your hand eleven or twelve times. On the way out {kid.he} walked into the door, and apologised to it. {who} says that {who.he} was exactly the same, and you don't remember it that way, but you let {who.him} have it.`,
    },
    later: {
      is: 'half', say: `"Let them get used to one of you first."`, hint: `Nobody will count the two of them together. {kid} will have to find something else.`,
      does: [new Moves({ talk: -5 })],
      ends: `{who} saw the sense in it. {kid} hadn't been listening, and went on smiling, and it had to be explained to {kid.him} on the stairs. You could hear it stop.`,
    },
    no: {
      is: 'refuse', say: `"I'm not running an employment office."`, hint: `Free. {who} will have told the whole family that {who.he}'d ask.`,
      does: [new Moves({ tie: -7 })],
      ends: `"No," {who} said. "No, of course." {who.He} put {who.his} hand on the back of {kid}'s neck and steered {kid.him} out. You are, in fact, running an employment office. You thought about that for some of the evening.`,
    },
  },
  auto: 'in',
});

const told = scene('placed_told', {
  mood: 'tense', size: 0.55, every: 72, weight: 2.6, formula: EVENT, art: 'telephone',
  cast: { who: new Inside({ on: ['police', 'law', 'press'] }), other: new Rival({ age: [20, 75] }) },
  title: `They've asked {who} about you`,
  words: `{who.name} got off two stops early and walked the rest. {who.He} has been sent for, upstairs, and given a comfortable chair. They know that {who.he} knows you. They don't mind, they said. They were pleased about it! They'd like {who.him} to go on knowing you, and to write down what you say, and bring it in on Fridays.\n\n{who} said that {who.he} would be glad to. {who.He} didn't know what else people say in a chair like that. It's Wednesday.`,
  answers: {
    rival: {
      say: `Give {who.him} something about {other.outfit}.`, hint: `They'll look where {who} points. They'll think the better of {who.him}, and {other.outfit} may wonder.`,
      does: [new Moves({ record: 12, talk: -10, tie: 3, bent: 2 }, 'Was told to bring them something about you, and brought something about somebody else.'), (s) => { const o = s.p('other')?.outfitId; if (o !== null && o !== undefined) addOutfitHeat(s.w.outfits[o], 9); }],
      ends: `You wrote the first one together, at the kitchen table. {who} wanted to put in a speedboat. You got {who.him} down to a laundry. They were so taken with it upstairs that they've given {who.him} a better chair, and a pen of {who.his} own, and {other.name} can't understand who all these people are who want shirts done.`,
    },
    small: {
      say: `"Tell them something true, and small."`, hint: `They'll have a little about you that they didn't have. {who} will be the best friend they've got.`,
      does: [new Moves({ record: 18, talk: -16 }, 'Brought them something small about you every Friday.'), new Heat(7)],
      ends: `On the first Friday {who} told them what you have for breakfast. On the second, where you buy your shoes. They've written it all down. There's a man up there now whose whole work is your shoes, and {who} says he's getting to be very fond of you.`,
    },
    no: {
      say: `"Go back on Friday and tell them no."`, hint: `{who.He}'ll have shown them whose {who.he} is. {who.He}'ll have shown you, too.`,
      does: [new Moves({ talk: 17, tie: 9, record: -6 }, 'Was asked to bring them things about you, and wouldn’t.'), new Bond('who', 'stood_by', 9)],
      ends: `{who} went in and said it. The chair was there, {who.he} says, but nobody offered it to {who.him}. {who.He} said it standing up. {who.He} came straight to you afterwards and ate everything in the house.`,
    },
  },
  auto: 'rival',
});

const conscience = scene('placed_conscience', {
  mood: 'dark', size: 0.5, every: 84, weight: 2, formula: EVENT, art: 'church',
  cast: { who: new Inside({ on: ['police', 'law', 'prison', 'press'] }), man: new Mates({ life: true, age: [18, 70] }), cost: askedFor(150) },
  title: 'The man at the hospital',
  words: `{who.name} has been to the hospital, on business, to write down what a grocer could remember. The grocer couldn't remember anything. He'd been told not to. He had his jaw wired, and he wrote it on a pad: FELL. {who} knows who was in that street on Tuesday. It was {man.name}, and {man.he} was there for you.\n\n"I wrote down that he fell," {who.he} says. {who.He} hasn't taken {who.his} coat off. "I've got a good hand. It looks very nice."`,
  answers: {
    pay: {
      say: `Pay for the jaw, and go and see the man yourself.`, cost: 'cost', hint: `{cost}. {who} wants to know what sort of person {who.he}'s doing it for.`,
      does: [new Moves({ tie: 11 }, 'Came to you about a grocer, and you went to see him.'), new Name('honour', 2)],
      ends: `You took soup. It's all that the man can have. He was so frightened when you came in that it had to be put down for a while, and you sat there, with your hat on your knee, until he could pick up the spoon. {who} was standing in the corridor. {who.He} didn't say anything, and {who.he} walked home with you.`,
    },
    stop: {
      say: `"It won't happen again. I'll see to {man}."`, hint: `Free. {man} won't like it, and {who} will hold you to it.`,
      does: [new Moves({ tie: 6 }, 'Came to you about a grocer.'), new Slight('man', 'talked_down_to', 7)],
      ends: `You saw to it. {man} said that it had only been the one time, and that the man had been rude, and then {man.he} looked at your face and stopped. {who} has asked after the grocer since. Twice. {who.He} doesn't ask after {man}.`,
    },
    knew: {
      say: `"You knew what I was when I bought your shoes."`, hint: `Free, and true.`,
      does: [new Moves({ tie: -15, bent: 3 }, 'Came to you about a grocer, and was reminded about some shoes.'), new Name('menace', 1)],
      ends: `{who} looked down at them, as if they might be the same ones. {who.He} buttoned the coat that {who.he} hadn't taken off. "They were a size too big," {who.he} said. "I never liked to say."`,
    },
  },
  auto: 'stop',
});

const bought = scene('placed_bought', {
  mood: 'tense', size: 0.55, every: 66, weight: 2.4, formula: EVENT, art: 'envelope',
  cast: { who: new Inside({ rung: 2 }), other: new Rival({ age: [25, 75] }), cost: askedFor(260) },
  title: 'A better hat',
  words: `{who.name} is wearing a new hat, and wants you to ask about it. It came in a box, from {other.name}, who's with {other.outfit}. There was an envelope under the hat, and {who} has brought you the envelope too. It hasn't been opened, {who.he} says. It's been opened very carefully.\n\n"They only want me to be friendly," {who.he} says. It's a good hat. It's better than any you ever gave {who.him}, and you have both thought so by now.`,
  answers: {
    more: {
      say: `Give {who.him} more than was in the envelope.`, cost: 'cost', hint: `{cost}. It settles it for now. {who.He}'ll have learned what {who.he}'s worth.`,
      does: [new Moves({ tie: 9, bent: 7, talk: 2 }, 'Was offered a hat by somebody else, and you offered more.')],
      ends: `{who} put both envelopes in the same pocket, and then thought better of it, and sent the other one back. {who.He} kept the hat. "It was a present," {who.he} said. "You can't send back a present."`,
    },
    both: {
      say: `"Keep it. Be friendly. Tell me what they ask for."`, hint: `If {who.he}'s yours, you'll hear what {other.outfit} want. If {who.he} isn't, they'll hear about you.`,
      goes: [
        { odds: (s) => 0.25 + isYours(s) * 0.009, does: [new Moves({ tie: 3, bent: 8, talk: 4 }, 'Took money from somebody else, and told you what it was for.'), new OutfitHeat(-5)], ends: `They asked about a street, and then about a Thursday, and you weren't on that street on that Thursday. {who} was shocked, {who.he} told them. {who.He} had been so sure. {who.He} says it's the easiest money {who.he} ever made, and that the trouble with them is that they don't feed you.` },
        { does: [new Moves({ tie: -16, bent: 9, talk: 4 }, 'Took money from somebody else.'), new OutfitHeat(7)], ends: `{who} told you all about it, at first. Then {who.he} told you some of it. There's a new stove at {who.his} place that you didn't buy, and on the night that they came through your door {who.he} was very sorry not to have known.` },
      ],
    },
    look: {
      say: `Say nothing, and look at the hat.`, hint: `Free. It goes by what {who.he} feels {who.he} owes you.`,
      goes: [
        { odds: (s) => isYours(s) / 100 + 0.1, does: [new Moves({ tie: 7 }, 'Was offered a hat by somebody else, and gave it back.'), new Name('honour', 1)], ends: `It took about a minute. {who} turned it round by the brim, and then {who.he} put it back in the box, and put the envelope in after it. "It was tight," {who.he} said. It had fitted like a hat in a picture.` },
        { does: [new Moves({ tie: -13, bent: 5 }, 'Was offered a hat by somebody else, and kept it.')], ends: `{who} looked at it too. "I've got two children who eat," {who.he} said, and put it on, and pulled it down. It's seen about the town a good deal now. People remark on it.` },
      ],
    },
  },
  auto: 'look',
});

const housed = scene('placed_house', {
  mood: 'light', size: 0.35, every: 72, weight: 2.2, formula: EVENT, art: 'street',
  cast: { who: new Inside({ rung: 2, so: (_w, m) => m.bent >= 12 }), cost: askedFor(190) },
  title: 'Six bedrooms',
  words: `{who.name} has bought a house. You were asked to come and see it. There are six bedrooms, and a thing in the garden with a roof on it, and nobody's sure what it's for. There's a lion on each side of the gate. Everybody knows to the dollar what {who.he} earns, because it's printed in the city's book every June.\n\n{who} wants to know if you think that it's too much. {who.He} means the lions.`,
  answers: {
    aunt: {
      say: `Find {who.him} a rich aunt.`, cost: 'cost', hint: `{cost}, for a lawyer, a will and an aunt. Nobody can ask about it after that.`,
      does: [new Moves({ talk: -10, tie: 5 }, 'Came into money from an aunt.')],
      ends: `She was an old woman called Philomena, and she was in tinned fish. The lawyer found a photograph. {who} has hung it in the hall, and has begun to tell people about her, how strict she was, and how she smelled of lavender, and on Sunday {who.he} had to stop in the middle and blow {who.his} nose.`,
    },
    sell: {
      say: `"Sell it. Buy a small one, and hide the lions."`, hint: `Free. {who.He}'ll do as {who.he}'s told, and {who.his} family will know who told {who.him}.`,
      does: [new Moves({ talk: -8, tie: -7, bent: -4 }, 'Sold a house with six bedrooms.')],
      ends: `They're in four rooms now, over a dentist. The lions are in the kitchen. {who} says that you get used to them, and that it's mostly when you come in at night without the light.`,
    },
    let: {
      say: `"I like the lions."`, hint: `Free. {who.He}'ll love you for it. Everybody who goes past will do the sum.`,
      does: [new Moves({ talk: 15, tie: 8 }, 'Bought a house with six bedrooms.'), new Bond('who', 'was_there', 4)],
      ends: `{who} gave a party. There were policemen at it, and a judge, and somebody was sick into one of the lions. You were shown every bedroom. The man next door works for the newspaper, it turns out, and he was very interested in the roof.`,
    },
  },
  auto: 'sell',
});

const hero = scene('placed_river', {
  mood: 'warm', size: 0.4, every: 96, weight: 1.9, formula: EVENT, art: 'paper',
  cast: { who: new Inside({ on: ['police', 'politics', 'union', 'prison'] }) },
  title: '{who} goes into the river',
  words: `There was a girl of six on the ice by the pump house, and then there wasn't. {who.name} went in after her with {who.his} boots on. {who.He} can't swim. {who.He} walked, {who.he} says, and it turned out that you can walk. It's on the front of the Clarion with a picture of the two of them in one blanket, and {who.he} looks as if {who.he}'s been told off.`,
  answers: {
    use: {
      say: `See that the right people get that newspaper.`, hint: `Free. There won't be a better week to be read about.`,
      does: [new Moves({ record: 20, talk: 4 }, 'Went into the river for a little girl, and it was in the Clarion.')],
      ends: `It was on every desk in the building by ten. They're giving {who.him} a medal. {who} doesn't want to go up for it, because they'll ask about the swimming. The girl's been to see {who.him}. She wanted to know if {who.he}'d found her hat.`,
    },
    soup: {
      say: `Go round there with a bottle, and don't talk about it.`, hint: `Free. Hardly anybody else will have thought of that.`,
      does: [new Moves({ tie: 11, record: 9, talk: 1 }, 'Went into the river for a little girl. You sat up with the one who did it.'), new Bond('who', 'was_there', 9)],
      ends: `{who} couldn't get warm. You sat by the stove, and passed it back and forth, and about two in the morning {who.he} told you how long {who.he}'d stood there first. It was only a second or two. {who.He}'d never say it to anybody else, and you said that anybody would have.`,
    },
    name: {
      say: `Have {who.him} say that you taught {who.him} to do the right thing.`, hint: `People would think better of you. They'd also know.`,
      does: [new Moves({ talk: 17, record: 8, tie: -3 }, 'Went into the river for a little girl, and thanked you for it in the Clarion.'), new Name('honour', 4), new OutfitHeat(-5)],
      ends: `"Everything I know about it I learned from a neighbour," it says, and there's your name, with the right number of letters. Women have stopped you in the street to kiss you. {who} came out of the same newspaper looking wet, and a little puzzled.`,
    },
  },
  auto: 'use',
});

const gate = scene('placed_wedding', {
  mood: 'light', size: 0.4, every: 72, weight: 2, formula: EVENT, art: 'church',
  cast: { who: new Inside({ rung: 2 }) },
  title: 'Table four',
  words: `{who.name} has a daughter of a cousin getting married, or a cousin of a daughter, and you're asked. It's a big hall. Half the people who'll be there work with {who.him}, and the other half grew up with you. There's going to be a photographer at the gate. He isn't the one that the family hired.\n\n{who} has put you at table four. {who.He} went through it with a pencil for two nights. It's {who.his} way of asking you something, and you can see that {who.he}'d take it either way.`,
  answers: {
    four: {
      say: `Sit at table four.`, hint: `{who.He}'ll never forget it. Neither will the photographer.`,
      does: [new Moves({ tie: 11, talk: 13 }, 'Had you at table four.')],
      ends: `You danced with an inspector's wife, who leads. At the end of it, {who} got up on a chair and said that there were people in the room without whom, and couldn't get any further. Everybody looked at table four. Your picture came out very well. It's in a drawer downtown, with the gravy on your tie circled.`,
    },
    kitchen: {
      say: `Go in by the kitchen, and kiss the bride.`, hint: `Free. It's what a friend with any sense would do.`,
      does: [new Moves({ tie: 6, talk: 2 }, 'Saw you come in by the kitchen.')],
      ends: `The cooks gave you a stool. They brought the bride out to you between the soup and the fish, all that white coming through the steam, and you put something in the little bag. {who} ate two courses out there with you, standing up, and {who.he} says it was the best part of the day.`,
    },
    send: {
      say: `Send something, and stay at home.`, hint: `Free. People will notice that you weren't there, and that's what it's for.`,
      does: [new Moves({ tie: -5, talk: -12 }, 'Kept a place for you at table four.')],
      ends: `There was an empty chair at table four all night with a card in front of it. {who} kept the waiters from taking it. Your clock was the second-best of the three clocks.`,
    },
  },
  auto: 'kitchen',
});

const pinched = scene('placed_arrest', {
  mood: 'tense', size: 0.5, every: 60, weight: 2.3, formula: EVENT, art: 'badge',
  cast: { who: new Inside({ on: ['police'] }), man: new Mates({ life: true, age: [17, 70] }) },
  title: '{who} has arrested {man}',
  words: `It was raining, and {man.name} ran, and {who.name} ran after {man.him}. It's what you do, {who} says. You see a back going away from you and you run. It was only when {who.he} had {man.him} down in a doorway that {who.he} turned {man.him} over. They were both very surprised.\n\nNobody has written anything down yet. {man} is on a bench with a handkerchief to {man.his} nose, and there's a lieutenant who'd like to know what all the running was about.`,
  answers: {
    stand: {
      say: `"Write it down. It's a good arrest."`, hint: `{who.He}'ll have a name for it. {man} goes away for a couple of months, and knows who decided.`,
      does: [new Moves({ record: 17, talk: -6 }, 'Arrested one of yours, and it stood.'), new Wound('man', 'sold_out', 9), (s) => { const p = s.p('man'); if (p) pinch(s.c, p, s.rng.int(50, 85)); }],
      ends: `It was written down, and it read very well, with the rain in it. The lieutenant said that he hadn't thought {who} had it in {who.him}. {man} has asked for a book to be sent in, and for you not to be the one who brings it.`,
    },
    go: {
      say: `"Somebody's left that window open."`, hint: `{man} is home for supper. The lieutenant will have an idea of why.`,
      does: [new Moves({ talk: 11, bent: 5, tie: -3, record: -5 }, 'Arrested one of yours, and left a window open.'), new Bond('man', 'was_there', 9)],
      ends: `{who} went to see about a towel, and when {who.he} got back there was only the handkerchief. The lieutenant looked at the bench, and at the window, and at {who}. "It's a small window," the man said, and measured it with his hands.`,
    },
    wrong: {
      say: `"Say you fell over each other."`, hint: `It goes by {who.his} face.`,
      goes: [
        { odds: (s) => 0.35 + (s.p('who')?.skills.discretion ?? 8) * 0.025, does: [new Moves({ tie: 4, talk: 2 }, 'Arrested one of yours by mistake, and said so.'), new Esteem('man', 'was_there', 4)], ends: `{who} told it against {who.him}self, with the slipping, and the dustbin, and by the end they were all holding on to the desk. {man} was given coffee. {man.He} has been in the building eleven times, and {man.he} says that it was the first time anybody had asked about sugar.` },
        { does: [new Moves({ talk: 9, record: -9 }, 'Arrested one of yours, and couldn’t say why not.')], ends: `{who} began well. Then {who.he} was asked what colour the dustbin was. They let {man} go in the end, because nobody knew what else to do. {who} has been put on to walking round the reservoir, where there's nobody to fall over.` },
      ],
    },
  },
  auto: 'wrong',
});

const tired = scene('placed_tired', {
  mood: 'plain', size: 0.45, every: 84, weight: 2, formula: new Plea('who', undefined, 7), art: 'bar',
  cast: { who: new Inside({ rung: 2, so: (w, m) => yearsAt(w, m) >= 1.5 && (m.bent >= 25 || w.day - m.from > 9 * 365) }), cost: askedFor(210) },
  title: '{who} would like to stop',
  words: `{who.name} has worked it out on the back of a menu. If {who.he} stopped now, there'd be a small pension, and there's a place by the lake where you can rent boats to people. {who.He} has never been in a boat. It isn't the boats.\n\n"I wake up and I count," {who} says. "Everything I've said, and who to. I lie there and I count them like sheep, and they won't go over the fence."`,
  answers: {
    go: {
      is: 'help', say: `"Go and rent your boats."`, hint: `{who.He}'s off the ladder, and {who.he}'ll never say a word about you to anybody.`,
      does: [new Leaves('went to rent boats by a lake'), new Bond('who', 'was_there', 12), new Name('honour', 1)],
      ends: `There are six of them, and they're all named after saints. {who} sent you a photograph. {who.He}'s standing next to one of them with {who.his} hand on it, the way that you'd stand by a horse, and {who.he} looks ten years younger, and a bit frightened of it.`,
    },
    pay: {
      is: 'half', say: `Send {who.him} there for a month, and pay for it.`, cost: 'cost', hint: `{cost}. {who.He}'ll come back.`,
      does: [new Moves({ tie: 8, talk: -6 }, 'Had a month by a lake.')],
      ends: `{who} came back brown. {who.He}'d caught a fish, and had thrown it back, and thought about it a good deal. It's very quiet up there, {who.he} says. By the third week {who.he} had begun to miss the telephone.`,
    },
    stay: {
      is: 'refuse', say: `"Not yet. I need you where you are."`, hint: `Free. {who.He}'ll stay, and go on counting.`,
      does: [new Moves({ tie: -12, talk: 2 }, 'Asked you if it could stop.')],
      ends: `{who} nodded, and folded up the menu, and put it back in the stand with the others. You had the soup. Somebody else has that menu now, with a pension on the back of it, and six boats.`,
    },
  },
  auto: 'pay',
});

const gift = scene('placed_first', {
  mood: 'warm', size: 0.3, every: 48, weight: 2.3, formula: new Offer('who', 4), art: 'envelope',
  cast: { who: new Inside({ rung: 1, so: (w, m) => m.rung === 1 && yearsAt(w, m) < 2 && yours(w, m) >= 25 }) },
  title: 'Two weeks in hand',
  words: `{who.name} has been paid. It was the first time, they keep two weeks in hand, and {who.he} has brought you some of it. It's in the envelope it came in, with {who.his} name typed on the front, and a number. {who.He} has taken out what goes to {who.his} mother. The rest is yours, if you want it, and {who.he}'s put it on the table and has gone and stood by the wall.`,
  answers: {
    take: {
      is: 'take', say: `Take one dollar, and have {who.him} sign it.`, hint: `{who.He}'ll know where it is for the rest of {who.his} life.`,
      does: [new Moves({ tie: 10 }, 'Brought you the first wages. You kept a dollar of it.')],
      ends: `{who} signed it with {who.his} whole name, and the number. It's in the frame with your father. On bad days you've looked at it, and it's cheered you up, and you couldn't say what it is about it. It's only a dollar.`,
    },
    back: {
      is: 'refuse', say: `"Buy your mother a hat."`, hint: `Free. You'll have a friend in {who.his} mother.`,
      does: [new Moves({ tie: 6, talk: -2 }, 'Brought you the first wages, and was sent out to buy a hat.'), new Name('honour', 1)],
      ends: `It's green, with a bird on it. The old woman wore it to church, and to the butcher's, and when she passes you she puts up a hand to make sure that the bird's still there.`,
    },
    all: {
      is: 'insult', say: `Count it, and put it in your pocket.`, hint: `It'll buy you a dinner. {who.He}'ll remember that you counted it.`,
      does: [new Moves({ tie: -4, bent: 2 }, 'Brought you the first wages, and you counted them.'), (s) => { s.you.wealth += Math.round((s.p('who')?.skills.acumen ?? 8) * 4); }],
      ends: `It was all there. {who} watched your lips move. {who.He} said good night, and went home the long way, and the next time that they paid {who.him} {who.he} didn't bring it round.`,
    },
  },
  auto: 'take',
});

export const PLACED_SMALL = [quiet, cousin, told, conscience, bought, housed, hero, gate, pinched, tired, gift];
