// What will he want for it? Somebody does the player a good turn that nobody asked for, and then another. There's a day when it's due.
import { Bond, Esteem, Gain, Health, Heat, Name, Rises, Slight, Standing, Wound } from '../../../cards/results';
import { PersonPart, ReasonPart } from '../../../directors/parts';
import { hatred } from '../../../world';
import { by, sum } from '../../scenes/cast';
import { Then } from '../../scenes/kit';
import { Dies, Talk } from '../../scenes/results';
import { about, from, question, somebody, stands } from '../kit';

export const PRICE = question('price', {
  name: 'What will they want for it?', about: 'Somebody is being kind to you, and it isn\'t for nothing.',
  ask: 'What will {who} want for it?', tip: 'Somebody has started doing you favours. The day will come when you are asked for one back, and it will be something they really want. How you have treated them in between decides how they ask.',
  rests: 7, first: 'bill', near: { bill: 1, parcel: 2, chair: 3, asks: 4, foe: 4, gone: 4 },
  suits: (_c, x) => 0.5 + about(x, 'money') * 2.5 + about(x, 'home', 'street') * 0.6,
  cast: { who: somebody(), from: from() },
  later: {
    foe: new PersonPart({ age: [20, 90], optional: true, also: (p, { w }, so) => p.id !== Number(so.who) && hatred(w, Number(so.who), p.id) >= 9 && p.houseId !== w.people[w.player.charId].houseId, better: (p, { w }, so) => hatred(w, Number(so.who), p.id) }),
    want: new ReasonPart({ foe: (_c, so) => (so.foe !== undefined ? 2 : 0), place: ({ w }, so) => (w.people[Number(so.who)]?.outfitId !== null ? 1 : 0), money: () => 1 }), bill: sum(60), big: sum(260),
  },
  doors: { due: (s) => (s.x.want === 'foe' && s.there('foe') ? 'foe' : 'asks') },
  chapters: {
    bill: {
      stamp: 'PAID', art: 'envelope', mood: 'light', size: 0.3, title: ['It\'s been taken care of', 'Somebody has paid your tailor'], with: ['who'], meets: ['bill'],
      words: [
        `[from:money? You had money on your mind already, and now there's this.|You went to settle with your tailor today.] He wouldn't take it. It was paid on Tuesday, he said, by {who.name}, who didn't leave a message and had looked at some ties.\n\nIt was {bill}. You never told {who.him} that you owed it.`,
        `There's been a crate of oranges on your step every Friday for a month. You thought that it was the grocer. It's {who.name}. {who.He} has also had your front gate mended, and that's worth {bill} by itself, and when you said so {who.he} asked you which gate.`,
      ],
      answers: {
        thank: { say: `Thank {who.him}, and leave it at that.`, hint: `You'd be one behind.`, does: [new Esteem('who', 'v2_q_thanked', 8), new Then('parcel', [40, 90])], ends: `"For what?" says {who}. {who.He} looks so pleased that you check your pockets on the way home.` },
        back: { say: `Pay it back, to the cent. {bill}.`, cost: 'bill', booked: 'a tailor, for the second time', hint: `You'd be even. {who.He} doesn't want to be even.`, does: [new Slight('who', 'v2_q_evened', 7), new Then('parcel', [60, 110])], ends: `{who.He} counts it, since you did. There's a dollar too much, and {who.he} runs after you down the street with it.` },
        why: { say: `"What do you want, {who}?"`, hint: `It's better to know. It isn't very polite.`, does: [new Slight('who', 'v2_q_asked_why', 3), new Then('parcel', [30, 60])], ends: `"Does there have to be something?" says {who}. {who.He} thinks about it, out of politeness. "Not today," {who.he} says.` },
      },
    },
    parcel: {
      stamp: 'A SMALL THING', art: 'table', mood: 'plain', size: 0.35, title: ['Could you keep this?', 'It\'s only a parcel'], with: ['who'],
      words: `{who.name} has come with a parcel in brown paper, about the size of a loaf. Could you keep it until Sunday week? It isn't heavy. {who.He}'d rather that you didn't put it near a radiator.`,
      answers: {
        keep: { say: `Put it in the wardrobe, and don't ask.`, hint: `{who.He}'d remember that you didn't ask.`, does: [new Bond('who', 'v2_q_parcel', 11), new Then('chair', [60, 110])], ends: `On the Sunday week {who.he} takes it away again. It has the same string on, and {who.he} looks at the knot, and then at you, and {who.he} says that you can be relied on.` },
        open: { say: `Keep it. Look inside.`, hint: `It goes by your cunning, and how good you are with string.`, goes: [
          { odds: by('cunning', 0.4), does: [new Esteem('who', 'v2_q_parcel', 6), new Then('chair', [60, 110])], ends: `It's letters, eleven years of them, all from one person and none of them answered. You do it up again with the same knot. It takes you until two in the morning.` },
          { does: [new Wound('who', 'v2_q_string', 12), new Then('chair', [60, 110])], ends: `It's letters. You do the string up again, and it's a good knot, and it's the wrong one. {who} picks at it with a thumbnail and doesn't say a word.` },
        ] },
        no: { say: `"I've got radiators everywhere."`, hint: `You'd owe {who.him} for the tailor and for this.`, does: [new Slight('who', 'v2_q_radiators', 9), new Then('chair', [60, 110])], ends: `{who.He} looks round the room, and counts one. "So you have," {who.he} says.` },
      },
    },
    chair: {
      stamp: 'YOUR NAME', art: 'bar', mood: 'tense', size: 0.45, title: 'Somebody has spoken up for you', with: ['who'], meets: ['foe', 'want'],
      words: `There was some talk about you on Saturday, of the kind that gets worse as the bottle goes down. {who.name} was there. {who.He} stood up, and said that anybody who had something to say about you could say it to {who.him}, and nobody did.\n\nThat's three. Even your barber says that it's three.`,
      answers: {
        say: { say: `Say so, in front of the same people.`, hint: `You'd be telling the whole room that you owe {who.him}.`, does: [new Bond('who', 'v2_q_said_so', 14), new Standing(-1), new Then('due', [60, 120])], ends: `You say it standing up. {who} looks at the floor and goes red to the ears. The barber holds up three fingers.` },
        gift: { say: `Send something that nobody could call payment. {bill}.`, cost: 'bill', booked: 'a clock, for no reason', hint: `{who.He}'d know what it was. {who.He}'d keep it all the same.`, does: [new Esteem('who', 'v2_q_clock', 10), new Then('due', [60, 120])], ends: `It's a clock. {who.He} puts it where you can see it from the door, and it's always five minutes fast, and {who.he} says that {who.he} likes to know where {who.he} stands.` },
        nothing: { say: `Say nothing about it.`, hint: `{who.He}'d notice. So would the barber.`, does: [new Slight('who', 'v2_q_three', 10), new Then('due', [30, 70])], ends: `A week goes by, and {who} doesn't mention it. {who.He} doesn't mention it in such a way that you've thought about nothing else.` },
      },
    },
    asks: {
      stamp: 'WHAT IT WAS FOR', art: 'table', mood: 'tense', size: 0.65, title: ['There is one thing', 'Now that you mention it'], with: ['who'], meets: ['big', 'want'],
      words: [[(s) => s.x.want === 'place', `{who.name} has asked to see you, and has put a tie on for it. {who.He} doesn't want money. {who.He} wants to be somebody. {who.He}'d like you to take {who.him} into a room full of people, sit {who.him} down next to you, and say that {who.he} speaks for you when you aren't there.\n\n"That's all," {who.he} says. It's the tie from the tailor's.`],
        `{who.name} has asked to see you, and has put a tie on for it. There's a place for sale with an oven at the back. {who.He} has wanted it since {who.he} was nine years old and used to be sent there for the bread. The bank has laughed at {who.him}, twice. It's {big}.\n\n"I wouldn't ask," {who.he} says. It's the tie from the tailor's.`],
      answers: {
        yes: { say: [[(s) => s.x.want === 'place', `Sit {who.him} down next to you.`], `Buy the oven. {big}.`], cost: 'big', booked: 'what it was all for', hint: [[(s) => s.x.want === 'place', `There'd have to be a dinner, and it'd cost {big} to do it properly. {who.He} would speak for you from then on.`], `You'd have bread for the rest of your life, and somebody who'd burn the city down for you.`], does: [new Bond('who', 'v2_q_paid_up', 40), new Rises('who', 22), new Name('honour', 6), new Talk(2, 5)], ends: [[(s) => s.x.want === 'place', `There are forty people there. When you put {who.his} chair next to yours {who.he} looks behind {who.him}, to see who it's for. By the cheese {who.he} has settled an argument about a truck, and both of them thanked {who.him} for it.`], `On the first morning {who.he} brings you a loaf {who.self}, in a cloth, before it's light. It's burnt underneath. You've never had better, and you tell {who.him} so, and neither of you can say anything else.`] },
        half: { say: `"I'll do something. I can't do that."`, hint: `It'd be fair. It goes by how things are between you.`, goes: [
          { when: (s) => stands(s) >= 14, does: [new Esteem('who', 'v2_q_half', 16)], ends: `{who} nods. {who.He}'d thought that you might say that, and had a smaller thing ready in the other pocket: {who.he}'d like to be asked to dinner. Just to be asked, now and then. You'd never noticed that you hadn't.` },
          { does: [new Wound('who', 'v2_q_half_mean', 15)], ends: `"Something," says {who}. {who.He} loosens the tie, and takes it off, and folds it, and leaves it on your table.` },
        ] },
        no: { say: `"Nobody asked you to pay my tailor."`, hint: `It's true. {who.He}'d never do anything for you again, and might do something to you.`, does: [new Wound('who', 'v2_q_tailor', 32), new Name('honour', -6)], ends: `"No," says {who}. "Nobody did." {who.He} says good night to everybody by name on the way out. There aren't any oranges that Friday, and in the morning somebody has taken your gate.` },
      },
    },
    foe: {
      stamp: 'WHAT IT WAS FOR', art: 'car', mood: 'dark', size: 0.85, title: ['There is one thing', 'A name on a piece of paper'], with: ['who', 'foe'], broken: 'asks',
      words: `{who.name} has asked to see you, and won't sit down. {who.He} puts a piece of paper on the table, folded very small. There's a name on it: {foe.name}.\n\n"I can't do it," {who.he} says. "I've stood outside the house. I get as far as the bell." The tailor, and the parcel, and Saturday night were all for this. {who.He} says so. It seems to be a relief.`,
      answers: {
        yes: { say: `Burn the paper. See that it's done.`, hint: `{foe.name} would be dead, and {who} would be yours until the grave. There are people who'd miss {foe.him}.`, does: [new Dies('foe', 'shot', 'you', { place: 'on the way home', reason: 'a favour that somebody was owed' }), new Bond('who', 'v2_q_the_name', 45), new Name('menace', 8), new Heat(10)], ends: `It's in the paper on Thursday, on page five. {who} comes round with a cake. Neither of you can eat it. {who.He} sits there with {who.his} hands round the cup until it's dark, and then washes the plates.` },
        talk: { say: `Put the two of them in one room, and lock it.`, hint: `It'd take all your presence. One of them might have brought something.`, goes: [
          { odds: by('presence', 0.3), does: [new Bond('who', 'v2_q_locked_room', 26), new Esteem('foe', 'v2_q_locked_room', 16), new Name('honour', 8), (s) => { const r = s.w.rels[`${s.n('who')}>${s.n('foe')}`]; for (const m of r?.mems ?? []) if (m.kind !== 'debt' && m.kind !== 'bond') m.w *= 0.35; }], ends: `There's shouting for an hour, and then there isn't. When you unlock it they're sitting on the floor. They've found out that it was somebody else's lie, and that he's been dead for six years, and they're both furious with him.` },
          { does: [new Wound('who', 'v2_q_bad_room', 14), new Health('who', -25), new Health('foe', -20), new Heat(5)], ends: `There's shouting for a minute, and then there isn't. You get the door open in time for both of them, and only just. {who} says that you should have read the paper and burnt it.` },
        ] },
        no: { say: `Fold it up again, and give it back.`, hint: `{who.He}'d have nobody left to ask. {who.He}'d also have a reason to hate you.`, does: [new Wound('who', 'v2_q_gave_back', 30), new Name('honour', 2)], ends: `{who} puts it in {who.his} breast pocket, behind the handkerchief. "I'd like the three back, then," {who.he} says. You find out over the next few years how somebody can take back a thing like that.` },
        tell: { say: `Let {foe.name} know. For a price.`, hint: `You'd be {big} better off, and there'd be one person in the city who knew exactly what you are.`, does: [new Gain('big'), new Wound('who', 'v2_q_sold_name', 45), new Esteem('foe', 'v2_q_sold_me', 14), new Name('honour', -14)], ends: `{foe} pays without a word, and looks at you as you might at a drain. {who} moves house that week. {who.He} leaves the clock on your step, stopped.` },
      },
    },
    gone: { stamp: 'PAID IN FULL', art: 'church', mood: 'plain', size: 0.3, title: 'You never found out', words: `[who? {who.name} has gone where you can't ask {who.him}, and it may be years.|{who.name} is dead.] You still don't know what it was all for: the tailor, and the rest of it. It may have been for nothing. Nobody at the barber's believes that.`, answers: { pay: { say: `Do something for {who.his} people. {bill}.`, cost: 'bill', booked: 'the tailor, in the end', hint: `It'd feel more like even.`, does: [new Name('honour', 4)], ends: `They ask you what it's for. You say that it's for a tailor.` }, leave: { say: `Leave it.`, hint: `There isn't anybody to pay.`, ends: `You go on getting your suits from the same man. He always looks at the door before he tells you what you owe.` } } },
  },
  memories: {
    v2_q_thanked: '{you} paid a tailor in {yr}, and {who} said thank you and nothing else.', v2_q_evened: '{who} paid {you} back to the cent in {yr}, and a dollar over.', v2_q_asked_why: 'All that {you} got for a kindness to {who} in {yr} was a question.',
    v2_q_parcel: '{who} kept a parcel for {you} in {yr}, and never asked.', v2_q_string: '{who} kept a parcel for {you} in {yr}, and did it up again with the wrong knot.', v2_q_radiators: '{who} wouldn\'t keep a parcel for {you} in {yr}, because of the radiators.',
    v2_q_said_so: '{who} stood up in {yr} and said in front of everybody what {you} had done.', v2_q_clock: '{who} sent {you} a clock in {yr}, for no reason.', v2_q_three: '{you} had done three things for {who} by {yr}, and {who} hadn\'t noticed any.',
    v2_q_paid_up: '{you} asked {who} for one thing in a whole life, in {yr}, and got it.', v2_q_half: '{who} couldn\'t do what {you} asked in {yr}, and asked {you} to dinner.', v2_q_half_mean: '{who} offered {you} something in {yr}, in place of what {you} had asked for.',
    v2_q_tailor: '{you} paid a tailor for {who}, and got no thanks for it, in {yr}.', v2_q_the_name: '{you} gave {who} a name on a piece of paper in {yr}, and it was done by Thursday.', v2_q_locked_room: '{who} locked {you} in a room with somebody in {yr}, and it was the right thing to do.',
    v2_q_bad_room: '{who} locked {you} in a room with somebody in {yr}, and opened it just in time.', v2_q_gave_back: '{you} gave {who} a piece of paper in {yr}, and {who} gave it back.', v2_q_sold_name: '{who} sold what {you} had asked for in {yr}, to the one it was about.', v2_q_sold_me: '{who} told {you} in {yr} who wanted {you} dead, and charged for it.',
  },
  after: (s, e) => ({ yes: s.x.want === 'foe' ? '{who.name} did three things for {you}, and then asked for one.' : '{who.name} paid for a suit, and {you} gave {who.him} what {who.he} had wanted since {who.he} was nine.', half: '{who.name} asked {you} for something, and got something else.', no: '{who.name} did three things for {you}, and asked for one, and was told no.', talk: '{you} once locked two people in a room with what was between them.', tell: '{who.name} trusted {you} with a name, and {you} sold it.' } as Record<string, string>)[e],
});
