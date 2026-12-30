// The shops and the stoops: what the people of his own streets come to him about.
import { NotePart, ReasonPart } from '../../directors/parts';
import { EVENT, Loan } from '../formula';
import { Neighbour } from '../people';
import { Block, Gain, Marker, Name, Owes, Standing, Works, Wound } from '../results';
import { costs, costsAbout, scenes } from '../scene';
import { inLife } from '../../scenekit';

const scene = scenes({ stamp: 'THE STREET', art: 'street' });

const merchantLoan = scene('merchant_loan', {
  mood: 'warm', size: 0.35,
  formula: new Loan('man', undefined, 16),
  stamp: 'A REQUEST', art: 'envelope', every: 30, weight: (s) => (s.you.wealth > 2000 ? 1.4 : 0),
  cast: { man: new Neighbour({ age: [30, 60], roles: ['shopkeeper', 'baker', 'clerk', 'seamstress'] }), cost: costsAbout(800, 2000),
    does: new NotePart(({ w }, x) => { const { role } = w.people[Number(x.man)]; return role === 'baker' ? 'has the bakery' : role === 'shopkeeper' ? 'has the shop' : 'works'; }),
  },
  title: [`{man.name} needs money`, `The bank said no`, `A loan for {man.name}`],
  words: [`{man.name} {does} on {street}. The bank downtown won't lend to {man.him}, on account of where {man.he} lives, and how {man.he} talks, and what {man.his} name ends in. {man.He} needs {cost} for a new oven, or a lease, or a sister's dowry. It doesn't matter which, they all cost the same. {man.He} knows what borrowing from your sort of people costs. {man.He} came anyway, and left {man.his} hat on the stairs so you wouldn't see it shaking.`,
    `The bank gave {man.name} a chair, a glass of water and no money. It has taken {man.him} a week to come to you instead. {man.He} {does} on {street}, and {man.he} needs {cost}, and {man.he} has brought you the same papers that {man.he} took to the bank, in the same envelope. {man.He} asked if you'd like to see them. You're the first one who has said yes.`,
    `{man.name}, who {does} on {street}, wanted to know how your knee was. There's nothing wrong with your knee. Then it was the weather, and then it was {cost}. The bank won't lend it to anybody with an address on {street}. {man.He} knows what it costs here. “I'd sooner owe somebody who says good morning,” {man.he} said.`,
  ],
  answers: {
    vig: {
      is: 'squeeze', say: `"The usual terms. A point a week. Don't be late."`, cost: 'cost', hint: `{cost} out. A great deal more back, if {man} can pay.`,
      goes: [
        { odds: 0.65, does: [new Gain('cost', 1 / 1.6)], ends: `{man} paid, every week, on Friday, for two years: the vig first and then the principal. It came out to a great deal more than {man.he}'d borrowed. {man.He} is very polite to you on the street.` },
        { does: [new Gain('cost', 2), new Wound('man', 'greedy', 10), new Name('menace', 2)], ends: `{man} paid for six months and then couldn't. Your collector was patient once and less patient twice. In the end {man.he} signed over everything that {man.he} had which was worth signing. You got your money back, and a sideboard. {man.His} family crosses the street when they see you coming.` },
      ],
    },
    friend: {
      is: 'help', say: `"No interest. Pay me back when you can. And remember who helped you when the bank wouldn't."`, cost: 'cost', hint: `{cost} out. A family that owes yours.`,
      does: [new Marker('man', 'large', 'lent him money without interest when the bank would not')],
      goes: [
        { odds: 0.8, does: [new Gain('cost')], ends: `{man} paid it back in three years, a little at a time, with a card every Christmas and a tin of cookies. {man.His} family owes yours a great deal, and they know it, and one day you'll ask.` },
        { ends: `It all went wrong anyway. {man} came to tell you in person and held out {man.his} watch with both hands. You told {man.him} to put it back in {man.his} pocket. {man.His} family owes yours more than ever, and {man.he} knows it, and {man.he} cried.` },
      ],
    },
    no: { is: 'refuse', say: `"I'm not a bank. Go see a bank."`, hint: `Free. True.`, ends: `{man} thanked you for your time and went to the shylock on the avenue instead, the one who works for nobody and wears a bowler. You'll hear how that went.` },
  },
});

const boys = scene('boys', {
  mood: 'plain', size: 0.35,
  formula: EVENT,
  art: 'alley', every: 36, weight: (s) => (inLife(s.you) ? 1.6 : 0.6), needs: ['people of his own'],
  cast: {
    mrs: new Neighbour({ sex: 'f', age: [48, 85] }), cost: costs(100), n: new ReasonPart(['three', 'four', 'five', 'six']),
    /** The one with brains, if it comes to that. */
    boy: new Neighbour({ sex: 'm', age: [14, 19], optional: true }),
  },
  title: `The boys on the corner`,
  words: [
    `A pack of {n} boys from the next block are taking purses off the old women on {street} on pension days. Last week {mrs.full} went down and broke her hip, and the boys stepped over her. The old women know who you are. They have stopped you on the street, three of them, all talking, to ask what kind of neighbourhood this has become, and does your mother know what you let go on.`,
    `By Tuesday everybody had it that somebody broke into the church poor box, and the candy store, and {mrs.full}'s apartment while she was out. The butcher says it was the same {n} boys. The barber says it was the same {n} boys and a priest. Either way the whole block is waiting to see what you do about it, because the police are not going to.`,
  ],
  answers: {
    scare: {
      say: `"Bring them to the cellar of the club. Let them see what a grown man looks like when he is angry."`, hint: `Nobody touched. The boys will never forget it. Neither will the block.`,
      does: [new Block(4, 4), new Name('menace', 2)],
      ends: `{Lads.two} brought the boys into the cellar of the club one at a time and sat them on a crate under a bare bulb, and you came down the stairs slow, taking off your gloves a finger at a time. You didn't say anything for a minute. One boy wet himself. Then you talked, and it was short. The old women walk to the bank in pairs now, out of habit, and nobody bothers them.`,
    },
    recruit: {
      say: `"Which one of them has brains? Him I want. The rest can go home to their mothers."`, hint: `Useful boys, off the old women's backs and onto your payroll.`,
      goes: [
        { when: 'boy', does: [new Block(1, 2), new Works('boy', 'runner'), new Owes('boy', 'gave_work', 10)], ends: `The smartest of them is {boy.full}, who is {boy.age} and can add a column of numbers in his head faster than the bookkeeper can find his pencil. He runs slips for your people now, and wears a tie to do it. The others got the message without anybody having to draw it.` },
        { does: [new Block(1, 2)], ends: `Not one of them had brains, it turned out. They had legs, though, and they used them. They are robbing old women in another borough now, and God help the old women over there.` },
      ],
    },
    repay: {
      say: `"Pay back the old women. Then deal with the boys."`, cost: 'cost', hint: `{cost}. A generous house is a loved house.`,
      does: [new Owes('mrs', 'favour', 8), new Block(6, 2), new Name('generosity', 3)],
      ends: `Every woman who lost a purse found an envelope under her door with the same amount in it, and a little more for the aggravation. Then the boys stopped, all at once, and one of them moved to his aunt's in another city. Nobody asked why. {mrs.full} sent over a pie anyway.`,
    },
    police: {
      say: `"This is a matter for the police." (Say it with a straight face.)`, hint: `The block will be surprised. The people you run with, more than surprised.`,
      does: [new Name('honour', 2), new Standing(-1)],
      goes: [
        { odds: 0.5, ends: `The police picked up two of the boys, and let them go, and picked them up again. It took a month. The old women thanked you in the street for something you hadn't done, and you took it, because that's how the street works.` },
        { ends: `The police came, took a report, and ate a sandwich. The old women stopped asking you about anything. Somebody [an outfit? from your own outfit|at the bar] asked you, at the club, in front of people, when you'd joined the Boy Scouts, and where was your little hat.` },
      ],
    },
  },
});

export const SHOP_CARDS = [merchantLoan, boys];
